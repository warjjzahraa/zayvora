
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { supabase } from "../lib/supabaseClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let active = true;

    // Listen for login, logout and session changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        if (!active) return;

        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setLoading(false);
        setAuthError(null);
      }
    );

    // Get existing session
    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        console.error("Session error:", error.message);
        setAuthError(error.message);
      }

      setSession(data?.session ?? null);
      setUser(data?.session?.user ?? null);
      setLoading(false);
    }

    loadSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Logout function
  async function signOut() {
    setAuthError(null);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
      return { error };
    }

    setUser(null);
    setSession(null);

    return { error: null };
  }

  // Check email verification
  const isEmailVerified = Boolean(
    user?.email_confirmed_at
  );

  const value = {
    user,
    session,
    loading,
    authError,
    isAuthenticated: Boolean(user),
    isEmailVerified,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
