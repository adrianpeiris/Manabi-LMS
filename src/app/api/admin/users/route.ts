import { NextResponse } from "next/server";
import {
  createManagedUser,
  listManagedUsers,
  updateManagedUser,
} from "@/server/auth/auth";
import { requireApiUser } from "@/server/auth/api-auth";
import { recordAdminAuditEvent } from "@/server/database/db";
import { sendAccountNotification } from "@/server/email/notifications";

export async function GET(request: Request) {
  const auth = requireApiUser(request, ["admin"]);
  if (auth.response) return auth.response;
  return NextResponse.json({ users: listManagedUsers() });
}

export async function POST(request: Request) {
  const auth = requireApiUser(request, ["admin"]);
  if (auth.response) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const department =
    typeof body.department === "string" ? body.department.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role = body.role;

  if (
    name.length < 2 ||
    name.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    (role !== "student" && role !== "instructor") ||
    department.length > 120
  ) {
    return NextResponse.json({ error: "Enter valid account details." }, { status: 400 });
  }

  try {
    createManagedUser({ name, email, role, department, password });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Password must")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }
    throw error;
  }
  recordAdminAuditEvent({
    actorEmail: auth.user.email,
    action: "account_created",
    targetEmail: email,
    details: `Role: ${role}.`,
  });
  const notification = await sendAccountNotification({
    name,
    email,
    role,
    event: "account_created",
    active: true,
  });
  return NextResponse.json(
    { users: listManagedUsers(), notification },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const auth = requireApiUser(request, ["admin"]);
  if (auth.response) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id : "";
  const role =
    body.role === "student" || body.role === "instructor" ? body.role : undefined;
  const active = typeof body.active === "boolean" ? body.active : undefined;
  if (!id || (!role && active === undefined)) {
    return NextResponse.json({ error: "A user and role or status are required." }, { status: 400 });
  }

  const previous = listManagedUsers().find((account) => account.id === id);
  if (!previous) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  try {
    const updated = updateManagedUser(id, { role, active });
    if (!updated) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
  const nextRole = role ?? previous.role;
  const nextActive = active ?? previous.active;
  const action =
    nextActive !== previous.active
      ? nextActive
        ? "account_activated"
        : "account_deactivated"
      : "account_role_changed";
  recordAdminAuditEvent({
    actorEmail: auth.user.email,
    action,
    targetEmail: previous.email,
    details: `Role: ${previous.role} → ${nextRole}; active: ${previous.active} → ${nextActive}.`,
  });

  const notificationRole =
    nextRole === "student" || nextRole === "instructor" ? nextRole : undefined;
  const notification =
    notificationRole &&
    (previous.active !== nextActive || previous.role !== nextRole)
      ? await sendAccountNotification({
          name: previous.name,
          email: previous.email,
          role: notificationRole,
          event: "account_updated",
          active: nextActive,
        })
      : undefined;
  return NextResponse.json({ users: listManagedUsers(), notification });
}
