"use client";

import { useState } from "react";
import AdminDashboard from "@/features/admin/AdminDashboard";
import LoginPage from "@/features/auth/LoginPage";
import ManabiWorkspace, { type LmsStatePayload } from "@/features/workspace/ManabiWorkspace";
import type { AuthUser } from "@/types/lms";

export default function ManabiApp({
  initialUser,
  initialState,
  bootstrapReady,
  bootstrapError,
}: {
  initialUser: AuthUser | null;
  initialState: LmsStatePayload | null;
  bootstrapReady: boolean;
  bootstrapError?: string;
}) {
  const [user, setUser] = useState(initialUser);
  const [state, setState] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAuthenticated(nextUser: AuthUser) {
    setError("");
    if (nextUser.role !== "admin") {
      const response = await fetch("/api/state", { cache: "no-store" });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Unable to load your workspace.");
      }
      setState((await response.json()) as LmsStatePayload);
    }
    setUser(nextUser);
  }

  async function handleSignOut() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Unable to sign out. Please try again.");
      setUser(null);
      setState(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign out.");
    } finally {
      setLoading(false);
    }
  }

  if (!user) {
    return (
      <>
        <LoginPage
          bootstrapReady={bootstrapReady}
          bootstrapError={bootstrapError}
          onAuthenticated={handleAuthenticated}
        />
        {error && (
          <p role="alert" className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-red-700 px-4 py-3 text-sm text-white shadow-lg">
            {error}
          </p>
        )}
      </>
    );
  }

  if (user.role === "admin") {
    return <AdminDashboard user={user} onSignOut={handleSignOut} />;
  }

  if (loading || !state) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading your learning workspace…
      </main>
    );
  }

  return (
    <ManabiWorkspace
      initialState={state}
      initialRole={user.role}
      onSignOut={handleSignOut}
    />
  );
}
