import ManabiApp from "@/features/shell/ManabiApp";
import { getAuthUser, getBootstrapStatus, SESSION_COOKIE } from "@/server/auth/auth";
import { getAllLmsState } from "@/server/database/db";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const bootstrap = getBootstrapStatus();
  const cookieStore = await cookies();
  const user = getAuthUser(cookieStore.get(SESSION_COOKIE)?.value);
  const initialState =
    user && user.role !== "admin" ? getAllLmsState(user) : null;

  return (
    <ManabiApp
      initialUser={user}
      initialState={initialState}
      bootstrapReady={bootstrap.ready}
      bootstrapError={bootstrap.error}
    />
  );
}
