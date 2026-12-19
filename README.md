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

The seeded demo database includes sample courses, progress, login activity, and lesson activity. Login-event and lesson-activity rows are example data, not a record of actual authentication or every learner action.

## Project structure

```text
src/
  app/
    api/                 API routes for LMS and AI actions
    globals.css          Global application styles
    layout.tsx           Application metadata and layout
    page.tsx             LMS entry point
  components/            Student, instructor, course, and settings UI
  lib/
    ai-engine.ts         Gemini integration and local fallbacks
    db.ts                SQLite persistence
    seed-data.ts         Demo data and migrations
    types.ts             Shared TypeScript types
```

## Development status

Manabi is an actively developed prototype. The primary student and instructor workflows are implemented, and the production build currently succeeds.

> [!IMPORTANT]
> This is a learning prototype, not a production-ready identity platform. Administrators create accounts and assign student or instructor access; they can also change roles or deactivate accounts. API routes enforce those roles. Before real-world deployment, add password recovery, email verification, login rate limiting, operational monitoring, and a production database/backup strategy. Keep admin bootstrap credentials private in `.env.local`.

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
