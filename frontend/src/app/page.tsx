"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  FileText,
  GraduationCap,
  Layers,
  Mic,
  Network,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const DEMO_SCENARIOS = [
  {
    label: "Superficial Answer",
    student: "A REST API lets the frontend talk to the backend over HTTP.",
    examiner:
      "That's partially correct—you identified HTTP communication. Can you explain the role of idempotent methods like GET and PUT versus POST, and what happens if a POST request is retried?",
    score: 52,
    tag: "Needs Depth → Follow-up Probe",
  },
  {
    label: "Strong Reasoning",
    student:
      "REST uses stateless HTTP semantics. GET is safe and idempotent, while POST creates resources and isn't idempotent. To prevent duplicate charges on retries, we require an Idempotency-Key header persisted atomically with the transaction.",
    examiner:
      "Strong grasp of idempotency keys. Now suppose two identical requests with the same key arrive concurrently before the first finishes—how do you prevent a race condition?",
    score: 89,
    tag: "High Mastery → Difficulty Escalated",
  },
];

const FAQS = [
  {
    q: "How is VivaLoop different from a normal AI chatbot or quiz app?",
    a: "Chatbots are designed to be agreeable and often give away answers. VivaLoop acts as a strict, fair university examiner: it asks one question at a time, probes incomplete reasoning with follow-ups, refuses to reveal answers prematurely, and grades across 6 conceptual dimensions.",
  },
  {
    q: "Can I upload my own lecture slides, PDFs, or notes?",
    a: "Yes. VivaLoop extracts text from PDF and DOCX files, chunks them semantically, identifies key concepts, and uses Retrieval-Augmented Generation (RAG) to ground every question in your exact material.",
  },
  {
    q: "Does voice examination work without extra hardware?",
    a: "Yes. VivaLoop uses your browser's microphone with real-time speech-to-text transcription and spoken examiner responses, with seamless fallback to text mode whenever you prefer.",
  },
  {
    q: "How does the Knowledge Map decide if I have mastered a concept?",
    a: "VivaLoop never marks a concept as Mastered from a single lucky answer. It requires repeated evidence across multiple attempts, consistent high scores, and sufficient assessment confidence.",
  },
];

