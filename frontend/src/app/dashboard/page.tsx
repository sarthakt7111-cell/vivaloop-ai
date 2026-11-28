"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Clock,
  PlusCircle,
  Sparkles,
  Target,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import { api, DashboardSummary } from "@/lib/api";

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getDashboardSummary()
      .then(setSummary)
      .catch((e) => setError(e.message || "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              Welcome back, {user?.name?.split(" ")[0] || "Learner"}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Track your conceptual mastery, review past examinations, and launch your next adaptive viva.
            </p>
          </div>
          <Link
            href="/create-viva"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition shadow-lg shadow-violet-950/40 shrink-0"
          >
            <PlusCircle className="h-4 w-4" />
            Start New Viva
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl border border-white/[0.06] bg-[#0b0f18] animate-pulse" />
            ))}
          </div>
        ) : summary ? (
          <>
            {/* KPI Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                  <span>Total Viva Sessions</span>
                  <BookOpen className="h-4 w-4 text-violet-400" />
                </div>
                <p className="text-2xl font-semibold text-white">{summary.total_sessions}</p>
                <p className="text-xs text-slate-500 mt-1">{summary.completed_sessions} completed</p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                  <span>Avg. Understanding Score</span>
                  <Award className="h-4 w-4 text-blue-400" />
                </div>
                <p className="text-2xl font-semibold text-white">
                  {summary.average_score !== null ? `${summary.average_score}%` : "—"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {summary.average_score !== null ? "Across completed vivas" : "Complete a viva to score"}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                  <span>Concepts Mastered</span>
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="text-2xl font-semibold text-white">{summary.concepts_mastered}</p>
                <p className="text-xs text-slate-500 mt-1">Verified across multiple attempts</p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                  <span>Needs Improvement</span>
                  <Target className="h-4 w-4 text-amber-400" />
                </div>
                <p className="text-2xl font-semibold text-white">{summary.concepts_needing_improvement}</p>
                <p className="text-xs text-slate-500 mt-1">Developing or weak concepts</p>
              </div>
            </div>

            {/* Recommended Next Viva */}
            <div className="rounded-xl border border-violet-500/30 bg-gradient-to-r from-violet-600/[0.10] to-blue-600/[0.06] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-violet-300">
                  Recommended Next Viva
                </p>
                <h2 className="text-lg font-medium text-white mt-1">
                  {summary.recommended_next_viva.subject} — {summary.recommended_next_viva.topic}
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Difficulty: <span className="font-medium text-white">{summary.recommended_next_viva.difficulty}</span>
                  {summary.recommended_next_viva.reason ? ` • ${summary.recommended_next_viva.reason}` : ""}
                </p>
              </div>
              <Link
                href={`/create-viva?subject=${encodeURIComponent(summary.recommended_next_viva.subject)}&topic=${encodeURIComponent(
                  summary.recommended_next_viva.topic
                )}&difficulty=${encodeURIComponent(summary.recommended_next_viva.difficulty)}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-sm font-medium transition shrink-0"
              >
                Launch Recommended
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Charts Grid */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-white flex items-center gap-2">
                    <Clock className="h-4 w-4 text-violet-400" />
                    Weekly Learning Activity (Minutes)
                  </h3>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.weekly_activity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                      <YAxis stroke="#64748b" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0d111a",
                          borderColor: "rgba(255,255,255,0.1)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="minutes" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-white flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-blue-400" />
                    Subject-Wise Performance
                  </h3>
                </div>
                {summary.subject_performance.length === 0 ? (
                  <div className="h-56 flex flex-col items-center justify-center text-center text-slate-500 text-sm">
                    <p>No completed subjects yet.</p>
                    <Link href="/create-viva" className="text-violet-400 hover:underline mt-1 text-xs">
                      Complete your first viva to unlock subject analytics
                    </Link>
                  </div>
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary.subject_performance} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={12} />
                        <YAxis dataKey="subject" type="category" width={130} stroke="#94a3b8" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0d111a",
                            borderColor: "rgba(255,255,255,0.1)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Bar dataKey="average_score" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Examinations */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] overflow-hidden">
              <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
                <h3 className="text-sm font-medium text-white">Recent Examinations</h3>
                <Link href="/history" className="text-xs text-violet-400 hover:text-violet-300">
                  View all history
                </Link>
              </div>
              {summary.recent_sessions.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm text-slate-400">You haven&apos;t taken any viva examinations yet.</p>
                  <Link
                    href="/create-viva"
                    className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-medium"
                  >
                    Start Your First Viva
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {summary.recent_sessions.map((s) => (
                    <div key={s.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-white">{s.topic}</p>
                        <p className="text-xs text-slate-400">
                          {s.subject} • {s.difficulty} • {s.mode} Mode
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-mono text-slate-200">
                          {s.overall_score !== null ? `${s.overall_score}/100` : "In Progress"}
                        </span>
                        <Link
                          href={s.status === "completed" ? `/results/${s.id}` : `/viva/${s.id}`}
                          className="px-3 py-1.5 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-xs text-slate-200 transition"
                        >
                          {s.status === "completed" ? "View Report" : "Resume"}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}

