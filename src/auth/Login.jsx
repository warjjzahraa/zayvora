
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const destination = location.state?.from || "/";

  const redirectState = useMemo(() => ({
    ...(location.state?.product
      ? { product: location.state.product }
      : {}),
    ...(location.state?.cartItems
      ? { cartItems: location.state.cartItems }
      : {}),
  }), [location.state]);

  // Redirect already logged-in users
  useEffect(() => {
    if (user && !authLoading) {
      navigate(destination, {
        replace: true,
        state: redirectState,
      });
    }
  }, [user, authLoading, navigate, destination, redirectState]);

  // Login
  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (loginError) throw loginError;

      if (!data.user) {
        throw new Error("Unable to verify your account.");
      }

      if (!data.user.email_confirmed_at) {
        await supabase.auth.signOut();
        throw new Error(
          "Please confirm your email before signing in."
        );
      }

      navigate(destination, {
        replace: true,
        state: redirectState,
      });

    } catch (err) {
      console.error("Login error:", err);

      const message = err.message?.toLowerCase() || "";

      if (message.includes("invalid login credentials")) {
        setError("Incorrect email or password. Please try again.");
      } else if (
        message.includes("email not confirmed") ||
        message.includes("confirm your email")
      ) {
        setError("Please verify your email before logging in.");
      } else {
        setError(err.message || "Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Forgot password
  const handleForgotPassword = async () => {
    setError("");
    setSuccess("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address first.");
      return;
    }

    try {
      setResetLoading(true);

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });

      if (resetError) throw resetError;

      setSuccess(
        "If an account exists for this email, password reset instructions will be sent. Please check your inbox and spam folder."
      );

    } catch (err) {
      console.error("Password reset error:", err);
      setError(
        err.message || "Unable to send password reset email."
      );
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="zayvora-auth">

      <header className="auth-navbar">
        <Link to="/" className="auth-logo">
          ZAYVORA<span>.</span>
        </Link>

        <Link to="/" className="auth-back-link">
          BACK TO STORE
        </Link>
      </header>

      <main className="auth-main">
        <section className="auth-card">

          <div className="auth-heading">
            <span className="auth-eyebrow">
              THE ART OF LEAVING A TRACE
            </span>

            <div className="auth-divider">
              <span />
              <span className="auth-divider-icon">Z</span>
              <span />
            </div>

            <h1>
              Welcome <em>back.</em>
            </h1>

            <p>
              Your signature scent is waiting.
              Sign in to continue your ZAYVORA experience.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleLogin}>

            <div className="auth-field">
              <label htmlFor="login-email">
                EMAIL ADDRESS
              </label>

              <input
                id="login-email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-field">

              <div className="auth-label-row">
                <label htmlFor="login-password">
                  PASSWORD
                </label>

                <button
                  type="button"
                  className="forgot-password"
                  onClick={handleForgotPassword}
                  disabled={resetLoading}
                >
                  {resetLoading
                    ? "SENDING..."
                    : "FORGOT PASSWORD?"}
                </button>
              </div>

              <div className="auth-password-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                    setSuccess("");
                  }}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword((prev) => !prev)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {error && (
              <div
                className="auth-message auth-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                className="auth-message auth-success"
                role="status"
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading || authLoading}
            >
              {loading ? "SIGNING YOU IN..." : "SIGN IN"}
              {!loading && (
                <span className="auth-arrow">→</span>
              )}
            </button>

          </form>

          <div className="auth-signup">
            <span>NEW TO ZAYVORA?</span>
            <Link to="/signup">CREATE AN ACCOUNT</Link>
          </div>

          <div className="auth-bottom">
            <span />
            <p>SCENT IS A FORM OF MEMORY</p>
            <span />
          </div>

        </section>
      </main>

      <footer className="auth-footer">
        <span>© 2026 ZAYVORA. ALL RIGHTS RESERVED.</span>
        <span>CRAFTED FOR YOUR PRESENCE.</span>
      </footer>

    </div>
  );
}
