
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import "./Auth.css";

export default function Signup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmationPending, setConfirmationPending] = useState(false);

  // Current website URL: localhost or Vercel
  const redirectUrl = `${window.location.origin}/`;

  async function handleSignup(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    const cleanName = name.trim().replace(/\s+/g, " ");
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      setLoading(false);
      return;
    }

    if (!/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[0-9]/.test(password)) {
      setError(
        "Use at least one uppercase letter, one lowercase letter and one number."
      );
      setLoading(false);
      return;
    }

    try {
      const { data, error: signupError } =
        await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
            },
            emailRedirectTo: "https://zayvora-lilac.vercel.app/",
          },
        });

      if (signupError) throw signupError;

      if (data.session) {
        navigate("/", { replace: true });
        return;
      }

      setConfirmationPending(true);

      setMessage(
        "Your signup request was processed. If this is a new account, check your inbox for the confirmation email."
      );

    } catch (err) {
      console.error("Signup error:", err);

      const errorMessage = err.message?.toLowerCase() || "";

      if (
        errorMessage.includes("rate limit") ||
        errorMessage.includes("too many requests")
      ) {
        setError(
          "Email sending limit reached. Please wait before requesting another email."
        );
      } else if (
        errorMessage.includes("already registered") ||
        errorMessage.includes("already exists")
      ) {
        setError(
          "This email may already be registered. Try signing in or resetting your password."
        );
      } else if (
        errorMessage.includes("password")
      ) {
        setError(err.message);
      } else {
        setError(err.message || "Signup failed. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  }

  // Resend confirmation email
  async function handleResendConfirmation() {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setResendLoading(true);
      setError("");
      setMessage("");

      const { error: resendError } =
        await supabase.auth.resend({
          type: "signup",
          email: cleanEmail,
          options: {
            emailRedirectTo: redirectUrl,
          },
        });

      if (resendError) throw resendError;

      setMessage(
        "If your account is awaiting verification, a new confirmation email will be sent. Check your inbox and spam folder."
      );

    } catch (err) {
      console.error("Resend error:", err);

      if (
        err.message?.toLowerCase().includes("rate limit")
      ) {
        setError(
          "Email rate limit exceeded. Please wait before trying again."
        );
      } else {
        setError(
          err.message || "Unable to resend confirmation email."
        );
      }

    } finally {
      setResendLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">

        <Link to="/" className="auth-logo">
          ZAYVORA<span>.</span>
        </Link>

        <span className="eyebrow">
          WELCOME TO OUR WORLD
        </span>

        <h1>Create Your Account</h1>

        <p className="auth-description">
          Begin your journey to finding your signature scent.
        </p>

        <form onSubmit={handleSignup}>

          <label htmlFor="signup-name">Full Name</label>

          <input
            id="signup-name"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            autoComplete="name"
            maxLength={80}
            required
          />

          <label htmlFor="signup-email">Email Address</label>

          <input
            id="signup-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            autoComplete="email"
            required
          />

          <label htmlFor="signup-password">Password</label>

          <div className="auth-password-wrapper">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
            >
              {showPassword ? "HIDE" : "SHOW"}
            </button>
          </div>

          <p className="auth-description">
            Use at least 8 characters, including uppercase,
            lowercase and a number.
          </p>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="auth-success" role="status">
              {message}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
          </button>

        </form>

        {confirmationPending && (
          <button
            type="button"
            onClick={handleResendConfirmation}
            disabled={resendLoading}
            className="forgot-password"
          >
            {resendLoading
              ? "SENDING..."
              : "RESEND CONFIRMATION EMAIL"}
          </button>
        )}

        <p className="auth-switch">
          Already have an account?{" "}
          <Link to="/login">Sign In</Link>
        </p>

        <Link to="/" className="auth-back">
          ← Back to ZAYVORA
        </Link>

      </div>
    </div>
  );
}
