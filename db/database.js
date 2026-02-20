const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'campusconnect.db');
let db;

function getDB() {
    if (!db) db = new Database(DB_PATH);
    return db;
}

function initDB() {
    const db = getDB();

    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      year TEXT,
      branch TEXT,
      skills TEXT DEFAULT '[]',
      github TEXT,
      linkedin TEXT,
      avatar_color TEXT DEFAULT '#1e90ff',
      bio TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      required_skills TEXT DEFAULT '[]',
      status TEXT DEFAULT 'ongoing',
      owner_id INTEGER,
      team_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      user_id INTEGER,
      role TEXT DEFAULT 'member',
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      assignee_name TEXT,
      due_date TEXT,
      status TEXT DEFAULT 'todo',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS meetups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      scheduled_at TEXT,
      location TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pinned_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL,
      url TEXT NOT NULL,
      label TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS campus_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      deadline TEXT,
      type TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS invites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      from_user INTEGER,
      to_user INTEGER,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (from_user) REFERENCES users(id),
      FOREIGN KEY (to_user) REFERENCES users(id)
    );
  `);

    // Seed sample campus events if empty
    const eventsCount = db.prepare('SELECT COUNT(*) as c FROM campus_events').get();
    if (eventsCount.c === 0) {
        const insertEvent = db.prepare('INSERT INTO campus_events (title, deadline, type, description) VALUES (?, ?, ?, ?)');
        insertEvent.run('Hackathon 2026', '2026-03-10', 'hackathon', 'Annual 24hr campus hackathon');
        insertEvent.run('AI/ML Workshop', '2026-02-28', 'workshop', 'Intro to Machine Learning');
        insertEvent.run('Web Dev Bootcamp', '2026-03-05', 'bootcamp', 'Full-stack MERN bootcamp');
        insertEvent.run('Open Source Day', '2026-03-15', 'event', 'Contribute to open source projects');
        insertEvent.run('Cloud Computing Seminar', '2026-03-20', 'seminar', 'AWS & GCP fundamentals');
    }

    console.log('✅ Database initialized');
}

module.exports = { getDB, initDB };
