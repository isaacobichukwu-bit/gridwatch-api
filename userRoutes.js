const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('./db');
const { makeToken, requireLogin } = require('./auth');
const { AREAS, BACKUPS } = require('./areas');

const router = express.Router();

// never send the password hash back to the browser
function cleanUser(u) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, city: u.city, area: u.area, backup: u.backup };
}

router.post('/register', async (req, res) => {
  const { name, email, password, area, backup } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  if (!AREAS[area]) {
    return res.status(400).json({ error: 'Please choose your area' });
  }
  if (!BACKUPS.includes(backup)) {
    return res.status(400).json({ error: 'Please choose a backup setup' });
  }

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length > 0) {
    return res.status(400).json({ error: 'This email is already registered' });
  }

  const hashed = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, city, area, backup)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [name, email.toLowerCase(), hashed, AREAS[area], area, backup]
  );
  const user = result.rows[0];
  res.json({ token: makeToken(user), user: cleanUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [(email || '').toLowerCase()]);
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password || '', user.password))) {
    return res.status(400).json({ error: 'Wrong email or password' });
  }
  res.json({ token: makeToken(user), user: cleanUser(user) });
});

router.get('/profile', requireLogin, async (req, res) => {
  const result = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
  res.json(cleanUser(result.rows[0]));
});

router.put('/profile', requireLogin, async (req, res) => {
  const { name, area, backup } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  if (!AREAS[area]) return res.status(400).json({ error: 'Please choose your area' });
  if (!BACKUPS.includes(backup)) return res.status(400).json({ error: 'Please choose a backup setup' });

  const result = await pool.query(
    'UPDATE users SET name = $1, city = $2, area = $3, backup = $4 WHERE id = $5 RETURNING *',
    [name, AREAS[area], area, backup, req.user.id]
  );
  res.json(cleanUser(result.rows[0]));
});

module.exports = router;
