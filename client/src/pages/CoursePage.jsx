import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../state/auth.jsx";
import { Button, Card } from "../components/ui.jsx";

export function CoursePage() {
  const { id } = useParams();
  const courseId = Number(id);
  const auth = useAuth();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [progress, setProgress] = useState([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const progressMap = useMemo(() => {
    const m = new Map();
    for (const p of progress) m.set(p.lesson_id, Number(p.completed) === 1);
    return m;
  }, [progress]);

  const completedCount = useMemo(() => lessons.filter((l) => progressMap.get(l.id)).length, [lessons, progressMap]);

  const reload = () => {
    setLoading(true);
    setError("");
    api
      .getCourse({ id: courseId, token: auth.token })
      .then((data) => {
        setCourse(data.course);
        setLessons(data.lessons || []);
        setProgress(data.progress || []);
        setIsEnrolled(Number(data.is_enrolled) === 1);
      })
      .catch((e) => setError(e.message || "Failed to load course"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!Number.isFinite(courseId)) return;
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, auth.token]);

  async function onEnroll() {
    setBusy(true);
    try {
      await api.enroll({ token: auth.token, courseId });
      reload();
    } catch (e) {
      setError(e.message || "Failed to enroll");
    } finally {
      setBusy(false);
    }
  }

  async function toggleLesson(lessonId) {
    setBusy(true);
    setError("");
    try {
      const current = Boolean(progressMap.get(lessonId));
      await api.setLessonComplete({ token: auth.token, lessonId, completed: !current });
      reload();
    } catch (e) {
      setError(e.message || "Failed to update progress");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="text-sm text-slate-400">Loading…</div>;
  if (error) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</div>
        <Link to="/" className="text-sm text-slate-300 underline">
          Back to courses
        </Link>
      </div>
    );
  }
  if (!course) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{course.title}</h1>
          <div className="mt-1 text-sm text-slate-300">{course.description}</div>
          <div className="mt-2 text-xs text-slate-500">Created by {course.creator_name}</div>
        </div>
        <div className="shrink-0">
          {!auth.isAuthed ? (
            <Link to="/login" className="text-sm font-medium text-indigo-300 underline">
              Login to enroll
            </Link>
          ) : isEnrolled ? (
            <div className="text-right">
              <div className="inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-200">
                Enrolled
              </div>
              <div className="mt-2 text-xs text-slate-400">
                Progress: {completedCount}/{lessons.length}
              </div>
            </div>
          ) : (
            <Button disabled={busy} onClick={onEnroll}>
              Enroll
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {lessons.map((l) => {
          const done = Boolean(progressMap.get(l.id));
          return (
            <Card key={l.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold">
                    {l.lesson_order ? <span className="text-slate-500">{l.lesson_order}. </span> : null}
                    {l.title}
                  </div>
                  {l.video_url ? (
                    <div className="mt-2">
                      <a className="text-sm text-indigo-300 underline" href={l.video_url} target="_blank" rel="noreferrer">
                        Open video
                      </a>
                    </div>
                  ) : null}
                </div>
                {auth.isAuthed ? (
                  <Button
                    variant={done ? "secondary" : "primary"}
                    disabled={busy || !isEnrolled}
                    onClick={() => toggleLesson(l.id)}
                    title={!isEnrolled ? "Enroll first to track progress" : ""}
                  >
                    {done ? "Completed" : "Mark complete"}
                  </Button>
                ) : null}
              </div>

              {l.content_html ? (
                <div className="prose prose-invert mt-4 max-w-none text-slate-200" dangerouslySetInnerHTML={{ __html: l.content_html }} />
              ) : (
                <div className="mt-4 text-sm text-slate-400">No content yet.</div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

