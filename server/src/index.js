import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { all, get, openDb, run } from "./db.js";
import { migrate } from "./migrate.js";
import { optionalAuth, requireAuth, requireRole, signToken } from "./auth.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8080);
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret";
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "..", "data", "llms.db");
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const db = openDb({ dbPath: DB_PATH });
await migrate(db);

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN, credentials: false }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));

// Auth
app.post("/auth/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: "name, email, password required" });
  const existing = await get(db, "SELECT id FROM users WHERE email = ?", [String(email).toLowerCase()]);
  if (existing) return res.status(409).json({ error: "Email already registered" });

  const password_hash = await bcrypt.hash(String(password), 10);
  const result = await run(
    db,
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [String(name), String(email).toLowerCase(), password_hash, "student"]
  );
  const user = await get(db, "SELECT id, name, email, role, created_at FROM users WHERE id = ?", [result.lastID]);
  const token = signToken({ user, jwtSecret: JWT_SECRET });
  res.json({ token, user });
});

app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email, password required" });
  const user = await get(db, "SELECT * FROM users WHERE email = ?", [String(email).toLowerCase()]);
  if (!user) return res.status(401).json({ error: "Invalid credentials" });
  const ok = await bcrypt.compare(String(password), user.password_hash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });
  const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role, created_at: user.created_at };
  const token = signToken({ user: safeUser, jwtSecret: JWT_SECRET });
  res.json({ token, user: safeUser });
});

app.get("/me", requireAuth({ jwtSecret: JWT_SECRET }), async (req, res) => {
  const user = await get(db, "SELECT id, name, email, role, created_at FROM users WHERE id = ?", [req.auth.sub]);
  res.json({ user });
});

// Courses
app.get("/courses", optionalAuth({ jwtSecret: JWT_SECRET }), async (req, res) => {
  const courses = await all(
    db,
    `
    SELECT
      c.*,
      u.name as creator_name,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count
    FROM courses c
    JOIN users u ON u.id = c.created_by
    ORDER BY c.created_at DESC
  `
  );

  if (!req.auth?.sub) return res.json({ courses });

  const enrolled = await all(db, "SELECT course_id FROM enrollments WHERE user_id = ?", [req.auth.sub]);
  const enrolledSet = new Set(enrolled.map((r) => r.course_id));
  res.json({
    courses: courses.map((c) => ({ ...c, is_enrolled: enrolledSet.has(c.id) ? 1 : 0 })),
  });
});

app.get("/courses/:id", optionalAuth({ jwtSecret: JWT_SECRET }), async (req, res) => {
  const courseId = Number(req.params.id);
  const course = await get(
    db,
    `
    SELECT c.*, u.name as creator_name
    FROM courses c
    JOIN users u ON u.id = c.created_by
    WHERE c.id = ?
  `,
    [courseId]
  );
  if (!course) return res.status(404).json({ error: "Course not found" });

  const lessons = await all(
    db,
    "SELECT id, course_id, title, content_html, video_url, lesson_order, created_at FROM lessons WHERE course_id = ? ORDER BY lesson_order ASC, id ASC",
    [courseId]
  );

  let enrollment = null;
  let progress = [];
  if (req.auth?.sub) {
    enrollment = await get(db, "SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?", [req.auth.sub, courseId]);
    progress = await all(
      db,
      `
      SELECT lp.lesson_id, lp.completed, lp.completed_at
      FROM lesson_progress lp
      JOIN lessons l ON l.id = lp.lesson_id
      WHERE lp.user_id = ? AND l.course_id = ?
    `,
      [req.auth.sub, courseId]
    );
  }

  res.json({ course, lessons, is_enrolled: enrollment ? 1 : 0, progress });
});

app.post(
  "/courses",
  requireAuth({ jwtSecret: JWT_SECRET }),
  requireRole(["admin", "instructor"]),
  async (req, res) => {
    const { title, description } = req.body || {};
    if (!title || !description) return res.status(400).json({ error: "title, description required" });
    const result = await run(db, "INSERT INTO courses (title, description, created_by) VALUES (?, ?, ?)", [
      String(title),
      String(description),
      req.auth.sub,
    ]);
    const course = await get(db, "SELECT * FROM courses WHERE id = ?", [result.lastID]);
    res.json({ course });
  }
);

app.post(
  "/courses/:id/lessons",
  requireAuth({ jwtSecret: JWT_SECRET }),
  requireRole(["admin", "instructor"]),
  async (req, res) => {
    const courseId = Number(req.params.id);
    const { title, content_html = "", video_url = "", lesson_order = 0 } = req.body || {};
    if (!title) return res.status(400).json({ error: "title required" });
    const exists = await get(db, "SELECT id FROM courses WHERE id = ?", [courseId]);
    if (!exists) return res.status(404).json({ error: "Course not found" });
    const result = await run(
      db,
      "INSERT INTO lessons (course_id, title, content_html, video_url, lesson_order) VALUES (?, ?, ?, ?, ?)",
      [courseId, String(title), String(content_html), String(video_url), Number(lesson_order) || 0]
    );
    const lesson = await get(db, "SELECT * FROM lessons WHERE id = ?", [result.lastID]);
    res.json({ lesson });
  }
);

// Enrollment + progress
app.post("/courses/:id/enroll", requireAuth({ jwtSecret: JWT_SECRET }), async (req, res) => {
  const courseId = Number(req.params.id);
  const exists = await get(db, "SELECT id FROM courses WHERE id = ?", [courseId]);
  if (!exists) return res.status(404).json({ error: "Course not found" });
  await run(db, "INSERT OR IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)", [req.auth.sub, courseId]);
  res.json({ ok: true });
});

app.post("/lessons/:lessonId/complete", requireAuth({ jwtSecret: JWT_SECRET }), async (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const { completed = true } = req.body || {};
  const lesson = await get(db, "SELECT id FROM lessons WHERE id = ?", [lessonId]);
  if (!lesson) return res.status(404).json({ error: "Lesson not found" });
  const c = completed ? 1 : 0;
  await run(
    db,
    `
    INSERT INTO lesson_progress (user_id, lesson_id, completed, completed_at)
    VALUES (?, ?, ?, CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END)
    ON CONFLICT(user_id, lesson_id)
    DO UPDATE SET
      completed = excluded.completed,
      completed_at = CASE WHEN excluded.completed = 1 THEN datetime('now') ELSE NULL END
  `,
    [req.auth.sub, lessonId, c, c]
  );
  res.json({ ok: true });
});

// Admin: list users
app.get(
  "/admin/users",
  requireAuth({ jwtSecret: JWT_SECRET }),
  requireRole(["admin"]),
  async (_req, res) => {
    const users = await all(db, "SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC");
    res.json({ users });
  }
);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

