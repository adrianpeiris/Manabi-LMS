import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/api-auth";
import {
  createStudentNotice,
  listStudentNotices,
  recordAdminAuditEvent,
  setStudentNoticeActive,
} from "@/server/database/db";

export async function GET(request: Request) {
  const auth = requireApiUser(request, ["admin"]);
  if (auth.response) return auth.response;
  return NextResponse.json({ notices: listStudentNotices(true) });
}

export async function POST(request: Request) {
  const auth = requireApiUser(request, ["admin"]);
  if (auth.response) return auth.response;

  const body = (await request.json()) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const message = typeof body.body === "string" ? body.body.trim() : "";
  const priority = body.priority;
  const expiresAt =
    typeof body.expiresAt === "string" && body.expiresAt
      ? body.expiresAt
      : null;

  if (
    title.length < 2 ||
    title.length > 140 ||
    !message ||
    message.length > 4000 ||
    (priority !== "normal" && priority !== "important")
  ) {
    return NextResponse.json(
      { error: "Enter a title, message, and valid notice priority." },
      { status: 400 }
    );
  }

  if (
    expiresAt &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(expiresAt) ||
      Number.isNaN(Date.parse(`${expiresAt}T00:00:00Z`)) ||
      new Date(`${expiresAt}T00:00:00Z`).toISOString().slice(0, 10) !== expiresAt ||
      expiresAt < new Date().toISOString().slice(0, 10))
  ) {
    return NextResponse.json(
      { error: "Choose a valid expiry date that is today or later." },
      { status: 400 }
    );
  }

  const studentNotice = {
    id: `notice-${randomUUID()}`,
    title,
    body: message,
    priority,
    createdAt: new Date().toISOString(),
    createdByEmail: auth.user.email,
    expiresAt,
    active: true,
  } as const;
  createStudentNotice(studentNotice);
  recordAdminAuditEvent({
    actorEmail: auth.user.email,
    action: "student_notice_published",
    details: `Priority: ${priority}; title: ${title}.`,
  });
  return NextResponse.json(
    { notices: listStudentNotices(true) },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const auth = requireApiUser(request, ["admin"]);
  if (auth.response) return auth.response;

  const body = (await request.json()) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id : "";
  if (!id || typeof body.active !== "boolean") {
    return NextResponse.json(
      { error: "A notice and its published status are required." },
      { status: 400 }
    );
  }

  const existing = listStudentNotices(true).find((notice) => notice.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Notice not found." }, { status: 404 });
  }
  if (existing.active !== body.active) {
    setStudentNoticeActive(id, body.active);
    recordAdminAuditEvent({
      actorEmail: auth.user.email,
      action: body.active ? "student_notice_republished" : "student_notice_archived",
      details: `Title: ${existing.title}.`,
    });
  }
  return NextResponse.json({ notices: listStudentNotices(true) });
}
