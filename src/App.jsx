import { useEffect, useState } from "react";
import AuthModal from "./components/AuthModal";
import { api } from "./lib/api";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("preppilot_token"));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("preppilot_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [authMode, setAuthMode] = useState(null);

  useEffect(() => {
    if (!token) return;

    api.me(token).catch(() => {
      localStorage.removeItem("preppilot_token");
      localStorage.removeItem("preppilot_user");
      setToken(null);
      setUser(null);
    });
  }, [token]);

  async function handleAuth(mode, credentials) {
    const payload = mode === "signup" ? await api.signup(credentials) : await api.login(credentials);
    localStorage.setItem("preppilot_token", payload.data.token);
    localStorage.setItem("preppilot_user", JSON.stringify(payload.data.user));
    setToken(payload.data.token);
    setUser(payload.data.user);
    setAuthMode(null);
  }

  function handleLogout() {
    localStorage.removeItem("preppilot_token");
    localStorage.removeItem("preppilot_user");
    setToken(null);
    setUser(null);
  }

  if (token) {
    return <Dashboard token={token} user={user} onLogout={handleLogout} />;
  }

  return (
    <>
      <Landing onAuthOpen={setAuthMode} />
      {authMode && <AuthModal mode={authMode} onClose={() => setAuthMode(null)} onSubmit={handleAuth} />}
    </>
  );
}
