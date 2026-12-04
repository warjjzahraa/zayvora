
import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import "./Auth.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const { error } =
        await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: "https://zayvora-lilac.vercel.app/reset-password",
        });

      if (error) throw error;

      setSuccess(
        "If an account exists for this email, password reset instructions will be sent. Check your inbox and spam folder."
      );
    } catch (err) {
      console.error("Forgot password error:", err);

      setError(
        err.message || "Unable to send password reset email."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">

        <Link to="/" className="auth-logo">
          ZAYVORA<span>.</span>
        </Link>

        <span className="eyebrow">ACCOUNT RECOVERY</span>

        <h1>Forgot Password?</h1>

        <p className="auth-description">
          Enter your registered email address.
          We'll send instructions to reset your password.
        </p>

        <form onSubmit={handleSubmit}>

          <label htmlFor="forgot-email">Email Address</label>

          <input
            id="forgot-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
              setSuccess("");
            }}
            autoComplete="email"
            required
          />

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="auth-success" role="status">
              {success}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "SENDING..." : "SEND RESET LINK"}
          </button>

        </form>

        <p className="auth-switch">
          Remember your password?{" "}
          <Link to="/login">Sign In</Link>
        </p>

        <Link to="/" className="auth-back">
          ← Back to ZAYVORA
        </Link>

      </div>
    </div>
  );
}
