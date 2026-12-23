import { GoogleGenAI } from "@google/genai";
import { getGeminiConfig } from "@/server/database/db";
import type {
  AiGradeResult,
  Course,
  LessonItem,
  OralEvalResult,
  ParagraphLensResult,
  PreFlightCoachResult,
  RubricScore,
} from "@/types/lms";

async function callGeminiJson<T>(prompt: string): Promise<T | null> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey) return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: model || "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.5,
      },
    });
    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch (err) {
    console.warn("[Manabi LMS AI] Falling back to local engine:", err);
    return null;
  }
}

/* ============================================================================
 * 1. PARAGRAPH CONFUSION LENS ("I'm lost here" -> Instant Tailored Explanation)
 * ========================================================================== */
export async function explainConfusedParagraph(
  lessonTitle: string,
  sectionHeading: string,
  sectionBody: string,
  lens: string
): Promise<ParagraphLensResult> {
  const prompt = `A student inside the LMS lesson "${lessonTitle}" clicked "I'm lost here" on the paragraph "${sectionHeading}":
"""
${sectionBody}
"""
Explain this exact paragraph using the lens: "${lens}".
Return strict JSON:
{
  "lens": "${lens}",
  "rewrittenExplanation": "3 clear sentences translating the paragraph through ${lens} without losing technical accuracy",
  "concreteExample": "1 vivid concrete numerical or real-world example",
  "microCheckQuestion": "1 quick sanity-check question to verify the confusion is gone",
  "microCheckAnswer": "concise correct answer"
}`;

  const ai = await callGeminiJson<Omit<ParagraphLensResult, "engine">>(prompt);
  if (ai?.rewrittenExplanation) {
    return { ...ai, engine: "gemini" };
  }

  return {
    lens,
    rewrittenExplanation: `Think of "${sectionHeading}" through ${lens}: instead of memorizing the formula cold, watch what each piece prevents from breaking. ${sectionBody.split(".")[0]}. Breaking it into a before-and-after comparison makes the mechanism click immediately.`,
    concreteExample: `Concrete check (${lens}): test an extreme input (e.g., 10x larger scale or sudden failure) and observe which variable absorbs the shock first.`,
    microCheckQuestion: `In your own words, what failure mode does "${sectionHeading}" prevent?`,
    microCheckAnswer:
      "It stabilizes the system at extreme bounds where naive linear assumptions or unscaled steps break down.",
    engine: "local",
  };
}

/* ============================================================================
 * 2. PRE-FLIGHT AI RUBRIC COACH (Before Student Submits Assignment)
 * ========================================================================== */
export async function runPreFlightCoach(
  lesson: LessonItem,
  draftText: string
): Promise<PreFlightCoachResult> {
  const rubric = lesson.rubric ?? [];
  const prompt = `You are a Socratic Pre-Flight Assignment Coach in an LMS.
Assignment: "${lesson.title}"
Prompt: ${lesson.assignmentPrompt}
Rubric:
${rubric.map((r) => `- ${r.title} (${r.maxPoints} pts): ${r.description}`).join("\n")}

Student Draft:
"""
${draftText}
"""

Evaluate readiness WITHOUT writing the answer for the student. Return strict JSON:
{
  "readinessScore": integer 0..100,
  "summary": "1-2 sentence honest pre-submission assessment",
  "criterionChecks": [
    {
      "criterionTitle": "exact rubric title",
      "status": "met" | "partial" | "missing",
      "guidance": "1 sentence pointing out what is strong or what evidence is missing"
    }
  ]
}`;

  const ai = await callGeminiJson<Omit<PreFlightCoachResult, "engine">>(prompt);
  if (ai?.summary && Array.isArray(ai.criterionChecks)) {
    return { ...ai, engine: "gemini" };
  }

  const lower = draftText.toLowerCase();
  const checks = rubric.map((r) => {
    const keywords = r.description
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 4);
    const hits = keywords.filter((kw) => lower.includes(kw)).length;
    const ratio = hits / Math.max(1, Math.min(5, keywords.length));
    const status: "met" | "partial" | "missing" =
      ratio >= 0.45 && draftText.length > 100
        ? "met"
        : hits >= 1 || draftText.length > 60
        ? "partial"
        : "missing";
    return {
      criterionTitle: r.title,
      status,
      guidance:
        status === "met"
          ? `Good coverage of ${r.title.toLowerCase()}—double-check that your mechanism is backed by concrete details.`
          : status === "partial"
          ? `You touched on this briefly, but graders look specifically for: ${r.description}`
          : `Missing clear evidence for "${r.title}". Address: ${r.description}`,
    };
  });

  const metCount = checks.filter((c) => c.status === "met").length;
  const partCount = checks.filter((c) => c.status === "partial").length;
  const readinessScore = Math.min(
    96,
    Math.round(
      ((metCount + partCount * 0.5) / Math.max(1, rubric.length)) * 88 +
        Math.min(12, draftText.trim().split(/\s+/).length / 6)
    )
  );

  return {
    readinessScore,
    summary:
      readinessScore >= 75
        ? "Strong draft! Your core mechanisms align well with the rubric—tighten any partial criteria before submitting."
        : "Your draft needs deeper technical specifics on the missing rubric criteria before final submission.",
    criterionChecks: checks,
    engine: "local",
  };
}

