import express from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { JWT_SECRET, authenticateToken, requireRole } from '../middleware/auth.js';
import { uploadMiddleware, sanitizeAndStripExif } from '../middleware/upload.js';
import { issueSubmitLimiter, verificationLimiter } from '../middleware/rateLimiter.js';
import { classifyImageWithGemini } from '../services/geminiService.js';

const router = express.Router();

const issueSchema = z.object({
  title: z.string().min(5).max(120),
  description: z.string().min(10).max(2000),
  category: z.enum(['Pothole', 'Water Leak', 'Streetlight', 'Waste Management', 'Public Infra', 'Traffic Hazard']),
  urgency: z.enum(['Low', 'Medium', 'High', 'Critical']).default('Medium'),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  approx_address: z.string().min(3).max(250),
  client_nonce: z.string().optional()
});

function isWithinRadius(lat1, lon1, lat2, lon2, radiusMeters = 50) {
  const R = 6371e3;
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) <= radiusMeters;
}

function normalizeCategory(catStr, fallbackCategory) {
  if (!catStr) return fallbackCategory;
  const lower = String(catStr).toLowerCase().trim();
  if (lower === 'pothole') return 'Pothole';
  if (lower === 'water_leak' || lower === 'water leak' || lower === 'utility') return 'Water Leak';
  if (lower === 'streetlight' || lower === 'lighting') return 'Streetlight';
  if (lower === 'waste' || lower === 'waste_management' || lower === 'waste management' || lower === 'sanitation') return 'Waste Management';
  if (lower === 'infrastructure' || lower === 'public infra' || lower === 'public_infra') return 'Public Infra';
  if (lower === 'traffic hazard' || lower === 'traffic_hazard') return 'Traffic Hazard';
  
  const permitted = ['Pothole', 'Water Leak', 'Streetlight', 'Waste Management', 'Public Infra', 'Traffic Hazard'];
  if (permitted.includes(catStr)) return catStr;
  
  return fallbackCategory;
}

// GET /api/issues - Public feeds (CONTRACTOR PRIVACY SHIELD)
router.get('/', (req, res) => {
  try {
    const { category, status, urgency, search } = req.query;
    
    let isStaff = false;
    const authHeader = req.headers['authorization'];
    if (authHeader) {
      try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        if (['municipal_staff', 'admin'].includes(decoded.role)) isStaff = true;
      } catch (e) {}
    }
    
    let query = `
      SELECT i.*, COALESCE(u.username, 'Anonymous Hero') as reporter_name 
      FROM issues i 
      LEFT JOIN users u ON i.reporter_id = u.id 
      WHERE i.is_spam = 0 AND i.is_published = 1
    `;
    const params = [];

    if (category) { query += ` AND i.category = ?`; params.push(category); }
    if (status) { query += ` AND i.status = ?`; params.push(status); }
    if (urgency) { query += ` AND i.urgency = ?`; params.push(urgency); }
    if (search) { query += ` AND (i.title LIKE ? OR i.description LIKE ?)`; params.push(`%${search}%`, `%${search}%`); }

    query += ` ORDER BY i.created_at DESC`;

    const issues = db.prepare(query).all(...params);

    const sanitizedIssues = issues.map(issue => {
      let publicName = 'Anonymous Hero';
      if (issue.reporter_name !== 'Anonymous Hero') {
        const parts = issue.reporter_name.split('_');
        publicName = parts[0].charAt(0).toUpperCase() + parts[0].slice(1) + (parts[1] ? ' ' + parts[1].charAt(0).toUpperCase() + '.' : '');
      }

      const item = {
        ...issue,
        reporter_name: publicName,
        media_urls: JSON.parse(issue.media_urls || '[]'),
        resolved_media_urls: JSON.parse(issue.resolved_media_urls || '[]'),
        ai_tags: JSON.parse(issue.ai_tags || '[]'),
        public_lat: Number((issue.lat + (Math.random() * 0.0004 - 0.0002)).toFixed(5)),
        public_lng: Number((issue.lng + (Math.random() * 0.0004 - 0.0002)).toFixed(5))
      };

      if (!isStaff) {
        delete item.is_recurring_defect;
        delete item.assigned_staff_id;
      }

      return item;
    });

    res.json(sanitizedIssues);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch community issues.' });
  }
});

