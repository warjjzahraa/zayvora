
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import "./Auth.css";

export default function Signup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmationPending, setConfirmationPending] = useState(false);

  const redirectUrl = "https://zayvora-lilac.vercel.app/";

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

    if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError("Use uppercase, lowercase and at least one number.");
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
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
            emailRedirectTo: redirectUrl,
          },
        });

      if (signupError) throw signupError;

      if (data.session) {
        navigate("/", { replace: true });
        return;
      }

      setConfirmationPending(true);
      setMessage("Check your inbox for the confirmation email.");

    } catch (err) {
      console.error("Signup error:", err);

      const errorMessage = err.message?.toLowerCase() || "";

      if (
        errorMessage.includes("rate limit") ||
        errorMessage.includes("too many requests")
      ) {
        setError("Email sending limit reached. Please try again later.");
      } else if (
        errorMessage.includes("already registered") ||
        errorMessage.includes("already exists")
      ) {
        setError("This email may already be registered. Try signing in.");
      } else {
        setError(err.message || "Signup failed. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  }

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

      setMessage("Check your inbox and spam folder for the confirmation email.");

    } catch (err) {
      console.error("Resend error:", err);
      setError(err.message || "Unable to resend confirmation email.");

    } finally {
      setResendLoading(false);
    }
  }

  return (
    <div className="auth-page signup-page">
      <div className="auth-card signup-card">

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

        <form className="auth-form signup-form" onSubmit={handleSignup}>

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
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <label htmlFor="signup-confirm-password">
            Confirm Password
          </label>

          <div className="auth-password-wrapper">
            <input
              id="signup-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setError("");
              }}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <p className="signup-hint">
            Minimum 8 characters: uppercase, lowercase and a number.
          </p>

          {error && (
            <p className="auth-error" role="alert">{error}</p>
          )}

          {message && (
            <p className="auth-success" role="status">{message}</p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
          </button>

        </form>

        {confirmationPending && (
          <button
            type="button"
            onClick={handleResendConfirmation}
            disabled={resendLoading}
            className="resend-confirmation-btn"
          >
            {resendLoading ? "SENDING..." : "RESEND CONFIRMATION EMAIL"}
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