/* ============================================================================
 * 3. INSTRUCTOR AI RUBRIC CO-GRADER
 * ========================================================================== */
export async function aiGradeSubmission(
  lesson: LessonItem,
  submissionText: string
): Promise<AiGradeResult> {
  let quizAnswers:
    | { questionId: string; selectedIndex: number | null }[]
    | undefined;
  if (lesson.type === "quiz") {
    try {
      const attempt = JSON.parse(submissionText) as {
        kind?: string;
        answers?: { questionId: string; selectedIndex: number | null }[];
      };
      if (attempt.kind === "quiz_attempt" && Array.isArray(attempt.answers)) {
        quizAnswers = attempt.answers;
      }
    } catch {
      quizAnswers = undefined;
    }
  }

  const quizQuestions = lesson.quizQuestions ?? [];
  const quizPoints = lesson.points ?? quizQuestions.length * 10;
  const quizRubric = quizQuestions.map((question, index) => ({
    id: question.id,
    title: question.prompt,
    description: `Correct answer: ${question.options[question.correctIndex] ?? "Not set"}`,
    maxPoints:
      Math.floor(quizPoints / Math.max(1, quizQuestions.length)) +
      (index < quizPoints % Math.max(1, quizQuestions.length) ? 1 : 0),
  }));
  const rubric = quizAnswers
    ? quizRubric
    : lesson.rubric ?? [
        {
          id: "rub-gen",
          title: "Technical Accuracy & Depth",
          description: "Accurate mechanism, causal explanation, and concrete justification.",
          maxPoints: lesson.points ?? 100,
        },
      ];
  const maxTotal = rubric.reduce((acc, r) => acc + r.maxPoints, 0);

  const prompt = `You are an Instructor AI Grading Co-Pilot in an LMS.
Assignment: "${lesson.title}"
Prompt: ${lesson.assignmentPrompt ?? ""}
${quizAnswers ? "For this multiple-choice quiz, award points only when the selected answer index matches the correct answer. The deterministic quiz score remains authoritative; this is a human-reviewed co-grader suggestion." : ""}
Rubric:
${rubric.map((r) => `- id:${r.id} | ${r.title} (${r.maxPoints} pts): ${r.description}`).join("\n")}

Student Submission:
"""
${submissionText}
"""

Grade strictly and fairly against the rubric. Return strict JSON:
{
  "suggestedScore": integer 0..${maxTotal},
  "maxPoints": ${maxTotal},
  "feedback": "2-3 sentence constructive instructor feedback",
  "rubricBreakdown": [
    { "criterionId": "...", "criterionTitle": "...", "awarded": integer, "maxPoints": integer, "comment": "specific 1-sentence justification" }
  ]
}`;

  const ai = await callGeminiJson<Omit<AiGradeResult, "engine">>(prompt);
  if (ai?.feedback && Array.isArray(ai.rubricBreakdown)) {
    return { ...ai, engine: "gemini" };
  }

  if (quizAnswers) {
    const answersByQuestion = new Map(
      quizAnswers.map((answer) => [answer.questionId, answer.selectedIndex])
    );
    const breakdown: RubricScore[] = quizQuestions.map((question, index) => {
      const correct = answersByQuestion.get(question.id) === question.correctIndex;
      return {
        criterionId: question.id,
        criterionTitle: question.prompt,
        awarded: correct ? quizRubric[index].maxPoints : 0,
        maxPoints: quizRubric[index].maxPoints,
        comment: correct
          ? "Selected answer matches the keyed correct answer."
          : `Selected answer did not match the keyed correct answer${question.explanation ? `; review: ${question.explanation}` : "."}`,
      };
    });
    const suggestedScore = breakdown.reduce((total, item) => total + item.awarded, 0);
    return {
      suggestedScore,
      maxPoints: maxTotal,
      feedback:
        suggestedScore === maxTotal
          ? "All selected answers match the quiz key."
          : "Review the missed quiz concepts and explanations before finalizing feedback.",
      rubricBreakdown: breakdown,
      engine: "local",
    };
  }

  const lower = submissionText.toLowerCase();
  const breakdown: RubricScore[] = rubric.map((r) => {
    const words = r.description
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 4);
    const hits = words.filter((w) => lower.includes(w)).length;
    const lengthFactor = Math.min(1, submissionText.trim().split(/\s+/).length / 45);
    const scoreRatio = Math.min(
      1,
      Math.max(0.25, (hits / Math.max(1, Math.min(5, words.length))) * 0.75 + lengthFactor * 0.35)
    );
    const awarded = Math.round(r.maxPoints * scoreRatio);
    return {
      criterionId: r.id,
      criterionTitle: r.title,
      awarded,
      maxPoints: r.maxPoints,
      comment:
        scoreRatio >= 0.75
          ? "Clearly addresses the criterion with accurate technical reasoning."
          : "Partially addressed; needs sharper causal detail and concrete mechanisms.",
    };
  });

  const suggestedScore = breakdown.reduce((a, b) => a + b.awarded, 0);
  return {
    suggestedScore,
    maxPoints: maxTotal,
    feedback:
      suggestedScore / maxTotal >= 0.78
        ? "Strong submission demonstrating solid grasp of underlying mechanisms and practical mitigations."
        : "Good starting intuition, but the explanation stays high-level—expand on exact mechanisms and edge-case tradeoffs.",
    rubricBreakdown: breakdown,
    engine: "local",
  };
}

