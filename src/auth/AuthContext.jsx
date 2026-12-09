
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
  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const [authError, setAuthError] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // Listen to login and logout
  useEffect(() => {
    let active = true;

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

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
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

  // Load or create the logged-in user's profile
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!user) {
        setProfile(null);
        setProfileLoading(false);
        setProfileError(null);
        return;
      }

      setProfileLoading(true);
      setProfileError(null);
      setProfile(null);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          if (active) setProfile(data);
        } else {
          const newProfile = {
            id: user.id,
            full_name:
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              "",
            email: user.email || "",
          };

          const { data: createdProfile, error: insertError } =
            await supabase
              .from("profiles")
              .insert(newProfile)
              .select()
              .single();

          if (insertError) throw insertError;

          if (active) setProfile(createdProfile);
        }
      } catch (error) {
        console.error("Profile loading error:", error.message);

        if (active) {
          setProfileError(error.message);
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user]);

  // Logout
  async function signOut() {
    setAuthError(null);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
      return { error };
    }

    setUser(null);
    setSession(null);
    setProfile(null);

    return { error: null };
  }

  const isEmailVerified = Boolean(
    user?.email_confirmed_at
  );

  const value = {
    user,
    session,
    profile,
    loading,
    profileLoading,
    authError,
    profileError,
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
