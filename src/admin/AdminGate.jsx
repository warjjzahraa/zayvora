
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import AdminPanel from "./AdminPanel";
import "./AdminGate.css";

export default function AdminGate() {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function verifyAdmin(user) {
    if (!user) {
      setIsAdmin(false);
      setChecking(false);
      return;
    }

    const { data, error } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      await supabase.auth.signOut();
      setIsAdmin(false);
      setErrorMessage("Access denied. This account is not an admin.");
    } else {
      setIsAdmin(true);
      setErrorMessage("");
    }

    setChecking(false);
  }

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setIsAdmin(false);
        setChecking(false);
        return;
      }

      await verifyAdmin(data.session.user);
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    await verifyAdmin(data.user);
    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setEmail("");
    setPassword("");
    setErrorMessage("");
  }

  if (checking) {
    return (
      <div className="admin-loading">
        <h2>ZAYVORA<span>.</span></h2>
        <p>Verifying secure access...</p>
      </div>
    );
  }

  if (isAdmin) {
    return <AdminPanel onLogout={handleLogout} />;
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <p className="admin-login-eyebrow">THE ART OF LEAVING A TRACE</p>

        <h1>ZAYVORA<span>.</span></h1>

        <p className="admin-login-subtitle">ADMIN STUDIO</p>

        <form onSubmit={handleLogin}>
          <label htmlFor="admin-email">Email Address</label>
          <input
            id="admin-email"
            type="email"
            placeholder="Enter admin email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {errorMessage && (
            <p className="admin-login-error">{errorMessage}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "VERIFYING..." : "ENTER ADMIN STUDIO"}
          </button>
        </form>

        <a href="/">← Back to Website</a>
      </div>
    </div>
  );
}
