import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth.jsx";

function NavItem({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `text-sm font-medium ${isActive ? "text-white" : "text-slate-300 hover:text-white"}`
      }
    >
      {children}
    </NavLink>
  );
}

export function Layout({ children }) {
  const auth = useAuth();
  const nav = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            LLMS
          </Link>
          <nav className="flex items-center gap-4">
            <NavItem to="/">Courses</NavItem>
            {auth.user?.role === "admin" || auth.user?.role === "instructor" ? <NavItem to="/admin">Admin</NavItem> : null}
            {!auth.isAuthed ? (
              <>
                <NavItem to="/login">Login</NavItem>
                <NavItem to="/register">Register</NavItem>
              </>
            ) : (
              <button
                className="rounded-md bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-100 hover:bg-slate-700"
                onClick={() => {
                  auth.logout();
                  nav("/");
                }}
              >
                Logout
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {auth.isAuthed ? (
          <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="text-sm text-slate-200">
              Signed in as <span className="font-semibold">{auth.user?.name}</span>{" "}
              <span className="text-slate-400">({auth.user?.role})</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">Tip: default admin is `admin@llms.local` / `admin123`</div>
          </div>
        ) : (
          <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="text-sm text-slate-200">Login to enroll and track progress.</div>
            <div className="mt-1 text-xs text-slate-400">Tip: default admin is `admin@llms.local` / `admin123`</div>
          </div>
        )}

        {children}
      </main>
    </div>
  );
}

