
import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { supabase } from "../lib/supabaseClient";
import {
  UserRound,
  Mail,
  Phone,
  Save,
  LogOut,
} from "lucide-react";
import "./UserDashboard.css";

export default function UserDashboard() {
  const {
    user,
    profile,
    profileLoading,
    profileError,
    signOut,
  } = useAuth();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Use saved profile values
  const fullName = profile?.full_name || user?.user_metadata?.full_name || "";

  async function handleSave(e) {
    e.preventDefault();

    if (!user) return;

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase
      .from("profiles")
      .update({
        full_name: name.trim(),
        phone: phone.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)
      .select()
      .single();

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Your profile has been saved successfully.");

      // Refresh profile in AuthContext through next step
      window.location.reload();
    }

    setSaving(false);
  }

  if (profileLoading) {
    return <div className="user-dashboard-loading">Loading your account...</div>;
  }

  if (profileError) {
    return <div className="user-dashboard-loading">Profile error: {profileError}</div>;
  }

  if (!profile) {
    return <div className="user-dashboard-loading">Your profile is not available.</div>;
  }

  return (
    <main className="user-dashboard">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-eyebrow">ZAYVORA PRIVATE ACCOUNT</span>
          <h1>Welcome back, {fullName || "Customer"}</h1>
          <p>Your personal space, all in one place.</p>
        </div>

        <button className="dashboard-logout" onClick={signOut}>
          <LogOut size={16} />
          LOG OUT
        </button>
      </header>

      <section className="dashboard-profile-card">
        <div className="dashboard-avatar">
          <UserRound size={30} />
        </div>

        <div>
          <span className="dashboard-eyebrow">YOUR PROFILE</span>
          <h2>{fullName || "Your Name"}</h2>
          <p>{user?.email}</p>
        </div>
      </section>

      <section className="dashboard-edit-card">
        <h2>Personal Information</h2>
        <p>Update your personal details below.</p>

        <form onSubmit={handleSave}>
          <label>FULL NAME</label>
          <div className="dashboard-input">
            <UserRound size={17} />
            <input
              value={name || profile.full_name || ""}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              required
            />
          </div>

          <label>EMAIL ADDRESS</label>
          <div className="dashboard-input disabled-input">
            <Mail size={17} />
            <input value={user?.email || ""} disabled />
          </div>

          <label>PHONE NUMBER</label>
          <div className="dashboard-input">
            <Phone size={17} />
            <input
              value={phone || profile.phone || ""}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Your phone number"
            />
          </div>

          <button className="dashboard-save" type="submit" disabled={saving}>
            <Save size={16} />
            {saving ? "SAVING..." : "SAVE CHANGES"}
          </button>

          {message && <p className="dashboard-message">{message}</p>}
        </form>
      </section>
    </main>
  );
}
