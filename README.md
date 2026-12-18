# Manabi LMS

**An AI-assisted learning management system prototype** for courses, lessons, assessment, and instructor workflows.

Manabi (学び, “learning”) brings student learning tools and instructor course management into one workspace. It combines a seeded academic demo with AI-assisted feedback and a local SQLite database.

## What’s inside

- **Student workspace** — course catalog, enrollments, lesson player, progress, grades, deadlines, announcements, and discussions.
- **Instructor studio** — submission grading, class roster and confusion signals, course generation, lesson authoring, and announcements.
- **Learning content** — courses organized into modules and reading, quiz, assignment, and oral-defense lessons.
- **AI assistance** — AI course generation, discussion support, assignment feedback, oral checks, and paragraph explanations, with local fallback behavior when Gemini is not configured.
- **Activity views** — sample login history and lesson activity on the student dashboard, alongside lesson completion and submission progress.

## Technology stack

| Area | Technology |
| --- | --- |
| Web framework and routing | Next.js 15 App Router |
| UI | React 19, TypeScript, Tailwind CSS 4 |
| Icons | Lucide React |
| Database | SQLite via Node.js `node:sqlite` |
| Generative AI | Google Gemini via `@google/genai` |

## Run locally

### Requirements

- Node.js 22 or newer
- npm

### Setup

```bash
npm install
Copy-Item .env.example .env.local
```

Add a Gemini API key to `.env.local` if you want to enable live Gemini responses:

```dotenv
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.5-flash
```

The app can also run without an API key using its local AI fallback. Alternatively, configure the key from the application settings.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Build for production:

```bash
npm run build
npm run start
```

The SQLite database is created as `manabi.db` in the project directory on first run. Database files and local environment files are excluded by `.gitignore`.

## Current progress

Manabi is an actively developed **prototype**. The main student and instructor workflows are in place, and the production build currently succeeds.

Recently added:

- Dashboard panels for recent lesson activity and recent logins.
- SQLite tables and example records for login events and lesson activity.
- Migration-time seeding so existing databases receive the example activity data.
- A successful production build check after these changes.

**Important:** login and lesson-activity rows are currently sample data. They are displayed from SQLite, but end-to-end authentication, session tracking, and automatic recording of every lesson event are not implemented yet. The role switcher is a demo UI, not an access-control boundary.

## Project layout

```text
src/
  app/
    api/                 Next.js route handlers for LMS and AI actions
    globals.css          Global styles
    layout.tsx           App metadata and root layout
    page.tsx             LMS entry point
  components/            Student, instructor, course, and settings UI
  lib/
    ai-engine.ts         Gemini integration and local fallbacks
    db.ts                SQLite persistence
    seed-data.ts         Demo courses, users, and activity
    types.ts             Shared TypeScript data types
```

## Safety and deployment notes

- Treat this as a demo until authentication, authorization, input validation, and production database operations are implemented and reviewed.
- Do not commit `.env.local`, API keys, or the local SQLite database.
- The bundled seed data is fictional demo content; do not use it as real learner records.

## Development status

This repository is a work in progress. Features and data models may change as the prototype is developed.