export default function LandingPage() {
  const { user, enterDemoMode } = useAuth();
  const router = useRouter();
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleStartViva = async () => {
    if (user) {
      router.push("/create-viva");
      return;
    }
    setDemoLoading(true);
    try {
      await enterDemoMode();
      router.push("/create-viva");
    } catch {
      router.push("/auth");
    } finally {
      setDemoLoading(false);
    }
  };

  const activeScenario = DEMO_SCENARIOS[scenarioIdx];

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 bg-grid-subtle">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#07090f]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400">
              <BrainCircuit className="h-4 w-4" />
            </div>
            <span className="font-semibold tracking-tight text-white">VivaLoop</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-400">
            <a href="#demo" className="hover:text-white transition">Live Demo</a>
            <a href="#how-it-works" className="hover:text-white transition">How It Works</a>
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
            <a href="#faq" className="hover:text-white transition">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white transition"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link href="/auth" className="text-sm text-slate-300 hover:text-white px-3 py-1.5 transition">
                  Log in
                </Link>
                <button
                  onClick={handleStartViva}
                  disabled={demoLoading}
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white transition disabled:opacity-60"
                >
                  {demoLoading ? "Starting..." : "Start Your First Viva"}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 1. Hero Section */}
      <section className="max-w-7xl mx-auto px-5 pt-20 pb-16 md:pt-28 md:pb-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 text-xs font-medium mb-6"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Adaptive AI Oral Examination Engine
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="text-4xl sm:text-6xl font-semibold tracking-tight text-white max-w-4xl mx-auto leading-[1.08]"
        >
          Stop Memorizing.{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">
            Start Understanding.
          </span>
        </motion.h1>

        <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          An AI examiner that challenges your thinking, exposes knowledge gaps and helps you master any subject.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={handleStartViva}
            disabled={demoLoading}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium text-sm transition shadow-lg shadow-violet-950/50"
          >
            {demoLoading ? "Preparing Examiner..." : "Start Your First Viva"}
            <ArrowRight className="h-4 w-4" />
          </button>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-slate-200 font-medium text-sm transition"
          >
            Explore How It Works
          </a>
        </div>

        <p className="mt-5 text-xs text-slate-500">
          Voice &amp; Text Viva • PDF &amp; DOCX Grounding • 6-Dimension Conceptual Grading
        </p>
      </section>

      {/* 2. Interactive Demonstration of an AI Viva */}
      <section id="demo" className="max-w-5xl mx-auto px-5 pb-24">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0b0f18] overflow-hidden shadow-2xl">
          <div className="px-5 py-3.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3 bg-[#0e131f]">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Interactive Viva Simulation — REST APIs &amp; Backend Architecture
            </div>
            <div className="flex items-center gap-2">
              {DEMO_SCENARIOS.map((s, idx) => (
                <button
                  key={s.label}
                  onClick={() => setScenarioIdx(idx)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    scenarioIdx === idx
                      ? "bg-violet-600/25 text-violet-200 border border-violet-500/40"
                      : "text-slate-400 hover:text-white border border-white/10"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 md:p-8 space-y-5">
            <div className="rounded-xl border border-white/[0.07] bg-[#101624] p-4">
              <p className="text-[11px] uppercase tracking-wider text-violet-400 font-medium mb-1">
                AI Examiner • Question 1 (Intermediate)
              </p>
              <p className="text-sm md:text-base text-slate-100">
                &ldquo;Explain how a REST API works and how you handle duplicate mutation requests.&rdquo;
              </p>
            </div>

            <div className="rounded-xl border border-blue-500/20 bg-blue-500/[0.05] p-4 ml-0 md:ml-10">
              <p className="text-[11px] uppercase tracking-wider text-blue-400 font-medium mb-1">
                Candidate Response
              </p>
              <p className="text-sm text-slate-200">{activeScenario.student}</p>
            </div>

            <div className="rounded-xl border border-violet-500/30 bg-violet-500/[0.06] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-violet-300 font-medium">
                    Adaptive Examiner Follow-Up
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-white/[0.06] text-slate-300">
                    {activeScenario.tag}
                  </span>
                </div>
                <p className="text-sm text-slate-100">{activeScenario.examiner}</p>
              </div>
              <div className="shrink-0 text-right border-t md:border-t-0 md:border-l border-white/10 pt-3 md:pt-0 md:pl-5">
                <p className="text-[11px] text-slate-400">Understanding Score</p>
                <p className="text-2xl font-semibold text-white">{activeScenario.score}/100</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How VivaLoop Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-5 py-20 border-t border-white/[0.06]">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium uppercase tracking-wider text-violet-400 mb-2">How VivaLoop Works</p>
          <h2 className="text-2xl md:text-3xl font-semibold text-white">
            From raw notes to rigorous oral mastery in four steps.
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: "01",
              title: "Ground in Your Material",
              desc: "Upload PDFs, DOCX lecture notes, or select a core subject. Our Document Agent extracts concepts and prerequisites.",
              icon: FileText,
            },
            {
              step: "02",
              title: "Enter the Viva Room",
              desc: "Speak naturally with real-time transcription or type your reasoning. The examiner asks one focused question at a time.",
              icon: Mic,
            },
            {
              step: "03",
              title: "Adaptive Probing",
              desc: "Superficial answers trigger targeted follow-ups; strong reasoning escalates difficulty into real-world edge cases.",
              icon: Target,
            },
            {
              step: "04",
              title: "Track True Mastery",
              desc: "Review 6-dimension evaluation reports and watch your Knowledge Map evolve through repeated evidence.",
              icon: Network,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono text-slate-500">{item.step}</span>
                  <Icon className="h-4 w-4 text-violet-400" />
                </div>
                <h3 className="text-base font-medium text-white mb-2">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Core Features */}
      <section id="features" className="max-w-7xl mx-auto px-5 py-20 border-t border-white/[0.06]">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium uppercase tracking-wider text-blue-400 mb-2">Core Capabilities</p>
          <h2 className="text-2xl md:text-3xl font-semibold text-white">
            Engineered like an assessment lab, not a wrapper.
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              title: "6-Dimension Evaluation",
              desc: "Grades Conceptual Understanding, Technical Accuracy, Depth, Logical Reasoning, Practical Application, and Clarity.",
              icon: Layers,
            },
            {
              title: "Misconception Detection",
              desc: "Separates partial truths from flawed mental models, flagging exact gaps without spoiling the answer mid-exam.",
              icon: ShieldCheck,
            },
            {
              title: "Evidence-Based Knowledge Map",
              desc: "Visualizes Mastered, Developing, Weak, and Untested concepts with prerequisite links and attempt history.",
              icon: TrendingUp,
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-6">
                <div className="h-9 w-9 rounded-lg bg-violet-600/15 border border-violet-500/30 flex items-center justify-center text-violet-400 mb-4">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-base font-medium text-white mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Example Performance Report + 6. Benefits */}
      <section className="max-w-7xl mx-auto px-5 py-20 border-t border-white/[0.06] grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-violet-400 mb-2">
            Diagnostic Reporting
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-white mb-4">
            Actionable insight after every examination.
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">
            Whether you are preparing for university oral defenses, technical interviews, or professional certifications,
            every VivaLoop session produces a verifiable breakdown of what you truly understand—and what to revise next.
          </p>
          <div className="space-y-3">
            {[
              "Students: Replace passive rereading with active oral defense.",
              "Engineers: Simulate senior system design & architecture interviews.",
              "Universities: Scale rigorous conceptual vivas across large cohorts.",
            ].map((line) => (
              <div key={line} className="flex items-start gap-2.5 text-sm text-slate-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#0b0f18] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
            <div>
              <p className="text-xs text-slate-400">Sample Viva Report</p>
              <p className="text-base font-medium text-white">Operating Systems — Concurrency</p>
            </div>
            <span className="text-xl font-semibold text-violet-300">84/100</span>
          </div>
          <div className="space-y-3">
            {[
              { label: "Conceptual Accuracy", val: 88 },
              { label: "Technical Depth", val: 81 },
              { label: "Logical Reasoning", val: 86 },
              { label: "Communication Clarity", val: 82 },
            ].map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">{metric.label}</span>
                  <span className="text-slate-400 font-mono">{metric.val}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="h-full bg-violet-500 rounded-full" style={{ width: `${metric.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Pricing Plans */}
      <section id="pricing" className="max-w-7xl mx-auto px-5 py-20 border-t border-white/[0.06]">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-medium uppercase tracking-wider text-violet-400 mb-2">Pricing</p>
          <h2 className="text-2xl md:text-3xl font-semibold text-white">Built for learners and institutions.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              name: "Starter",
              price: "$0",
              period: "/month",
              desc: "For students validating core concepts.",
              features: ["5 adaptive vivas / month", "Text & browser voice mode", "Full performance reports", "Personal Knowledge Map"],
              cta: "Start Free",
              highlight: false,
            },
            {
              name: "Scholar Pro",
              price: "$19",
              period: "/month",
              desc: "For exam prep & technical interviews.",
              features: ["Unlimited adaptive vivas", "PDF & DOCX RAG grounding", "Deep misconception diagnostics", "Exportable & shareable reports"],
              cta: "Launch Pro Trial",
              highlight: true,
            },
            {
              name: "University & Teams",
              price: "Custom",
              period: "",
              desc: "For departments, bootcamps & certification.",
              features: ["Cohort analytics & rubrics", "SSO & Supabase RLS isolation", "Custom syllabus banks", "Dedicated API SLA"],
              cta: "Contact Sales",
              highlight: false,
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-6 flex flex-col justify-between border ${
                plan.highlight
                  ? "border-violet-500/50 bg-violet-600/[0.06]"
                  : "border-white/[0.08] bg-[#0b0f18]"
              }`}
            >
              <div>
                <h3 className="text-base font-medium text-white">{plan.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-semibold text-white">{plan.price}</span>
                  <span className="text-xs text-slate-400">{plan.period}</span>
                </div>
                <p className="mt-2 text-sm text-slate-400">{plan.desc}</p>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={handleStartViva}
                className={`mt-8 w-full py-2.5 rounded-lg text-sm font-medium transition ${
                  plan.highlight
                    ? "bg-violet-600 hover:bg-violet-500 text-white"
                    : "border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-slate-200"
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 8. FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-5 py-20 border-t border-white/[0.06]">
        <h2 className="text-2xl font-semibold text-white text-center mb-10">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, i) => (
            <div key={item.q} className="rounded-xl border border-white/[0.08] bg-[#0b0f18] overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-medium text-white"
              >
                {item.q}
                <ChevronDown className={`h-4 w-4 text-slate-400 transition ${openFaq === i ? "rotate-180" : ""}`} />
              </button>
              {openFaq === i && <p className="px-5 pb-4 text-sm text-slate-400 leading-relaxed">{item.a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* 9. Footer */}
      <footer className="border-t border-white/[0.06] py-10 px-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 text-slate-300">
            <GraduationCap className="h-4 w-4 text-violet-400" />
            <span>VivaLoop — AI That Tests Real Understanding</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/auth" className="hover:text-slate-300">Sign In</Link>
            <Link href="/dashboard" className="hover:text-slate-300">Dashboard</Link>
            <Link href="/create-viva" className="hover:text-slate-300">Create Viva</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
