import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import type { AuthUser, UserRole } from "@/lib/types";

export function requireApiUser(
  request: Request,
  allowedRoles: UserRole[] = ["student", "instructor", "admin"]
): { user: AuthUser; response?: never } | { user?: never; response: NextResponse } {
  const user = getRequestUser(request);
  if (!user) {
    return {
      response: NextResponse.json({ error: "Sign in is required." }, { status: 401 }),
    };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      response: NextResponse.json({ error: "You do not have permission to do that." }, { status: 403 }),
    };
  }
  return { user };
}
