import { NextResponse } from "next/server";
import {
  authenticate,
  getBootstrapStatus,
  SESSION_COOKIE,
  SESSION_DURATION_SECONDS,
} from "@/server/auth/auth";

export async function POST(request: Request) {
  const body = (await request.json()) as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json(
      { error: "Enter your email address and password." },
      { status: 400 }
    );
  }
  if (password.length > 128) {
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 }
    );
  }

  const result = authenticate(email, password);
  if (!result.user || !result.token) {
    const setup = getBootstrapStatus();
    const status = setup.ready ? 401 : 503;
    return NextResponse.json(
      { error: setup.ready ? result.error : setup.error ?? "Admin setup is required." },
      { status }
    );
  }

  const response = NextResponse.json({ user: result.user });
  response.cookies.set(SESSION_COOKIE, result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}
