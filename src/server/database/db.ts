import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  ACTIVE_STUDENT,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CONFUSION_SIGNALS,
  INITIAL_COURSES,
  INITIAL_DISCUSSIONS,
  INITIAL_ENROLLMENTS,
  INITIAL_LESSON_ACTIVITIES,
  INITIAL_LOGIN_EVENTS,
  INITIAL_SUBMISSIONS,
} from "./seed-data";
import type {
  Announcement,
  AdminAuditEvent,
  ConfusionSignal,
  Course,
  DiscussionPost,
  Enrollment,
  EmailNotification,
  LessonActivity,
  LoginEvent,
  RubricScore,
  Submission,
  UserRole,
} from "@/types/lms";

const DB_PATH = process.env.MANABI_DB_PATH
  ? path.resolve(process.env.MANABI_DB_PATH)
  : path.join(process.cwd(), "manabi.db");

declare global {
  // eslint-disable-next-line no-var
  var __manabiLmsDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (!global.__manabiLmsDb) {
    const db = new DatabaseSync(DB_PATH);
    db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS courses (
        id TEXT PRIMARY KEY,
        data_json TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS enrollments (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        data_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        data_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS confusion_signals (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        section_id TEXT NOT NULL,
        data_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS discussions (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        data_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        data_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS login_events (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        data_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS lesson_activities (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        data_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS user_accounts (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('admin', 'student', 'instructor')),
        department TEXT NOT NULL DEFAULT '',
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS user_sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_audit_events (
        id TEXT PRIMARY KEY,
        actor_email TEXT NOT NULL,
        action TEXT NOT NULL,
        target_email TEXT NOT NULL DEFAULT '',
        details TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS email_notifications (
        id TEXT PRIMARY KEY,
        recipient TEXT NOT NULL,
        subject TEXT NOT NULL,
        event TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'not_configured')),
        error TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
    `);

    const cnt = db
      .prepare("SELECT COUNT(*) as cnt FROM courses")
      .get() as { cnt: number };
    if (cnt.cnt === 0) {
      seedDatabase(db);
    } else {
      const loginCount = db
        .prepare("SELECT COUNT(*) as cnt FROM login_events")
        .get() as { cnt: number };
      if (loginCount.cnt === 0) {
        const insLogin = db.prepare(
          "INSERT INTO login_events (id, user_id, data_json) VALUES (?, ?, ?)"
        );
        INITIAL_LOGIN_EVENTS.forEach((event) =>
          insLogin.run(event.id, event.userId, JSON.stringify(event))
        );
      }

      const activityCount = db
        .prepare("SELECT COUNT(*) as cnt FROM lesson_activities")
        .get() as { cnt: number };
      if (activityCount.cnt === 0) {
        const insActivity = db.prepare(
          "INSERT INTO lesson_activities (id, user_id, course_id, lesson_id, data_json) VALUES (?, ?, ?, ?, ?)"
        );
        INITIAL_LESSON_ACTIVITIES.forEach((activity) =>
          insActivity.run(
            activity.id,
            activity.userId,
            activity.courseId,
            activity.lessonId,
            JSON.stringify(activity)
          )
        );
      }
    }

    global.__manabiLmsDb = db;
  }
  return global.__manabiLmsDb;
}

export function recordAdminAuditEvent(input: {
  actorEmail: string;
  action: string;
  targetEmail?: string;
  details?: string;
}) {
  getDb()
    .prepare(
      `INSERT INTO admin_audit_events
        (id, actor_email, action, target_email, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      randomUUID(),
      input.actorEmail.trim().slice(0, 254),
      input.action.slice(0, 80),
      input.targetEmail?.trim().slice(0, 254) ?? "",
      input.details?.slice(0, 500) ?? "",
      new Date().toISOString()
    );
}

export function recordEmailNotification(input: {
  recipient: string;
  subject: string;
  event: string;
  status: EmailNotification["status"];
  error?: string;
}) {
  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO email_notifications
        (id, recipient, subject, event, status, error, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.recipient.slice(0, 254),
      input.subject.slice(0, 200),
      input.event.slice(0, 80),
      input.status,
      input.error?.slice(0, 500) ?? "",
      new Date().toISOString()
    );
  return id;
}

export function listAdminActivity(): {
  events: AdminAuditEvent[];
  notifications: EmailNotification[];
} {
  const db = getDb();
  const events = db
    .prepare(
      `SELECT id, actor_email, action, target_email, details, created_at
       FROM admin_audit_events ORDER BY created_at DESC LIMIT 50`
    )
    .all() as {
    id: string;
    actor_email: string;
    action: string;
    target_email: string;
    details: string;
    created_at: string;
  }[];
  const notifications = db
    .prepare(
      `SELECT id, recipient, subject, event, status, error, created_at
       FROM email_notifications ORDER BY created_at DESC LIMIT 30`
    )
    .all() as {
    id: string;
    recipient: string;
    subject: string;
    event: string;
    status: EmailNotification["status"];
    error: string;
    created_at: string;
  }[];

  return {
    events: events.map((event) => ({
      id: event.id,
      actorEmail: event.actor_email,
      action: event.action,
      targetEmail: event.target_email,
      details: event.details,
      createdAt: event.created_at,
    })),
    notifications: notifications.map((notification) => ({
      id: notification.id,
      recipient: notification.recipient,
      subject: notification.subject,
      event: notification.event,
      status: notification.status,
      error: notification.error,
      createdAt: notification.created_at,
    })),
  };
}

function seedDatabase(db: DatabaseSync) {
  const insCourse = db.prepare(
    "INSERT INTO courses (id, data_json, sort_order) VALUES (?, ?, ?)"
  );
  INITIAL_COURSES.forEach((c, idx) =>
    insCourse.run(c.id, JSON.stringify(c), idx)
  );

  const insEnr = db.prepare(
    "INSERT INTO enrollments (id, course_id, student_id, data_json) VALUES (?, ?, ?, ?)"
  );
  INITIAL_ENROLLMENTS.forEach((e) =>
    insEnr.run(e.id, e.courseId, e.studentId, JSON.stringify(e))
  );

  const insSub = db.prepare(
    "INSERT INTO submissions (id, course_id, lesson_id, student_id, data_json) VALUES (?, ?, ?, ?, ?)"
  );
  INITIAL_SUBMISSIONS.forEach((s) =>
    insSub.run(s.id, s.courseId, s.lessonId, s.studentId, JSON.stringify(s))
  );

  const insConf = db.prepare(
    "INSERT INTO confusion_signals (id, course_id, lesson_id, section_id, data_json) VALUES (?, ?, ?, ?, ?)"
  );
  INITIAL_CONFUSION_SIGNALS.forEach((sig) =>
    insConf.run(sig.id, sig.courseId, sig.lessonId, sig.sectionId, JSON.stringify(sig))
  );

  const insDisc = db.prepare(
    "INSERT INTO discussions (id, course_id, data_json) VALUES (?, ?, ?)"
  );
  INITIAL_DISCUSSIONS.forEach((d) =>
    insDisc.run(d.id, d.courseId, JSON.stringify(d))
  );

  const insAnn = db.prepare(
    "INSERT INTO announcements (id, course_id, data_json) VALUES (?, ?, ?)"
  );
  INITIAL_ANNOUNCEMENTS.forEach((a) =>
    insAnn.run(a.id, a.courseId, JSON.stringify(a))
  );

  const insLogin = db.prepare(
    "INSERT INTO login_events (id, user_id, data_json) VALUES (?, ?, ?)"
  );
  INITIAL_LOGIN_EVENTS.forEach((event) =>
    insLogin.run(event.id, event.userId, JSON.stringify(event))
  );

  const insActivity = db.prepare(
    "INSERT INTO lesson_activities (id, user_id, course_id, lesson_id, data_json) VALUES (?, ?, ?, ?, ?)"
  );
  INITIAL_LESSON_ACTIVITIES.forEach((activity) =>
    insActivity.run(
      activity.id,
      activity.userId,
      activity.courseId,
      activity.lessonId,
      JSON.stringify(activity)
    )
  );
}

export function getAllLmsState(
  currentUser: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  } = {
    id: ACTIVE_STUDENT.id,
    name: ACTIVE_STUDENT.name,
    email: ACTIVE_STUDENT.email,
    role: "student",
  }
) {
  const db = getDb();
  const courses = (
    db.prepare("SELECT data_json FROM courses ORDER BY sort_order ASC").all() as {
      data_json: string;
    }[]
  ).map((r) => JSON.parse(r.data_json) as Course);

  const enrollments = (
    db.prepare("SELECT data_json FROM enrollments").all() as { data_json: string }[]
  )
    .map((r) => JSON.parse(r.data_json) as Enrollment)
    .filter((enrollment) =>
      currentUser.role === "instructor" || enrollment.studentId === currentUser.id
    );

  const submissions = (
    db.prepare("SELECT data_json FROM submissions").all() as { data_json: string }[]
  )
    .map((r) => JSON.parse(r.data_json) as Submission)
    .filter((submission) =>
      currentUser.role === "instructor" || submission.studentId === currentUser.id
    );

  const confusionSignals = (
    db.prepare("SELECT data_json FROM confusion_signals").all() as {
      data_json: string;
    }[]
  ).map((r) => JSON.parse(r.data_json) as ConfusionSignal);

  const discussions = (
    db.prepare("SELECT data_json FROM discussions").all() as { data_json: string }[]
  ).map((r) => JSON.parse(r.data_json) as DiscussionPost);

  const announcements = (
    db.prepare("SELECT data_json FROM announcements").all() as {
      data_json: string;
    }[]
  ).map((r) => JSON.parse(r.data_json) as Announcement);

  const loginEvents = (
    db.prepare("SELECT data_json FROM login_events").all() as {
      data_json: string;
    }[]
  )
    .map((r) => JSON.parse(r.data_json) as LoginEvent)
    .filter((event) =>
      currentUser.role === "instructor" || event.userId === currentUser.id
    );

  const lessonActivities = (
    db.prepare("SELECT data_json FROM lesson_activities").all() as {
      data_json: string;
    }[]
  )
    .map((r) => JSON.parse(r.data_json) as LessonActivity)
    .filter((activity) =>
      currentUser.role === "instructor" || activity.userId === currentUser.id
    );

  const { apiKey, model } = getGeminiConfig();

  return {
    courses,
    enrollments,
    submissions,
    confusionSignals,
    discussions,
    announcements,
    loginEvents,
    lessonActivities,
    activeStudent: currentUser,
    aiConfigured: Boolean(apiKey),
    model,
  };
}

export function getCourseById(courseId: string): Course | null {
  const db = getDb();
  const row = db
    .prepare("SELECT data_json FROM courses WHERE id = ?")
    .get(courseId) as { data_json: string } | undefined;
  return row ? (JSON.parse(row.data_json) as Course) : null;
}

export function saveCourse(course: Course) {
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM courses WHERE id = ?")
    .get(course.id) as { id: string } | undefined;
  if (existing) {
    db.prepare("UPDATE courses SET data_json = ? WHERE id = ?").run(
      JSON.stringify(course),
      course.id
    );
  } else {
    const cnt = db
      .prepare("SELECT COUNT(*) as cnt FROM courses")
      .get() as { cnt: number };
    db.prepare(
      "INSERT INTO courses (id, data_json, sort_order) VALUES (?, ?, ?)"
    ).run(course.id, JSON.stringify(course), cnt.cnt);
  }
}

export function toggleEnrollment(
  courseId: string,
  enroll: boolean,
  student: { id: string; name: string; email: string } = ACTIVE_STUDENT
) {
  const db = getDb();
  const existing = db
    .prepare(
      "SELECT id, data_json FROM enrollments WHERE course_id = ? AND student_id = ?"
    )
    .get(courseId, student.id) as { id: string; data_json: string } | undefined;

  if (enroll && !existing) {
    const course = getCourseById(courseId);
    const firstLesson = course?.modules[0]?.lessons[0]?.id;
    const newEnr: Enrollment = {
      id: `enr-${Date.now().toString(36)}`,
      courseId,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      completedLessonIds: [],
      lastAccessedLessonId: firstLesson,
      enrolledAt: new Date().toISOString().slice(0, 10),
    };
    db.prepare(
      "INSERT INTO enrollments (id, course_id, student_id, data_json) VALUES (?, ?, ?, ?)"
    ).run(newEnr.id, courseId, student.id, JSON.stringify(newEnr));
  } else if (!enroll && existing) {
    db.prepare("DELETE FROM enrollments WHERE id = ?").run(existing.id);
  }
}

export function markLessonProgress(
  courseId: string,
  lessonId: string,
  completed: boolean,
  student: { id: string } = ACTIVE_STUDENT
) {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, data_json FROM enrollments WHERE course_id = ? AND student_id = ?"
    )
    .get(courseId, student.id) as { id: string; data_json: string } | undefined;

  if (!row) return;
  const enr = JSON.parse(row.data_json) as Enrollment;
  const set = new Set(enr.completedLessonIds);
  if (completed) set.add(lessonId);
  else set.delete(lessonId);
  enr.completedLessonIds = Array.from(set);
  enr.lastAccessedLessonId = lessonId;

  db.prepare("UPDATE enrollments SET data_json = ? WHERE id = ?").run(
    JSON.stringify(enr),
    enr.id
  );
}

export function upsertSubmission(sub: Submission) {
  const db = getDb();
  const existing = db
    .prepare(
      "SELECT id FROM submissions WHERE course_id = ? AND lesson_id = ? AND student_id = ?"
    )
    .get(sub.courseId, sub.lessonId, sub.studentId) as { id: string } | undefined;

  if (existing) {
    db.prepare("UPDATE submissions SET data_json = ? WHERE id = ?").run(
      JSON.stringify({ ...sub, id: existing.id }),
      existing.id
    );
  } else {
    db.prepare(
      "INSERT INTO submissions (id, course_id, lesson_id, student_id, data_json) VALUES (?, ?, ?, ?, ?)"
    ).run(sub.id, sub.courseId, sub.lessonId, sub.studentId, JSON.stringify(sub));
  }
}

export function getSubmissionById(id: string): Submission | null {
  const db = getDb();
  const row = db
    .prepare("SELECT data_json FROM submissions WHERE id = ?")
    .get(id) as { data_json: string } | undefined;
  return row ? (JSON.parse(row.data_json) as Submission) : null;
}

export function saveSubmissionGrade(
  submissionId: string,
  score: number,
  feedback: string,
  rubricBreakdown?: RubricScore[]
) {
  const db = getDb();
  const sub = getSubmissionById(submissionId);
  if (!sub) return;
  sub.status = "graded";
  sub.score = score;
  sub.instructorFeedback = feedback;
  if (rubricBreakdown) sub.rubricBreakdown = rubricBreakdown;
  db.prepare("UPDATE submissions SET data_json = ? WHERE id = ?").run(
    JSON.stringify(sub),
    sub.id
  );
}

export function saveSubmissionAiDraft(
  submissionId: string,
  aiScore: number,
  aiFeedback: string,
  aiRubric: RubricScore[]
) {
  const db = getDb();
  const sub = getSubmissionById(submissionId);
  if (!sub) return;
  sub.aiSuggestedScore = aiScore;
  sub.aiSuggestedFeedback = aiFeedback;
  sub.aiSuggestedRubric = aiRubric;
  db.prepare("UPDATE submissions SET data_json = ? WHERE id = ?").run(
    JSON.stringify(sub),
    sub.id
  );
}

export function logConfusionSignal(
  courseId: string,
  lessonId: string,
  lessonTitle: string,
  sectionId: string,
  sectionHeading: string
) {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, data_json FROM confusion_signals WHERE lesson_id = ? AND section_id = ?"
    )
    .get(lessonId, sectionId) as { id: string; data_json: string } | undefined;

  if (row) {
    const sig = JSON.parse(row.data_json) as ConfusionSignal;
    sig.count += 1;
    sig.lastReportedAt = "Just now";
    db.prepare("UPDATE confusion_signals SET data_json = ? WHERE id = ?").run(
      JSON.stringify(sig),
      sig.id
    );
  } else {
    const sig: ConfusionSignal = {
      id: `conf-${Date.now().toString(36)}`,
      courseId,
      lessonId,
      lessonTitle,
      sectionId,
      sectionHeading,
      count: 1,
      lastReportedAt: "Just now",
    };
    db.prepare(
      "INSERT INTO confusion_signals (id, course_id, lesson_id, section_id, data_json) VALUES (?, ?, ?, ?, ?)"
    ).run(sig.id, courseId, lessonId, sectionId, JSON.stringify(sig));
  }
}

export function createDiscussionPost(post: DiscussionPost) {
  const db = getDb();
  db.prepare(
    "INSERT INTO discussions (id, course_id, data_json) VALUES (?, ?, ?)"
  ).run(post.id, post.courseId, JSON.stringify(post));
}

export function addDiscussionReply(
  postId: string,
  reply: DiscussionPost["replies"][number]
) {
  const db = getDb();
  const row = db
    .prepare("SELECT data_json FROM discussions WHERE id = ?")
    .get(postId) as { data_json: string } | undefined;
  if (!row) return;
  const post = JSON.parse(row.data_json) as DiscussionPost;
  post.replies.push(reply);
  db.prepare("UPDATE discussions SET data_json = ? WHERE id = ?").run(
    JSON.stringify(post),
    post.id
  );
}

export function createAnnouncement(ann: Announcement) {
  const db = getDb();
  db.prepare(
    "INSERT INTO announcements (id, course_id, data_json) VALUES (?, ?, ?)"
  ).run(ann.id, ann.courseId, JSON.stringify(ann));
}

export function getGeminiConfig(): { apiKey: string; model: string } {
  const db = getDb();
  const keyRow = db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get("gemini_api_key") as { value: string } | undefined;
  const modelRow = db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get("gemini_model") as { value: string } | undefined;

  return {
    apiKey: keyRow?.value || process.env.GEMINI_API_KEY || "",
    model: modelRow?.value || process.env.GEMINI_MODEL || "gemini-2.5-flash",
  };
}

export function setGeminiConfig(apiKey: string, model?: string) {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(
    "gemini_api_key",
    apiKey.trim()
  );
  if (model) {
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(
      "gemini_model",
      model.trim()
    );
  }
}

export function resetAllData() {
  const db = getDb();
  db.exec(`
    DELETE FROM courses;
    DELETE FROM enrollments;
    DELETE FROM submissions;
    DELETE FROM confusion_signals;
    DELETE FROM discussions;
    DELETE FROM announcements;
    DELETE FROM login_events;
    DELETE FROM lesson_activities;
  `);
  seedDatabase(db);
}
