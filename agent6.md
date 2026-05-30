# ROLE & OBJECTIVE
You are an Expert Senior Full-Stack Engineer. Your task is to build the "Results" (Nilai/Riwayat) feature for "EduForge AI". You will create the backend API to fetch exam records and the Next.js frontend page (`/dashboard/results`) to display them using a shadcn/ui data table.

Assume the `QuizAttempt` table exists in Prisma (id, quizId, studentId, score, answers, createdAt).

# TASK BREAKDOWN (Execute sequentially)

## Step 1: Backend API (Controller & Route)
1. Create `/src/controllers/result.controller.js`.
2. Implement a single `getResults` function that handles logic conditionally based on `req.user.role`:
   - IF `req.user.role === 'SISWA'`: Fetch all `QuizAttempt` records where `studentId === req.user.id`. 
     * Prisma `include`: `quiz` (select `title`, `class` (select `name`)).
     * Sort by `createdAt` descending.
   - IF `req.user.role === 'GURU'`: Fetch all `QuizAttempt` records where the associated class belongs to this teacher (`quiz.class.teacherId === req.user.id`).
     * Prisma `include`: `student` (select `name`, `email`), `quiz` (select `title`, `class` (select `name`)).
     * Sort by `createdAt` descending.
3. Create `/src/routes/result.routes.js` and wire the route: `router.get('/', verifyToken, resultController.getResults);`
4. Wire the route into `/src/server.js` (e.g., `app.use('/api/results', resultRoutes);`).

## Step 2: Frontend Data Fetching & Layout
1. Move to the frontend Next.js directory.
2. Create the page `/app/dashboard/results/page.tsx` (or adjust to your Next.js routing structure).
3. On mount, fetch data from `/api/results` using `axios`, attaching the JWT token from `localStorage` or cookies.
4. Render a clean header: Title "Exam Results", Subtitle "View quiz scores and performance history."

## Step 3: Conditional UI Rendering (shadcn/ui Table)
Build two distinct shadcn `Table` layouts depending on the active user's role (derive role from the stored JWT or a user context state).

**View A: Student Role (Rapor Pribadi)**
- Columns: `Class Name`, `Quiz Title`, `Date Taken` (format to readable string), `Score`.
- UX Polish: Add a shadcn `Badge` in the Score column. If Score >= 70, use a green/success badge ("Passed"). If < 70, use a red/destructive badge ("Failed").

**View B: Teacher Role (Buku Nilai Master)**
- Columns: `Student Name`, `Class Name`, `Quiz Title`, `Date Taken`, `Score`.
- UX Polish: Use shadcn `Table` to display this cleanly. (Optional: If you can implement simple client-side filtering by Class Name or Quiz Title using shadcn `Input`, do it).

# STRICT CODING GUIDELINES
- Handle empty states gracefully. If a student hasn't taken any exams, show a shadcn `Card` with a message like "You haven't taken any quizzes yet."
- Format dates cleanly (e.g., "May 26, 2026").
- No placeholder code. Write the actual Prisma queries and Next.js rendering logic.