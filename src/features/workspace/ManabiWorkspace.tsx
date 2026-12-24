"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Cpu,
  GraduationCap,
  LayoutDashboard,
  Library,
  LogOut,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type {
  Announcement,
  AssignmentDraft,
  ConfusionSignal,
  Course,
  DiscussionPost,
  Enrollment,
  LessonActivity,
  LoginEvent,
  Submission,
  StudentNotice,
  UserRole,
} from "@/types/lms";
import CourseCatalog from "@/features/workspace/CourseCatalog";
import CoursePlayer from "@/features/workspace/CoursePlayer";
import InstructorStudio from "@/features/workspace/InstructorStudio";
import NeuralSettingsModal from "@/features/workspace/NeuralSettingsModal";
import StudentDashboard from "@/features/workspace/StudentDashboard";

export interface LmsStatePayload {
  courses: Course[];
  enrollments: Enrollment[];
  submissions: Submission[];
  confusionSignals: ConfusionSignal[];
  discussions: DiscussionPost[];
  announcements: Announcement[];
  studentNotices: StudentNotice[];
  assignmentDrafts: AssignmentDraft[];
  loginEvents: LoginEvent[];
  lessonActivities: LessonActivity[];
  activeStudent: { id: string; name: string; email: string };
  aiConfigured: boolean;
  model: string;
}

type NavView =
  | "dashboard"
  | "catalog"
  | "course"
  | "gradebook"
  | "calendar"
  | "instructor";

