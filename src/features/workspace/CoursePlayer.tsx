"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  AssignmentDraft,
  Course,
  DiscussionPost,
  Enrollment,
  OralEvalResult,
  ParagraphLensResult,
  PreFlightCoachResult,
  Submission,
} from "@/types/lms";

interface CoursePlayerProps {
  course: Course;
  studentId: string;
  enrollment?: Enrollment;
  submissions: Submission[];
  assignmentDrafts: AssignmentDraft[];
  discussions: DiscussionPost[];
  activeLessonId: string;
  onSelectLesson: (lessonId: string) => void;
  onAction: (payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
  onStateSync: (state: Record<string, unknown>) => void;
}

type CourseTab = "content" | "discussions" | "grades";

export default function CoursePlayer({
  course,
  studentId,
  enrollment,
  submissions,
  assignmentDrafts,
  discussions,
  activeLessonId,
  onSelectLesson,
  onAction,
  onStateSync,
}: CoursePlayerProps) {
  const [courseTab, setCourseTab] = useState<CourseTab>("content");

  // Paragraph confusion lens state
  const [activeLensSectionId, setActiveLensSectionId] = useState<string | null>(null);
  const [lensChoice, setLensChoice] = useState("Everyday Real-World Analogy");
  const [lensResult, setLensResult] = useState<ParagraphLensResult | null>(null);
  const [lensLoading, setLensLoading] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<{
    correct: number;
    total: number;
    score: number;
    maxPoints: number;
  } | null>(null);

  // Assignment + Pre-Flight AI Coach state
  const [draft, setDraft] = useState("");
  const [draftTouched, setDraftTouched] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [draftSaveError, setDraftSaveError] = useState("");
  const [preflight, setPreflight] = useState<PreFlightCoachResult | null>(null);
  const [preflightLoading, setPreflightLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Oral Mastery Check state
  const [oralText, setOralText] = useState("");
  const [oralResult, setOralResult] = useState<OralEvalResult | null>(null);
  const [oralLoading, setOralLoading] = useState(false);
  const [listening, setListening] = useState(false);

  // Discussions state
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");
  const [posting, setPosting] = useState(false);

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const activeLesson =
    allLessons.find((l) => l.id === activeLessonId) ?? allLessons[0];
  const completedSet = new Set(enrollment?.completedLessonIds ?? []);
  const existingSubmission = submissions.find(
    (s) => s.courseId === course.id && s.lessonId === activeLesson?.id
  );
  const existingDraft = assignmentDrafts.find(
    (item) => item.courseId === course.id && item.lessonId === activeLesson?.id
  );
  const lessonKey = `${course.id}:${activeLesson?.id ?? ""}`;
  const initializedLessonKey = useRef("");

  useEffect(() => {
    if (!activeLesson || initializedLessonKey.current === lessonKey) return;
    initializedLessonKey.current = lessonKey;
    setActiveLensSectionId(null);
    setLensResult(null);
    setQuizAnswers({});
    setQuizFeedback(null);
    setPreflight(null);
    setOralResult(null);
    setDraft(existingDraft?.content ?? existingSubmission?.content ?? "");
    setDraftTouched(false);
    setDraftSaved(Boolean(existingDraft?.content));
    setDraftSaveError("");
    setOralText("");
  }, [
    activeLesson,
    existingDraft?.content,
    existingSubmission?.content,
    lessonKey,
  ]);

  useEffect(() => {
    if (!draftTouched || activeLesson?.type !== "assignment") return;
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      try {
        const result = await onAction({
          action: "save_assignment_draft",
          courseId: course.id,
          lessonId: activeLesson.id,
          content: draft,
        });
        if (cancelled) return;
        if (typeof result.error === "string") {
          setDraftSaveError(result.error);
          setDraftSaved(false);
          return;
        }
        setDraftSaveError("");
        setDraftSaved(Boolean(draft.trim()));
      } catch {
        if (!cancelled) {
          setDraftSaveError("Could not save this draft. Check your connection and try again.");
          setDraftSaved(false);
        }
      }
    }, 700);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [activeLesson?.id, activeLesson?.type, course.id, draft, draftTouched, lessonKey, onAction]);

  async function handleConfusionLens(
    sectionId: string,
    sectionHeading: string,
    sectionBody: string,
    lens: string
  ) {
    if (!activeLesson) return;
    setActiveLensSectionId(sectionId);
    setLensChoice(lens);
    setLensLoading(true);
    try {
      const res = await fetch("/api/ai/lens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          lessonId: activeLesson.id,
          lessonTitle: activeLesson.title,
          sectionId,
          sectionHeading,
          sectionBody,
          lens,
        }),
      });
      const data = (await res.json()) as {
        result: ParagraphLensResult;
        state: Record<string, unknown>;
      };
      setLensResult(data.result);
      onStateSync(data.state);
    } finally {
      setLensLoading(false);
    }
  }

  async function handleQuizSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLesson) return;
    const res = await onAction({
      action: "submit_quiz",
      courseId: course.id,
      lessonId: activeLesson.id,
      answers: quizAnswers,
    });
    if (res.quizResult) {
      setQuizFeedback(
        res.quizResult as {
          correct: number;
          total: number;
          score: number;
          maxPoints: number;
        }
      );
    }
  }

  async function handlePreFlightCheck() {
    if (!activeLesson || !draft.trim()) return;
    setPreflightLoading(true);
    try {
      const res = await fetch("/api/ai/preflight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          lessonId: activeLesson.id,
          draft,
        }),
      });
      const data = (await res.json()) as { result: PreFlightCoachResult };
      setPreflight(data.result);
    } finally {
      setPreflightLoading(false);
    }
  }

  async function handleAssignmentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLesson || !draft.trim()) return;
    setSubmitting(true);
    try {
      const result = await onAction({
        action: "submit_assignment",
        courseId: course.id,
        lessonId: activeLesson.id,
        content: draft,
      });
      if (Array.isArray(result.courses)) {
        setDraftTouched(false);
        setDraftSaved(false);
        setDraftSaveError("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function startMic() {
    const Win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SR = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript ?? "";
      setOralText((prev) => (prev ? `${prev} ${t}` : t));
    };
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function handleOralSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLesson || !oralText.trim()) return;
    setOralLoading(true);
    try {
      const res = await fetch("/api/ai/oral", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          lessonId: activeLesson.id,
          responseText: oralText,
        }),
      });
      const data = (await res.json()) as {
        result: OralEvalResult;
        state: Record<string, unknown>;
      };
      setOralResult(data.result);
      onStateSync(data.state);
    } finally {
      setOralLoading(false);
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!postTitle.trim() || !postBody.trim()) return;
    setPosting(true);
    try {
      await onAction({
        action: "add_discussion",
        courseId: course.id,
        title: postTitle,
        body: postBody,
        authorRole: "student",
      });
      setPostTitle("");
      setPostBody("");
    } finally {
      setPosting(false);
    }
  }

  const courseSubmissions = submissions.filter((s) => s.courseId === course.id);
  const gradableLessons = allLessons.filter((l) => l.type !== "reading");

  return (
    <div className="space-y-4">
      {/* Course Header + Inner Tabs */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700">
              {course.code}
            </span>
            <span className="text-xs text-slate-500">
              {course.instructorName} · {course.level}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            {course.title}
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: "content", label: "Modules & Lessons", icon: BookOpen },
              { id: "discussions", label: "Discussions & AI TA", icon: MessageSquare },
              { id: "grades", label: "Grades & Certificate", icon: Award },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = courseTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setCourseTab(tab.id)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MODULES & LESSON PLAYER */}
      {courseTab === "content" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Module Tree */}
          <aside className="lg:col-span-4 space-y-3">
            {course.modules.map((mod) => (
              <div
                key={mod.id}
                className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs"
              >
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-3">
                  <h3 className="text-xs font-bold text-slate-900">
                    {mod.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {mod.description}
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {mod.lessons.map((les) => {
                    const isActive = les.id === activeLesson?.id;
                    const isDone = completedSet.has(les.id);
                    return (
                      <button
                        key={les.id}
                        onClick={() => onSelectLesson(les.id)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition cursor-pointer ${
                          isActive
                            ? "bg-blue-50/80 border-l-4 border-l-blue-600"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            isDone ? "text-emerald-600" : "text-slate-300"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {les.title}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="capitalize">
                              {les.type.replace("_", " ")}
                            </span>
                            <span>·</span>
                            <span>{les.durationMinutes} min</span>
                            {les.points && <span>· {les.points} pts</span>}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </aside>

          {/* Center Lesson Workspace */}
          <div className="lg:col-span-8">
            {activeLesson && (
              <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-xs space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                      {activeLesson.type.replace("_", " ")}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 mt-1.5">
                      {activeLesson.title}
                    </h2>
                    {activeLesson.dueDate && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Due {activeLesson.dueDate} · {activeLesson.points} Points
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() =>
                      onAction({
                        action: "toggle_lesson",
                        courseId: course.id,
                        lessonId: activeLesson.id,
                        completed: !completedSet.has(activeLesson.id),
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer border ${
                      completedSet.has(activeLesson.id)
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {completedSet.has(activeLesson.id)
                      ? "Completed"
                      : "Mark Complete"}
                  </button>
                </div>

                {/* READING LESSON + PARAGRAPH CONFUSION LENS */}
                {activeLesson.type === "reading" && (
                  <div className="space-y-5">
                    {activeLesson.sections?.map((sec) => {
                      const lensOpen = activeLensSectionId === sec.id;
                      return (
                        <div
                          key={sec.id}
                          className="rounded-xl border border-slate-200 p-5 space-y-3 bg-slate-50/40"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {sec.heading}
                            </h3>
                            <button
                              onClick={() =>
                                handleConfusionLens(
                                  sec.id,
                                  sec.heading,
                                  sec.body,
                                  lensChoice
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                            >
                              <HelpCircle className="h-3.5 w-3.5" />
                              I&apos;m lost here (AI Explain)
                            </button>
                          </div>

                          <p className="text-sm text-slate-700 leading-relaxed">
                            {sec.body}
                          </p>

                          <div className="rounded-lg bg-blue-50/70 border border-blue-200 px-3.5 py-2 text-xs text-blue-900">
                            <b>Key Takeaway:</b> {sec.keyTakeaway}
                          </div>

                          {/* AI Tailored Paragraph Lens Drawer */}
                          {lensOpen && (
                            <div className="rounded-xl bg-white border border-indigo-200 p-4 space-y-3 shadow-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                                  <Sparkles className="h-3.5 w-3.5" />
                                  AI Instant Lens (Logged to Instructor Confusion Heatmap)
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {[
                                    "Everyday Real-World Analogy",
                                    "Step-by-Step Math Intuition",
                                    "Music / Sports Metaphor",
                                  ].map((l) => (
                                    <button
                                      key={l}
                                      onClick={() =>
                                        handleConfusionLens(
                                          sec.id,
                                          sec.heading,
                                          sec.body,
                                          l
                                        )
                                      }
                                      className={`rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer border ${
                                        lensChoice === l
                                          ? "bg-indigo-600 text-white border-indigo-600"
                                          : "bg-slate-50 text-slate-600 border-slate-200"
                                      }`}
                                    >
                                      {l}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {lensLoading ? (
                                <p className="text-xs text-indigo-600 animate-pulse">
                                  Generating tailored explanation...
                                </p>
                              ) : (
                                lensResult && (
                                  <div className="space-y-2 text-xs text-slate-700">
                                    <p className="leading-relaxed">
                                      {lensResult.rewrittenExplanation}
                                    </p>
                                    <p className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-slate-800">
                                      <b>Concrete Example:</b>{" "}
                                      {lensResult.concreteExample}
                                    </p>
                                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-emerald-900">
                                      <b>Quick Check:</b>{" "}
                                      {lensResult.microCheckQuestion}
                                      <div className="mt-1 text-emerald-700">
                                        Answer: {lensResult.microCheckAnswer}
                                      </div>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* QUIZ LESSON */}
                {activeLesson.type === "quiz" && (
                  <form onSubmit={handleQuizSubmit} className="space-y-5">
                    {activeLesson.quizQuestions?.map((q, idx) => (
                      <div
                        key={q.id}
                        className="rounded-xl border border-slate-200 p-4 space-y-3"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {idx + 1}. {q.prompt}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => (
                            <label
                              key={oIdx}
                              className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs cursor-pointer transition ${
                                quizAnswers[q.id] === oIdx
                                  ? "border-blue-500 bg-blue-50/70 text-slate-900 font-medium"
                                  : "border-slate-200 hover:bg-slate-50 text-slate-700"
                              }`}
                            >
                              <input
                                type="radio"
                                name={q.id}
                                checked={quizAnswers[q.id] === oIdx}
                                onChange={() =>
                                  setQuizAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: oIdx,
                                  }))
                                }
                                className="mt-0.5 accent-blue-600"
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                        {quizFeedback && (
                          <p
                            className={`text-xs rounded-lg p-2.5 ${
                              quizAnswers[q.id] === q.correctIndex
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                : "bg-amber-50 text-amber-900 border border-amber-200"
                            }`}
                          >
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}

                    <div className="flex items-center justify-between">
                      {quizFeedback ? (
                        <div className="text-sm font-bold text-emerald-700">
                          Auto-Graded Score: {quizFeedback.score}/
                          {quizFeedback.maxPoints} ({quizFeedback.correct}/
                          {quizFeedback.total} correct)
                        </div>
                      ) : existingSubmission ? (
                        <div className="text-xs text-slate-500">
                          Previous score: {existingSubmission.score}/
                          {existingSubmission.maxPoints}
                        </div>
                      ) : (
                        <div />
                      )}

                      <button
                        type="submit"
                        className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        Submit Quiz for Auto-Grading
                      </button>
                    </div>
                  </form>
                )}

                {/* ASSIGNMENT LESSON + PRE-FLIGHT AI RUBRIC COACH */}
                {activeLesson.type === "assignment" && (
                  <div className="space-y-5">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Assignment Prompt
                      </h3>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {activeLesson.assignmentPrompt}
                      </p>
                    </div>

                    {activeLesson.rubric && (
                      <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <ClipboardList className="h-4 w-4 text-blue-600" />
                          Grading Rubric ({activeLesson.points} pts total)
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          {activeLesson.rubric.map((r) => (
                            <div
                              key={r.id}
                              className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs"
                            >
                              <div className="flex justify-between font-bold text-slate-900">
                                <span>{r.title}</span>
                                <span className="text-blue-700">
                                  {r.maxPoints} pts
                                </span>
                              </div>
                              <p className="text-slate-600 mt-1">
                                {r.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleAssignmentSubmit} className="space-y-3">
                      <label className="block text-xs font-bold text-slate-700">
                        Your Submission
                      </label>
                      <textarea
                        rows={6}
                        maxLength={50000}
                        value={draft}
                        onChange={(e) => {
                          setDraft(e.target.value);
                          setDraftTouched(true);
                          setDraftSaved(false);
                        }}
                        placeholder="Write your technical response here. You can run the AI Pre-Flight Rubric Coach before submitting..."
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                      <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          {draft.trim() ? draft.trim().split(/\s+/).length : 0} words
                        </span>
                        <span role={draftSaveError ? "alert" : "status"}>
                          {draftSaveError ||
                            (draftSaved
                              ? "Draft saved to your account"
                              : draftTouched
                                ? "Saving draft…"
                                : "Drafts save automatically as you write")}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={handlePreFlightCheck}
                          disabled={preflightLoading || !draft.trim()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-300 px-4 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {preflightLoading
                            ? "Checking Rubric..."
                            : "AI Pre-Flight Rubric Coach (Before Submitting)"}
                        </button>

                        <button
                          type="submit"
                          disabled={submitting || !draft.trim()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {existingSubmission
                            ? "Resubmit Assignment"
                            : "Submit Assignment"}
                        </button>
                      </div>
                    </form>

                    {preflight && (
                      <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-900">
                            AI Pre-Flight Rubric Readiness
                          </span>
                          <span className="rounded-full bg-indigo-600 text-white px-2.5 py-0.5 text-xs font-bold">
                            {preflight.readinessScore}% Ready
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">
                          {preflight.summary}
                        </p>
                        <div className="space-y-1.5">
                          {preflight.criterionChecks.map((cc, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg bg-white border border-indigo-100 p-2.5 text-xs flex items-start justify-between gap-2"
                            >
                              <div>
                                <span className="font-bold text-slate-900">
                                  {cc.criterionTitle}:{" "}
                                </span>
                                <span className="text-slate-600">
                                  {cc.guidance}
                                </span>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  cc.status === "met"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : cc.status === "partial"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {cc.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {existingSubmission && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs space-y-1">
                        <div className="flex justify-between font-bold text-emerald-900">
                          <span>
                            Submission Status:{" "}
                            {existingSubmission.status.toUpperCase()}
                          </span>
                          <span>
                            {existingSubmission.score !== null
                              ? `Score: ${existingSubmission.score}/${existingSubmission.maxPoints}`
                              : "Awaiting Instructor Grade"}
                          </span>
                        </div>
                        {existingSubmission.instructorFeedback && (
                          <p className="text-emerald-800">
                            Instructor Feedback:{" "}
                            {existingSubmission.instructorFeedback}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ORAL MASTERY DEFENSE LESSON */}
                {activeLesson.type === "oral_defense" && (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-violet-50 border border-violet-200 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-violet-900">
                        <ShieldCheck className="h-4 w-4" />
                        Anti-Cheating Oral Mastery Verification
                      </div>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {activeLesson.oralPrompt?.question}
                      </p>
                    </div>

                    <form onSubmit={handleOralSubmit} className="space-y-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={startMic}
                          className={`rounded-xl px-3.5 border cursor-pointer ${
                            listening
                              ? "bg-rose-50 border-rose-400 text-rose-700 animate-pulse"
                              : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                          }`}
                          title="Dictate oral explanation"
                        >
                          {listening ? (
                            <MicOff className="h-4 w-4" />
                          ) : (
                            <Mic className="h-4 w-4" />
                          )}
                        </button>
                        <textarea
                          rows={4}
                          value={oralText}
                          onChange={(e) => setOralText(e.target.value)}
                          placeholder="Speak via mic or explain clearly in your own words..."
                          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-violet-500"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={oralLoading || !oralText.trim()}
                          className="rounded-lg bg-violet-600 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50 cursor-pointer"
                        >
                          {oralLoading
                            ? "Evaluating Mastery..."
                            : "Verify Oral Mastery"}
                        </button>
                      </div>
                    </form>

                    {oralResult && (
                      <div
                        className={`rounded-xl border p-4 text-xs space-y-2 ${
                          oralResult.passed
                            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                            : "bg-amber-50 border-amber-200 text-amber-900"
                        }`}
                      >
                        <div className="flex justify-between font-bold">
                          <span>
                            {oralResult.passed
                              ? "✓ Oral Mastery Verified"
                              : "Needs Follow-Up"}
                          </span>
                          <span>{oralResult.score}%</span>
                        </div>
                        <p>{oralResult.feedback}</p>
                        {oralResult.followUpQuestion && (
                          <p className="font-semibold">
                            Follow-up probe: {oralResult.followUpQuestion}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COURSE DISCUSSIONS & AI TA */}
      {courseTab === "discussions" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            {discussions.map((post) => (
              <div
                key={post.id}
                className="rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    {post.authorName}
                  </span>
                  <span className="text-slate-400">{post.createdAt}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{post.title}</h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {post.body}
                </p>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {post.replies.map((rep) => (
                    <div
                      key={rep.id}
                      className={`rounded-lg p-3 text-xs ${
                        rep.authorRole === "ai_ta"
                          ? "bg-blue-50 border border-blue-200 text-blue-950"
                          : "bg-slate-50 border border-slate-200 text-slate-800"
                      }`}
                    >
                      <div className="flex justify-between font-bold mb-1">
                        <span>{rep.authorName}</span>
                        <span className="font-normal text-slate-500">
                          {rep.createdAt}
                        </span>
                      </div>
                      <p>{rep.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreatePost}
            className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-3 h-fit shadow-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Ask a Question (Instant AI TA + Peer Thread)
            </h3>
            <input
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Question title..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
            <textarea
              rows={4}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="Describe what you're stuck on..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={posting || !postTitle.trim() || !postBody.trim()}
              className="w-full rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {posting ? "Posting & Asking AI TA..." : "Post Discussion"}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: GRADEBOOK & CERTIFICATE */}
      {courseTab === "grades" && (
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Course Gradebook
              </h3>
              <p className="text-xs text-slate-500">
                All graded quizzes, assignments, and oral mastery checks
              </p>
            </div>
            <div className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800">
              Completed Lessons: {completedSet.size}/{allLessons.length}
            </div>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Assessment</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Due</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gradableLessons.map((les) => {
                const sub = courseSubmissions.find((s) => s.lessonId === les.id);
                return (
                  <tr key={les.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      <button
                        onClick={() => {
                          onSelectLesson(les.id);
                          setCourseTab("content");
                        }}
                        className="hover:text-blue-600 cursor-pointer text-left"
                      >
                        {les.title}
                      </button>
                      {sub?.instructorFeedback && (
                        <p className="text-[11px] font-normal text-slate-500 mt-0.5">
                          Feedback: {sub.instructorFeedback}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 capitalize text-slate-600">
                      {les.type.replace("_", " ")}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {les.dueDate ?? "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      {!sub ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600">
                          <AlertCircle className="h-3 w-3" /> Not submitted
                        </span>
                      ) : sub.status === "graded" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Graded
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                          Pending Review
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-900">
                      {sub?.score !== null && sub?.score !== undefined
                        ? `${sub.score} / ${sub.maxPoints}`
                        : `— / ${les.points ?? 100}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
