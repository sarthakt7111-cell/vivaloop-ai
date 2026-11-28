"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Flag,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api, VivaSession } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useVoiceViva } from "@/hooks/useVoiceViva";

function VivaRoomInner() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [session, setSession] = useState<VivaSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [examinerNotice, setExaminerNotice] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [notes, setNotes] = useState("");
  const [notesSaved, setNotesSaved] = useState(true);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);

  const notesTimerRef = useRef<NodeJS.Timeout | null>(null);

  const voice = useVoiceViva((transcript) => {
    setAnswerText(transcript);
  });

  useEffect(() => {
    if (!params.sessionId) return;
    api
      .getSession(params.sessionId)
      .then((s) => {
        setSession(s);
        setElapsedSeconds(s.elapsed_seconds || 0);
        setNotes(s.session_notes || "");
        setVoiceOutputEnabled(s.mode === "Voice" || Boolean(user?.preferences?.voice_enabled));
        if (s.status === "completed") {
          router.replace(`/results/${s.id}`);
        }
      })
      .catch((e) => setError(e.message || "Failed to load viva session"))
      .finally(() => setLoading(false));
  }, [params.sessionId, router, user?.preferences?.voice_enabled]);

  // Live session timer
  useEffect(() => {
    if (!session || session.status === "completed") return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [session]);

  const currentQuestion = useMemo(() => {
    if (!session) return null;
    return session.questions.find((q) => !q.answer_transcript) || session.questions[session.questions.length - 1] || null;
  }, [session]);

  const answeredQuestions = useMemo(() => {
    if (!session) return [];
    return session.questions.filter((q) => q.answer_transcript);
  }, [session]);

  const currentAverage = useMemo(() => {
    const scores = answeredQuestions.map((q) => q.score).filter((s): s is number => typeof s === "number");
    if (!scores.length) return null;
    return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
  }, [answeredQuestions]);

  // Auto-speak new question when voice output enabled
  useEffect(() => {
    if (currentQuestion && voiceOutputEnabled && session?.mode === "Voice") {
      voice.speakText(currentQuestion.question, user?.preferences?.voice_rate || 1.0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.id]);

  const handleNotesChange = (val: string) => {
    setNotes(val);
    setNotesSaved(false);
    if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    notesTimerRef.current = setTimeout(async () => {
      if (!session) return;
      try {
        await api.updateNotes(session.id, val, elapsedSeconds);
        setNotesSaved(true);
      } catch {
        // ignore transient save error
      }
    }, 800);
  };

  const handleSubmitAnswer = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!session || !currentQuestion || !answerText.trim() || submitting) return;
    if (voice.isRecording) voice.stopRecording();
    voice.stopSpeaking();

    setSubmitting(true);
    setError("");
    try {
      const res = await api.submitAnswer(session.id, {
        question_id: currentQuestion.id,
        transcript: answerText.trim(),
        elapsed_seconds: elapsedSeconds,
      });

      setExaminerNotice(res.evaluation.examiner_feedback);
      setAnswerText("");

      if (res.session_completed) {
        if (voiceOutputEnabled && session.mode === "Voice") {
          voice.speakText(res.examiner_reply);
        }
        router.push(`/results/${session.id}`);
        return;
      }

      const refreshed = await api.getSession(session.id);
      setSession(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to evaluate answer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishEarly = async () => {
    if (!session) return;
    voice.stopRecording();
    voice.stopSpeaking();
    try {
      await api.completeSession(session.id);
      router.push(`/results/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finalize session");
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07090f] flex items-center justify-center text-slate-400 text-sm">
        Entering AI Viva Room...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#07090f] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-rose-300 text-sm mb-4">{error || "Session not found"}</p>
        <Link href="/dashboard" className="text-violet-400 text-sm underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const latestEval = answeredQuestions[answeredQuestions.length - 1]?.evaluation;
  const testedConcepts = Array.from(new Set(session.questions.map((q) => q.concept)));

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="h-14 px-5 border-b border-white/[0.08] bg-[#0a0d15] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-2 text-slate-200 hover:text-white">
            <BrainCircuit className="h-4 w-4 text-violet-400" />
            <span className="font-semibold text-sm">VivaLoop</span>
          </Link>
          <span className="text-slate-600">/</span>
          <span className="text-xs text-slate-400 truncate max-w-[200px] sm:max-w-md">
            {session.subject} — {session.topic}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (voiceOutputEnabled) voice.stopSpeaking();
              setVoiceOutputEnabled(!voiceOutputEnabled);
            }}
            className="p-2 rounded-lg border border-white/10 text-slate-300 hover:text-white text-xs flex items-center gap-1.5"
            title="Toggle Examiner Voice"
          >
            {voiceOutputEnabled ? <Volume2 className="h-3.5 w-3.5 text-violet-400" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{voiceOutputEnabled ? "Voice On" : "Muted"}</span>
          </button>

          <button
            type="button"
            onClick={handleFinishEarly}
            className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5"
          >
            <Flag className="h-3.5 w-3.5 text-amber-400" />
            End Viva
          </button>
        </div>
      </header>

      {/* 3-Column Immersive Examination Layout */}
      <div className="flex-1 grid lg:grid-cols-12 min-h-0">
        {/* LEFT PANEL */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#090c14] p-5 space-y-5">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">Subject &amp; Topic</p>
            <p className="text-sm font-medium text-white mt-1">{session.subject}</p>
            <p className="text-xs text-slate-400 mt-0.5">{session.topic}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-white/[0.07] bg-[#0d111a] p-3">
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="h-3 w-3" /> Timer
              </p>
              <p className="text-base font-mono font-medium text-white mt-1">{formatTime(elapsedSeconds)}</p>
              <p className="text-[10px] text-slate-500">Target: {session.duration}m</p>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-[#0d111a] p-3">
              <p className="text-[11px] text-slate-500">Difficulty</p>
              <p className="text-sm font-medium text-violet-300 mt-1">{session.difficulty}</p>
              <p className="text-[10px] text-slate-500">
                {session.adaptive_difficulty ? "Adaptive On" : "Fixed"}
              </p>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Questions Attempted</span>
              <span className="font-mono text-white">
                {answeredQuestions.length} / {session.total_questions}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-violet-500 transition-all duration-300"
                style={{ width: `${Math.min(100, (answeredQuestions.length / session.total_questions) * 100)}%` }}
              />
            </div>
          </div>

          {/* Conversation History Snippet */}
          {answeredQuestions.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">Prior Probes</p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {answeredQuestions.map((q) => (
                  <div key={q.id} className="rounded-lg border border-white/[0.06] bg-[#0d111a] p-2.5 text-xs">
                    <div className="flex justify-between text-slate-400 mb-1">
                      <span>Q{q.sequence_number} • {q.question_type}</span>
                      <span className="font-mono text-violet-300">{q.score}/100</span>
                    </div>
                    <p className="text-slate-300 line-clamp-2">{q.concept}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* CENTRAL PANEL */}
        <main className="lg:col-span-6 flex flex-col justify-between p-5 md:p-8 bg-[#07090f]">
          <div className="max-w-2xl w-full mx-auto space-y-6">
            {/* Examiner Identity + Real Audio Waveform */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#0b0f18] p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`h-11 w-11 rounded-xl flex items-center justify-center border transition ${
                    voice.isSpeaking
                      ? "bg-violet-600/25 border-violet-400 text-violet-300"
                      : "bg-violet-600/15 border-violet-500/30 text-violet-400"
                  }`}
                >
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">VivaLoop AI Examiner</p>
                  <p className="text-xs text-slate-400">
                    {submitting
                      ? "Evaluating conceptual reasoning..."
                      : voice.isSpeaking
                      ? "Speaking question..."
                      : voice.isRecording
                      ? "Listening to your response..."
                      : "Awaiting your explanation"}
                  </p>
                </div>
              </div>

              {/* Audio Visualizer (driven by real Web Audio microphone levels when recording) */}
              <div className="flex items-center gap-1 h-8" aria-label="Audio activity indicator">
                {voice.audioLevels.map((lvl, idx) => (
                  <span
                    key={idx}
                    className={`w-1 rounded-full transition-all duration-75 ${
                      voice.isRecording ? "bg-blue-400" : voice.isSpeaking ? "bg-violet-400" : "bg-slate-700"
                    }`}
                    style={{
                      height: `${Math.round((voice.isSpeaking ? 0.35 + ((idx % 3) * 0.2) : lvl) * 28)}px`,
                    }}
                  />
                ))}
              </div>
            </div>

            {examinerNotice && (
              <div className="rounded-xl border border-violet-500/25 bg-violet-500/[0.06] px-4 py-3 text-xs text-violet-200 leading-relaxed">
                <span className="font-medium text-violet-300">Examiner Note: </span>
                {examinerNotice}
              </div>
            )}

            {/* Current Question Card */}
            {currentQuestion && (
              <div className="rounded-2xl border border-white/[0.1] bg-[#0c111c] p-6 space-y-4 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-violet-600/20 text-violet-300 border border-violet-500/30">
                      Question {currentQuestion.sequence_number} of {session.total_questions}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-white/[0.05] text-slate-300">
                      {currentQuestion.concept}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => voice.speakText(currentQuestion.question, user?.preferences?.voice_rate || 1.0)}
                    disabled={!voice.ttsSupported}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Repeat Question
                  </button>
                </div>

                <h2 className="text-lg md:text-xl font-medium text-white leading-relaxed">
                  {currentQuestion.question}
                </h2>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {voice.micPermissionError && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                {voice.micPermissionError}
              </div>
            )}

            {/* Answer Input & Microphone Controls */}
            <form onSubmit={handleSubmitAnswer} className="space-y-3">
              <textarea
                rows={5}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Explain your reasoning clearly. Include mechanisms, trade-offs, or concrete examples..."
                className="w-full rounded-xl bg-[#0b0f18] border border-white/10 p-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      voice.isRecording ? voice.stopRecording() : voice.startRecording(answerText)
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border transition ${
                      voice.isRecording
                        ? "bg-rose-600/20 border-rose-500/50 text-rose-200"
                        : "bg-white/[0.04] border-white/10 text-slate-200 hover:bg-white/[0.08]"
                    }`}
                  >
                    {voice.isRecording ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 text-blue-400" />
                        {voice.speechSupported ? "Speak Answer" : "Mic (Text Fallback)"}
                      </>
                    )}
                  </button>
                  <span className="text-[11px] text-slate-500">
                    {voice.isRecording ? "Transcribing live..." : "Voice & text stay synchronized"}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !answerText.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Evaluating..." : "Submit Answer"}
                </button>
              </div>
            </form>
          </div>
        </main>

        {/* RIGHT PANEL */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#090c14] p-5 space-y-6">
          <div className="rounded-xl border border-white/[0.07] bg-[#0d111a] p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">Live Performance</p>
            <p className="text-2xl font-semibold text-white mt-1">
              {currentAverage !== null ? `${currentAverage}/100` : "—"}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {latestEval ? latestEval.explanation_quality : "Submit your first answer to see live diagnostics"}
            </p>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium mb-2.5">
              Concepts Being Tested
            </p>
            <div className="flex flex-wrap gap-1.5">
              {testedConcepts.map((c) => (
                <span
                  key={c}
                  className="text-xs px-2.5 py-1 rounded-md border border-white/10 bg-[#0d111a] text-slate-300"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          {latestEval && (
            <div className="space-y-2 border-t border-white/[0.06] pt-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
                Last Answer Signals
              </p>
              {latestEval.correct_concepts.slice(0, 2).map((item) => (
                <div key={item} className="flex items-start gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
              {latestEval.missing_concepts.slice(0, 2).map((item) => (
                <div key={item} className="flex items-start gap-2 text-xs text-amber-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>Missing: {item}</span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-white/[0.06] pt-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">Session Notes</p>
              <span className="text-[10px] text-slate-500">{notesSaved ? "Saved" : "Saving..."}</span>
            </div>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Jot down key points or topics to revise..."
              className="w-full rounded-lg bg-[#0d111a] border border-white/10 p-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function VivaRoomPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090f]" />}>
      <VivaRoomInner />
    </Suspense>
  );
}