// GET /api/issues/review-queue
router.get('/review-queue', authenticateToken, requireRole('municipal_staff'), (req, res) => {
  try {
    const unpublished = db.prepare(`
      SELECT i.*, COALESCE(u.username, 'Anonymous') as reporter_name 
      FROM issues i 
      LEFT JOIN users u ON i.reporter_id = u.id 
      WHERE i.is_published = 0 
      ORDER BY i.created_at DESC
    `).all().map(issue => ({
      ...issue,
      media_urls: JSON.parse(issue.media_urls || '[]'),
      resolved_media_urls: JSON.parse(issue.resolved_media_urls || '[]'),
      ai_tags: JSON.parse(issue.ai_tags || '[]')
    }));

    res.json(unpublished);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch review queue.' });
  }
});

// PATCH /api/issues/:id/publish
router.patch('/:id/publish', authenticateToken, requireRole('municipal_staff'), (req, res) => {
  try {
    const { approved_category } = req.body;
    const issueId = req.params.id;

    const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);
    if (!issue) return res.status(404).json({ error: 'Issue not found.' });

    const finalCategory = normalizeCategory(approved_category, issue.category);

    db.prepare(`
      UPDATE issues 
      SET is_published = 1, category = ?, last_status_change = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(finalCategory, issueId);

    res.json({ message: 'Report verified and published.', finalCategory });
  } catch (err) {
    res.status(500).json({ error: 'Failed to publish report.' });
  }
});

// GET /api/issues/:id
router.get('/:id', (req, res) => {
  try {
    const issue = db.prepare(`
      SELECT i.*, COALESCE(u.username, 'Anonymous') as reporter_name 
      FROM issues i 
      LEFT JOIN users u ON i.reporter_id = u.id 
      WHERE i.id = ?
    `).get(req.params.id);

    if (!issue) return res.status(404).json({ error: 'Issue ticket not found.' });

    const verifications = db.prepare(`
      SELECT v.*, u.username 
      FROM verifications v 
      JOIN users u ON v.user_id = u.id 
      WHERE v.issue_id = ? 
      ORDER BY v.created_at DESC
    `).all(req.params.id);

    const logs = db.prepare(`
      SELECT l.*, u.username 
      FROM status_logs l 
      JOIN users u ON l.user_id = u.id 
      WHERE l.issue_id = ? 
      ORDER BY l.created_at DESC
    `).all(req.params.id);

    issue.media_urls = JSON.parse(issue.media_urls || '[]');
    issue.resolved_media_urls = JSON.parse(issue.resolved_media_urls || '[]');
    issue.ai_tags = JSON.parse(issue.ai_tags || '[]');

    res.json({ issue, verifications, logs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch ticket details.' });
  }
});

// POST /api/issues - Report issue
router.post('/', authenticateToken, issueSubmitLimiter, uploadMiddleware.array('media', 4), async (req, res) => {
  try {
    const parsed = issueSchema.parse(req.body);
    const userId = req.user.id;

    if (parsed.client_nonce) {
      const existingNonce = db.prepare('SELECT id FROM issues WHERE client_nonce = ? AND reporter_id = ?').get(parsed.client_nonce, userId);
      if (existingNonce) {
        return res.status(200).json({ message: 'Report previously recorded.', issueId: existingNonce.id });
      }
    }

    const isOutofRegion = parsed.lat < 37.0 || parsed.lat > 38.5 || parsed.lng < -123.5 || parsed.lng > -121.0;
    
    // 7-day duplicate check
    const recentIssues = db.prepare(`
      SELECT id, title, lat, lng, created_at 
      FROM issues 
      WHERE category = ? AND status != 'Resolved' AND created_at >= datetime('now', '-7 days')
    `).all(parsed.category);

    const duplicate = recentIssues.find(item => isWithinRadius(parsed.lat, parsed.lng, item.lat, item.lng, 50));
    if (duplicate) {
      return res.status(409).json({
        error: 'Duplicate Report Detected!',
        message: `An existing unresolved report ("${duplicate.title}") was submitted at this location within the last 7 days.`,
        existingIssueId: duplicate.id
      });
    }

    // 30-day recurring defect SLA check
    const resolvedPastMonth = db.prepare(`
      SELECT id, title, updated_at, assigned_staff_id 
      FROM issues 
      WHERE status = 'Resolved' AND updated_at >= datetime('now', '-30 days')
    `).all();

    const previousResolved = resolvedPastMonth.find(item => isWithinRadius(parsed.lat, parsed.lng, item.lat, item.lng, 50));
    let isRecurringDefect = 0;
    let finalUrgency = parsed.urgency;

    if (previousResolved) {
      isRecurringDefect = 1;
      finalUrgency = 'Critical';
    }

    const mediaUrls = [];
    let geminiResult = null;

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await sanitizeAndStripExif(file.path);
        mediaUrls.push(`/uploads/${file.filename}`);
      }

      try {
        const primaryFile = req.files[0];
        geminiResult = await classifyImageWithGemini(primaryFile.path, primaryFile.mimetype);
      } catch (geminiErr) {
        geminiResult = { category: parsed.category, severity: 3, confidence: 85, reason: 'Manual community report submission' };
      }
    }

    let finalCategory = parsed.category;
    let severityScore = null;
    let aiReason = geminiResult ? geminiResult.reason : 'Manual report submission';
    let isPublished = 1;

    if (geminiResult) {
      severityScore = geminiResult.severity;
      if (geminiResult.category === 'flagged') {
        isPublished = 0; // Hold only offensive/flagged content for staff review
      } else if (geminiResult.category && !['unclear', 'pending_review'].includes(geminiResult.category) && geminiResult.confidence > 75) {
        finalCategory = normalizeCategory(geminiResult.category, parsed.category);
      }
    }

    // Strict guarantee: finalCategory is strictly one of the 6 valid SQLite CHECK constraint categories
    finalCategory = normalizeCategory(finalCategory, parsed.category);

    const aiTags = geminiResult ? [geminiResult.category, `Severity ${severityScore || 'N/A'}`] : ['Community Report'];
    if (isRecurringDefect === 1) {
      aiTags.push('Recurring Defect / Contractor SLA Review');
    }

    const stmt = db.prepare(`
      INSERT INTO issues (reporter_id, title, description, category, urgency, status, lat, lng, approx_address, media_urls, ai_tags, ai_confidence, is_published, severity_score, ai_reason, is_recurring_defect, client_nonce, last_status_change)
      VALUES (?, ?, ?, ?, ?, 'Reported', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(
      userId,
      parsed.title,
      parsed.description,
      finalCategory,
      finalUrgency,
      parsed.lat,
      parsed.lng,
      parsed.approx_address + (isOutofRegion ? ' (Out of Region Boundary)' : ''),
      JSON.stringify(mediaUrls),
      JSON.stringify(aiTags),
      geminiResult ? (geminiResult.confidence / 100) : 0.85,
      isPublished,
      severityScore,
      aiReason,
      isRecurringDefect,
      parsed.client_nonce || null
    );

    // Squad karma audit log integration
    const userRow = db.prepare('SELECT squad_name FROM users WHERE id = ?').get(userId);
    const squadName = userRow ? userRow.squad_name : 'Downtown Protectors';
    db.prepare('INSERT INTO squad_audit_logs (user_id, squad_name, points_earned, action_type) VALUES (?, ?, 10, ?)')
      .run(userId, squadName, 'Report Issue Submission');

    db.prepare('UPDATE users SET karma_points = karma_points + 10 WHERE id = ?').run(userId);

    res.status(201).json({
      message: isPublished === 1 ? 'Community issue successfully published!' : 'Report queued for staff review.',
      issueId: result.lastInsertRowid,
      geminiResult,
      isPublished
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: err.errors });
    }
    res.status(500).json({ error: err.message || 'Failed to submit issue report.' });
  }
});

