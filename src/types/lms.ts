export type UserRole = "student" | "instructor" | "admin";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  majorOrDepartment: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  active: boolean;
}

export interface ManagedUser extends AuthUser {
  createdAt: string;
}

export interface AdminAuditEvent {
  id: string;
  actorEmail: string;
  action: string;
  targetEmail: string;
  details: string;
  createdAt: string;
}

export interface EmailNotification {
  id: string;
  recipient: string;
  subject: string;
  event: string;
  status: "sent" | "failed" | "not_configured";
  error: string;
  createdAt: string;
}

export interface StudentNotice {
  id: string;
  title: string;
  body: string;
  priority: "normal" | "important";
  createdAt: string;
  createdByEmail: string;
  expiresAt: string | null;
  active: boolean;
}

export interface AssignmentDraft {
  courseId: string;
  lessonId: string;
  content: string;
  updatedAt: string;
}

export type SystemDiagnosticStatus = "ok" | "warning" | "error";

export interface SystemDiagnosticCheck {
  id: string;
  area: string;
  status: SystemDiagnosticStatus;
  message: string;
}

export interface SystemDiagnostics {
  checkedAt: string;
  checks: SystemDiagnosticCheck[];
}

export type LessonType = "reading" | "quiz" | "assignment" | "oral_defense";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface RubricCriterion {
  id: string;
  title: string;
  description: string;
  maxPoints: number;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface LessonItem {
  id: string;
  moduleId: string;
  courseId: string;
  title: string;
  type: LessonType;
  durationMinutes: number;
  dueDate?: string;
  points?: number;
  sections?: {
    id: string;
    heading: string;
    body: string;
    keyTakeaway: string;
  }[];
  flashcards?: Flashcard[];
  quizQuestions?: QuizQuestion[];
  assignmentPrompt?: string;
  rubric?: RubricCriterion[];
  oralPrompt?: {
    question: string;
    keyConcepts: string[];
  };
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  description: string;
  orderIndex: number;
  lessons: LessonItem[];
}

export interface Course {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description?: string;
  learningOutcomes?: string[];
  prerequisites?: string;
  estimatedHours?: number;
  targetAudience?: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  instructorId: string;
  instructorName: string;
  published: boolean;
  accentColor: string;
  modules: CourseModule[];
}

export interface Enrollment {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  completedLessonIds: string[];
  lastAccessedLessonId?: string;
  enrolledAt: string;
}

export interface RubricScore {
  criterionId: string;
  criterionTitle: string;
  awarded: number;
  maxPoints: number;
  comment: string;
}

export interface Submission {
  id: string;
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  studentId: string;
  studentName: string;
  type: "assignment" | "quiz" | "oral_defense";
  content: string;
  submittedAt: string;
  status: "pending" | "graded";
  score: number | null;
  maxPoints: number;
  instructorFeedback: string;
  rubricBreakdown?: RubricScore[];
  aiSuggestedScore?: number;
  aiSuggestedFeedback?: string;
  aiSuggestedRubric?: RubricScore[];
}

export interface ConfusionSignal {
  id: string;
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  sectionId: string;
  sectionHeading: string;
  count: number;
  lastReportedAt: string;
}

export interface DiscussionPost {
  id: string;
  courseId: string;
  authorName: string;
  authorRole: "student" | "instructor" | "ai_ta";
  title: string;
  body: string;
  createdAt: string;
  replies: {
    id: string;
    authorName: string;
    authorRole: "student" | "instructor" | "ai_ta";
    body: string;
    createdAt: string;
  }[];
}

export interface Announcement {
  id: string;
  courseId: string;
  courseCode: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface LoginEvent {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  timestamp: string;
  device: string;
  location: string;
}

export interface LessonActivity {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseCode: string;
  lessonId: string;
  lessonTitle: string;
  action: "opened" | "completed" | "submitted";
  timestamp: string;
  durationMinutes?: number;
}

export interface ParagraphLensResult {
  lens: string;
  rewrittenExplanation: string;
  concreteExample: string;
  microCheckQuestion: string;
  microCheckAnswer: string;
  engine: "gemini" | "local";
}

export interface PreFlightCoachResult {
  readinessScore: number;
  summary: string;
  criterionChecks: {
    criterionTitle: string;
    status: "met" | "partial" | "missing";
    guidance: string;
  }[];
  engine: "gemini" | "local";
}

export interface AiGradeResult {
  suggestedScore: number;
  maxPoints: number;
  feedback: string;
  rubricBreakdown: RubricScore[];
  engine: "gemini" | "local";
}

export interface OralEvalResult {
  passed: boolean;
  score: number;
  feedback: string;
  followUpQuestion: string | null;
  coveredConcepts: string[];
  missingConcepts: string[];
  engine: "gemini" | "local";
}

export interface LmsPublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  majorOrDepartment: string;
}

export interface LmsStatePayload {
  currentUser: LmsPublicUser;
  demoAccounts: LmsPublicUser[];
  courses: Course[];
  enrollments: Enrollment[];
  submissions: Submission[];
  confusionSignals: ConfusionSignal[];
  discussions: DiscussionPost[];
  announcements: Announcement[];
  studentNotices: StudentNotice[];
  assignmentDrafts: AssignmentDraft[];
  loginEvents: LoginEvent[];
  lessonActivities: LessonActivity[];
  aiConfigured: boolean;
  model: string;
}
