"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { AuthUser } from "@/types/lms";

export default function LoginPage({
  bootstrapError,
  bootstrapReady,
  onAuthenticated,
}: {
  bootstrapError?: string;
  bootstrapReady: boolean;
  onAuthenticated: (user: AuthUser) => Promise<void>;
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const result = (await response.json()) as {
        user?: AuthUser;
        error?: string;
      };
      if (!response.ok || !result.user) {
        throw new Error(result.error ?? "Unable to sign in.");
      }
      await onAuthenticated(result.user);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell min-h-screen bg-white text-slate-900 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="login-panel relative hidden min-h-screen overflow-hidden bg-slate-950 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="login-grid absolute inset-0" />
        <div className="login-orb login-orb-blue absolute -left-32 top-28 h-96 w-96 rounded-full bg-blue-600/30 blur-3xl" />
        <div className="login-orb login-orb-violet absolute -right-36 bottom-10 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="login-enter relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500 shadow-lg shadow-blue-950/40 transition-transform duration-300 hover:rotate-[-8deg] hover:scale-105">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight">Manabi</div>
            <div className="text-xs text-slate-400">Learning, in motion</div>
          </div>
        </div>
        <div className="login-enter login-delay-1 relative max-w-xl py-12">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-200">
            <Sparkles className="login-sparkle h-3.5 w-3.5 text-blue-300" />
            A more thoughtful way to learn
          </div>
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">
            Make learning
            <br />
            <span className="text-blue-300">feel personal.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
            Bring courses, conversations, and AI-powered learning support into
            one calm, connected workspace.
          </p>
          <div className="login-enter login-delay-2 mt-12 max-w-lg rounded-2xl border border-white/10 bg-white/[0.07] p-5 shadow-2xl shadow-black/10 backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.09]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-400">YOUR LEARNING SPACE</div>
                <div className="mt-1 text-sm font-semibold">Today is a good day to learn.</div>
              </div>
              <div className="login-pulse relative flex h-9 w-9 items-center justify-center rounded-xl bg-blue-400/15 text-blue-200">
                <BookOpen className="h-4 w-4" />
                <span className="login-live-dot absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">Learning momentum</span>
              <span className="font-mono text-blue-200">72%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="login-progress relative h-full overflow-hidden rounded-full bg-gradient-to-r from-blue-400 to-cyan-300" />
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              One lesson at a time. You’ve got this.
            </div>
          </div>
          <div className="login-enter login-delay-3 mt-4 grid max-w-lg grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 transition duration-300 hover:-translate-y-1 hover:bg-white/[0.09]">
              <Sparkles className="mb-4 h-5 w-5 text-blue-300" />
              <div className="text-sm font-semibold">AI study companion</div>
              <div className="mt-1 text-xs leading-5 text-slate-400">
                Get unstuck with an explanation that clicks.
              </div>
              <div className="login-waveform mt-4 flex h-5 items-center gap-1" aria-hidden="true">
                {Array.from({ length: 11 }, (_, index) => (
                  <span
                    key={index}
                    className="login-wave-bar"
                    style={{ animationDelay: `${index * 90}ms` }}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 transition duration-300 hover:-translate-y-1 hover:bg-white/[0.09]">
              <ShieldCheck className="mb-4 h-5 w-5 text-indigo-300" />
              <div className="text-sm font-semibold">A space for everyone</div>
              <div className="mt-1 text-xs leading-5 text-slate-400">
                Student and instructor tools, thoughtfully connected.
              </div>
            </div>
          </div>
        </div>
        <p className="login-enter login-delay-3 relative text-xs text-slate-500">
          Manabi LMS · An AI-assisted learning platform prototype
        </p>
      </section>

      <section className="login-auth-panel relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 sm:px-8">
        <div className="login-auth-glow pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-200/50 blur-3xl" />
        <div className="relative w-full max-w-md">
          <div className="login-enter mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-900/20">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">Manabi LMS</span>
          </div>
          <div className="login-enter login-delay-1 mb-8">
            <p className="text-xs font-bold tracking-[0.18em] text-blue-700">WELCOME TO MANABI</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Use the account details provided by your administrator.
            </p>
          </div>

          {!bootstrapReady && (
            <div
              role="status"
              className="login-enter mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
            >
              <p className="font-semibold">Administrator setup is required</p>
              <p className="mt-1">
                Add <code>MANABI_ADMIN_EMAIL</code> and{" "}
                <code>MANABI_ADMIN_PASSWORD</code> to your local{" "}
                <code>.env.local</code>, then restart the app. Use a password
                with at least 12 characters.
              </p>
              {bootstrapError && <p className="mt-2">{bootstrapError}</p>}
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-enter login-delay-2 space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Email address
              </span>
              <span className="login-input flex items-center rounded-xl border border-slate-200 bg-white px-3.5 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                  placeholder="you@school.edu"
                  className="h-12 w-full bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Password
              </span>
              <span className="login-input flex items-center rounded-xl border border-slate-200 bg-white px-3.5 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
                <LockKeyhole className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  className="h-12 w-full min-w-0 bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </span>
            </label>
            <button
              type="submit"
              disabled={busy || !bootstrapReady}
              className="login-submit group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/25 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          {notice && (
            <p
              role="alert"
              className="login-enter mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
            >
              {notice}
            </p>
          )}

          <p className="login-enter login-delay-3 mt-6 text-center text-xs leading-5 text-slate-500">
            Accounts are created and assigned a role by an administrator. There
            is no public registration.
          </p>
        </div>
      </section>
    </main>
  );
}
