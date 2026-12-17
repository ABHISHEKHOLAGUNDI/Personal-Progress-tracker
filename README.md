# PERSONAL OS

**Complete Student, Developer, Career & Fitness Management Platform** — built with **Next.js (App Router + TypeScript)**, **Tailwind CSS**, **Recharts**, and **Supabase (PostgreSQL + Auth + Private Storage)**, ready for one-click deployment on **Vercel**.

---

## Key Modules

1. **Overview Dashboard (`/`)** — Customizable, reorderable, hideable summary cards across Academics, Coding, Learning, Projects, Fitness & Productivity with zero fabricated data.
2. **College & Academics (`/academics`)** — Multi-program support (Quad AI B.Tech CSE AI/ML, IIT Guwahati BS Data Science & AI, or custom), semesters, subjects, unit/chapter syllabus checklists, attendance tracker with exact `(attended / conducted) × 100` threshold buffer/recovery calculator, assignments, exams & Recharts analytics.
3. **DSA & LeetCode Tracker (`/dsa`)** — Unique problem deduplication (repeated attempts never inflate unique solved counts), 31-topic DSA curriculum across 4 categories, spaced-repetition revision queue (Day 1, 3, 7, 14, 30), daily/weekly/monthly goals, CSV importer, and optional public Codeforces API sync.
4. **Programming Skills (`/skills`)** — 1–5 manual mastery progression (Beginner → Professional), Radar chart, practice hours & exercises logging (never auto-inflating skill levels).
5. **Courses & Learning (`/courses`)** — Track YouTube, Coursera, Udemy, edX, NPTEL & IIT Online courses with module/lecture checklists and daily/weekly learning targets.
6. **Projects (`/projects`)** — Personal, academic & open-source project tracker, milestones, Kanban board (`To Do`, `In Progress`, `Review`, `Completed`), and optional public GitHub repo stats fetch.
7. **Career Preparation (`/career`)** — Transparent preparation criteria (no arbitrary readiness score), career pathways (SWE, Data Science, AI/ML, Research, GSoC), CS fundamentals checklist, documents, mock interviews & opportunity pipeline.
8. **Workout Tracker (`/workouts`)** — Standard exercise library, Push/Pull/Legs & custom splits, set-by-set logger, built-in rest timer, working-set volume calculation, Epley 1RM & PR tracking.
9. **Diet & Nutrition (`/nutrition`)** — Indian-food-friendly catalog with explicit **Raw vs Cooked** weight tracking, 5 meal categories, custom food builder, water tracker & daily macro progress.
10. **Body Progress (`/body`)** — Weight trend, weekly/monthly averages, tape measurements (chest, waist, arms, thighs, hips), and private progress photos stored in a private Supabase Storage bucket with signed URLs.
11. **Productivity & Habits (`/productivity`)** — Task manager, time-blocked daily planner, habit tracker with 30-day consistency & streaks, Pomodoro focus timer (25/5, 50/10, custom), and time allocation analytics.
12. **Analytics (`/analytics`)** — Daily, Weekly & Monthly reports with date-range filtering, comparison charts & 84-day activity heatmap.
13. **Unified Calendar (`/calendar`)** — Aggregates classes, exams, assignments, course deadlines, DSA revisions, project deadlines, workouts & tasks with Monthly/Weekly/Daily views, date rescheduling & `.ics` export.
14. **Settings & Backup (`/settings`)** — Profile preferences, Dark/Light theme, Supabase sync tools, full JSON export/restore & CSV exports.

---

## Architecture & Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend / Database**: Supabase PostgreSQL (45 normalized tables with Row-Level Security), Supabase Auth, Supabase Private Storage (`progress-photos` bucket)
- **Local-First Resilience**: Works locally right away via `localStorage` persistence before Supabase credentials are connected, with a 1-click **"Push Local Data to Supabase"** sync tool once signed in.
- **PWA**: Installable web manifest (`/manifest.webmanifest`) and service worker (`/sw.js`).
- **Hosting**: Vercel (`vercel.json`)

---

## Supabase Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and run the migrations in order:
   - [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
   - [`supabase/migrations/0002_rls_and_storage.sql`](supabase/migrations/0002_rls_and_storage.sql)
3. Copy your Project URL and `anon` public key from **Project Settings → API**.
4. Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_ALLOWED_OWNER_EMAIL=your-personal-email@example.com
```

---

## Local Development & Verification

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm dev
```

Open `http://localhost:3000`.

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket (or run `npx vercel`).
2. Import the repository in **Vercel → Add New Project**.
3. Add the environment variables from `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `NEXT_PUBLIC_ALLOWED_OWNER_EMAIL`).
4. Deploy! Vercel automatically uses `vercel.json` (`pnpm install` and `pnpm build`).
5. In Supabase **Authentication → URL Configuration**, add your Vercel production URL (`https://your-app.vercel.app`) to **Site URL** and **Redirect URLs**.
