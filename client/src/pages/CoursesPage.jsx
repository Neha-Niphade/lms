import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../state/auth.jsx";
import { Card } from "../components/ui.jsx";

export function CoursesPage() {
  const auth = useAuth();
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    api
      .listCourses({ token: auth.token })
      .then((data) => {
        if (!alive) return;
        setCourses(data.courses || []);
      })
      .catch((e) => {
        if (!alive) return;
        setError(e.message || "Failed to load courses");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [auth.token]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
        <p className="mt-1 text-sm text-slate-400">Browse available courses and enroll to track your progress.</p>
      </div>

      {loading ? <div className="text-sm text-slate-400">Loading…</div> : null}
      {error ? (
        <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} to={`/courses/${c.id}`} className="block">
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold">{c.title}</div>
                  <div className="mt-1 text-sm text-slate-300">{c.description}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xs text-slate-400">{c.lesson_count} lessons</div>
                  {Number(c.is_enrolled) === 1 ? (
                    <div className="mt-2 inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-200">
                      Enrolled
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-500">Created by {c.creator_name}</div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

