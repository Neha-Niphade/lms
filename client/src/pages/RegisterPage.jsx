import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../state/auth.jsx";
import { Button, Card, Input } from "../components/ui.jsx";

export function RegisterPage() {
  const auth = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api.register({ name, email, password });
      auth.login(data);
      nav("/");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold tracking-tight">Register</h1>
      <p className="mt-1 text-sm text-slate-400">Create a student account.</p>

      <div className="mt-6">
        <Card>
          <form onSubmit={onSubmit} className="space-y-3">
            {error ? (
              <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</div>
            ) : null}
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
            <Button disabled={busy} className="w-full">
              {busy ? "Creating…" : "Create account"}
            </Button>
          </form>
          <div className="mt-4 text-sm text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="text-indigo-300 underline">
              Login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

