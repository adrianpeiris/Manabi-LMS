import { NextResponse } from "next/server";
import { generateFullCourse } from "@/lib/ai-engine";
import { getAllLmsState, saveCourse, toggleEnrollment } from "@/lib/db";

export async function POST(req: Request) {
  const { title, category, level, syllabusNotes } = (await req.json()) as {
    title: string;
    category: string;
    level: "Beginner" | "Intermediate" | "Advanced";
    syllabusNotes: string;
  };

  if (!title || title.trim().length < 2) {
    return NextResponse.json({ error: "Course title required" }, { status: 400 });
  }

  const { course, engine } = await generateFullCourse(
    title.trim(),
    category || "Computer Science",
    level || "Intermediate",
    syllabusNotes || ""
  );

  saveCourse(course);
  toggleEnrollment(course.id, true);

  return NextResponse.json({
    course,
    engine,
    state: getAllLmsState(),
  });
}
