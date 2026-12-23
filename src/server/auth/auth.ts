import {
  createHash,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { getDb, recordAdminAuditEvent } from "@/server/database/db";
import type { AuthUser, ManagedUser, UserRole } from "@/types/lms";

export const SESSION_COOKIE = "manabi_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 12;
const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 128;

interface AccountRow {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  password_salt: string;
  password_hash: string;
  active: number;
  created_at: string;
}

function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 64).toString("hex");
}

function toAuthUser(row: AccountRow): AuthUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    department: row.department,
    active: Boolean(row.active),
  };
}

function createAccount(
  name: string,
  email: string,
  role: UserRole,
  department: string,
  password: string
) {
  const db = getDb();
  const salt = randomBytes(16).toString("hex");
  const id = randomUUID();
  db.prepare(
    `INSERT INTO user_accounts
      (id, email, name, role, department, password_salt, password_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    email.trim().toLowerCase(),
    name.trim(),
    role,
    department.trim(),
    salt,
    hashPassword(password, salt),
    new Date().toISOString()
  );
  return id;
}

export function getBootstrapStatus(): {
  ready: boolean;
  error?: string;
} {
  const db = getDb();
  const count = db
    .prepare("SELECT COUNT(*) AS count FROM user_accounts")
    .get() as { count: number };

  if (count.count > 0) return { ready: true };

  const email = process.env.MANABI_ADMIN_EMAIL?.trim();
  const password = process.env.MANABI_ADMIN_PASSWORD;
  if (!email || !password) return { ready: false };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ready: false, error: "MANABI_ADMIN_EMAIL must be a valid email address." };
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      ready: false,
      error: `MANABI_ADMIN_PASSWORD must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    };
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return {
      ready: false,
      error: `MANABI_ADMIN_PASSWORD must not exceed ${PASSWORD_MAX_LENGTH} characters.`,
    };
  }

  createAccount("Manabi Administrator", email, "admin", "Administration", password);
  return { ready: true };
}

export function authenticate(email: string, password: string) {
  const bootstrap = getBootstrapStatus();
  if (!bootstrap.ready) {
    recordAdminAuditEvent({
      actorEmail: email,
      action: "login_failed",
      details: "Administrator setup is required.",
    });
    return { error: bootstrap.error ?? "Admin setup is required." };
  }

  const row = getDb()
    .prepare("SELECT * FROM user_accounts WHERE email = ?")
    .get(email.trim()) as AccountRow | undefined;

  if (!row || !row.active) {
    hashPassword(password, "manabi-invalid-login-padding");
    recordAdminAuditEvent({
      actorEmail: email,
      action: "login_failed",
      details: row ? "Account is deactivated." : "Account was not found.",
    });
    return { error: "Email or password is incorrect." };
  }

  const expected = Buffer.from(row.password_hash, "hex");
  const actual = Buffer.from(hashPassword(password, row.password_salt), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    recordAdminAuditEvent({
      actorEmail: email,
      action: "login_failed",
      details: "Incorrect password.",
    });
    return { error: "Email or password is incorrect." };
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_SECONDS * 1000
  ).toISOString();
  getDb()
    .prepare("INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .run(tokenHash, row.id, expiresAt);
  recordAdminAuditEvent({
    actorEmail: row.email,
    action: "login_succeeded",
    details: `Role: ${row.role}.`,
  });

  return { user: toAuthUser(row), token };
}

export function getAuthUser(token?: string | null): AuthUser | null {
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const row = getDb()
    .prepare(
      `SELECT u.*
       FROM user_sessions s
       JOIN user_accounts u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(tokenHash, new Date().toISOString()) as AccountRow | undefined;
  if (!row || !row.active) return null;
  return toAuthUser(row);
}

export function revokeSession(token?: string | null) {
  if (!token) return;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  getDb().prepare("DELETE FROM user_sessions WHERE token_hash = ?").run(tokenHash);
}

export function revokeSessionForRequest(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const sessionCookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`));
  const token = sessionCookie?.slice(SESSION_COOKIE.length + 1);
  const user = getAuthUser(token);
  revokeSession(token);
  if (user) {
    recordAdminAuditEvent({
      actorEmail: user.email,
      action: "signed_out",
    });
  }
}

export function getRequestUser(request: Request): AuthUser | null {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const sessionCookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`));
  return getAuthUser(sessionCookie?.slice(SESSION_COOKIE.length + 1));
}

export function listManagedUsers(): ManagedUser[] {
  const rows = getDb()
    .prepare(
      `SELECT id, email, name, role, department, active, created_at
       FROM user_accounts ORDER BY created_at ASC`
    )
    .all() as Omit<AccountRow, "password_salt" | "password_hash">[];
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    department: row.department,
    active: Boolean(row.active),
    createdAt: row.created_at,
  }));
}

export function createManagedUser(input: {
  name: string;
  email: string;
  role: "student" | "instructor";
  department: string;
  password: string;
}) {
  if (
    input.password.length < PASSWORD_MIN_LENGTH ||
    input.password.length > PASSWORD_MAX_LENGTH
  ) {
    throw new Error(
      `Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`
    );
  }
  return createAccount(
    input.name,
    input.email,
    input.role,
    input.department,
    input.password
  );
}

export function updateManagedUser(
  id: string,
  update: { role?: "student" | "instructor"; active?: boolean }
) {
  const db = getDb();
  const row = db
    .prepare("SELECT role FROM user_accounts WHERE id = ?")
    .get(id) as { role: UserRole } | undefined;
  if (!row) return false;
  if (row.role === "admin") {
    throw new Error("Administrator accounts cannot be changed here.");
  }
  if (update.role) {
    db.prepare("UPDATE user_accounts SET role = ? WHERE id = ?").run(
      update.role,
      id
    );
    db.prepare("DELETE FROM user_sessions WHERE user_id = ?").run(id);
  }
  if (typeof update.active === "boolean") {
    db.prepare("UPDATE user_accounts SET active = ? WHERE id = ?").run(
      Number(update.active),
      id
    );
    if (!update.active) {
      db.prepare("DELETE FROM user_sessions WHERE user_id = ?").run(id);
    }
  }
  return true;
}
