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

On first run, Manabi creates `manabi.db` in the project directory. SQLite database files and local environment files are excluded by `.gitignore`.

The seeded demo database includes sample courses, users, progress, login activity, and lesson activity.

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
> This project is a demonstration and not production-ready authentication or authorization. The role switcher is a UI prototype, while login and lesson-activity records are currently sample data. Add a real identity provider, access-control boundary, input validation, and production database operations before using real learner records.

## Safety and deployment

- Do not commit `.env.local`, API keys, or SQLite database files.
- Treat all bundled users and educational records as fictional demo data.
- Review authentication, authorization, privacy, and data retention before deployment.
- Configure a secure hosted database and environment variables for production use.

## Contributing

Contributions, issue reports, and feature ideas are welcome. Before submitting a change:

1. Create a focused branch.
2. Run `npm run build`.
3. Test the affected student and instructor workflows.
4. Open a pull request with a clear summary and screenshots where helpful.
