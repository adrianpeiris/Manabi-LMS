import { NextResponse } from "next/server";
import { evaluateOralDefense } from "@/lib/ai-engine";
import {
  getAllLmsState,
  getCourseById,
  markLessonProgress,
  upsertSubmission,
} from "@/lib/db";
import { ACTIVE_STUDENT } from "@/lib/seed-data";

export async function POST(req: Request) {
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
    studentId: ACTIVE_STUDENT.id,
    studentName: ACTIVE_STUDENT.name,
    type: "oral_defense",
    content: responseText,
    submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    status: "graded",
    score: scaledScore,
    maxPoints,
    instructorFeedback: result.feedback,
  });

  if (result.passed) {
    markLessonProgress(courseId, lessonId, true);
  }

  return NextResponse.json({
    result,
    state: getAllLmsState(),
  });
}
