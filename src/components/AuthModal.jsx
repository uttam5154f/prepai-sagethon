import { useState } from "react";
import { Loader2, X } from "lucide-react";

export default function AuthModal({ mode = "signup", onClose, onSubmit }) {
  const [activeMode, setActiveMode] = useState(mode);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isSignup = activeMode === "signup";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await onSubmit(activeMode, form);
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-gray-950/45 backdrop-blur-sm flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 p-6">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold tracking-widest uppercase text-violet-600">
              {isSignup ? "Create Account" : "Welcome Back"}
            </p>
            <h2 className="text-2xl font-extrabold text-gray-900 mt-1">
              {isSignup ? "Start interview prep" : "Log in to PrepPilot"}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-700">
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-gray-100 rounded-xl p-1 mb-5">
          {["signup", "login"].map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setActiveMode(item)}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                activeMode === item ? "bg-white text-violet-700 shadow-sm" : "text-gray-500"
              }`}
            >
              {item === "signup" ? "Sign up" : "Log in"}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {isSignup && (
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Name</span>
              <input
                className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                required
              />
            </label>
          )}
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Email</span>
            <input
              className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              required
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Password</span>
            <input
              className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
              type="password"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              required
              minLength={6}
            />
          </label>
        </div>

        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary mt-6 w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {loading ? <Loader2 size={16} className="mx-auto animate-spin" /> : isSignup ? "Create account" : "Log in"}
        </button>
      </form>
    </div>
  );
}
