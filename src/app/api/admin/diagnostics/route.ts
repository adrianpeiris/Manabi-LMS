import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/api-auth";
import { getSystemDiagnostics } from "@/server/database/db";

export async function GET(request: Request) {
  const auth = requireApiUser(request, ["admin"]);
  if (auth.response) return auth.response;
  return NextResponse.json(getSystemDiagnostics());
}
