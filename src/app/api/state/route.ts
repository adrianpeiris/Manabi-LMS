import { NextResponse } from "next/server";
import { generateAiTaReply } from "@/lib/ai-engine";
import {
  addDiscussionReply,
  createAnnouncement,
  createDiscussionPost,
  getAllLmsState,
  getCourseById,
  markLessonProgress,
  resetAllData,
  saveCourse,
  saveSubmissionGrade,
  setGeminiConfig,
  toggleEnrollment,
  upsertSubmission,
} from "@/lib/db";
import { ACTIVE_INSTRUCTOR, ACTIVE_STUDENT } from "@/lib/seed-data";
import type { LessonType, RubricScore } from "@/lib/types";

export async function GET() {
  return NextResponse.json(getAllLmsState());
}

export async function POST(req: Request) {
  const body = (await req.json()) as Record<string, unknown>;
  const action = String(body.action ?? "");

  switch (action) {
    case "enroll": {
      toggleEnrollment(String(body.courseId), true);
      return NextResponse.json(getAllLmsState());
    }
    case "unenroll": {
      toggleEnrollment(String(body.courseId), false);
      return NextResponse.json(getAllLmsState());
    }
    case "toggle_lesson": {
      markLessonProgress(
        String(body.courseId),
        String(body.lessonId),
        Boolean(body.completed)
      );
      return NextResponse.json(getAllLmsState());
    }
    case "submit_quiz": {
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
        studentId: ACTIVE_STUDENT.id,
        studentName: ACTIVE_STUDENT.name,
        type: "quiz",
        content: `Auto-graded quiz attempt: ${correct}/${lesson.quizQuestions.length} correct`,
        submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "graded",
        score,
        maxPoints,
        instructorFeedback:
          correct === lesson.quizQuestions.length
            ? "Excellent—full score on all conceptual checks."
            : `Scored ${correct}/${lesson.quizQuestions.length}. Review the missed explanations below.`,
      });
      markLessonProgress(courseId, lessonId, true);
      return NextResponse.json({
        ...getAllLmsState(),
        quizResult: { correct, total: lesson.quizQuestions.length, score, maxPoints },
      });
    }
    case "submit_assignment": {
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
        studentId: ACTIVE_STUDENT.id,
        studentName: ACTIVE_STUDENT.name,
        type: "assignment",
        content,
        submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "pending",
        score: null,
        maxPoints: lesson.points ?? 100,
        instructorFeedback: "",
      });
      markLessonProgress(courseId, lessonId, true);
      return NextResponse.json(getAllLmsState());
    }
    case "grade_submission": {
      saveSubmissionGrade(
        String(body.submissionId),
        Number(body.score ?? 0),
        String(body.feedback ?? ""),
        body.rubricBreakdown as RubricScore[] | undefined
      );
      return NextResponse.json(getAllLmsState());
    }
    case "add_discussion": {
      const courseId = String(body.courseId);
      const title = String(body.title ?? "").trim();
      const postBody = String(body.body ?? "").trim();
      const authorRole = (body.authorRole as "student" | "instructor") ?? "student";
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
        authorName:
          authorRole === "instructor" ? ACTIVE_INSTRUCTOR.name : ACTIVE_STUDENT.name,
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
      return NextResponse.json(getAllLmsState());
    }
    case "add_reply": {
      const postId = String(body.postId);
      const replyBody = String(body.body ?? "").trim();
      const authorRole = (body.authorRole as "student" | "instructor") ?? "student";
      if (replyBody) {
        addDiscussionReply(postId, {
          id: `rep-${Date.now().toString(36)}`,
          authorName:
            authorRole === "instructor"
              ? ACTIVE_INSTRUCTOR.name
              : ACTIVE_STUDENT.name,
          authorRole,
          body: replyBody,
          createdAt: "Just now",
        });
      }
      return NextResponse.json(getAllLmsState());
    }
    case "add_announcement": {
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
      return NextResponse.json(getAllLmsState());
    }
    case "add_lesson": {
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

      mod.lessons.push({
        id: lessonId,
        moduleId,
        courseId,
        title,
        type,
        durationMinutes: Number(body.durationMinutes ?? 15),
        dueDate: body.dueDate ? String(body.dueDate) : undefined,
        points: type === "reading" ? undefined : Number(body.points ?? 100),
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
            ? [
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
      return NextResponse.json(getAllLmsState());
    }
    case "set_key": {
      setGeminiConfig(
        String(body.apiKey ?? ""),
        body.model ? String(body.model) : undefined
      );
      return NextResponse.json(getAllLmsState());
    }
    case "reset": {
      resetAllData();
      return NextResponse.json(getAllLmsState());
    }
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
}
