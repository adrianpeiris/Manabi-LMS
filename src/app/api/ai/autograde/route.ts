import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/api-auth";
import { aiGradeSubmission } from "@/server/ai/ai-engine";
import {
  getAllLmsState,
  getCourseById,
  getSubmissionById,
  saveSubmissionAiDraft,
} from "@/server/database/db";

export async function POST(req: Request) {
  const auth = requireApiUser(req, ["instructor"]);
  if (auth.response) return auth.response;
  const { submissionId } = (await req.json()) as { submissionId: string };
  const sub = getSubmissionById(submissionId);
  if (!sub) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  const course = getCourseById(sub.courseId);
  const lesson = course?.modules
    .flatMap((m) => m.lessons)
    .find((l) => l.id === sub.lessonId);
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const result = await aiGradeSubmission(lesson, sub.content);
  saveSubmissionAiDraft(
    sub.id,
    result.suggestedScore,
    result.feedback,
    result.rubricBreakdown
  );

  return NextResponse.json({
    result,
    state: getAllLmsState(auth.user),
  });
}
