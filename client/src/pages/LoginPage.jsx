import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../state/auth.jsx";
import { Button, Card, Input } from "../components/ui.jsx";

export function LoginPage() {
  const auth = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@llms.local");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api.login({ email, password });
      auth.login(data);
      nav("/");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold tracking-tight">Login</h1>
      <p className="mt-1 text-sm text-slate-400">Use your account to enroll and track lesson progress.</p>

      <div className="mt-6">
        <Card>
          <form onSubmit={onSubmit} className="space-y-3">
            {error ? (
              <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</div>
            ) : null}
            <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <Button disabled={busy} className="w-full">
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <div className="mt-4 text-sm text-slate-400">
            No account?{" "}
            <Link to="/register" className="text-indigo-300 underline">
              Register
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