/* ============================================================================
 * 4. ORAL MASTERY DEFENSE EVALUATOR (Anti-Cheating Concept Check)
 * ========================================================================== */
export async function evaluateOralDefense(
  lesson: LessonItem,
  responseText: string
): Promise<OralEvalResult> {
  const oral = lesson.oralPrompt ?? {
    question: lesson.title,
    keyConcepts: ["mechanism", "tradeoff"],
  };

  const prompt = `You are an LMS Oral Mastery Examiner verifying real comprehension for "${lesson.title}".
Question: ${oral.question}
Required key concepts: ${oral.keyConcepts.join(", ")}
Student's spoken/written explanation:
"""
${responseText}
"""
Return strict JSON:
{
  "passed": boolean (true if >= 70% mastery),
  "score": integer 0..100,
  "feedback": "2 sentences evaluating conceptual clarity",
  "followUpQuestion": null or "1 pointed follow-up probe if gaps remain",
  "coveredConcepts": ["..."],
  "missingConcepts": ["..."]
}`;

  const ai = await callGeminiJson<Omit<OralEvalResult, "engine">>(prompt);
  if (typeof ai?.score === "number" && ai.feedback) {
    return { ...ai, engine: "gemini" };
  }

  const lower = responseText.toLowerCase();
  const coveredConcepts = oral.keyConcepts.filter((kc) =>
    lower.includes(kc.toLowerCase().split(" ")[0])
  );
  const missingConcepts = oral.keyConcepts.filter(
    (kc) => !coveredConcepts.includes(kc)
  );
  const ratio = coveredConcepts.length / Math.max(1, oral.keyConcepts.length);
  const lengthPts = Math.min(20, Math.floor(responseText.trim().split(/\s+/).length / 2));
  const score = Math.min(98, Math.round(ratio * 80 + lengthPts));
  const passed = score >= 70;

  return {
    passed,
    score,
    feedback: passed
      ? `Oral Mastery Verified (${score}%). You articulated the core mechanisms clearly in your own words.`
      : `Oral Check needs one more pass (${score}%). Expand specifically on: ${missingConcepts.join(", ")}.`,
    followUpQuestion: passed
      ? null
      : `How does "${missingConcepts[0] ?? "the boundary condition"}" change the behavior here?`,
    coveredConcepts,
    missingConcepts,
    engine: "local",
  };
}

/* ============================================================================
 * 5. AI TA DISCUSSION REPLY
 * ========================================================================== */
