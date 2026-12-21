require('dotenv').config();
const express = require('express');
const cors = require('cors');
const setupDatabase = require('./setup');

const app = express();

// the frontend is on GitHub Pages (a different website), so we have to allow it
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

app.get('/', (req, res) => res.send('GridWatch GH API is running'));
app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/users', require('./userRoutes'));
app.use('/reports', require('./reportRoutes'));
app.use('/', require('./tipRoutes'));
app.use('/admin', require('./adminRoutes'));

// if anything crashes inside a route, send an error instead of hanging
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error, please try again' });
});

const PORT = process.env.PORT || 4000;

setupDatabase()
  .then(() => {
    app.listen(PORT, () => console.log('Server running on port ' + PORT));
  })
  .catch(err => {
    console.error('Database setup failed:', err.message);
    process.exit(1);
  });
