import { NextResponse } from "next/server";
import {
  getBootstrapStatus,
  getRequestUser,
  revokeSession,
  SESSION_COOKIE,
} from "@/lib/auth";

export async function GET(request: Request) {
  const bootstrap = getBootstrapStatus();
  return NextResponse.json({
    user: getRequestUser(request),
    bootstrap,
  });
}

export async function DELETE(request: Request) {
  const user = getRequestUser(request);
  const response = NextResponse.json({ success: true });
  if (user) {
    const cookieHeader = request.headers.get("cookie") ?? "";
    const sessionCookie = cookieHeader
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${SESSION_COOKIE}=`));
    revokeSession(sessionCookie?.slice(SESSION_COOKIE.length + 1));
  }
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
