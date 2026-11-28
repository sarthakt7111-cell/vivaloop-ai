"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookMarked,
  CheckCircle2,
  FileText,
  FileUp,
  Mic,
  PenTool,
  Sliders,
  Sparkles,
  Type,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { api, StudyMaterial } from "@/lib/api";

const PREDEFINED_SUBJECTS = [
  { subject: "REST APIs & Backend Architecture", topic: "HTTP Semantics, Idempotency & Caching" },
  { subject: "Data Structures & Algorithms", topic: "Hash Tables, Trees & Dynamic Programming" },
  { subject: "Machine Learning & Neural Networks", topic: "Bias-Variance, Attention & RAG" },
  { subject: "Operating Systems & Concurrency", topic: "Processes, Deadlocks & Virtual Memory" },
  { subject: "Database Internals & SQL", topic: "ACID, B+Tree Indexing & MVCC" },
];

function CreateVivaInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [sourceTab, setSourceTab] = useState<"predefined" | "manual" | "upload" | "notes">("predefined");
  const [subject, setSubject] = useState(
    searchParams.get("subject") || PREDEFINED_SUBJECTS[0].subject
  );
  const [topic, setTopic] = useState(searchParams.get("topic") || PREDEFINED_SUBJECTS[0].topic);
  const [difficulty, setDifficulty] = useState(searchParams.get("difficulty") || "Intermediate");
  const [duration, setDuration] = useState(15);
  const [questionStyle, setQuestionStyle] = useState("Conceptual");
  const [mode, setMode] = useState<"Text" | "Voice">("Text");
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [adaptiveDifficulty, setAdaptiveDifficulty] = useState(true);
  const [notesText, setNotesText] = useState("");
  const [uploadedMaterial, setUploadedMaterial] = useState<StudyMaterial | null>(null);
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const mat = await api.uploadMaterial(file);
      setUploadedMaterial(mat);
      if (!topic || topic === PREDEFINED_SUBJECTS[0].topic) {
        setTopic(mat.title.replace(/\.[^/.]+$/, ""));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process document");
    } finally {
      setUploading(false);
    }
  };

  const handleStartViva = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!subject.trim() || !topic.trim()) {
      setError("Please specify both a subject and a topic.");
      return;
    }
    if (sourceTab === "notes" && notesText.trim().length < 30) {
      setError("Please paste at least 30 characters of study notes.");
      return;
    }
    setCreating(true);
    try {
      const session = await api.createSession({
        subject: subject.trim(),
        topic: topic.trim(),
        difficulty,
        duration,
        question_style: questionStyle,
        mode,
        total_questions: totalQuestions,
        adaptive_difficulty: adaptiveDifficulty,
        material_id: sourceTab === "upload" ? uploadedMaterial?.id : undefined,
        notes_text: sourceTab === "notes" ? notesText.trim() : undefined,
      });
      router.push(`/viva/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create viva session");
      setCreating(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Configure Your Viva Examination</h1>
          <p className="text-sm text-slate-400 mt-1">
            Ground the AI examiner in your uploaded PDFs, notes, or a core domain topic.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleStartViva} className="space-y-6">
          {/* Source Selection */}
          <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-6 space-y-5">
            <h2 className="text-sm font-medium text-white flex items-center gap-2">
              <BookMarked className="h-4 w-4 text-violet-400" />
              1. Knowledge Source
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: "predefined", label: "Predefined", icon: Sparkles },
                { id: "manual", label: "Custom Topic", icon: PenTool },
                { id: "upload", label: "Upload PDF/DOCX", icon: FileUp },
                { id: "notes", label: "Paste Notes", icon: FileText },
              ].map((t) => {
                const Icon = t.icon;
                const active = sourceTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSourceTab(t.id as typeof sourceTab)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-medium border transition ${
                      active
                        ? "bg-violet-600/20 border-violet-500/50 text-violet-200"
                        : "bg-[#07090f] border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {sourceTab === "predefined" && (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {PREDEFINED_SUBJECTS.map((item) => {
                  const selected = subject === item.subject;
                  return (
                    <button
                      key={item.subject}
                      type="button"
                      onClick={() => {
                        setSubject(item.subject);
                        setTopic(item.topic);
                      }}
                      className={`text-left p-3.5 rounded-lg border transition ${
                        selected
                          ? "border-violet-500/50 bg-violet-600/10"
                          : "border-white/[0.07] bg-[#07090f] hover:border-white/20"
                      }`}
                    >
                      <p className="text-sm font-medium text-white">{item.subject}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{item.topic}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {sourceTab === "upload" && (
              <div className="space-y-3">
                <label className="block border border-dashed border-white/20 hover:border-violet-500/50 rounded-xl p-6 text-center cursor-pointer bg-[#07090f] transition">
                  <FileUp className="h-6 w-6 text-violet-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-200 font-medium">
                    {uploading ? "Extracting concepts & building RAG chunks..." : "Click to upload PDF, DOCX, or TXT (max 15MB)"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Questions will be grounded directly in your file.</p>
                  <input type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFileChange} className="hidden" />
                </label>

                {uploadedMaterial && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 space-y-1.5">
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      {uploadedMaterial.title} ({uploadedMaterial.chunk_count} RAG chunks indexed)
                    </div>
                    <p className="text-emerald-200/80">
                      Extracted concepts: {uploadedMaterial.concepts.slice(0, 6).join(", ")}
                    </p>
                  </div>
                )}
              </div>
            )}

            {sourceTab === "notes" && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Paste Lecture Notes or Study Material
                </label>
                <textarea
                  rows={5}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  placeholder="Paste definitions, architecture notes, or theorem proofs here..."
                  className="w-full rounded-lg bg-[#07090f] border border-white/10 p-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Distributed Systems"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Focus Topic</label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Consensus & Raft"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          </div>

          {/* Examination Parameters */}
          <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-6 space-y-5">
            <h2 className="text-sm font-medium text-white flex items-center gap-2">
              <Sliders className="h-4 w-4 text-blue-400" />
              2. Examination Parameters
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                >
                  {["Beginner", "Intermediate", "Advanced", "Expert"].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Duration</label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                >
                  {[5, 10, 15, 30].map((m) => (
                    <option key={m} value={m}>{m} minutes</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Question Style</label>
                <select
                  value={questionStyle}
                  onChange={(e) => setQuestionStyle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                >
                  {["Conceptual", "Practical", "Analytical", "Interview-style"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Questions</label>
                <select
                  value={totalQuestions}
                  onChange={(e) => setTotalQuestions(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                >
                  {[3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>{n} questions</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mode + Adaptive Difficulty */}
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">Examination Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "Text", label: "Text Mode", icon: Type },
                    { id: "Voice", label: "Voice Mode", icon: Mic },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id as "Text" | "Voice")}
                        className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-xs font-medium transition ${
                          active
                            ? "border-violet-500/50 bg-violet-600/20 text-violet-200"
                            : "border-white/10 bg-[#07090f] text-slate-400 hover:text-white"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#07090f] px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-white">Adaptive Difficulty</p>
                  <p className="text-xs text-slate-400">
                    Dynamically escalates or steps down based on your reasoning.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={adaptiveDifficulty}
                  onClick={() => setAdaptiveDifficulty(!adaptiveDifficulty)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition ${
                    adaptiveDifficulty ? "bg-violet-600" : "bg-slate-700"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition mt-0.5 ${
                      adaptiveDifficulty ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating || uploading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition shadow-lg shadow-violet-950/50 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {creating ? "Initializing AI Examiner..." : "Enter AI Viva Room"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

export default function CreateVivaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090f]" />}>
      <CreateVivaInner />
    </Suspense>
  );
}