export async function generateAiTaReply(
  courseTitle: string,
  postTitle: string,
  postBody: string
): Promise<{ reply: string; engine: "gemini" | "local" }> {
  const prompt = `You are the AI Teaching Assistant for LMS course "${courseTitle}".
A student posted: "${postTitle}" — "${postBody}"
Write a concise, helpful 2-3 sentence TA reply that guides intuition and references first principles.`;

  const { apiKey, model } = getGeminiConfig();
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const res = await ai.models.generateContent({
        model: model || "gemini-2.5-flash",
        contents: prompt,
      });
      if (res.text) return { reply: res.text.trim(), engine: "gemini" };
    } catch {
      // fall through
    }
  }

  return {
    reply: `Great question on "${postTitle}"! Try isolating the invariant first: ask which variable changes rapidly vs. slowly, and test an extreme edge case against the module's key takeaway. Feel free to share your reasoning step-by-step and I'll check it!`,
    engine: "local",
  };
}

/* ============================================================================
 * 6. AI FULL-COURSE ARCHITECT (Generates Complete Multi-Module LMS Course)
 * ========================================================================== */
export async function generateFullCourse(
  titleInput: string,
  category: string,
  level: "Beginner" | "Intermediate" | "Advanced",
  syllabusNotes: string
): Promise<{ course: Course; engine: "gemini" | "local" }> {
  const slug = titleInput
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 18);
  const courseId = `course-${slug}-${Date.now().toString(36).slice(-4)}`;
  const code = `${category.slice(0, 3).toUpperCase()}-${Math.floor(200 + Math.random() * 250)}`;

  const prompt = `You are an expert Curriculum Designer building a real university/professional LMS course.
Title: "${titleInput}"
Category: "${category}"
Level: "${level}"
Syllabus Notes: "${syllabusNotes}"

Generate a complete 2-module LMS course in strict JSON:
{
  "subtitle": "1-sentence crisp course overview",
  "modules": [
    {
      "title": "Module 1: ...",
      "description": "1 sentence",
      "readingTitle": "1.1 ...",
      "sections": [
        { "heading": "...", "body": "3-4 sentences", "keyTakeaway": "1 sentence" },
        { "heading": "...", "body": "3-4 sentences", "keyTakeaway": "1 sentence" }
      ],
      "quizTitle": "1.2 Checkpoint Quiz: ...",
      "quizQuestions": [
        { "prompt": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "..." }
      ],
      "assignmentTitle": "1.3 Assignment: ...",
      "assignmentPrompt": "Detailed scenario-based prompt",
      "rubric": [
        { "title": "Criterion 1", "description": "...", "maxPoints": 50 },
        { "title": "Criterion 2", "description": "...", "maxPoints": 50 }
      ]
    }
  ]
}
Produce 2 rich modules.`;

  interface RawGeneratedCourse {
    subtitle: string;
    modules: {
      title: string;
      description: string;
      readingTitle: string;
      sections: { heading: string; body: string; keyTakeaway: string }[];
      quizTitle: string;
      quizQuestions: {
        prompt: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }[];
      assignmentTitle: string;
      assignmentPrompt: string;
      rubric: { title: string; description: string; maxPoints: number }[];
    }[];
  }

  const ai = await callGeminiJson<RawGeneratedCourse>(prompt);
  if (ai?.subtitle && Array.isArray(ai.modules) && ai.modules.length > 0) {
    const modules = ai.modules.map((m, mIdx) => {
      const modId = `mod-${courseId}-${mIdx + 1}`;
      return {
        id: modId,
        courseId,
        title: m.title,
        description: m.description,
        orderIndex: mIdx + 1,
        lessons: [
          {
            id: `les-${modId}-1`,
            moduleId: modId,
            courseId,
            title: m.readingTitle,
            type: "reading" as const,
            durationMinutes: 15,
            sections: m.sections.map((s, sIdx) => ({
              id: `sec-${modId}-${sIdx + 1}`,
              ...s,
            })),
          },
          {
            id: `les-${modId}-2`,
            moduleId: modId,
            courseId,
            title: m.quizTitle,
            type: "quiz" as const,
            durationMinutes: 10,
            dueDate: "2026-12-28",
            points: 20,
            quizQuestions: m.quizQuestions.map((q, qIdx) => ({
              id: `q-${modId}-${qIdx + 1}`,
              ...q,
            })),
          },
          {
            id: `les-${modId}-3`,
            moduleId: modId,
            courseId,
            title: m.assignmentTitle,
            type: "assignment" as const,
            durationMinutes: 30,
            dueDate: "2026-12-30",
            points: 100,
            assignmentPrompt: m.assignmentPrompt,
            rubric: m.rubric.map((r, rIdx) => ({
              id: `rub-${modId}-${rIdx + 1}`,
              ...r,
            })),
          },
        ],
      };
    });

    return {
      course: {
        id: courseId,
        code,
        title: titleInput,
        subtitle: ai.subtitle,
        category,
        level,
        instructorId: "inst-elena",
        instructorName: "Dr. Elena Vance",
        published: true,
        accentColor: "#2563eb",
        modules,
      },
      engine: "gemini",
    };
  }

  // Intelligent deterministic LMS course template
  const m1 = `mod-${courseId}-1`;
  const m2 = `mod-${courseId}-2`;
  const course: Course = {
    id: courseId,
    code,
    title: titleInput,
    subtitle:
      syllabusNotes.trim().slice(0, 140) ||
      `Structured ${level.toLowerCase()} curriculum covering foundations, applied mechanisms, and evaluation in ${titleInput}.`,
    category,
    level,
    instructorId: "inst-elena",
    instructorName: "Dr. Elena Vance",
    published: true,
    accentColor: "#4f46e5",
    modules: [
      {
        id: m1,
        courseId,
        title: `Module 1: Core Principles of ${titleInput}`,
        description: `Foundational mental models, invariants, and failure modes.`,
        orderIndex: 1,
        lessons: [
          {
            id: `les-${m1}-1`,
            moduleId: m1,
            courseId,
            title: `1.1 Foundations & Mental Models`,
            type: "reading",
            durationMinutes: 15,
            sections: [
              {
                id: `sec-${m1}-1`,
                heading: `First-Principles Framing of ${titleInput}`,
                body: `${titleInput} governs how inputs, constraints, and feedback loops interact under real-world limits. ${syllabusNotes ? `Focus areas: ${syllabusNotes.slice(0, 180)}. ` : ""}Beginners often treat complex systems as linear; mastering the coupling boundaries prevents downstream surprises.`,
                keyTakeaway: `Identify the governing invariants before optimizing individual components.`,
              },
              {
                id: `sec-${m1}-2`,
                heading: `Common Pitfalls & Boundary Conditions`,
                body: `At extreme scale or high contention, textbook approximations break down. Always inspect assumptions around latency, noise, and non-linear feedback before deploying solutions in production.`,
                keyTakeaway: `Stress-test every baseline model against adversarial boundary inputs.`,
              },
            ],
          },
          {
            id: `les-${m1}-2`,
            moduleId: m1,
            courseId,
            title: `1.2 Checkpoint Quiz: Core Concepts`,
            type: "quiz",
            durationMinutes: 10,
            dueDate: "2026-12-28",
            points: 20,
            quizQuestions: [
              {
                id: `q-${m1}-1`,
                prompt: `Why do naive linear assumptions frequently fail in ${titleInput}?`,
                options: [
                  "Coupled feedback loops and boundary saturation create non-linear regime shifts",
                  "Linear models cannot be represented digitally",
                  "Boundary conditions only matter in theoretical proofs",
                  "All systems scale proportionally regardless of load",
                ],
                correctIndex: 0,
                explanation:
                  "Feedback coupling and resource limits cause sharp departures from linear behavior near thresholds.",
              },
            ],
          },
        ],
      },
      {
        id: m2,
        courseId,
        title: `Module 2: Applied Design & Mastery Defense`,
        description: `Hands-on problem solving, rubric assessment, and oral verification.`,
        orderIndex: 2,
        lessons: [
          {
            id: `les-${m2}-1`,
            moduleId: m2,
            courseId,
            title: `2.1 Assignment: Production Case Analysis`,
            type: "assignment",
            durationMinutes: 30,
            dueDate: "2026-12-30",
            points: 100,
            assignmentPrompt: `Analyze a realistic failure case in ${titleInput}. Diagnose the root mechanism, compare two architectural tradeoffs, and propose a measurable safeguard.`,
            rubric: [
              {
                id: `rub-${m2}-1`,
                title: "Root-Cause Diagnosis",
                description: "Identifies the exact mechanism and violated invariant behind the failure.",
                maxPoints: 50,
              },
              {
                id: `rub-${m2}-2`,
                title: "Tradeoff Analysis & Safeguard",
                description: "Justifies a practical mitigation with measurable metrics and limitations.",
                maxPoints: 50,
              },
            ],
          },
          {
            id: `les-${m2}-2`,
            moduleId: m2,
            courseId,
            title: `2.2 Oral Mastery Check`,
            type: "oral_defense",
            durationMinutes: 10,
            dueDate: "2026-12-31",
            points: 50,
            oralPrompt: {
              question: `Explain the single most counter-intuitive tradeoff in ${titleInput} in plain language, without relying on memorized jargon.`,
              keyConcepts: ["tradeoff", "constraint", "feedback", "failure"],
            },
          },
        ],
      },
    ],
  };

  return { course, engine: "local" };
}
