import bcrypt from "bcryptjs";
import { exec, get, run } from "./db.js";

export async function migrate(db) {
  await exec(
    db,
    `
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content_html TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      lesson_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, course_id),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      lesson_id INTEGER NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      UNIQUE(user_id, lesson_id),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );
  `
  );

  // Seed: create an admin user + sample course if DB is empty.
  const userCount = await get(db, "SELECT COUNT(*) as c FROM users");
  if ((userCount?.c ?? 0) === 0) {
    // password: admin123
    const password_hash = await bcrypt.hash("admin123", 10);
    await run(
      db,
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
      ["Admin", "admin@llms.local", password_hash, "admin"]
    );
    const admin = await get(db, "SELECT id FROM users WHERE email = ?", ["admin@llms.local"]);
    const course = await run(
      db,
      "INSERT INTO courses (title, description, created_by) VALUES (?, ?, ?)",
      ["Welcome to LLMS", "Your first course in this LMS.", admin.id]
    );
    await run(
      db,
      "INSERT INTO lessons (course_id, title, content_html, video_url, lesson_order) VALUES (?, ?, ?, ?, ?)",
      [
        course.lastID,
        "Getting started",
        "<p>Welcome! This is a sample lesson. Mark it complete to track progress.</p>",
        "",
        1,
      ]
    );
    await run(
      db,
      "INSERT INTO lessons (course_id, title, content_html, video_url, lesson_order) VALUES (?, ?, ?, ?, ?)",
      [
        course.lastID,
        "Next steps",
        "<p>Create your own courses and lessons from the admin account.</p>",
        "",
        2,
      ]
    );
  }
}

