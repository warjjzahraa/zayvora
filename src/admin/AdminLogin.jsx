
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, ArrowRight } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./AdminLogin.css";

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL;
const ADMIN_UID = import.meta.env.VITE_ADMIN_UID;

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!ADMIN_EMAIL || !ADMIN_UID) {
      setError("Admin configuration is missing.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: ADMIN_EMAIL,
          password,
        });

      if (loginError) throw loginError;

      if (data.user?.id !== ADMIN_UID) {
        await supabase.auth.signOut();
        throw new Error("You are not authorized to access this panel.");
      }

      setPassword("");
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="login-decoration login-decoration-one" />
      <div className="login-decoration login-decoration-two" />

      <form className="admin-login-card" onSubmit={handleLogin}>
        <div className="login-brand">ZAYVORA<span>.</span></div>

        <p className="login-overline">THE ART OF LEAVING A TRACE</p>

        <div className="login-lock">
          <LockKeyhole size={25} />
        </div>

        <h1>Welcome Back</h1>
        <p className="login-description">
          Enter your administrator password to access your studio.
        </p>

        <label htmlFor="admin-password">ADMIN PASSWORD</label>

        <div className="password-wrapper">
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        {error && <p className="login-error">{error}</p>}

        <button
          type="submit"
          className="admin-login-button"
          disabled={loading}
        >
          {loading ? "VERIFYING..." : "ENTER ADMIN STUDIO"}
          {!loading && <ArrowRight size={18} />}
        </button>

        <p className="login-secure">
          <LockKeyhole size={13} />
          SECURE ADMIN ACCESS
        </p>
      </form>
    </div>
  );
}
