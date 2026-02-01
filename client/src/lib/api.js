const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export class ApiError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiFetch(path, { token, method = "GET", body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(data?.error || "Request failed", { status: res.status, body: data });
  }
  return data;
}

export const api = {
  register: (payload) => apiFetch("/auth/register", { method: "POST", body: payload }),
  login: (payload) => apiFetch("/auth/login", { method: "POST", body: payload }),
  listCourses: ({ token } = {}) => apiFetch("/courses", { token }),
  getCourse: ({ id, token } = {}) => apiFetch(`/courses/${id}`, { token }),
  createCourse: ({ token, title, description }) =>
    apiFetch("/courses", { token, method: "POST", body: { title, description } }),
  createLesson: ({ token, courseId, title, content_html, video_url, lesson_order }) =>
    apiFetch(`/courses/${courseId}/lessons`, {
      token,
      method: "POST",
      body: { title, content_html, video_url, lesson_order },
    }),
  enroll: ({ token, courseId }) => apiFetch(`/courses/${courseId}/enroll`, { token, method: "POST" }),
  setLessonComplete: ({ token, lessonId, completed }) =>
    apiFetch(`/lessons/${lessonId}/complete`, { token, method: "POST", body: { completed } }),
  adminListUsers: ({ token }) => apiFetch("/admin/users", { token }),
};

