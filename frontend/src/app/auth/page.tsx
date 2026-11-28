"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrainCircuit, Lock, Mail, Sparkles, User as UserIcon } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

function AuthFormInner() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { loginWithToken, enterDemoMode } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setSubmitting(true);
    try {
      if (mode === "signup") {
        const res = await api.signup({ name, email, password });
        loginWithToken(res.access_token, res.user);
        router.push("/dashboard");
      } else if (mode === "login") {
        const res = await api.login({ email, password });
        loginWithToken(res.access_token, res.user);
        router.push("/dashboard");
      } else {
        const res = await api.forgotPassword(email);
        setInfo(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError("");
    setSubmitting(true);
    try {
      await enterDemoMode();
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start demo mode");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleDemo = async () => {
    if (!email) {
      setError("Enter your Google email above or use Demo Mode to test immediately.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await api.googleAuth({ email, name: name || undefined });
      loginWithToken(res.access_token, res.user);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090f] bg-grid-subtle flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#0b0f18] p-7 shadow-2xl">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
          <div className="h-8 w-8 rounded-lg bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400">
            <BrainCircuit className="h-4 w-4" />
          </div>
          <span className="font-semibold text-white">VivaLoop</span>
        </Link>

        <h1 className="text-xl font-semibold text-white">
          {mode === "login" && "Welcome back"}
          {mode === "signup" && "Create your VivaLoop account"}
          {mode === "forgot" && "Reset your password"}
        </h1>
        <p className="text-sm text-slate-400 mt-1 mb-6">
          {mode === "login" && "Sign in to continue your adaptive oral examinations."}
          {mode === "signup" && "Track your concept mastery across sessions."}
          {mode === "forgot" && "Enter your email to receive reset instructions."}
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#07090f] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition disabled:opacity-60"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : mode === "signup"
              ? "Create Account"
              : "Send Reset Link"}
          </button>
        </form>

        {mode !== "forgot" && (
          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleDemo}
              disabled={submitting}
              className="w-full py-2.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-slate-200 text-sm font-medium transition"
            >
              Continue with Google
            </button>
            <button
              type="button"
              onClick={handleDemo}
              disabled={submitting}
              className="w-full py-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/15 text-amber-200 text-sm font-medium flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="h-4 w-4" />
              Try Instant Demo Mode (Sample Data)
            </button>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
          {mode === "login" ? (
            <>
              <button onClick={() => setMode("forgot")} className="hover:text-white">
                Forgot password?
              </button>
              <button onClick={() => setMode("signup")} className="text-violet-400 hover:text-violet-300 font-medium">
                Create account
              </button>
            </>
          ) : (
            <button onClick={() => setMode("login")} className="text-violet-400 hover:text-violet-300 font-medium">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090f]" />}>
      <AuthFormInner />
    </Suspense>
  );
}

