import db from '../db.js';

export function runSlaEscalationCheck() {
  try {
    // Persistent query checking last_status_change or created_at <= 48 hours ago
    // Batch processing up to 50 stale tickets at a time to prevent load spikes
    const staleIssues = db.prepare(`
      SELECT id, urgency, status, title, is_manually_escalated 
      FROM issues 
      WHERE status IN ('Reported', 'Verified') 
      AND (last_status_change <= datetime('now', '-2 days') OR created_at <= datetime('now', '-2 days'))
      AND urgency != 'Critical'
      AND is_manually_escalated = 0
      LIMIT 50
    `).all();

    if (staleIssues.length === 0) return;

    console.log(`⏱️ Persistent SLA Escalation Job: Processing batch of ${staleIssues.length} tickets >48h unaddressed.`);

    const updateStmt = db.prepare(`
      UPDATE issues 
      SET urgency = ?, last_status_change = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);

    staleIssues.forEach(issue => {
      let newUrgency = 'High';
      if (issue.urgency === 'Low') newUrgency = 'Medium';
      else if (issue.urgency === 'Medium') newUrgency = 'High';
      else if (issue.urgency === 'High') newUrgency = 'Critical';

      updateStmt.run(newUrgency, issue.id);
      
      // Log official audit trail for automatic escalation
      try {
        db.prepare(`
          INSERT INTO status_logs (issue_id, user_id, old_status, new_status, reason)
          VALUES (?, 1, ?, ?, ?)
        `).run(issue.id, issue.status, issue.status, `Automated SLA Escalation (>48h unaddressed): Urgency escalated from ${issue.urgency} to ${newUrgency}`);
      } catch (logErr) {
        // Fallback log
      }

      console.log(`🚨 SLA Auto-Escalated Ticket #${issue.id} ("${issue.title}"): ${issue.urgency} ➔ ${newUrgency}`);
    });
  } catch (err) {
    console.error('Error in SLA Escalation Check:', err);
  }
}

export function startSlaService(intervalMinutes = 15) {
  runSlaEscalationCheck();
  setInterval(runSlaEscalationCheck, intervalMinutes * 60 * 1000);
}
