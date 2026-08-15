import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Save, KeyRound, Trash2 } from "lucide-react";

import PageState from "../components/PageState";
import { useApiView } from "../hooks/useApiView";
import { useAuth } from "../context/AuthContext";
import {
  changeUserPassword,
  deleteUserAccount,
  fetchCurrentUser,
  updateUserProfile,
} from "../services/dataService";

const FIELD_CLASS =
  "rounded-lg border border-zinc-200 bg-white/70 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5";

export default function Settings() {
  const { data, status, error, refetch } = useApiView(fetchCurrentUser);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <SettingsContent user={data} refetch={refetch} />}
    </PageState>
  );
}

function SettingsContent({ user, refetch }) {
  const { updateAuthUser, clearAuth, logout } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const saveProfile = async (payload) => {
    setMessage("");
    setError("");
    try {
      const updated = await updateUserProfile(payload);
      updateAuthUser(updated);
      await refetch();
      setMessage("Profile updated.");
    } catch (err) {
      setError(err.message || "Profile could not be updated.");
    }
  };

  const savePassword = async (payload) => {
    setMessage("");
    setError("");
    try {
      await changeUserPassword(payload);
      setMessage("Password changed. Please sign in again.");
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Password could not be changed.");
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm("Delete your account and all owned data? This cannot be undone.")) return;
    setMessage("");
    setError("");
    try {
      await deleteUserAccount();
      clearAuth();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Account could not be deleted.");
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex items-center gap-3">
          <SettingsIcon className="h-8 w-8 text-emerald-500" />
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Settings</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Manage your profile and account access.</p>
          </div>
        </div>
      </section>

      {message && <p className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-500">{message}</p>}
      {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}

      <ProfileForm user={user} onSubmit={saveProfile} />
      <PasswordForm onSubmit={savePassword} />

      <section className="glass-card border-red-500/20 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Delete Account</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              This removes your account and all user-owned preparation data.
            </p>
          </div>
          <button
            type="button"
            onClick={deleteAccount}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-600"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </section>
    </motion.div>
  );
}

function ProfileForm({ user, onSubmit }) {
  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email || "",
    title: user.title || "",
    avatarUrl: user.avatarUrl || "",
    targetRole: user.targetRole || "",
    targetCompany: user.targetCompany || "",
    joinedDate: user.joinedDate || "",
  });
  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      avatarUrl: form.avatarUrl.trim() || null,
    });
  };

  return (
    <form onSubmit={submit} className="glass-card grid gap-4 p-5">
      <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Profile</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Input name="name" value={form.name} onChange={change} placeholder="Name" required />
        <Input name="email" value={form.email} onChange={change} placeholder="Email" required />
        <Input name="title" value={form.title} onChange={change} placeholder="Title" />
        <Input name="targetRole" value={form.targetRole} onChange={change} placeholder="Target role" />
        <Input name="targetCompany" value={form.targetCompany} onChange={change} placeholder="Target company" />
        <Input name="joinedDate" type="date" value={form.joinedDate} onChange={change} />
        <Input name="avatarUrl" value={form.avatarUrl} onChange={change} placeholder="Avatar URL" />
      </div>
      <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600">
        <Save className="h-4 w-4" />
        Save Profile
      </button>
    </form>
  );
}

function PasswordForm({ onSubmit }) {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="glass-card grid gap-4 p-5">
      <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Password</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Input name="currentPassword" type="password" value={form.currentPassword} onChange={change} placeholder="Current password" required />
        <Input name="newPassword" type="password" value={form.newPassword} onChange={change} placeholder="New password" minLength={8} required />
      </div>
      <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600">
        <KeyRound className="h-4 w-4" />
        Change Password
      </button>
    </form>
  );
}

function Input(props) {
  return <input {...props} className={FIELD_CLASS} />;
}
