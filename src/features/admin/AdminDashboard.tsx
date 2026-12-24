"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  Mail,
  LogOut,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import type {
  AdminAuditEvent,
  AuthUser,
  EmailNotification,
  ManagedUser,
  SystemDiagnostics,
  StudentNotice,
} from "@/types/lms";

async function readError(response: Response) {
  const body = (await response.json()) as { error?: string };
  return body.error ?? "The request could not be completed.";
}

export default function AdminDashboard({
  user,
  onSignOut,
}: {
  user: AuthUser;
  onSignOut: () => void;
}) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [events, setEvents] = useState<AdminAuditEvent[]>([]);
  const [notifications, setNotifications] = useState<EmailNotification[]>([]);
  const [diagnostics, setDiagnostics] = useState<SystemDiagnostics | null>(null);
  const [studentNotices, setStudentNotices] = useState<StudentNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [diagnosticsLoading, setDiagnosticsLoading] = useState(true);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [diagnosticsError, setDiagnosticsError] = useState("");
  const [noticesError, setNoticesError] = useState("");
  const [noticesMessage, setNoticesMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [noticeSaving, setNoticeSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadUsers() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      if (!response.ok) throw new Error(await readError(response));
      const data = (await response.json()) as { users: ManagedUser[] };
      setUsers(data.users);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load accounts.");
    } finally {
      setLoading(false);
    }
  }

  async function loadActivity() {
    setActivityLoading(true);
    try {
      const response = await fetch("/api/admin/activity", { cache: "no-store" });
      if (!response.ok) throw new Error(await readError(response));
      const data = (await response.json()) as {
        events: AdminAuditEvent[];
        notifications: EmailNotification[];
      };
      setEvents(data.events);
      setNotifications(data.notifications);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load activity.");
    } finally {
      setActivityLoading(false);
    }
  }

  async function loadDiagnostics() {
    setDiagnosticsLoading(true);
    setDiagnosticsError("");
    try {
      const response = await fetch("/api/admin/diagnostics", { cache: "no-store" });
      if (!response.ok) throw new Error(await readError(response));
      setDiagnostics((await response.json()) as SystemDiagnostics);
    } catch (caught) {
      setDiagnosticsError(
        caught instanceof Error ? caught.message : "Unable to load system diagnostics."
      );
    } finally {
      setDiagnosticsLoading(false);
    }
  }

  async function loadStudentNotices() {
    setNoticesLoading(true);
    setNoticesError("");
    try {
      const response = await fetch("/api/admin/notices", { cache: "no-store" });
      if (!response.ok) throw new Error(await readError(response));
      const data = (await response.json()) as { notices: StudentNotice[] };
      setStudentNotices(data.notices);
    } catch (caught) {
      setNoticesError(
        caught instanceof Error ? caught.message : "Unable to load student notices."
      );
    } finally {
      setNoticesLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
    void loadActivity();
    void loadDiagnostics();
    void loadStudentNotices();
  }, []);

  async function publishStudentNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNoticeSaving(true);
    setNoticesError("");
    setNoticesMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const response = await fetch("/api/admin/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.get("title"),
          body: formData.get("body"),
          priority: formData.get("priority"),
          expiresAt: formData.get("expiresAt"),
        }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const data = (await response.json()) as { notices: StudentNotice[] };
      setStudentNotices(data.notices);
      setNoticesMessage("Notice published to all student dashboards.");
      form.reset();
    } catch (caught) {
      setNoticesError(
        caught instanceof Error ? caught.message : "Unable to publish notice."
      );
    } finally {
      setNoticeSaving(false);
    }
  }

  async function setNoticePublished(notice: StudentNotice, active: boolean) {
    setNoticesError("");
    setNoticesMessage("");
    try {
      const response = await fetch("/api/admin/notices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notice.id, active }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const data = (await response.json()) as { notices: StudentNotice[] };
      setStudentNotices(data.notices);
      setNoticesMessage(active ? "Notice republished." : "Notice archived.");
    } catch (caught) {
      setNoticesError(
        caught instanceof Error ? caught.message : "Unable to update notice."
      );
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setError("");
    setNotice("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          role: formData.get("role"),
          department: formData.get("department"),
          password: formData.get("password"),
        }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const data = (await response.json()) as {
        users: ManagedUser[];
        notification: { status: EmailNotification["status"]; error?: string };
      };
      setUsers(data.users);
      setNotice(
        data.notification.status === "sent"
          ? "Account created and notification email sent. Share the initial password separately."
          : data.notification.status === "failed"
            ? `Account created, but the notification email failed: ${data.notification.error ?? "check the activity log"}.`
            : "Account created. Email is not configured; share the initial password securely."
      );
      form.reset();
      await loadActivity();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create account.");
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(
    id: string,
    update: { role?: "student" | "instructor"; active?: boolean }
  ) {
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...update }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const data = (await response.json()) as {
        users: ManagedUser[];
        notification?: { status: EmailNotification["status"]; error?: string };
      };
      setUsers(data.users);
      setNotice(
        data.notification?.status === "sent"
          ? "Account updated and notification email sent."
          : data.notification?.status === "failed"
            ? `Account updated, but the notification email failed: ${data.notification.error ?? "check the activity log"}.`
            : data.notification?.status === "not_configured"
              ? "Account updated. Email is not configured."
              : "Account updated."
      );
      await loadActivity();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update account.");
    }
  }

  const activeUsers = users.filter((account) => account.active).length;
  const instructors = users.filter(
    (account) => account.active && account.role === "instructor"
  ).length;
  const students = users.filter(
    (account) => account.active && account.role === "student"
  ).length;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold tracking-tight">Manabi LMS</p>
              <p className="text-xs text-slate-500">Administrator console</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <button
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-blue-700">ADMINISTRATION</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                Accounts & access
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Create accounts, assign roles, deactivate access, and review authentication and email activity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void Promise.all([loadUsers(), loadActivity(), loadDiagnostics()]);
              }}
              disabled={loading || activityLoading || diagnosticsLoading || noticesLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  activityLoading || diagnosticsLoading || noticesLoading
                    ? "animate-spin"
                    : ""
                }`}
              />
              Refresh
            </button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{loading ? "—" : activeUsers}</p>
              <p className="text-sm text-slate-500">Active accounts</p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{loading ? "—" : instructors}</p>
              <p className="text-sm text-slate-500">Instructors</p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <UserRound className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{loading ? "—" : students}</p>
              <p className="text-sm text-slate-500">Students</p>
            </div>
          </div>
        </section>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              <div>
                <h2 className="font-semibold">System diagnostics</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Point-in-time, read-only checks. This is not a penetration test or continuous monitor.
                </p>
              </div>
            </div>
            {diagnostics && (
              <p className="text-xs text-slate-500">
                Checked {new Date(diagnostics.checkedAt).toLocaleString()}
              </p>
            )}
          </div>
          {diagnosticsLoading && !diagnostics ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              Checking database, authentication, AI, and email configuration…
            </p>
          ) : diagnosticsError && !diagnostics ? (
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5">
              <p role="alert" className="text-sm text-red-700">
                Diagnostics could not be loaded: {diagnosticsError}
              </p>
              <button
                onClick={() => void loadDiagnostics()}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Retry checks
              </button>
            </div>
          ) : (
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {diagnostics?.checks.map((check) => {
                const StatusIcon =
                  check.status === "ok"
                    ? CheckCircle2
                    : check.status === "warning"
                      ? AlertTriangle
                      : XCircle;
                const statusStyle =
                  check.status === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : check.status === "warning"
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-red-200 bg-red-50 text-red-800";
                return (
                  <article
                    key={check.id}
                    className={`rounded-xl border p-4 ${statusStyle}`}
                  >
                    <div className="flex items-center gap-2">
                      <StatusIcon className="h-4 w-4 shrink-0" />
                      <h3 className="text-sm font-semibold">{check.area}</h3>
                      <span className="ml-auto text-[10px] font-bold uppercase">
                        {check.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5">{check.message}</p>
                  </article>
                );
              })}
            </div>
          )}
          {diagnosticsError && diagnostics && (
            <p
              role="alert"
              className="border-t border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900"
            >
              Refresh failed: {diagnosticsError}. Showing the last successful checks.
            </p>
          )}
        </section>

        <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
          <form
            onSubmit={publishStudentNotice}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-blue-700" />
              <h2 className="font-semibold">Publish student notice</h2>
            </div>
            <p className="text-xs leading-5 text-slate-500">
              Broadcast a notice to every active student dashboard. Important notices are highlighted.
            </p>
            <label className="block text-sm font-medium text-slate-700">
              Title
              <input
                name="title"
                required
                minLength={2}
                maxLength={140}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Message
              <textarea
                name="body"
                required
                maxLength={4000}
                rows={4}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Priority
                <select
                  name="priority"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="normal">Standard</option>
                  <option value="important">Important</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Optional expiry date
                <input
                  name="expiresAt"
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                />
              </label>
            </div>
            {noticesError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
                {noticesError}
              </p>
            )}
            {noticesMessage && (
              <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {noticesMessage}
              </p>
            )}
            <button
              type="submit"
              disabled={noticeSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
            >
              <Megaphone className="h-4 w-4" />
              {noticeSaving ? "Publishing…" : "Publish to students"}
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold">Published notices</h2>
              <p className="mt-1 text-xs text-slate-500">
                Archive notices to remove them from student dashboards.
              </p>
            </div>
            {noticesLoading ? (
              <p className="px-5 py-6 text-sm text-slate-500">Loading notices…</p>
            ) : studentNotices.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">
                No notices have been published.
              </p>
            ) : (
              <ul className="max-h-[34rem] divide-y divide-slate-100 overflow-y-auto">
                {studentNotices.map((studentNotice) => {
                  const expired =
                    studentNotice.expiresAt !== null &&
                    studentNotice.expiresAt < new Date().toISOString().slice(0, 10);
                  const published = studentNotice.active && !expired;
                  return (
                    <li key={studentNotice.id} className="space-y-2 px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-slate-900">
                              {studentNotice.title}
                            </h3>
                            {studentNotice.priority === "important" && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                                Important
                              </span>
                            )}
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                            {studentNotice.body}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {studentNotice.createdByEmail} · {new Date(studentNotice.createdAt).toLocaleString()}
                            {studentNotice.expiresAt
                              ? ` · Expires ${studentNotice.expiresAt}`
                              : ""}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            void setNoticePublished(studentNotice, !studentNotice.active)
                          }
                          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            published
                              ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                          }`}
                        >
                          {studentNotice.active ? "Archive" : "Republish"}
                        </button>
                      </div>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          published
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {expired ? "Expired" : studentNotice.active ? "Published" : "Archived"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold">People</h2>
              <p className="mt-1 text-xs text-slate-500">
                Review account details and access status.
              </p>
            </div>
            {loading ? (
              <p className="px-5 py-8 text-sm text-slate-500">Loading accounts…</p>
            ) : users.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500">No accounts found.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {users.map((account) => (
                  <div
                    key={account.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{account.name}</p>
                      <p className="truncate text-xs text-slate-500">{account.email}</p>
                      {account.department && (
                        <p className="mt-1 truncate text-xs text-slate-400">
                          {account.department}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {account.role === "admin" ? (
                        <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold capitalize text-slate-700">
                          Admin
                        </span>
                      ) : (
                        <select
                          aria-label={`Role for ${account.name}`}
                          value={account.role}
                          onChange={(event) =>
                            void updateUser(account.id, {
                              role: event.target.value as "student" | "instructor",
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold capitalize outline-none focus:border-blue-500"
                        >
                          <option value="student">Student</option>
                          <option value="instructor">Instructor</option>
                        </select>
                      )}
                      <button
                        disabled={account.role === "admin"}
                        aria-label={`${account.active ? "Deactivate" : "Reactivate"} ${account.name}`}
                        onClick={() =>
                          void updateUser(account.id, { active: !account.active })
                        }
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          account.active
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {account.active ? "Deactivate" : "Reactivate"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-700" />
                <h2 className="font-semibold">Create account</h2>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Assign a role based on the person’s school or faculty status.
                Share the initial password through a secure channel.
              </p>
            </div>

            <label className="block text-sm font-medium text-slate-700">
              Full name
              <input
                name="name"
                required
                minLength={2}
                maxLength={100}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                name="email"
                type="email"
                autoComplete="off"
                required
                maxLength={254}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Account type
              <select
                name="role"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Program or department
              <input
                name="department"
                maxLength={120}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Initial password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                Use at least 12 characters.
              </span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Creating account…" : "Create account"}
            </button>
          </form>
        </section>

        <section className="grid items-start gap-6 xl:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
              <Activity className="h-4 w-4 text-blue-700" />
              <div>
                <h2 className="font-semibold">Authentication & admin log</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Recent sign-ins, failed attempts, and account changes.
                </p>
              </div>
            </div>
            {activityLoading ? (
              <p className="px-5 py-6 text-sm text-slate-500">Loading activity…</p>
            ) : events.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">No activity recorded yet.</p>
            ) : (
              <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto">
                {events.map((event) => (
                  <li key={event.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">
                        {event.action.replaceAll("_", " ")}
                      </p>
                      <time className="text-xs text-slate-500">
                        {new Date(event.createdAt).toLocaleString()}
                      </time>
                    </div>
                    <p className="mt-1 break-all text-xs text-slate-600">
                      {event.actorEmail}
                      {event.targetEmail ? ` → ${event.targetEmail}` : ""}
                    </p>
                    {event.details && (
                      <p className="mt-1 text-xs text-slate-500">{event.details}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
              <Mail className="h-4 w-4 text-indigo-700" />
              <div>
                <h2 className="font-semibold">Email delivery</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Account notification delivery results.
                </p>
              </div>
            </div>
            {activityLoading ? (
              <p className="px-5 py-6 text-sm text-slate-500">Loading email history…</p>
            ) : notifications.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">No notification emails recorded yet.</p>
            ) : (
              <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto">
                {notifications.map((notification) => (
                  <li key={notification.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">{notification.subject}</p>
                      <span
                        className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                          notification.status === "sent"
                            ? "bg-emerald-50 text-emerald-700"
                            : notification.status === "failed"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {notification.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 break-all text-xs text-slate-600">
                      {notification.recipient} · {notification.event.replaceAll("_", " ")}
                    </p>
                    <time className="mt-1 block text-xs text-slate-500">
                      {new Date(notification.createdAt).toLocaleString()}
                    </time>
                    {notification.error && (
                      <p className="mt-1 break-words text-xs text-red-700">
                        {notification.error}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
