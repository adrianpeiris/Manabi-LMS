import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/api-auth";
import { explainConfusedParagraph } from "@/server/ai/ai-engine";
import { getAllLmsState, logConfusionSignal } from "@/server/database/db";

export async function POST(req: Request) {
  const auth = requireApiUser(req, ["student", "instructor"]);
  if (auth.response) return auth.response;
  const {
    courseId,
    lessonId,
    lessonTitle,
    sectionId,
    sectionHeading,
    sectionBody,
    lens,
  } = (await req.json()) as {
    courseId: string;
    lessonId: string;
    lessonTitle: string;
    sectionId: string;
    sectionHeading: string;
    sectionBody: string;
    lens: string;
  };

  logConfusionSignal(courseId, lessonId, lessonTitle, sectionId, sectionHeading);
  const result = await explainConfusedParagraph(
    lessonTitle,
    sectionHeading,
    sectionBody,
    lens || "Everyday Real-World Analogy"
  );

  return NextResponse.json({
    result,
    state: getAllLmsState(auth.user),
  });
}
