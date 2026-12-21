const express = require('express');
const pool = require('./db');
const { requireAdmin } = require('./auth');

const router = express.Router();

// every route in this file needs an admin
router.use(requireAdmin);

router.get('/stats', async (req, res) => {
  const reports = await pool.query('SELECT COUNT(*) AS total FROM reports');
  const users = await pool.query('SELECT COUNT(*) AS total FROM users');

  // an area is an "active outage" if its latest report in the last 6 hours is Outage
  const outages = await pool.query(`
    SELECT area FROM (
      SELECT DISTINCT ON (area) area, status FROM reports
      WHERE created_at > NOW() - INTERVAL '6 hours'
      ORDER BY area, created_at DESC
    ) latest
    WHERE status = 'Outage'`);

  res.json({
    totalReports: Number(reports.rows[0].total),
    totalUsers: Number(users.rows[0].total),
    activeOutageAreas: outages.rows.map(row => row.area)
  });
});

// mark a report as verified, or unverified if it already was
router.put('/reports/:id/verify', async (req, res) => {
  const result = await pool.query(
    'UPDATE reports SET verified = NOT verified WHERE id = $1 RETURNING *',
    [req.params.id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Report not found' });
  res.json(result.rows[0]);
});

router.delete('/reports/:id', async (req, res) => {
  await pool.query('DELETE FROM reports WHERE id = $1', [req.params.id]);
  res.json({ message: 'Report removed' });
});

router.post('/advisories', async (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) return res.status(400).json({ error: 'Title and message are required' });
  const result = await pool.query(
    'INSERT INTO advisories (title, message) VALUES ($1, $2) RETURNING *',
    [title, message]
  );
  res.json(result.rows[0]);
});

router.put('/advisories/:id', async (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) return res.status(400).json({ error: 'Title and message are required' });
  const result = await pool.query(
    'UPDATE advisories SET title = $1, message = $2 WHERE id = $3 RETURNING *',
    [title, message, req.params.id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Advisory not found' });
  res.json(result.rows[0]);
});

router.delete('/advisories/:id', async (req, res) => {
  await pool.query('DELETE FROM advisories WHERE id = $1', [req.params.id]);
  res.json({ message: 'Advisory deleted' });
});

module.exports = router;
