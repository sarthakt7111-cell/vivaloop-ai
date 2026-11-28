"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  Share2,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { api, VivaSession } from "@/lib/api";

function ResultsPageInner() {
  const params = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<VivaSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!params.sessionId) return;
    api
      .getSession(params.sessionId)
      .then(setSession)
      .catch((e) => setError(e.message || "Failed to load report"))
      .finally(() => setLoading(false));
  }, [params.sessionId]);

  const handleDownloadMarkdown = () => {
    if (!session) return;
    const r = session.report_json;
    const md = [
      `# VivaLoop Examination Report`,
      `**Subject:** ${session.subject}`,
      `**Topic:** ${session.topic}`,
      `**Difficulty:** ${session.difficulty} | **Mode:** ${session.mode}`,
      `**Overall Understanding Score:** ${r?.overall_score ?? session.overall_score ?? 0}/100`,
      ``,
      `## Executive Summary`,
      r?.executive_summary || "",
      ``,
      `## Core Metrics`,
      `- Conceptual Accuracy: ${r?.conceptual_accuracy ?? 0}%`,
      `- Technical Depth: ${r?.technical_depth ?? 0}%`,
      `- Reasoning Ability: ${r?.reasoning_ability ?? 0}%`,
      `- Communication Score: ${r?.communication_score ?? 0}%`,
      ``,
      `## Questions & Examiner Feedback`,
      ...session.questions.map(
        (q) =>
          `### Q${q.sequence_number}: ${q.question}\n- **Concept:** ${q.concept} | **Score:** ${q.score ?? "N/A"}/100\n- **Your Answer:** ${q.answer_transcript || "Not answered"}\n- **Feedback:** ${q.evaluation?.examiner_feedback || ""}\n`
      ),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vivaloop-report-${session.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AppShell>
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Generating performance report...</div>
      ) : error || !session ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
          {error || "Report not found"}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-violet-400 font-medium">
                Viva Performance Report
              </p>
              <h1 className="text-2xl font-semibold text-white mt-1">
                {session.subject} — {session.topic}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {new Date(session.created_at).toLocaleDateString()} • {session.difficulty} • {session.mode} Mode
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-slate-200 transition"
              >
                <Share2 className="h-3.5 w-3.5" />
                {copied ? "Link Copied" : "Share"}
              </button>
              <button
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition"
              >
                <Download className="h-3.5 w-3.5" />
                Download Report
              </button>
            </div>
          </div>

          {/* Score Overview Cards */}
          {session.report_json && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="col-span-2 lg:col-span-1 rounded-xl border border-violet-500/40 bg-violet-600/10 p-5">
                  <p className="text-xs text-violet-300 flex items-center gap-1.5">
                    <Award className="h-4 w-4" /> Overall Score
                  </p>
                  <p className="text-3xl font-semibold text-white mt-2">
                    {session.report_json.overall_score}%
                  </p>
                </div>
                {[
                  { label: "Conceptual Accuracy", val: session.report_json.conceptual_accuracy },
                  { label: "Technical Depth", val: session.report_json.technical_depth },
                  { label: "Reasoning Ability", val: session.report_json.reasoning_ability },
                  { label: "Communication", val: session.report_json.communication_score },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                    <p className="text-xs text-slate-400">{m.label}</p>
                    <p className="text-2xl font-semibold text-white mt-2">{m.val}%</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                  Examiner Executive Summary
                </p>
                <p className="text-sm text-slate-200 leading-relaxed">{session.report_json.executive_summary}</p>
              </div>

              {/* Charts */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                  <h3 className="text-sm font-medium text-white mb-4">Competency Radar</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart
                        data={[
                          { metric: "Conceptual", value: session.report_json.conceptual_accuracy },
                          { metric: "Depth", value: session.report_json.technical_depth },
                          { metric: "Reasoning", value: session.report_json.reasoning_ability },
                          { metric: "Clarity", value: session.report_json.communication_score },
                          { metric: "Overall", value: session.report_json.overall_score },
                        ]}
                      >
                        <PolarGrid stroke="rgba(255,255,255,0.1)" />
                        <PolarAngleAxis dataKey="metric" stroke="#94a3b8" fontSize={12} />
                        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                          name="Score"
                          dataKey="value"
                          stroke="#8b5cf6"
                          fill="#8b5cf6"
                          fillOpacity={0.35}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                  <h3 className="text-sm font-medium text-white mb-4">Question-by-Question Trajectory</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={session.questions
                          .filter((q) => q.score !== null && q.score !== undefined)
                          .map((q) => ({ name: `Q${q.sequence_number}`, score: q.score }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                        <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0d111a",
                            borderColor: "rgba(255,255,255,0.1)",
                            borderRadius: "8px",
                          }}
                        />
                        <Bar dataKey="score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Strengths, Weaknesses & Misconceptions */}
              <div className="grid md:grid-cols-3 gap-5">
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5 space-y-2.5">
                  <h3 className="text-sm font-medium text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" /> Strongest Concepts
                  </h3>
                  {session.report_json.strongest_concepts.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {session.report_json.strongest_concepts.map((c) => (
                        <li key={c}>• {c}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">Keep practicing to solidify mastery.</p>
                  )}
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5 space-y-2.5">
                  <h3 className="text-sm font-medium text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" /> Weakest Concepts
                  </h3>
                  {session.report_json.weakest_concepts.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {session.report_json.weakest_concepts.map((c) => (
                        <li key={c}>• {c}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No major weak spots flagged.</p>
                  )}
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5 space-y-2.5">
                  <h3 className="text-sm font-medium text-rose-300 flex items-center gap-2">
                    <Sparkles className="h-4 w-4" /> Misconceptions &amp; Revision
                  </h3>
                  {session.report_json.misconceptions_detected.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {session.report_json.misconceptions_detected.map((m) => (
                        <li key={m}>• {m}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400">
                      Revise: {session.report_json.suggested_topics_to_revise.join(", ")}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Detailed Q&A Breakdown */}
          <div className="space-y-4">
            <h3 className="text-base font-medium text-white">Questions, Answers &amp; Examiner Feedback</h3>
            {session.questions.map((q) => (
              <div key={q.id} className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-violet-300">
                    Q{q.sequence_number} • {q.concept} ({q.difficulty})
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {q.score !== null && q.score !== undefined ? `${q.score}/100` : "Unanswered"}
                  </span>
                </div>
                <p className="text-sm font-medium text-white">{q.question}</p>
                {q.answer_transcript && (
                  <div className="rounded-lg bg-[#07090f] border border-white/[0.06] p-3.5 text-xs text-slate-300">
                    <span className="text-slate-500 block mb-1">Your Response:</span>
                    {q.answer_transcript}
                  </div>
                )}
                {q.evaluation && (
                  <p className="text-xs text-violet-200/90 leading-relaxed">
                    <span className="font-medium text-violet-300">Examiner Feedback: </span>
                    {q.evaluation.examiner_feedback}
                  </p>
                )}
              </div>
            ))}
          </div>

          {session.report_json?.recommended_next_viva && (
            <div className="rounded-xl border border-violet-500/30 bg-violet-600/10 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-violet-300 font-medium">Recommended Next Viva</p>
                <p className="text-base font-medium text-white mt-0.5">
                  {session.report_json.recommended_next_viva.subject} — {session.report_json.recommended_next_viva.topic}
                </p>
              </div>
              <Link
                href={`/create-viva?subject=${encodeURIComponent(
                  session.report_json.recommended_next_viva.subject
                )}&topic=${encodeURIComponent(
                  session.report_json.recommended_next_viva.topic
                )}&difficulty=${encodeURIComponent(session.report_json.recommended_next_viva.difficulty)}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium"
              >
                Start Next Viva <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090f]" />}>
      <ResultsPageInner />
    </Suspense>
  );
}

