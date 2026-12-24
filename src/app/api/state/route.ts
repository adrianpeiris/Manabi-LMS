import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/api-auth";
import { generateAiTaReply } from "@/server/ai/ai-engine";
import {
  addDiscussionReply,
  createAnnouncement,
  createDiscussionPost,
  deleteAssignmentDraft,
  getAllLmsState,
  getCourseById,
  markLessonProgress,
  resetAllData,
  saveCourse,
  saveAssignmentDraft,
  saveSubmissionGrade,
  setGeminiConfig,
  toggleEnrollment,
  upsertSubmission,
  isStudentEnrolledInCourse,
} from "@/server/database/db";
import type { AuthUser, LessonType, RubricScore, UserRole } from "@/types/lms";

function hasRole<R extends UserRole>(
  user: AuthUser,
  allowed: readonly R[]
): user is AuthUser & { role: R } {
  return allowed.some((role) => role === user.role);
}

export async function GET(request: Request) {
  const auth = requireApiUser(request, ["student", "instructor"]);
  if (auth.response) return auth.response;
  return NextResponse.json(getAllLmsState(auth.user));
}

export async function POST(req: Request) {
  const auth = requireApiUser(req);
  if (auth.response) return auth.response;
  const user = auth.user;
  const body = (await req.json()) as Record<string, unknown>;
  const action = String(body.action ?? "");

  switch (action) {
    case "enroll": {
      if (!hasRole(user, ["student"])) break;
      toggleEnrollment(String(body.courseId), true, user);
      return NextResponse.json(getAllLmsState(user));
    }
    case "unenroll": {
      if (!hasRole(user, ["student"])) break;
      toggleEnrollment(String(body.courseId), false, user);
      return NextResponse.json(getAllLmsState(user));
    }
    case "toggle_lesson": {
      if (!hasRole(user, ["student"])) break;
      markLessonProgress(
        String(body.courseId),
        String(body.lessonId),
        Boolean(body.completed),
        user
      );
      return NextResponse.json(getAllLmsState(user));
    }
    case "submit_quiz": {
      if (!hasRole(user, ["student"])) break;
      const courseId = String(body.courseId);
      const lessonId = String(body.lessonId);
      const answers = (body.answers ?? {}) as Record<string, number>;
      const course = getCourseById(courseId);
      const lesson = course?.modules
        .flatMap((m) => m.lessons)
        .find((l) => l.id === lessonId);
      if (!lesson || !lesson.quizQuestions) {
        return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
      }
      let correct = 0;
      lesson.quizQuestions.forEach((q) => {
        if (answers[q.id] === q.correctIndex) correct++;
      });
      const maxPoints = lesson.points ?? lesson.quizQuestions.length * 10;
      const score = Math.round(
        (correct / Math.max(1, lesson.quizQuestions.length)) * maxPoints
      );

      upsertSubmission({
        id: `sub-${Date.now().toString(36)}`,
        courseId,
        lessonId,
        lessonTitle: lesson.title,
        studentId: user.id,
        studentName: user.name,
        type: "quiz",
        content: JSON.stringify({
          kind: "quiz_attempt",
          answers: lesson.quizQuestions.map((question) => {
            const selectedIndex = answers[question.id];
            return {
              questionId: question.id,
              question: question.prompt,
              selectedIndex:
                Number.isInteger(selectedIndex) &&
                selectedIndex >= 0 &&
                selectedIndex < question.options.length
                  ? selectedIndex
                  : null,
              selectedAnswer:
                Number.isInteger(selectedIndex) &&
                selectedIndex >= 0 &&
                selectedIndex < question.options.length
                  ? question.options[selectedIndex]
                  : "No answer",
            };
          }),
        }),
        submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "graded",
        score,
        maxPoints,
        instructorFeedback:
          correct === lesson.quizQuestions.length
            ? "Excellent—full score on all conceptual checks."
            : `Scored ${correct}/${lesson.quizQuestions.length}. Review the missed explanations below.`,
      });
      markLessonProgress(courseId, lessonId, true, user);
      return NextResponse.json({
        ...getAllLmsState(user),
        quizResult: { correct, total: lesson.quizQuestions.length, score, maxPoints },
      });
    }
    case "submit_assignment": {
      if (!hasRole(user, ["student"])) break;
      const courseId = String(body.courseId);
      const lessonId = String(body.lessonId);
      const content = String(body.content ?? "").trim();
      const course = getCourseById(courseId);
      const lesson = course?.modules
        .flatMap((m) => m.lessons)
        .find((l) => l.id === lessonId);
      if (!lesson || !content) {
        return NextResponse.json({ error: "Invalid assignment" }, { status: 400 });
      }
      upsertSubmission({
        id: `sub-${Date.now().toString(36)}`,
        courseId,
        lessonId,
        lessonTitle: lesson.title,
        studentId: user.id,
        studentName: user.name,
        type: "assignment",
        content,
        submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "pending",
        score: null,
        maxPoints: lesson.points ?? 100,
        instructorFeedback: "",
      });
      deleteAssignmentDraft(user.id, courseId, lessonId);
      markLessonProgress(courseId, lessonId, true, user);
      return NextResponse.json(getAllLmsState(user));
    }
    case "save_assignment_draft": {
      if (!hasRole(user, ["student"])) break;
      const courseId =
        typeof body.courseId === "string" ? body.courseId : "";
      const lessonId =
        typeof body.lessonId === "string" ? body.lessonId : "";
      const content = typeof body.content === "string" ? body.content : "";
      if (!courseId || !lessonId || content.length > 50000) {
        return NextResponse.json(
          { error: "Draft details are invalid or too long." },
          { status: 400 }
        );
      }
      if (!isStudentEnrolledInCourse(courseId, user.id)) {
        return NextResponse.json(
          { error: "Enroll in the course before saving an assignment draft." },
          { status: 403 }
        );
      }
      const course = getCourseById(courseId);
      const lesson = course?.modules
        .flatMap((module) => module.lessons)
        .find((item) => item.id === lessonId);
      if (!lesson || lesson.type !== "assignment") {
        return NextResponse.json(
          { error: "Assignment not found." },
          { status: 404 }
        );
      }
      if (content.trim()) {
        saveAssignmentDraft(user.id, courseId, lessonId, content);
      } else {
        deleteAssignmentDraft(user.id, courseId, lessonId);
      }
      return NextResponse.json(getAllLmsState(user));
    }
    case "grade_submission": {
      if (!hasRole(user, ["instructor"])) break;
      saveSubmissionGrade(
        String(body.submissionId),
        Number(body.score ?? 0),
        String(body.feedback ?? ""),
        body.rubricBreakdown as RubricScore[] | undefined
      );
      return NextResponse.json(getAllLmsState(user));
    }
    case "update_course": {
      if (!hasRole(user, ["instructor"])) break;
      const courseId = String(body.courseId ?? "");
      const course = getCourseById(courseId);
      if (!course) {
        return NextResponse.json({ error: "Course not found" }, { status: 404 });
      }

      const outcomes = Array.isArray(body.learningOutcomes)
        ? body.learningOutcomes
            .filter((outcome): outcome is string => typeof outcome === "string")
            .map((outcome) => outcome.trim())
            .filter(Boolean)
        : [];
      const hours = Number(body.estimatedHours);
      course.description = String(body.description ?? "").trim();
      course.learningOutcomes = outcomes;
      course.prerequisites = String(body.prerequisites ?? "").trim();
      course.estimatedHours = Number.isFinite(hours) ? Math.max(0, hours) : 0;
      course.targetAudience = String(body.targetAudience ?? "").trim();
      saveCourse(course);
      return NextResponse.json(getAllLmsState(user));
    }
    case "add_discussion": {
      const courseId = String(body.courseId);
      const title = String(body.title ?? "").trim();
      const postBody = String(body.body ?? "").trim();
      if (!hasRole(user, ["student", "instructor"])) break;
      const authorRole = user.role;
      if (!title || !postBody) {
        return NextResponse.json({ error: "Missing title or body" }, { status: 400 });
      }
      const postId = `disc-${Date.now().toString(36)}`;
      const course = getCourseById(courseId);
      const aiTa = await generateAiTaReply(
        course?.title ?? "Course",
        title,
        postBody
      );
      createDiscussionPost({
        id: postId,
        courseId,
        authorName: user.name,
        authorRole,
        title,
        body: postBody,
        createdAt: "Just now",
        replies: [
          {
            id: `rep-${Date.now().toString(36)}`,
            authorName: "Manabi AI TA",
            authorRole: "ai_ta",
            body: aiTa.reply,
            createdAt: "Just now",
          },
        ],
      });
      return NextResponse.json(getAllLmsState(user));
    }
    case "add_reply": {
      const postId = String(body.postId);
      const replyBody = String(body.body ?? "").trim();
      if (!hasRole(user, ["student", "instructor"])) break;
      const authorRole = user.role;
      if (replyBody) {
        addDiscussionReply(postId, {
          id: `rep-${Date.now().toString(36)}`,
          authorName: user.name,
          authorRole,
          body: replyBody,
          createdAt: "Just now",
        });
      }
      return NextResponse.json(getAllLmsState(user));
    }
    case "add_announcement": {
      if (!hasRole(user, ["instructor"])) break;
      const courseId = String(body.courseId);
      const course = getCourseById(courseId);
      createAnnouncement({
        id: `ann-${Date.now().toString(36)}`,
        courseId,
        courseCode: course?.code ?? "COURSE",
        title: String(body.title ?? "Course Update"),
        body: String(body.body ?? ""),
        createdAt: "Just now",
      });
      return NextResponse.json(getAllLmsState(user));
    }
    case "add_lesson": {
      if (!hasRole(user, ["instructor"])) break;
      const courseId = String(body.courseId);
      const moduleId = String(body.moduleId);
      const course = getCourseById(courseId);
      if (!course) {
        return NextResponse.json({ error: "Course not found" }, { status: 404 });
      }
      const mod = course.modules.find((m) => m.id === moduleId);
      if (!mod) {
        return NextResponse.json({ error: "Module not found" }, { status: 404 });
      }
      const type = (body.type as LessonType) || "reading";
      const lessonId = `les-${Date.now().toString(36)}`;
      const title = String(body.title ?? "New Lesson");
      const content = String(body.content ?? "");
      const rubric = Array.isArray(body.rubric)
        ? body.rubric.flatMap((item, index) => {
            if (!item || typeof item !== "object") return [];
            const criterion = item as Record<string, unknown>;
            const criterionTitle = String(criterion.title ?? "").trim();
            const description = String(criterion.description ?? "").trim();
            const maxPoints = Number(criterion.maxPoints);
            if (!criterionTitle || !description || !Number.isFinite(maxPoints) || maxPoints < 1) {
              return [];
            }
            const roundedPoints = Math.round(maxPoints);
            if (roundedPoints < 1) return [];
            return [{
              id: String(criterion.id ?? `rub-${lessonId}-${index + 1}`),
              title: criterionTitle,
              description,
              maxPoints: roundedPoints,
            }];
          })
        : [];
      if (type === "assignment" && Array.isArray(body.rubric) && rubric.length === 0) {
        return NextResponse.json(
          { error: "Assignments need at least one valid grading criterion" },
          { status: 400 }
        );
      }
      const rubricPoints = rubric.reduce((total, criterion) => total + criterion.maxPoints, 0);

      mod.lessons.push({
        id: lessonId,
        moduleId,
        courseId,
        title,
        type,
        durationMinutes: Number(body.durationMinutes ?? 15),
        dueDate: body.dueDate ? String(body.dueDate) : undefined,
        points:
          type === "reading"
            ? undefined
            : type === "assignment" && rubric.length > 0
            ? rubricPoints
            : Number(body.points ?? 100),
        sections:
          type === "reading"
            ? [
                {
                  id: `sec-${lessonId}`,
                  heading: title,
                  body: content || "Lesson content authored by instructor.",
                  keyTakeaway: String(
                    body.keyTakeaway ?? "Understand the core concept and boundary limits."
                  ),
                },
              ]
            : undefined,
        assignmentPrompt: type === "assignment" ? content : undefined,
        rubric:
          type === "assignment"
            ? rubric.length > 0
              ? rubric
              : [
                {
                  id: `rub-${lessonId}-1`,
                  title: "Conceptual Accuracy",
                  description: "Accurately explains the core mechanism.",
                  maxPoints: 50,
                },
                {
                  id: `rub-${lessonId}-2`,
                  title: "Practical Justification",
                  description: "Supports claims with concrete reasoning and tradeoffs.",
                  maxPoints: 50,
                },
              ]
            : undefined,
        oralPrompt:
          type === "oral_defense"
            ? {
                question: content || `Explain the core intuition behind ${title}.`,
                keyConcepts: ["mechanism", "tradeoff", "constraint"],
              }
            : undefined,
      });
      saveCourse(course);
      return NextResponse.json(getAllLmsState(user));
    }
    case "set_key": {
      if (!hasRole(user, ["instructor"])) break;
      setGeminiConfig(
        String(body.apiKey ?? ""),
        body.model ? String(body.model) : undefined
      );
      return NextResponse.json(getAllLmsState(user));
    }
    case "reset": {
      if (!hasRole(user, ["admin"])) break;
      resetAllData();
      return NextResponse.json({ success: true });
    }
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  return NextResponse.json(
    { error: "You do not have permission to perform this action." },
    { status: 403 }
  );
}
