import { NextResponse } from "next/server";
import { runPreFlightCoach } from "@/lib/ai-engine";
import { getCourseById } from "@/lib/db";

export async function POST(req: Request) {
  const { courseId, lessonId, draft } = (await req.json()) as {
    courseId: string;
    lessonId: string;
    draft: string;
  };

  const course = getCourseById(courseId);
  const lesson = course?.modules
    .flatMap((m) => m.lessons)
    .find((l) => l.id === lessonId);

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const result = await runPreFlightCoach(lesson, draft ?? "");
  return NextResponse.json({ result });
}