export default function ManabiWorkspace({
  initialState,
  initialRole,
  onSignOut,
}: {
  initialState: LmsStatePayload;
  initialRole: "student" | "instructor";
  onSignOut?: () => void;
}) {
  const [state, setState] = useState<LmsStatePayload>(initialState);
  const role = initialRole;
  const [nav, setNav] = useState<NavView>(
    initialRole === "instructor" ? "instructor" : "dashboard"
  );
  const [activeCourseId, setActiveCourseId] = useState<string>(
    initialState.courses[0]?.id ?? ""
  );
  const [activeLessonId, setActiveLessonId] = useState<string>(
    initialState.courses[0]?.modules[0]?.lessons[0]?.id ?? ""
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [actionError, setActionError] = useState("");

  const studentEnrollments = useMemo(
    () =>
      state.enrollments.filter(
        (e) => e.studentId === state.activeStudent.id
      ),
    [state.enrollments, state.activeStudent.id]
  );

  const studentSubmissions = useMemo(
    () =>
      state.submissions.filter(
        (s) => s.studentId === state.activeStudent.id
      ),
    [state.submissions, state.activeStudent.id]
  );

  const activeCourse = useMemo(
    () =>
      state.courses.find((c) => c.id === activeCourseId) ?? state.courses[0],
    [state.courses, activeCourseId]
  );

  function syncFromUnknown(next: Record<string, unknown>) {
    if (Array.isArray(next.courses)) {
      setState(next as unknown as LmsStatePayload);
    }
  }

  const runAction = useCallback(async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      setActionError(
        typeof data.error === "string" ? data.error : "Unable to complete that action."
      );
      return data;
    }
    setActionError("");
    if (Array.isArray(data.courses)) {
      setState(data as unknown as LmsStatePayload);
    }
    return data;
  }, []);

  function openCourse(courseId: string, lessonId?: string) {
    const c = state.courses.find((x) => x.id === courseId);
    setActiveCourseId(courseId);
    const firstLes = c?.modules[0]?.lessons[0]?.id ?? "";
    setActiveLessonId(lessonId || firstLes);
    setNav("course");
  }

  function switchRole(nextRole: UserRole) {
    if (nextRole === role) {
      setNav(nextRole === "instructor" ? "instructor" : "dashboard");
    }
  }

  // Global deadlines for Calendar view
  const calendarItems = useMemo(() => {
    const enrolledIds = new Set(studentEnrollments.map((e) => e.courseId));
    return state.courses
      .filter((c) => enrolledIds.has(c.id))
      .flatMap((c) =>
        c.modules.flatMap((m) =>
          m.lessons
            .filter((l) => l.dueDate)
            .map((l) => ({
              course: c,
              lesson: l,
              submission: studentSubmissions.find((s) => s.lessonId === l.id),
            }))
        )
      )
      .sort((a, b) =>
        (a.lesson.dueDate ?? "").localeCompare(b.lesson.dueDate ?? "")
      );
  }, [state.courses, studentEnrollments, studentSubmissions]);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Persistent LMS Left Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-slate-900">
              Manabi LMS
            </div>
            <div className="text-[11px] text-slate-500">
              AI-Native Learning Platform
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {role === "student" && (
            <button
              onClick={() => setNav("dashboard")}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                nav === "dashboard"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>
          )}

          {role === "student" && (
            <button
              onClick={() => setNav("catalog")}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                nav === "catalog"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Library className="h-4 w-4" />
              Course Catalog
            </button>
          )}

          {role === "student" && (
            <button
              onClick={() => setNav("gradebook")}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                nav === "gradebook"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Award className="h-4 w-4" />
              Grades & Transcript
            </button>
          )}

          {role === "student" && (
            <button
              onClick={() => setNav("calendar")}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                nav === "calendar"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Calendar className="h-4 w-4" />
              Calendar & Deadlines
            </button>
          )}

          {role === "student" && (
            <>
              <div className="pt-4 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Enrolled Courses
              </div>
              {state.courses
                .filter((c) => studentEnrollments.some((e) => e.courseId === c.id))
                .map((c) => (
              <button
                key={c.id}
                onClick={() => openCourse(c.id)}
                className={`w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs cursor-pointer text-left ${
                  nav === "course" && activeCourse?.id === c.id
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: c.accentColor }}
                />
                <span className="truncate">{c.code}: {c.title}</span>
              </button>
                ))}
            </>
          )}

          {role === "instructor" && (
            <>
              <div className="pt-4 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Teaching
              </div>
              <button
                onClick={() => switchRole("instructor")}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                  nav === "instructor"
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Instructor Studio
              </button>
            </>
          )}
        </nav>

        <div className="p-3 border-t border-slate-200 text-[11px] text-slate-500">
          Signed in as{" "}
          <span className="font-semibold text-slate-800">
            {state.activeStudent.name}
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600 md:hidden" />
            <span className="text-xs font-semibold text-slate-600">
              {nav === "dashboard" && "Student Dashboard"}
              {nav === "catalog" && "Course Catalog"}
              {nav === "course" && `${activeCourse?.code} · Course Workspace`}
              {nav === "gradebook" && "Academic Gradebook & Transcript"}
              {nav === "calendar" && "Deadlines & Schedule"}
              {nav === "instructor" && "Instructor Teaching Studio"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold capitalize text-slate-700">
              {role === "student" ? (
                <UserCheck className="h-3.5 w-3.5" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              )}
              {role}
            </div>

            <button
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400 px-3 py-1.5 text-xs font-mono font-semibold text-slate-700 cursor-pointer"
            >
              <Cpu
                className={`h-3.5 w-3.5 ${
                  state.aiConfigured ? "text-emerald-600" : "text-amber-600"
                }`}
              />
              {state.aiConfigured ? "GEMINI LIVE" : "LOCAL AI"}
            </button>
            {onSignOut && (
              <button
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            )}
          </div>
        </header>

        {actionError && (
          <p
            role="alert"
            className="mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7"
          >
            {actionError}
          </p>
        )}

        <main className="flex-1 p-5 sm:p-7 max-w-7xl w-full mx-auto">
          {nav === "dashboard" && (
            <StudentDashboard
              studentName={state.activeStudent.name}
              courses={state.courses}
              enrollments={studentEnrollments}
              submissions={studentSubmissions}
              announcements={state.announcements}
              loginEvents={state.loginEvents}
              lessonActivities={state.lessonActivities.filter(
                (activity) => activity.userId === state.activeStudent.id
              )}
              studentNotices={state.studentNotices}
              assignmentDrafts={state.assignmentDrafts}
              onOpenCourse={openCourse}
              onOpenCatalog={() => setNav("catalog")}
            />
          )}

          {nav === "catalog" && (
            <CourseCatalog
              courses={state.courses}
              enrollments={studentEnrollments}
              onEnrollToggle={async (courseId, enroll) => {
                await runAction({
                  action: enroll ? "enroll" : "unenroll",
                  courseId,
                });
              }}
              onOpenCourse={(cid) => openCourse(cid)}
            />
          )}

          {nav === "course" && activeCourse && (
            <CoursePlayer
              course={activeCourse}
              studentId={state.activeStudent.id}
              enrollment={studentEnrollments.find(
                (e) => e.courseId === activeCourse.id
              )}
              submissions={studentSubmissions}
              assignmentDrafts={state.assignmentDrafts}
              discussions={state.discussions.filter(
                (d) => d.courseId === activeCourse.id
              )}
              activeLessonId={activeLessonId}
              onSelectLesson={setActiveLessonId}
              onAction={runAction}
              onStateSync={syncFromUnknown}
            />
          )}

          {nav === "gradebook" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">
                Global Gradebook & Transcript
              </h1>
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="px-5 py-3">Course</th>
                      <th className="px-5 py-3">Deliverable</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentSubmissions.map((s) => {
                      const c = state.courses.find((x) => x.id === s.courseId);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="px-5 py-3.5 font-mono font-semibold text-blue-700">
                            {c?.code ?? "COURSE"}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-slate-900">
                            {s.lessonTitle}
                            {s.instructorFeedback && (
                              <div className="text-[11px] font-normal text-slate-500">
                                {s.instructorFeedback}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3.5 capitalize">{s.status}</td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold">
                            {s.score !== null
                              ? `${s.score}/${s.maxPoints}`
                              : "Pending"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {nav === "calendar" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">
                Course Deadlines & Schedule
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {calendarItems.map(({ course, lesson, submission }) => (
                  <button
                    key={lesson.id}
                    onClick={() => openCourse(course.id, lesson.id)}
                    className="rounded-xl bg-white border border-slate-200 p-4 text-left hover:border-blue-400 transition cursor-pointer shadow-xs"
                  >
                    <div className="flex justify-between text-xs">
                      <span className="font-mono font-bold text-blue-700">
                        {course.code}
                      </span>
                      <span className="font-semibold text-amber-700">
                        Due {lesson.dueDate}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                      {lesson.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {submission
                        ? `Status: ${submission.status}`
                        : "Not yet submitted — click to open"}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {nav === "instructor" && (
            <InstructorStudio
              courses={state.courses}
              enrollments={state.enrollments}
              submissions={state.submissions}
              confusionSignals={state.confusionSignals}
              lessonActivities={state.lessonActivities}
              onAction={runAction}
              onStateSync={syncFromUnknown}
            />
          )}
        </main>
      </div>

      <NeuralSettingsModal
        open={settingsOpen}
        aiConfigured={state.aiConfigured}
        currentModel={state.model}
        onClose={() => setSettingsOpen(false)}
        onAction={runAction}
      />
    </div>
  );
}
