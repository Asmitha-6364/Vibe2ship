import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'community_hero.db');
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT CHECK(role IN ('citizen', 'municipal_staff', 'admin')) NOT NULL DEFAULT 'citizen',
      squad_name TEXT DEFAULT 'Downtown Protectors',
      karma_points INTEGER DEFAULT 10,
      badges TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const userColumns = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
  if (!userColumns.includes('squad_name')) {
    db.exec("ALTER TABLE users ADD COLUMN squad_name TEXT DEFAULT 'Downtown Protectors'");
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id INTEGER,
      assigned_staff_id INTEGER,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT CHECK(category IN ('Pothole', 'Water Leak', 'Streetlight', 'Waste Management', 'Public Infra', 'Traffic Hazard', 'pending_review', 'unclear', 'flagged')) NOT NULL,
      urgency TEXT CHECK(urgency IN ('Low', 'Medium', 'High', 'Critical')) NOT NULL DEFAULT 'Medium',
      status TEXT CHECK(status IN ('Reported', 'Verified', 'In Progress', 'Resolved', 'Disputed', 'Rejected')) NOT NULL DEFAULT 'Reported',
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      approx_address TEXT NOT NULL,
      media_urls TEXT DEFAULT '[]',
      resolved_media_urls TEXT DEFAULT '[]',
      ai_tags TEXT DEFAULT '[]',
      ai_confidence REAL DEFAULT 0.85,
      is_published INTEGER DEFAULT 1,
      severity_score INTEGER,
      ai_reason TEXT,
      is_spam INTEGER DEFAULT 0,
      is_recurring_defect INTEGER DEFAULT 0,
      is_manually_escalated INTEGER DEFAULT 0,
      dispute_count INTEGER DEFAULT 0,
      client_nonce TEXT,
      last_status_change DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (assigned_staff_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  const issueColumns = db.prepare("PRAGMA table_info(issues)").all().map(c => c.name);
  if (!issueColumns.includes('assigned_staff_id')) {
    db.exec("ALTER TABLE issues ADD COLUMN assigned_staff_id INTEGER");
  }
  if (!issueColumns.includes('is_manually_escalated')) {
    db.exec("ALTER TABLE issues ADD COLUMN is_manually_escalated INTEGER DEFAULT 0");
  }
  if (!issueColumns.includes('last_status_change')) {
    db.exec("ALTER TABLE issues ADD COLUMN last_status_change DATETIME");
    db.exec("UPDATE issues SET last_status_change = CURRENT_TIMESTAMP WHERE last_status_change IS NULL");
  }
  db.exec("UPDATE issues SET is_published = 1 WHERE is_published = 0");

  db.exec(`
    CREATE TABLE IF NOT EXISTS verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      issue_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      verification_type TEXT CHECK(verification_type IN ('confirm', 'dispute')) NOT NULL,
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(issue_id, user_id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS status_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      issue_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      old_status TEXT NOT NULL,
      new_status TEXT NOT NULL,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS flags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      issue_id INTEGER NOT NULL,
      reporter_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
      FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(issue_id, reporter_id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS squad_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      squad_name TEXT NOT NULL,
      points_earned INTEGER NOT NULL,
      action_type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
}

export default db;
