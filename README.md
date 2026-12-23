# Manabi LMS

<div align="center">

**An AI-assisted learning management system prototype for modern, adaptive education.**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)](https://sqlite.org/)

*Manabi* (学び) means **learning**. This prototype brings courses, assessments, progress tracking, AI assistance, and instructor tools into one focused workspace.

</div>

## Features

### Sign-in and administration

- Secure email/password sign-in with database-backed sessions
- First administrator bootstrapped from local environment variables
- Admin console for creating accounts, assigning student/instructor roles, and deactivating access
- No public self-registration; administrators review and assign account roles

### Student workspace

- Browse the course catalog and manage enrollments
- Follow lessons through a structured course player
- Track progress, grades, deadlines, and announcements
- Join course discussions
- View recent learning activity and login history

### Instructor studio

- Review submissions and grade student work
- View the class roster and confusion signals
- Generate courses with AI assistance
- Create and organize lessons
- Publish course announcements

### Learning experiences

- Reading lessons
- Quizzes
- Assignments
- Oral-defense activities
- AI-generated explanations, feedback, and discussion support

## Technology stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 App Router |
| Interface | React 19 and TypeScript |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| Database | SQLite through Node.js `node:sqlite` |
| AI | Google Gemini through `@google/genai` |

## Getting started

### Requirements

- Node.js 22 or newer
- npm

### Installation

```bash
git clone https://github.com/adrianpeiris/Manabi-LMS.git
cd Manabi-LMS
npm install
```

### Environment configuration

Copy the example environment file:

```bash
Copy-Item .env.example .env.local
```

To enable live Gemini responses, add:

```dotenv
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.5-flash
```

The application also works without a Gemini API key by using its built-in local fallback behavior.

Set the first administrator credentials in `.env.local` before the first run:

```dotenv
MANABI_ADMIN_EMAIL=admin@example.edu
MANABI_ADMIN_PASSWORD=replace-with-a-unique-password-of-12-or-more-characters
```

On first startup, Manabi creates the administrator account in SQLite. After that, administrators create accounts and assign student or instructor roles from the admin console. There is no public registration. Passwords are stored as salted hashes and sign-in uses an HTTP-only session cookie. The bootstrap values are only used when the database has no accounts; changing them later does not change the existing admin password.

The admin console can deactivate/reactivate accounts and change student/instructor roles. It records successful and failed sign-ins, sign-outs, and account changes in the administrator activity log. Account creation and status changes also send email notifications when delivery is configured. Add these optional settings to `.env.local` to deliver mail through Resend:

```dotenv
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL="Manabi LMS <accounts@your-verified-domain.example>"
APP_URL=https://your-manabi-host.example
```

Verify the sender domain in Resend first. Without these settings, account changes still work and the admin email history shows that delivery is not configured. The initial password is never emailed; share it separately through a secure channel. Delivery outcomes appear in the admin console.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm run start
```

## Database

On first run, Manabi creates `manabi.db` in the project directory. Set `MANABI_DB_PATH` in `.env.local` to use a different SQLite file location. SQLite database files and local environment files are excluded by `.gitignore`.

SQLite is the database integrated for this prototype. It is suitable for local development and a single application instance. A hosted multi-instance deployment should move to a managed PostgreSQL database before production.

The seeded demo database includes sample courses, progress, login activity, and lesson activity. Those seeded login-event and lesson-activity rows are examples, not a record of actual authentication. Actual sign-in and admin account actions are recorded separately in the admin audit log.

## Project structure

```text
src/
  app/
    api/                 Stable Next.js API route handlers
    globals.css          Global application styles
    layout.tsx           Application metadata and layout
    page.tsx             LMS entry point
  features/
    admin/               Administrator account and activity UI
    auth/                Sign-in UI
    shell/               Top-level application routing
    workspace/           Student, instructor, course, and settings UI
  server/
    ai/                  Gemini integration and local fallbacks
    auth/                Session and API authorization
    database/            SQLite persistence and seed data
    email/               Account email notifications
  types/
    lms.ts               Shared application types
```

## Development status

Manabi is an actively developed prototype. The primary student and instructor workflows, admin account management, admin audit log, and optional account email notifications are implemented.

> [!IMPORTANT]
> This is a learning prototype, not a production-ready identity platform. Administrators create accounts and assign student or instructor access; they can also change roles or deactivate accounts. API routes enforce those roles. Before real-world deployment, add password recovery, email verification, login rate limiting, audit-log retention/monitoring, and a production database/backup strategy. Keep admin bootstrap credentials private in `.env.local`.

## Safety and deployment

- Do not commit `.env.local`, API keys, or SQLite database files.
- Treat bundled educational records and activity history as fictional demo data.
- Review authentication, authorization, privacy, and data retention before deployment.
- Configure a secure hosted database and environment variables for production use.

## Contributing

Contributions, issue reports, and feature ideas are welcome. Before submitting a change:

1. Create a focused branch.
2. Run `npm run build`.
3. Test the affected student and instructor workflows.
4. Open a pull request with a clear summary and screenshots where helpful.
