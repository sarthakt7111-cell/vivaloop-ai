"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, History as HistoryIcon, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { api, VivaSession } from "@/lib/api";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<VivaSession[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listSessions()
      .then(setSessions)
      .finally(() => setLoading(false));
  }, []);

  const filtered = sessions.filter(
    (s) =>
      s.subject.toLowerCase().includes(query.toLowerCase()) ||
      s.topic.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2.5">
              <HistoryIcon className="h-5 w-5 text-violet-400" />
              Examination History
            </h1>
            <p className="text-sm text-slate-400 mt-1">Reopen past performance reports or resume in-progress vivas.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by subject or topic..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0b0f18] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-xl border border-white/[0.06] bg-[#0b0f18] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-10 text-center">
            <p className="text-sm text-slate-400">No matching viva sessions found.</p>
            <Link
              href="/create-viva"
              className="inline-block mt-3 px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-medium"
            >
              Start New Viva
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] overflow-hidden divide-y divide-white/[0.06]">
            {filtered.map((s) => (
              <div key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-white">{s.topic}</h3>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-white/[0.05] text-slate-300">
                      {s.difficulty}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 flex items-center gap-3">
                    <span>{s.subject}</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(s.created_at).toLocaleDateString()}
                    </span>
                    <span>{s.duration}m target • {s.mode}</span>
                  </p>
                  {s.report_json?.weakest_concepts?.length ? (
                    <p className="text-xs text-amber-300/90">
                      Focus to improve: {s.report_json.weakest_concepts.join(", ")}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-base font-mono font-semibold text-white">
                      {s.overall_score !== null && s.overall_score !== undefined ? `${s.overall_score}%` : "—"}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">{s.status}</p>
                  </div>
                  <Link
                    href={s.status === "completed" ? `/results/${s.id}` : `/viva/${s.id}`}
                    className="px-3.5 py-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 transition"
                  >
                    {s.status === "completed" ? "Open Report" : "Resume Viva"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

