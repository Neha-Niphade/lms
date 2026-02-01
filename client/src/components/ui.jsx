export function Card({ children }) {
  return <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">{children}</div>;
}

export function Input({ label, ...props }) {
  return (
    <label className="block">
      {label ? <div className="mb-1 text-xs font-medium text-slate-300">{label}</div> : null}
      <input
        {...props}
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </label>
  );
}

export function Textarea({ label, ...props }) {
  return (
    <label className="block">
      {label ? <div className="mb-1 text-xs font-medium text-slate-300">{label}</div> : null}
      <textarea
        {...props}
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </label>
  );
}

export function Button({ variant = "primary", ...props }) {
  const base = "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold transition";
  const styles =
    variant === "secondary"
      ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
      : variant === "danger"
        ? "bg-rose-600 text-white hover:bg-rose-500"
        : "bg-indigo-600 text-white hover:bg-indigo-500";
  return <button {...props} className={`${base} ${styles} ${props.className || ""}`} />;
}

