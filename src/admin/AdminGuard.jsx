
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

const ADMIN_UID = import.meta.env.VITE_ADMIN_UID;

export default function AdminGuard({ children }) {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      if (!ADMIN_UID) {
        if (active) setStatus("denied");
        return;
      }

      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setStatus("denied");
        return;
      }

      if (data.session.user.id !== ADMIN_UID) {
        await supabase.auth.signOut();
        if (active) setStatus("denied");
        return;
      }

      setStatus("allowed");
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (!session) {
        setStatus("denied");
      } else if (session.user.id !== ADMIN_UID) {
        setStatus("denied");
        supabase.auth.signOut();
      } else {
        setStatus("allowed");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (status === "checking") {
    return (
      <div style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        color: "#182b42"
      }}>
        Checking admin access...
      </div>
    );
  }

  if (status === "denied") {
    return <Navigate to="/admin-login" replace />;
  }

  return children;
}
