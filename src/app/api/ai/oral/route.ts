import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/api-auth";
import { evaluateOralDefense } from "@/server/ai/ai-engine";
import {
  getAllLmsState,
  getCourseById,
  markLessonProgress,
  upsertSubmission,
} from "@/server/database/db";

export async function POST(req: Request) {
  const auth = requireApiUser(req, ["student"]);
  if (auth.response) return auth.response;
  const { courseId, lessonId, responseText } = (await req.json()) as {
    courseId: string;
    lessonId: string;
    responseText: string;
  };

  const course = getCourseById(courseId);
  const lesson = course?.modules
    .flatMap((m) => m.lessons)
    .find((l) => l.id === lessonId);
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const result = await evaluateOralDefense(lesson, responseText);
  const maxPoints = lesson.points ?? 50;
  const scaledScore = Math.round((result.score / 100) * maxPoints);

  upsertSubmission({
    id: `sub-${Date.now().toString(36)}`,
    courseId,
    lessonId,
    lessonTitle: lesson.title,
    studentId: auth.user.id,
    studentName: auth.user.name,
    type: "oral_defense",
    content: responseText,
    submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    status: "graded",
    score: scaledScore,
    maxPoints,
    instructorFeedback: result.feedback,
  });

  if (result.passed) {
    markLessonProgress(courseId, lessonId, true, auth.user);
  }

  return NextResponse.json({
    result,
    state: getAllLmsState(auth.user),
  });
}
