const express = require('express');
const pool = require('./db');
const { readUser, requireLogin } = require('./auth');

const router = express.Router();

// GET /tips or /tips?category=Battery Care
router.get('/tips', async (req, res) => {
  const user = readUser(req);
  const values = [user ? user.id : 0];
  let sql = `
    SELECT t.*, EXISTS (SELECT 1 FROM bookmarks b WHERE b.tip_id = t.id AND b.user_id = $1) AS saved
    FROM tips t`;

  if (req.query.category) {
    values.push(req.query.category);
    sql += ' WHERE t.category = $2';
  }
  sql += ' ORDER BY t.category, t.id';

  const result = await pool.query(sql, values);
  res.json(result.rows);
});

// bookmark a tip, or remove the bookmark if it is already saved
router.post('/tips/:id/bookmark', requireLogin, async (req, res) => {
  const removed = await pool.query(
    'DELETE FROM bookmarks WHERE user_id = $1 AND tip_id = $2',
    [req.user.id, req.params.id]
  );
  if (removed.rowCount > 0) return res.json({ saved: false });

  await pool.query('INSERT INTO bookmarks (user_id, tip_id) VALUES ($1, $2)', [req.user.id, req.params.id]);
  res.json({ saved: true });
});

router.get('/bookmarks', requireLogin, async (req, res) => {
  const result = await pool.query(
    'SELECT t.* FROM tips t JOIN bookmarks b ON b.tip_id = t.id WHERE b.user_id = $1',
    [req.user.id]
  );
  res.json(result.rows);
});

router.get('/advisories', async (req, res) => {
  const result = await pool.query('SELECT * FROM advisories ORDER BY created_at DESC');
  res.json(result.rows);
});

module.exports = router;
