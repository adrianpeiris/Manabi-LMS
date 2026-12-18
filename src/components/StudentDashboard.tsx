"use client";

import React from "react";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  LogIn,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import type {
  Announcement,
  Course,
  Enrollment,
  LessonActivity,
  LoginEvent,
  Submission,
} from "@/lib/types";

interface StudentDashboardProps {
  studentName: string;
  courses: Course[];
  enrollments: Enrollment[];
  submissions: Submission[];
  announcements: Announcement[];
  loginEvents: LoginEvent[];
  lessonActivities: LessonActivity[];
  onOpenCourse: (courseId: string, lessonId?: string) => void;
  onOpenCatalog: () => void;
}

export default function StudentDashboard({
  studentName,
  courses,
  enrollments,
  submissions,
  announcements,
  loginEvents,
  lessonActivities,
  onOpenCourse,
  onOpenCatalog,
}: StudentDashboardProps) {
  const enrolledCourses = courses.filter((c) =>
    enrollments.some((e) => e.courseId === c.id)
  );

  // Upcoming unsubmitted deadlines
  const upcomingDeadlines = enrolledCourses
    .flatMap((c) =>
      c.modules.flatMap((m) =>
        m.lessons
          .filter((l) => l.dueDate)
          .map((l) => {
            const sub = submissions.find((s) => s.lessonId === l.id);
            return { course: c, lesson: l, submission: sub };
          })
      )
    )
    .sort((a, b) =>
      (a.lesson.dueDate ?? "").localeCompare(b.lesson.dueDate ?? "")
    );

  // Compute overall average grade across graded submissions
  const graded = submissions.filter(
    (s) => s.status === "graded" && s.score !== null
  );
  const avgPct =
    graded.length > 0
      ? Math.round(
          (graded.reduce((acc, s) => acc + (s.score ?? 0), 0) /
            Math.max(
              1,
              graded.reduce((acc, s) => acc + s.maxPoints, 0)
            )) *
            100
        )
      : 100;

  const totalCompleted = enrollments.reduce(
    (acc, e) => acc + e.completedLessonIds.length,
    0
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner & KPI Cards */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {studentName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Your enrolled courses, upcoming due dates, and AI-assisted study queue
          </p>
        </div>
        <button
          onClick={onOpenCatalog}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer shadow-sm"
        >
          <BookOpen className="h-4 w-4" />
          Browse Course Catalog
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            Enrolled Courses
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">
              {enrolledCourses.length}
            </span>
            <span className="text-xs text-blue-600 font-medium">Active</span>
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            Lessons Completed
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">
              {totalCompleted}
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            Current Grade Average
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">{avgPct}%</span>
            <Award className="h-4 w-4 text-indigo-600" />
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            Upcoming Deliverables
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">
              {upcomingDeadlines.filter((u) => !u.submission).length}
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
        </div>
      </div>

      {/* Main Grid: Enrolled Courses + Deadlines & Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: My Courses */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">My Courses</h2>
            <span className="text-xs text-slate-500">
              Click a course to open modules & lessons
            </span>
          </div>

          {enrolledCourses.length === 0 ? (
            <div className="rounded-xl bg-white border border-dashed border-slate-300 p-8 text-center">
              <p className="text-sm text-slate-600">
                You are not enrolled in any courses yet.
              </p>
              <button
                onClick={onOpenCatalog}
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Explore Course Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enrolledCourses.map((course) => {
                const enr = enrollments.find((e) => e.courseId === course.id)!;
                const allLessons = course.modules.flatMap((m) => m.lessons);
                const doneCount = enr.completedLessonIds.length;
                const pct =
                  allLessons.length > 0
                    ? Math.round((doneCount / allLessons.length) * 100)
                    : 0;
                const nextLesson =
                  allLessons.find(
                    (l) => !enr.completedLessonIds.includes(l.id)
                  ) ?? allLessons[0];

                return (
                  <div
                    key={course.id}
                    className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-blue-300 transition flex flex-col"
                  >
                    <div
                      className="h-2"
                      style={{ backgroundColor: course.accentColor }}
                    />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-700">
                            {course.code}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            {course.level}
                          </span>
                        </div>
                        <h3 className="mt-2 text-base font-bold text-slate-900 leading-snug">
                          {course.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Instructor: {course.instructorName}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600 font-medium">
                            Progress ({doneCount}/{allLessons.length} lessons)
                          </span>
                          <span className="font-semibold text-slate-900">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <button
                          onClick={() => onOpenCourse(course.id, nextLesson?.id)}
                          className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600 transition cursor-pointer"
                        >
                          <span>
                            {pct === 100 ? "Review Course" : "Continue Learning"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recent Learning & Login Activity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex items-center gap-2">
                <PlayCircle className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Recent Lesson Activity</h3>
              </div>
              {lessonActivities.length === 0 ? (
                <p className="text-xs text-slate-500">No lesson activity recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {lessonActivities.slice(0, 4).map((activity) => (
                    <button
                      key={activity.id}
                      onClick={() => onOpenCourse(activity.courseId, activity.lessonId)}
                      className="w-full rounded-lg border border-slate-200 p-3 text-left hover:border-blue-300 hover:bg-blue-50/30 transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-semibold text-blue-700">{activity.courseCode}</span>
                        <span className={`text-[10px] font-bold uppercase ${activity.action === "completed" || activity.action === "submitted" ? "text-emerald-700" : "text-slate-500"}`}>
                          {activity.action}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-800 truncate">{activity.lessonTitle}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{activity.timestamp} · {activity.durationMinutes ?? 0} min</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex items-center gap-2">
                <LogIn className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Recent Logins</h3>
              </div>
              {loginEvents.filter((event) => event.userName === studentName).slice(0, 4).map((event) => (
                <div key={event.id} className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">{event.timestamp}</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-500" title="Successful login" />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{event.device}</p>
                  <p className="text-[11px] text-slate-500">{event.location}</p>
                </div>
              ))}
            </div>
          </div>

          {/* AI Smart Study Priority Box */}
          <div className="rounded-xl bg-gradient-to-r from-indigo-50 via-blue-50 to-white border border-indigo-200 p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                Manabi AI Study Focus
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {upcomingDeadlines.find((u) => !u.submission)
                  ? `Recommended next step: complete "${upcomingDeadlines.find((u) => !u.submission)?.lesson.title}" in ${upcomingDeadlines.find((u) => !u.submission)?.course.code}. Use the Pre-Flight AI Rubric Coach before submitting to maximize your score.`
                  : "All scheduled deliverables are submitted! Revisit any reading lesson and click 'I'm lost here' on tricky paragraphs to deepen mastery."}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Deadlines & Announcements */}
        <div className="lg:col-span-4 space-y-5">
          {/* Upcoming Deadlines */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Upcoming Deadlines
              </h3>
            </div>
            <div className="space-y-2">
              {upcomingDeadlines.slice(0, 5).map(({ course, lesson, submission }) => (
                <button
                  key={lesson.id}
                  onClick={() => onOpenCourse(course.id, lesson.id)}
                  className="w-full text-left rounded-lg border border-slate-200 hover:border-blue-300 p-3 transition cursor-pointer bg-slate-50/50 hover:bg-blue-50/30"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-semibold text-blue-700">
                      {course.code}
                    </span>
                    <span
                      className={`font-medium ${
                        submission ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {submission
                        ? submission.status === "graded"
                          ? `Graded: ${submission.score}/${submission.maxPoints}`
                          : "Submitted"
                        : `Due ${lesson.dueDate}`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-800 truncate">
                    {lesson.title}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Course Announcements */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Announcements
              </h3>
            </div>
            <div className="space-y-2.5">
              {announcements.slice(0, 4).map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-semibold text-slate-700">
                      {ann.courseCode}
                    </span>
                    <span className="text-slate-400">{ann.createdAt}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{ann.title}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {ann.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
