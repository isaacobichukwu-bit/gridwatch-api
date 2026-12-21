CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(10) DEFAULT 'user',
  city VARCHAR(50),
  area VARCHAR(80),
  backup VARCHAR(20) DEFAULT 'None',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  area VARCHAR(80) NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('Power On', 'Outage', 'Low Voltage')),
  duration VARCHAR(50),
  notes TEXT,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- one row per user per report, so nobody can confirm twice
CREATE TABLE IF NOT EXISTS confirmations (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  report_id INTEGER REFERENCES reports(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, report_id)
);

CREATE TABLE IF NOT EXISTS tips (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL,
  content TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  tip_id INTEGER REFERENCES tips(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, tip_id)
);

CREATE TABLE IF NOT EXISTS advisories (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
