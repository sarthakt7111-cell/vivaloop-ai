"use client";

import React, { useState } from "react";
import { CheckCircle2, Settings as SettingsIcon } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [voiceEnabled, setVoiceEnabled] = useState(user?.preferences?.voice_enabled ?? true);
  const [voiceRate, setVoiceRate] = useState(user?.preferences?.voice_rate ?? 1.0);
  const [emailNotifications, setEmailNotifications] = useState(
    user?.preferences?.email_notifications ?? true
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await api.updateMe({
        name,
        preferences: {
          voice_enabled: voiceEnabled,
          voice_rate: voiceRate,
          email_notifications: emailNotifications,
          theme: "dark",
        },
      });
      await refreshUser();
      setSavedMsg("Settings saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2.5">
            <SettingsIcon className="h-5 w-5 text-violet-400" />
            Settings
          </h1>
          <p className="text-sm text-slate-400 mt-1">Manage your profile, voice examiner preferences, and account.</p>
        </div>

        {savedMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-6 space-y-4">
            <h2 className="text-sm font-medium text-white">Profile</h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Email</label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full px-3.5 py-2 rounded-lg bg-[#07090f] border border-white/5 text-sm text-slate-500"
              />
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-6 space-y-4">
            <h2 className="text-sm font-medium text-white">Voice &amp; Notifications</h2>
            <label className="flex items-center justify-between text-sm text-slate-300">
              <span>Enable AI Spoken Questions (Text-to-Speech)</span>
              <input
                type="checkbox"
                checked={voiceEnabled}
                onChange={(e) => setVoiceEnabled(e.target.checked)}
                className="accent-violet-600 h-4 w-4"
              />
            </label>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Examiner Speech Rate: {voiceRate}x
              </label>
              <input
                type="range"
                min={0.8}
                max={1.4}
                step={0.1}
                value={voiceRate}
                onChange={(e) => setVoiceRate(Number(e.target.value))}
                className="w-full accent-violet-600"
              />
            </div>
            <label className="flex items-center justify-between text-sm text-slate-300">
              <span>Weekly Mastery Digest Emails</span>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="accent-violet-600 h-4 w-4"
              />
            </label>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 text-xs font-medium transition"
            >
              Sign Out
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

