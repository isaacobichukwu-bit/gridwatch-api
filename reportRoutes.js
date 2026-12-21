const express = require('express');
const pool = require('./db');
const { readUser, requireLogin } = require('./auth');
const { AREAS, STATUSES } = require('./areas');

const router = express.Router();

// GET /reports?area=Madina&status=Outage&hours=24
router.get('/', async (req, res) => {
  const user = readUser(req);
  const userId = user ? user.id : 0;

  let sql = `
    SELECT r.*, u.name AS posted_by,
      (SELECT COUNT(*) FROM confirmations c WHERE c.report_id = r.id) AS confirms,
      EXISTS (SELECT 1 FROM confirmations c WHERE c.report_id = r.id AND c.user_id = $1) AS i_confirmed
    FROM reports r
    JOIN users u ON u.id = r.user_id
    WHERE 1 = 1`;
  const values = [userId];

  if (req.query.area) {
    values.push(req.query.area);
    sql += ` AND r.area = $${values.length}`;
  }
  if (req.query.status) {
    values.push(req.query.status);
    sql += ` AND r.status = $${values.length}`;
  }
  if (req.query.hours) {
    const hours = Number(req.query.hours);
    if ([1, 6, 24, 168].includes(hours)) {
      values.push(hours);
      sql += ` AND r.created_at > NOW() - ($${values.length} * INTERVAL '1 hour')`;
    }
  }

  sql += ' ORDER BY r.created_at DESC LIMIT 100';
  const result = await pool.query(sql, values);
  res.json(result.rows);
});

router.post('/', requireLogin, async (req, res) => {
  const { area, status, duration, notes } = req.body;
  if (!AREAS[area]) return res.status(400).json({ error: 'Please choose an area' });
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Please choose a status' });

  const result = await pool.query(
    'INSERT INTO reports (user_id, area, status, duration, notes) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [req.user.id, area, status, duration || null, notes || null]
  );
  res.json(result.rows[0]);
});

// users can delete their own reports
router.delete('/:id', requireLogin, async (req, res) => {
  const result = await pool.query(
    'DELETE FROM reports WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: 'Report not found' });
  res.json({ message: 'Report deleted' });
});

// confirm a report: must be in your area, less than 24 hours old, and not yours
router.post('/:id/confirm', requireLogin, async (req, res) => {
  const reportResult = await pool.query(
    `SELECT *, created_at > NOW() - INTERVAL '24 hours' AS is_recent FROM reports WHERE id = $1`,
    [req.params.id]
  );
  const report = reportResult.rows[0];
  if (!report) return res.status(404).json({ error: 'Report not found' });

  const userResult = await pool.query('SELECT area FROM users WHERE id = $1', [req.user.id]);
  const myArea = userResult.rows[0].area;

  if (report.user_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot confirm your own report' });
  }
  if (report.area !== myArea) {
    return res.status(400).json({ error: 'You can only confirm reports in your own area (' + myArea + ')' });
  }
  if (!report.is_recent) {
    return res.status(400).json({ error: 'This report is older than 24 hours' });
  }

  await pool.query(
    'INSERT INTO confirmations (user_id, report_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [req.user.id, report.id]
  );
  res.json({ message: 'Report confirmed' });
});

// summary of the last 24 hours for one area
router.get('/summary/:area', async (req, res) => {
  const area = req.params.area;
  if (!AREAS[area]) return res.status(404).json({ error: 'Unknown area' });

  const counts = await pool.query(
    `SELECT status, COUNT(*) AS total FROM reports
     WHERE area = $1 AND created_at > NOW() - INTERVAL '24 hours'
     GROUP BY status`,
    [area]
  );
  const latest = await pool.query(
    'SELECT status, created_at FROM reports WHERE area = $1 ORDER BY created_at DESC LIMIT 1',
    [area]
  );
  const confirms = await pool.query(
    `SELECT COUNT(*) AS total FROM confirmations c
     JOIN reports r ON r.id = c.report_id
     WHERE r.area = $1 AND r.created_at > NOW() - INTERVAL '24 hours'`,
    [area]
  );

  const summary = { area, city: AREAS[area], 'Power On': 0, 'Outage': 0, 'Low Voltage': 0 };
  counts.rows.forEach(row => { summary[row.status] = Number(row.total); });
  summary.latest = latest.rows[0] || null;
  summary.confirmations = Number(confirms.rows[0].total);

  res.json(summary);
});

module.exports = router;
