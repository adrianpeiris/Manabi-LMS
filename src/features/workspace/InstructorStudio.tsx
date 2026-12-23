"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookPlus,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Megaphone,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  AiGradeResult,
  ConfusionSignal,
  Course,
  Enrollment,
  LessonType,
  RubricCriterion,
  RubricScore,
  Submission,
} from "@/types/lms";

interface InstructorStudioProps {
  courses: Course[];
  enrollments: Enrollment[];
  submissions: Submission[];
  confusionSignals: ConfusionSignal[];
  onAction: (payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
  onStateSync: (state: Record<string, unknown>) => void;
}

type StudioTab = "grading" | "heatmap" | "builder";

export default function InstructorStudio({
  courses,
  enrollments,
  submissions,
  confusionSignals,
  onAction,
  onStateSync,
}: InstructorStudioProps) {
  const [tab, setTab] = useState<StudioTab>("grading");

  // Grading state
  const [selectedSubId, setSelectedSubId] = useState<string>(
    submissions.find((s) => s.status === "pending")?.id ?? submissions[0]?.id ?? ""
  );
  const [aiGrading, setAiGrading] = useState(false);
  const [gradeScore, setGradeScore] = useState<string>("");
  const [gradeFeedback, setGradeFeedback] = useState<string>("");
  const [draftRubric, setDraftRubric] = useState<RubricScore[] | undefined>(undefined);

  // AI Course Builder state
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("Computer Science & AI");
  const [courseLevel, setCourseLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [syllabusNotes, setSyllabusNotes] = useState("");
  const [generatingCourse, setGeneratingCourse] = useState(false);

  // Manual Add Lesson + Announcement state
  const [targetCourseId, setTargetCourseId] = useState(courses[0]?.id ?? "");
  const [targetModuleId, setTargetModuleId] = useState(
    courses[0]?.modules[0]?.id ?? ""
  );
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonType, setLessonType] = useState<LessonType>("reading");
  const [lessonContent, setLessonContent] = useState("");
  const [rubricDraft, setRubricDraft] = useState<RubricCriterion[]>([
    {
      id: "instructor-rubric-1",
      title: "Conceptual Accuracy",
      description: "Accurately explain the core concepts and mechanisms.",
      maxPoints: 50,
    },
    {
      id: "instructor-rubric-2",
      title: "Evidence & Reasoning",
      description: "Support conclusions with relevant evidence and clear reasoning.",
      maxPoints: 50,
    },
  ]);
  const [detailCourseId, setDetailCourseId] = useState(courses[0]?.id ?? "");
  const [courseDescription, setCourseDescription] = useState(
    courses[0]?.description ?? ""
  );
  const [learningOutcomesText, setLearningOutcomesText] = useState(
    courses[0]?.learningOutcomes?.join("\n") ?? ""
  );
  const [coursePrerequisites, setCoursePrerequisites] = useState(
    courses[0]?.prerequisites ?? ""
  );
  const [estimatedHours, setEstimatedHours] = useState(
    String(courses[0]?.estimatedHours ?? "")
  );
  const [targetAudience, setTargetAudience] = useState(
    courses[0]?.targetAudience ?? ""
  );

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  const detailCourse = courses.find((course) => course.id === detailCourseId);
  const selectedSub =
    submissions.find((s) => s.id === selectedSubId) ?? submissions[0];

  const pendingCount = submissions.filter((s) => s.status === "pending").length;

  useEffect(() => {
    setCourseDescription(detailCourse?.description ?? "");
    setLearningOutcomesText(detailCourse?.learningOutcomes?.join("\n") ?? "");
    setCoursePrerequisites(detailCourse?.prerequisites ?? "");
    setEstimatedHours(String(detailCourse?.estimatedHours ?? ""));
    setTargetAudience(detailCourse?.targetAudience ?? "");
  }, [detailCourseId, courses, detailCourse]);

  async function runAiCoGrader(subId: string) {
    setAiGrading(true);
    try {
      const res = await fetch("/api/ai/autograde", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: subId }),
      });
      const data = (await res.json()) as {
        result: AiGradeResult;
        state: Record<string, unknown>;
      };
      setGradeScore(String(data.result.suggestedScore));
      setGradeFeedback(data.result.feedback);
      setDraftRubric(data.result.rubricBreakdown);
      onStateSync(data.state);
    } finally {
      setAiGrading(false);
    }
  }

  async function publishGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSub) return;
    await onAction({
      action: "grade_submission",
      submissionId: selectedSub.id,
      score: Number(gradeScore || selectedSub.aiSuggestedScore || 0),
      feedback: gradeFeedback || selectedSub.aiSuggestedFeedback || "",
      rubricBreakdown: draftRubric ?? selectedSub.aiSuggestedRubric,
    });
  }

  async function handleGenerateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!courseTitle.trim() || generatingCourse) return;
    setGeneratingCourse(true);
    try {
      const res = await fetch("/api/ai/course", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle,
          category: courseCategory,
          level: courseLevel,
          syllabusNotes,
        }),
      });
      const data = (await res.json()) as { state: Record<string, unknown> };
      onStateSync(data.state);
      setCourseTitle("");
      setSyllabusNotes("");
    } finally {
      setGeneratingCourse(false);
    }
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!lessonTitle.trim()) return;
    const rubric =
      lessonType === "assignment"
        ? rubricDraft.map((criterion) => ({
            ...criterion,
            title: criterion.title.trim(),
            description: criterion.description.trim(),
            maxPoints: Math.round(criterion.maxPoints),
          }))
        : undefined;
    await onAction({
      action: "add_lesson",
      courseId: targetCourseId,
      moduleId: targetModuleId,
      title: lessonTitle,
      type: lessonType,
      content: lessonContent,
      rubric,
    });
    setLessonTitle("");
    setLessonContent("");
  }

  async function handleSaveCourseDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!detailCourse) return;
    await onAction({
      action: "update_course",
      courseId: detailCourse.id,
      description: courseDescription,
      learningOutcomes: learningOutcomesText
        .split("\n")
        .map((outcome) => outcome.trim())
        .filter(Boolean),
      prerequisites: coursePrerequisites,
      estimatedHours: Number(estimatedHours),
      targetAudience,
    });
  }

  async function handlePostAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    await onAction({
      action: "add_announcement",
      courseId: targetCourseId,
      title: annTitle,
      body: annBody,
    });
    setAnnTitle("");
    setAnnBody("");
  }

  const targetCourse =
    courses.find((c) => c.id === targetCourseId) ?? courses[0];
  const rubricTotal = rubricDraft.reduce(
    (total, criterion) => total + (Number(criterion.maxPoints) || 0),
    0
  );

  return (
    <div className="space-y-5">
      {/* Studio Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold uppercase text-indigo-700">
            Instructor & Course Admin Studio
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Teaching Command Center
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
          <button
            onClick={() => setTab("grading")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === "grading"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Grading Queue ({pendingCount} pending)
          </button>
          <button
            onClick={() => setTab("heatmap")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === "heatmap"
                ? "bg-amber-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Class Confusion Heatmap & Roster
          </button>
          <button
            onClick={() => setTab("builder")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === "builder"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookPlus className="h-3.5 w-3.5" />
            AI Course & Module Builder
          </button>
        </div>
      </div>

      {/* TAB 1: GRADING QUEUE + AI RUBRIC CO-GRADER */}
      {tab === "grading" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Submission List */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs h-fit">
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 text-xs font-bold text-slate-800">
              Student Submissions ({submissions.length})
            </div>
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {submissions.map((sub) => {
                const active = sub.id === selectedSub?.id;
                return (
                  <button
                    key={sub.id}
                    onClick={() => {
                      setSelectedSubId(sub.id);
                      setGradeScore(
                        sub.score !== null
                          ? String(sub.score)
                          : sub.aiSuggestedScore !== undefined
                          ? String(sub.aiSuggestedScore)
                          : ""
                      );
                      setGradeFeedback(
                        sub.instructorFeedback || sub.aiSuggestedFeedback || ""
                      );
                      setDraftRubric(sub.rubricBreakdown ?? sub.aiSuggestedRubric);
                    }}
                    className={`w-full text-left p-4 transition cursor-pointer ${
                      active
                        ? "bg-blue-50/70 border-l-4 border-l-blue-600"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        {sub.studentName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          sub.status === "graded"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {sub.status === "graded"
                          ? `${sub.score}/${sub.maxPoints}`
                          : "Needs Grade"}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-700 mt-1 truncate">
                      {sub.lessonTitle}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Submitted {sub.submittedAt}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submission Inspector & AI Rubric Co-Grader */}
          <div className="lg:col-span-7">
            {selectedSub && (
              <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedSub.studentName} — {selectedSub.lessonTitle}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Max Points: {selectedSub.maxPoints} · Submitted{" "}
                      {selectedSub.submittedAt}
                    </p>
                  </div>

                  <button
                    onClick={() => runAiCoGrader(selectedSub.id)}
                    disabled={aiGrading}
                    title={
                      selectedSub.type === "quiz"
                        ? "AI reviews each answer against the quiz key; the automatic score remains authoritative."
                        : "AI evaluates the submission against its rubric for instructor review."
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiGrading
                      ? "Evaluating Rubric..."
                      : selectedSub.type === "quiz" &&
                        selectedSub.content.startsWith('{"kind":"quiz_attempt"')
                      ? "AI Review Quiz Answers"
                      : "AI Grade Against Rubric"}
                  </button>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-800 leading-relaxed">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Student Response
                  </div>
                  {selectedSub.content}
                </div>

                {/* Criterion-by-Criterion Rubric Breakdown */}
                {(draftRubric ??
                  selectedSub.rubricBreakdown ??
                  selectedSub.aiSuggestedRubric) && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-indigo-800">
                      AI Criterion-by-Criterion Rubric Evidence
                    </div>
                    {(
                      draftRubric ??
                      selectedSub.rubricBreakdown ??
                      selectedSub.aiSuggestedRubric ??
                      []
                    ).map((rb) => (
                      <div
                        key={rb.criterionId}
                        className="rounded-lg bg-indigo-50/50 border border-indigo-200 p-3 text-xs"
                      >
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{rb.criterionTitle}</span>
                          <span className="text-indigo-700">
                            {rb.awarded} / {rb.maxPoints} pts
                          </span>
                        </div>
                        <p className="text-slate-600 mt-1">{rb.comment}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={publishGrade} className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Final Score (/{selectedSub.maxPoints})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={selectedSub.maxPoints}
                        value={gradeScore}
                        onChange={(e) => setGradeScore(e.target.value)}
                        placeholder={String(
                          selectedSub.score ?? selectedSub.aiSuggestedScore ?? ""
                        )}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Instructor Feedback
                      </label>
                      <input
                        value={gradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                        placeholder="Edit AI feedback or write your own..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Publish Final Grade to Gradebook
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CLASS CONFUSION HEATMAP & AT-RISK ROSTER */}
      {tab === "heatmap" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Paragraph-Level Class Confusion Heatmap */}
          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Live Paragraph-Level Class Confusion Heatmap
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">
                Triggered whenever students click &ldquo;I&apos;m lost here&rdquo;
              </span>
            </div>

            <div className="space-y-3">
              {[...confusionSignals]
                .sort((a, b) => b.count - a.count)
                .map((sig) => {
                  const course = courses.find((c) => c.id === sig.courseId);
                  const pct = Math.min(100, sig.count * 6);
                  return (
                    <div
                      key={sig.id}
                      className="rounded-lg border border-slate-200 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-blue-700">
                          {course?.code ?? "COURSE"} · {sig.lessonTitle}
                        </span>
                        <span className="rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 text-[11px] font-bold">
                          {sig.count} confusion flags ({sig.lastReportedAt})
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900">
                        Paragraph: &ldquo;{sig.sectionHeading}&rdquo;
                      </p>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-rose-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Student Roster & At-Risk Radar */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Student Roster & At-Risk Radar
              </h3>
            </div>

            <div className="space-y-2.5">
              {enrollments.map((enr) => {
                const course = courses.find((c) => c.id === enr.courseId);
                const total =
                  course?.modules.reduce((a, m) => a + m.lessons.length, 0) ?? 1;
                const pct = Math.round(
                  (enr.completedLessonIds.length / Math.max(1, total)) * 100
                );
                const atRisk = pct < 35;

                return (
                  <div
                    key={enr.id}
                    className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {enr.studentName}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-600">
                          {course?.code}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {enr.studentEmail} · {enr.completedLessonIds.length}/{total} lessons
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        atRisk
                          ? "bg-rose-100 text-rose-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {atRisk && <AlertTriangle className="h-3 w-3" />}
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AI COURSE & MODULE BUILDER */}
      {tab === "builder" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveCourseDetails}
            className="rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Course Information
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Add clear outcomes, prerequisites, and audience details for learners.
                </p>
              </div>
              <select
                value={detailCourseId}
                onChange={(e) => setDetailCourseId(e.target.value)}
                className="min-w-56 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                disabled={courses.length === 0}
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code}: {course.title}
                  </option>
                ))}
              </select>
            </div>

            {detailCourse ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Course Description
                    </label>
                    <textarea
                      rows={3}
                      value={courseDescription}
                      onChange={(e) => setCourseDescription(e.target.value)}
                      placeholder="Describe the course scope, skills, and learning experience."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Learning Outcomes (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={learningOutcomesText}
                      onChange={(e) => setLearningOutcomesText(e.target.value)}
                      placeholder={"Explain key concepts\nApply methods to a practical problem"}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Prerequisites
                    </label>
                    <input
                      value={coursePrerequisites}
                      onChange={(e) => setCoursePrerequisites(e.target.value)}
                      placeholder="Knowledge or courses recommended first"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Estimated Study Hours
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={estimatedHours}
                      onChange={(e) => setEstimatedHours(e.target.value)}
                      placeholder="e.g. 24"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Intended Audience
                    </label>
                    <input
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      placeholder="e.g. Undergraduate learners"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                  >
                    Save Course Information
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Create a course first to add course information.
              </p>
            )}
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 1-Click AI Full-Course Architect */}
          <form
            onSubmit={handleGenerateCourse}
            className="lg:col-span-6 rounded-xl bg-white border border-indigo-200 p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                AI Full-Course Architect (Generates Modules, Quizzes & Rubrics)
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Course Title
                </label>
                <input
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="e.g., Quantum Cryptography & Post-Quantum TLS"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    value={courseCategory}
                    onChange={(e) => setCourseCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Level
                  </label>
                  <select
                    value={courseLevel}
                    onChange={(e) =>
                      setCourseLevel(
                        e.target.value as "Beginner" | "Intermediate" | "Advanced"
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Syllabus / Topics / Learning Outcomes
                </label>
                <textarea
                  rows={4}
                  value={syllabusNotes}
                  onChange={(e) => setSyllabusNotes(e.target.value)}
                  placeholder="Paste rough syllabus topics, readings, or objectives..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={generatingCourse || !courseTitle.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {generatingCourse
                  ? "Building Full Course Curriculum..."
                  : "Generate & Publish Complete LMS Course"}
              </button>
            </div>
          </form>

          {/* Manual Lesson Authoring & Announcements */}
          <div className="lg:col-span-6 space-y-5">
            <form
              onSubmit={handleAddLesson}
              className="rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Add Lesson / Assignment to Existing Module
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={targetCourseId}
                  onChange={(e) => {
                    const cid = e.target.value;
                    setTargetCourseId(cid);
                    const c = courses.find((x) => x.id === cid);
                    if (c?.modules[0]) setTargetModuleId(c.modules[0].id);
                  }}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}: {c.title}
                    </option>
                  ))}
                </select>

                <select
                  value={targetModuleId}
                  onChange={(e) => setTargetModuleId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                >
                  {targetCourse?.modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <input
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Lesson title..."
                  className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
                <select
                  value={lessonType}
                  onChange={(e) => setLessonType(e.target.value as LessonType)}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                >
                  <option value="reading">Reading</option>
                  <option value="assignment">Assignment</option>
                  <option value="oral_defense">Oral Check</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={lessonContent}
                onChange={(e) => setLessonContent(e.target.value)}
                placeholder="Lesson body, assignment prompt, or oral question..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />

              {lessonType === "assignment" && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-indigo-900">
                        AI Co-Grading Criteria
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        The AI co-grader will evaluate each criterion; instructors review before publishing.
                      </p>
                    </div>
                    <span className="text-xs font-bold text-indigo-800">
                      Total: {rubricTotal} pts
                    </span>
                  </div>

                  {rubricDraft.map((criterion, index) => (
                    <div
                      key={criterion.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2"
                    >
                      <input
                        value={criterion.title}
                        onChange={(e) =>
                          setRubricDraft((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, title: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="Criterion name"
                        aria-label={`Criterion ${index + 1} name`}
                        className="sm:col-span-4 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                      />
                      <input
                        value={criterion.description}
                        onChange={(e) =>
                          setRubricDraft((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, description: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="What strong work demonstrates"
                        aria-label={`Criterion ${index + 1} description`}
                        className="sm:col-span-6 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                      />
                      <div className="sm:col-span-2 flex gap-1">
                        <input
                          type="number"
                          min="1"
                          value={criterion.maxPoints}
                          onChange={(e) =>
                            setRubricDraft((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, maxPoints: Number(e.target.value) }
                                  : item
                              )
                            )
                          }
                          aria-label={`Criterion ${index + 1} points`}
                          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-2 text-xs text-slate-900"
                        />
                        {rubricDraft.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setRubricDraft((current) =>
                                current.filter((_, itemIndex) => itemIndex !== index)
                              )
                            }
                            aria-label={`Remove criterion ${index + 1}`}
                            className="rounded-lg px-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setRubricDraft((current) => [
                        ...current,
                        {
                          id: `instructor-rubric-${Date.now()}`,
                          title: "",
                          description: "",
                          maxPoints: 10,
                        },
                      ])
                    }
                    className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                  >
                    + Add criterion
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  !lessonTitle.trim() ||
                  (lessonType === "assignment" &&
                    (rubricDraft.length === 0 ||
                      rubricDraft.some(
                        (criterion) =>
                          !criterion.title.trim() ||
                          !criterion.description.trim() ||
                          !Number.isFinite(criterion.maxPoints) ||
                          criterion.maxPoints < 1
                      )))
                }
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
              >
                Add Lesson to Module
              </button>
            </form>

            <form
              onSubmit={handlePostAnnouncement}
              className="rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Post Course Announcement
                </h3>
              </div>
              <input
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement headline..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
              <textarea
                rows={2}
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Message to enrolled students..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
              <button
                type="submit"
                disabled={!annTitle.trim() || !annBody.trim()}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                Broadcast Announcement
              </button>
            </form>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
