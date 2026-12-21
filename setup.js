// Creates the tables and adds some starting data the first time the server runs.
const fs = require('fs');
const bcrypt = require('bcryptjs');
const pool = require('./db');

const tips = [
  ['Use a surge protector', 'Surge Protection', 'When power comes back there can be a spike that damages TVs, fridges and laptops. A normal extension board does not stop this, so use a proper surge protector for your electronics.'],
  ['Unplug appliances during an outage', 'Surge Protection', 'Unplug your TV, decoder, microwave and laptop charger when the light goes off. Wait about 5 minutes after it comes back before plugging them in again.'],
  ['What to switch off during low voltage', 'Load Management', 'If bulbs are dim and fans are slow, switch off fridges, freezers, ACs, pumps and irons. Their motors can get damaged by low voltage.'],
  ['Do heavy work when power is stable', 'Load Management', 'Evenings are when voltage usually drops. Iron, pump water and wash clothes in the morning or late at night instead.'],
  ['Look after your power bank', 'Battery Care', 'Charge your power bank before it goes completely flat and keep it somewhere cool. If it starts swelling, stop using it.'],
  ['Inverter battery care', 'Battery Care', 'Try not to drain inverter batteries completely every day. If you use flooded batteries, check the water level every month and top up with distilled water.'],
  ['Never run a generator indoors', 'Generator Safety', 'Generator smoke has carbon monoxide which you cannot see or smell. Keep the generator outside, away from doors and windows.'],
  ['Let the generator cool before refuelling', 'Generator Safety', 'Switch it off and wait at least 10 minutes before adding fuel. Fuel on a hot engine can catch fire.']
];

async function setupDatabase() {
  const schema = fs.readFileSync(__dirname + '/schema.sql', 'utf8');
  await pool.query(schema);

  const result = await pool.query('SELECT COUNT(*) FROM users');
  if (Number(result.rows[0].count) > 0) return; // already has data

  console.log('Empty database, adding starting data...');
  const adminPass = await bcrypt.hash('Admin@123', 10);
  const userPass = await bcrypt.hash('password123', 10);

  const users = await pool.query(
    `INSERT INTO users (name, email, password, role, city, area, backup) VALUES
     ('Admin', 'admin@gridwatch.com', $1, 'admin', 'Accra', 'Legon', 'Solar'),
     ('Test User', 'testuser@example.com', $2, 'user', 'Accra', 'East Legon', 'Inverter'),
     ('Kofi Mensah', 'kofi@example.com', $2, 'user', 'Accra', 'East Legon', 'Power Bank'),
     ('Ama Owusu', 'ama@example.com', $2, 'user', 'Accra', 'Madina', 'None')
     RETURNING id`,
    [adminPass, userPass]
  );
  const testId = users.rows[1].id;
  const kofiId = users.rows[2].id;
  const amaId = users.rows[3].id;

  await pool.query(
    `INSERT INTO reports (user_id, area, status, duration, notes, created_at) VALUES
     ($1, 'East Legon', 'Outage', '2 hours', 'Whole street is off since 9pm', NOW() - INTERVAL '30 minutes'),
     ($2, 'East Legon', 'Outage', 'Not sure', 'Off near the junction too', NOW() - INTERVAL '45 minutes'),
     ($3, 'Madina', 'Low Voltage', 'Since evening', 'Fans are very slow', NOW() - INTERVAL '2 hours'),
     ($2, 'Spintex', 'Outage', '6 hours', 'Maintenance work', NOW() - INTERVAL '3 hours'),
     ($3, 'Osu', 'Power On', NULL, 'Light is back', NOW() - INTERVAL '5 hours'),
     ($1, 'Legon', 'Outage', '1 hour', 'Hostels are off', NOW() - INTERVAL '1 hour')`,
    [testId, kofiId, amaId]
  );

  for (const t of tips) {
    await pool.query('INSERT INTO tips (title, category, content) VALUES ($1, $2, $3)', t);
  }

  await pool.query(
    `INSERT INTO advisories (title, message) VALUES
     ('Protect your appliances', 'After an outage wait a few minutes before plugging heavy appliances back in.')`
  );
}

module.exports = setupDatabase;
