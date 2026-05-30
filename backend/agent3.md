# ROLE & OBJECTIVE
You are an Expert Senior Full-Stack Engineer. Your task is to execute Phase 2.5 (The Final Backend Phase) for "EduForge AI". You will build the standard CRUD APIs for Class and Quiz management, and crucially, the Auto-Grading execution logic.

Assume Phase 1 (Auth) and Phase 2 (AI Generation) are fully completed.

# TECH STACK
- Node.js, Express.js, Prisma

# TASK BREAKDOWN (Execute sequentially)

## Step 1: Class Management API (`/src/controllers/class.controller.js`)
1. `createClass` (Guru only): Receive `name`, `description`. Save to `Class` table.
2. `joinClass` (Siswa only): Receive `classId`. Add user to `ClassMember` junction table. Prevent duplicate joins.
3. `getMyClasses` (All): Return classes owned by the user (if Guru) OR joined by the user (if Siswa).

## Step 2: Quiz Management API (`/src/controllers/quiz.controller.js` additions)
1. `publishQuiz` (Guru only): Receive `quizId`. Update Quiz status from DRAFT to PUBLISHED.
2. `getPublishedQuizzes` (Siswa only): Receive `classId`. Return all quizzes with PUBLISHED status for that specific class. Include the Question text and Options, but STRICTLY EXCLUDE the `correct_answer` field from the response payload.

## Step 3: Auto-Grading API (`/src/controllers/exam.controller.js`)
1. Create a Prisma schema update if it doesn't exist: `QuizAttempt`: id, quizId, studentId, score (Float), answers (JSON), createdAt. Generate the new client.
2. `submitQuiz` (Siswa only): 
   - Receive `quizId` and an array of `studentAnswers` `[{ questionId: "...", answer: "B" }]`.
   - Fetch the original questions and their `correct_answer` from the DB.
   - Loop through the student's answers, compare them, and calculate the total score (e.g., (correct / total) * 100).
   - Save the result to the `QuizAttempt` table.
   - Return the final score to the student.

## Step 4: Routes Wiring
1. Create `/src/routes/class.routes.js` and `/src/routes/exam.routes.js`.
2. Apply `verifyToken` to all. Apply `requireGuru` or a new `requireSiswa` middleware where appropriate based on the rules above.
3. Wire all routes in `/src/server.js`.

# STRICT CODING GUIDELINES
- NEVER leak the `correct_answer` to the frontend when a student fetches the quiz.
- Handle edge cases: Student submitting a quiz twice, or submitting a quiz that is still in DRAFT status.
- Provide clean JSON error messages for invalid requests.