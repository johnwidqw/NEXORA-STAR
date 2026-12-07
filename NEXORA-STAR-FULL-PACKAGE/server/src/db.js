import Database from 'better-sqlite3';
import fs from 'node:fs'; import path from 'node:path'; import 'dotenv/config';
const file=process.env.DB_FILE||'./data/nexora.sqlite'; fs.mkdirSync(path.dirname(file),{recursive:true});
export const db=new Database(file); db.pragma('journal_mode=WAL'); db.pragma('foreign_keys=ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,nickname TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'user',status TEXT NOT NULL DEFAULT 'active',bio TEXT NOT NULL DEFAULT '',avatar_url TEXT NOT NULL DEFAULT '',coins INTEGER NOT NULL DEFAULT 1000,vip_until TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS friendships(id INTEGER PRIMARY KEY AUTOINCREMENT,requester_id INTEGER NOT NULL,addressee_id INTEGER NOT NULL,status TEXT DEFAULT 'pending',created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(requester_id,addressee_id),CHECK(requester_id<>addressee_id),FOREIGN KEY(requester_id) REFERENCES users(id),FOREIGN KEY(addressee_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT,sender_id INTEGER NOT NULL,recipient_id INTEGER,room_id INTEGER,body TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,description TEXT DEFAULT '',owner_id INTEGER NOT NULL,capacity INTEGER DEFAULT 20,status TEXT DEFAULT 'open',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS gifts(id INTEGER PRIMARY KEY AUTOINCREMENT,sender_id INTEGER NOT NULL,recipient_id INTEGER NOT NULL,room_id INTEGER,gift_name TEXT NOT NULL,coins INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY AUTOINCREMENT,reporter_id INTEGER NOT NULL,target_user_id INTEGER,reason TEXT NOT NULL,status TEXT DEFAULT 'open',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS announcements(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,body TEXT NOT NULL,active INTEGER DEFAULT 1,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,actor_id INTEGER,action TEXT NOT NULL,detail TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS msg_pair_idx ON messages(sender_id,recipient_id,id);
`);
// Forward-compatible migration for VIP tiers.
const userColumns = db.prepare('PRAGMA table_info(users)').all().map(c=>c.name);
if (!userColumns.includes('vip_level')) db.exec('ALTER TABLE users ADD COLUMN vip_level INTEGER NOT NULL DEFAULT 0');


// Room seat system: one seat per member in each room, with eight seats by default.
db.exec(`CREATE TABLE IF NOT EXISTS room_seats(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 room_id INTEGER NOT NULL,
 seat_no INTEGER NOT NULL CHECK(seat_no BETWEEN 1 AND 8),
 user_id INTEGER NOT NULL,
 joined_at TEXT DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(room_id,seat_no), UNIQUE(room_id,user_id),
 FOREIGN KEY(room_id) REFERENCES rooms(id) ON DELETE CASCADE,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);`);
