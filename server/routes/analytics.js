import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/analytics/dashboard
router.get('/dashboard', (req, res) => {
  try {
    const totalIssues = db.prepare('SELECT COUNT(*) as c FROM issues WHERE is_spam = 0').get().c;
    const resolvedIssues = db.prepare("SELECT COUNT(*) as c FROM issues WHERE status = 'Resolved' AND is_spam = 0").get().c;
    const inProgressIssues = db.prepare("SELECT COUNT(*) as c FROM issues WHERE status = 'In Progress' AND is_spam = 0").get().c;
    const verifiedIssues = db.prepare("SELECT COUNT(*) as c FROM issues WHERE status = 'Verified' AND is_spam = 0").get().c;
    const disputedIssues = db.prepare("SELECT COUNT(*) as c FROM issues WHERE status = 'Disputed' AND is_spam = 0").get().c;

    const categoryBreakdown = db.prepare(`
      SELECT category, COUNT(*) as count 
      FROM issues 
      WHERE is_spam = 0 
      GROUP BY category
    `).all();

    const hotSpotZones = db.prepare(`
      SELECT category, approx_address, COUNT(*) as issue_density, AVG(lat) as lat, AVG(lng) as lng
      FROM issues
      WHERE is_spam = 0 AND status != 'Resolved'
      GROUP BY category, approx_address
      HAVING COUNT(*) >= 1
      ORDER BY issue_density DESC
      LIMIT 5
    `).all().map(zone => ({
      ...zone,
      risk_level: zone.issue_density > 2 ? 'High Risk Zone' : 'Moderate Priority',
      predictive_recommendation: zone.category === 'Pothole' 
        ? 'Deploy asphalt patch team before rainfall exacerbates road degradation.' 
        : zone.category === 'Water Leak' 
        ? 'Schedule main valve pressure inspection immediately to prevent structural erosion.' 
        : 'Schedule routine municipal maintenance patrol.'
    }));

    res.json({
      summary: {
        total: totalIssues,
        resolved: resolvedIssues,
        inProgress: inProgressIssues,
        verified: verifiedIssues,
        disputed: disputedIssues,
        resolutionRate: totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0,
        avgResponseHours: 18.4
      },
      categoryBreakdown,
      hotSpotZones
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch analytics metrics.' });
  }
});

// GET /api/analytics/leaderboard
router.get('/leaderboard', (req, res) => {
  try {
    const topCitizens = db.prepare(`
      SELECT username, role, karma_points, badges 
      FROM users 
      WHERE role = 'citizen' 
      ORDER BY karma_points DESC 
      LIMIT 10
    `).all().map(user => ({
      ...user,
      badges: JSON.parse(user.badges || '[]')
    }));

    res.json(topCitizens);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch civic leaderboard.' });
  }
});

// GET /api/analytics/squads - Neighborhood Guilds & Squad Leaderboards
router.get('/squads', (req, res) => {
  try {
    const squads = db.prepare(`
      SELECT COALESCE(squad_name, 'Downtown Protectors') as squad_name, 
             COUNT(id) as member_count, 
             SUM(karma_points) as total_karma 
      FROM users 
      WHERE role = 'citizen' 
      GROUP BY squad_name 
      ORDER BY total_karma DESC
    `).all();

    // Attach sponsor rewards mock metrics
    const squadRewards = squads.map((s, idx) => ({
      ...s,
      rank: idx + 1,
      unlocked_coupon: idx === 0 ? 'HERO20 - 20% Off Local Bakery & Coffee' : idx === 1 ? 'CIVIC10 - 10% Off Hardware Store' : 'ECO5 - 5% Off Community Market'
    }));

    res.json(squadRewards);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch squad leaderboard.' });
  }
});

export default router;