// POST /api/issues/:id/verify
router.post('/:id/verify', authenticateToken, verificationLimiter, (req, res) => {
  try {
    const issueId = req.params.id;
    const userId = req.user.id;
    const { type, comment } = req.body;

    if (!['confirm', 'dispute'].includes(type)) {
      return res.status(400).json({ error: "Invalid verification type. Must be 'confirm' or 'dispute'." });
    }

    const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);
    if (!issue) return res.status(404).json({ error: 'Issue ticket not found.' });

    const existing = db.prepare('SELECT id FROM verifications WHERE issue_id = ? AND user_id = ?').get(issueId, userId);
    if (existing) {
      return res.status(400).json({ error: 'You have already submitted peer verification for this ticket.' });
    }

    db.prepare(`
      INSERT INTO verifications (issue_id, user_id, verification_type, comment)
      VALUES (?, ?, ?, ?)
    `).run(issueId, userId, type, comment || null);

    if (type === 'confirm') {
      db.prepare('UPDATE users SET karma_points = karma_points + 5 WHERE id = ?').run(userId);
      
      const userRow = db.prepare('SELECT squad_name FROM users WHERE id = ?').get(userId);
      if (userRow) {
        db.prepare('INSERT INTO squad_audit_logs (user_id, squad_name, points_earned, action_type) VALUES (?, ?, 5, ?)')
          .run(userId, userRow.squad_name, 'Peer Verification Confirm');
      }

      const confirmCount = db.prepare("SELECT COUNT(*) as c FROM verifications WHERE issue_id = ? AND verification_type = 'confirm'").get(issueId).c;
      if (confirmCount >= 3 && issue.status === 'Reported') {
        db.prepare("UPDATE issues SET status = 'Verified', last_status_change = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(issueId);
      }
    } else if (type === 'dispute') {
      db.prepare("UPDATE issues SET dispute_count = dispute_count + 1 WHERE id = ?").run(issueId);
    }

    res.json({ message: 'Verification recorded successfully (+5 Karma!)' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to record verification.' });
  }
});

// POST /api/issues/:id/flag
router.post('/:id/flag', authenticateToken, (req, res) => {
  try {
    const issueId = req.params.id;
    const userId = req.user.id;
    const { reason } = req.body;

    const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);
    if (!issue) return res.status(404).json({ error: 'Issue ticket not found.' });

    const existing = db.prepare('SELECT id FROM flags WHERE issue_id = ? AND reporter_id = ?').get(issueId, userId);
    if (existing) {
      return res.status(400).json({ error: 'You have already flagged this ticket.' });
    }

    db.prepare(`
      INSERT INTO flags (issue_id, reporter_id, reason)
      VALUES (?, ?, ?)
    `).run(issueId, userId, reason || 'Inappropriate content');

    const flagCount = db.prepare('SELECT COUNT(*) as c FROM flags WHERE issue_id = ?').get(issueId).c;
    if (flagCount >= 3) {
      db.prepare('UPDATE issues SET is_published = 0 WHERE id = ?').run(issueId);
    }

    res.json({ message: 'Report flagged for municipal staff moderation.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to flag report.' });
  }
});

// POST /api/issues/:id/dispute-fix
router.post('/:id/dispute-fix', authenticateToken, verificationLimiter, (req, res) => {
  try {
    const issueId = req.params.id;
    const userId = req.user.id;
    const { reason } = req.body;

    const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);
    if (!issue) return res.status(404).json({ error: 'Ticket not found.' });

    if (issue.status !== 'Resolved') {
      return res.status(400).json({ error: 'Only resolved tickets can be disputed for incomplete fixes.' });
    }

    db.prepare(`
      UPDATE issues 
      SET status = 'Disputed', dispute_count = dispute_count + 1, last_status_change = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(issueId);

    db.prepare(`
      INSERT INTO status_logs (issue_id, user_id, old_status, new_status, reason)
      VALUES (?, ?, 'Resolved', 'Disputed', ?)
    `).run(issueId, userId, `Citizen Disputed Fix: "${reason || 'Work incomplete'}"`);

    res.json({ message: 'Fix dispute recorded. Ticket reopened and flagged for assigned authority review.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to dispute fix.' });
  }
});

// PATCH /api/issues/:id/status
router.patch('/:id/status', authenticateToken, requireRole('municipal_staff'), uploadMiddleware.array('resolved_media', 2), async (req, res) => {
  try {
    const issueId = req.params.id;
    const { new_status, reason } = req.body;
    const staffId = req.user.id;

    const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);
    if (!issue) return res.status(404).json({ error: 'Issue ticket not found.' });

    if (issue.assigned_staff_id && issue.assigned_staff_id !== staffId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Authorization Denied: Only the specifically assigned municipal authority or admin can update status for this ticket.' });
    }

    const resolvedMediaUrls = JSON.parse(issue.resolved_media_urls || '[]');
    let aiProofSanity = null;

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await sanitizeAndStripExif(file.path);
        resolvedMediaUrls.push(`/uploads/${file.filename}`);
      }

      try {
        const proofFile = req.files[0];
        aiProofSanity = await classifyImageWithGemini(proofFile.path, proofFile.mimetype);
      } catch (aiErr) {}
    }

    db.prepare(`
      UPDATE issues 
      SET status = ?, assigned_staff_id = ?, resolved_media_urls = ?, is_manually_escalated = 1, last_status_change = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(new_status, staffId, JSON.stringify(resolvedMediaUrls), issueId);

    db.prepare(`
      INSERT INTO status_logs (issue_id, user_id, old_status, new_status, reason)
      VALUES (?, ?, ?, ?, ?)
    `).run(issueId, staffId, issue.status, new_status, reason || 'Authorized state transition');

    res.json({ message: `Status updated to ${new_status}`, aiProofSanity });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

export default router;
