import { NextResponse } from "next/server";
import {
  getBootstrapStatus,
  getRequestUser,
  revokeSessionForRequest,
  SESSION_COOKIE,
} from "@/server/auth/auth";

export async function GET(request: Request) {
  const bootstrap = getBootstrapStatus();
  return NextResponse.json({
    user: getRequestUser(request),
    bootstrap,
  });
}

export async function DELETE(request: Request) {
  const response = NextResponse.json({ success: true });
  revokeSessionForRequest(request);
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
