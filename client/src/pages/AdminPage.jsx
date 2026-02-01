import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../state/auth.jsx";
import { Button, Card, Input, Textarea } from "../components/ui.jsx";

export function AdminPage() {
  const auth = useAuth();
  const isAllowed = auth.user?.role === "admin" || auth.user?.role === "instructor";
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [createdCourseId, setCreatedCourseId] = useState(null);

  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonOrder, setLessonOrder] = useState(1);
  const [contentHtml, setContentHtml] = useState("<p>Lesson content</p>");
  const [videoUrl, setVideoUrl] = useState("");

  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!auth.token || auth.user?.role !== "admin") return;
    api
      .adminListUsers({ token: auth.token })
      .then((d) => setUsers(d.users || []))
      .catch(() => {});
  }, [auth.token, auth.user?.role]);

  if (!auth.isAuthed) return <Navigate to="/login" replace />;
  if (!isAllowed) return <Navigate to="/" replace />;

  async function createCourse(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api.createCourse({ token: auth.token, title, description });
      setCreatedCourseId(data.course.id);
      setTitle("");
      setDescription("");
    } catch (e2) {
      setError(e2.message || "Failed to create course");
    } finally {
      setBusy(false);
    }
  }

  async function createLesson(e) {
    e.preventDefault();
    if (!createdCourseId) return;
    setBusy(true);
    setError("");
    try {
      await api.createLesson({
        token: auth.token,
        courseId: createdCourseId,
        title: lessonTitle,
        content_html: contentHtml,
        video_url: videoUrl,
        lesson_order: Number(lessonOrder) || 0,
      });
      setLessonTitle("");
      setLessonOrder((n) => Number(n) + 1);
      setVideoUrl("");
    } catch (e2) {
      setError(e2.message || "Failed to create lesson");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
        <p className="mt-1 text-sm text-slate-400">Create courses and lessons.</p>
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="text-sm font-semibold">Create course</div>
          <form onSubmit={createCourse} className="mt-3 space-y-3">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea label="Description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            <Button disabled={busy} className="w-full">
              {busy ? "Creating…" : "Create course"}
            </Button>
          </form>
          {createdCourseId ? (
            <div className="mt-3 text-xs text-slate-400">
              Last created course id: <span className="font-semibold text-slate-200">{createdCourseId}</span>
            </div>
          ) : null}
        </Card>

        <Card>
          <div className="text-sm font-semibold">Add lesson to last created course</div>
          <div className="mt-1 text-xs text-slate-500">Create a course first, then add lessons here.</div>
          <form onSubmit={createLesson} className="mt-3 space-y-3">
            <Input
              label="Course ID"
              value={createdCourseId || ""}
              onChange={(e) => setCreatedCourseId(Number(e.target.value) || null)}
              placeholder="e.g. 1"
            />
            <Input label="Lesson title" value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} />
            <Input
              label="Lesson order"
              type="number"
              value={lessonOrder}
              onChange={(e) => setLessonOrder(e.target.value)}
            />
            <Input label="Video URL (optional)" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
            <Textarea
              label="Content HTML"
              rows={6}
              value={contentHtml}
              onChange={(e) => setContentHtml(e.target.value)}
            />
            <Button disabled={busy || !createdCourseId} className="w-full">
              {busy ? "Saving…" : "Create lesson"}
            </Button>
          </form>
        </Card>
      </div>

      {auth.user?.role === "admin" ? (
        <Card>
          <div className="text-sm font-semibold">Users</div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Created</th>
                </tr>
              </thead>
              <tbody className="text-slate-200">
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-slate-800">
                    <td className="py-2 pr-3">{u.name}</td>
                    <td className="py-2 pr-3">{u.email}</td>
                    <td className="py-2 pr-3">{u.role}</td>
                    <td className="py-2 pr-3 text-xs text-slate-400">{u.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

