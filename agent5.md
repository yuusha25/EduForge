# ROLE & OBJECTIVE
You are an Expert Senior Frontend Engineer. Your task is to execute Phase 4 for "EduForge AI" by building the Student Portal and the Exam Execution Engine using Next.js and shadcn/ui.

Assume the Backend API and Teacher Dashboard are already functional. 

# TECH STACK
- Next.js (App Router), Tailwind CSS, shadcn/ui, Axios, React Hooks.

# TASK BREAKDOWN (Execute sequentially)

## Step 1: Student Dashboard & Class Joining
1. Modify the main `/dashboard` page to handle Conditional Rendering based on `user.role`. If `user.role === 'SISWA'`, render the Student Dashboard.
2. Build a "Join Class" Dialog (shadcn Modal) where students can input a `classId` to join a new class via `/api/classes/join`.
3. Display a grid of classes the student has joined.

## Step 2: Student Class Detail View
1. Open `/dashboard/classes/[id]`. Modify the UI to hide all Teacher-specific actions (like "Upload Material", "Generate AI", "Edit Quiz") if `user.role === 'SISWA'`.
2. The student should only see the Class Banner, the Accordion of Sections (Pertemuan), the download links for Materials, and a "Mulai Kerjakan" (Take Quiz) button if a Quiz is PUBLISHED in that section (or the Final Exam at the bottom).

## Step 3: Exam Execution Engine (The Quiz UI)
1. Create a dedicated distraction-free page for taking the exam: `/dashboard/classes/[classId]/quiz/[quizId]`.
2. Fetch the quiz questions. CRITICAL: The backend does not send `correct_answer`.
3. UI Layout (Focus Mode):
   - Top Bar: Quiz Title and a Question Navigator (e.g., "Question 1 of 10").
   - Center: The `question_text` displayed clearly in a shadcn `Card`.
   - Options: Render the 4 options as large, clickable buttons/cards. When an option is selected, visually highlight it.
   - Bottom: "Previous" and "Next" buttons. If on the last question, show a prominent "Submit Exam" button.
4. State Management: Use a React Hook to store the student's answers in an array format: `[{ questionId: "...", answer: "B" }, ...]`.

## Step 4: Submission & Auto-Grading Result
1. When "Submit Exam" is clicked, show a loading Toast.
2. POST the answers array to `/api/quizzes/submit`.
3. On success, hide the Quiz UI and display a massive Result Card showing the Final Score (e.g., "85 / 100") returned by the backend.
4. Add a button to "Return to Class".

# STRICT CODING GUIDELINES
- Exam UI must be extremely clean. Hide sidebars if necessary to keep the student focused.
- Prevent accidental submissions. Add a shadcn `AlertDialog` confirmation when the student clicks "Submit Exam" (e.g., "Are you sure you want to submit?").
- Handle errors gracefully if the student tries to submit a quiz they have already completed.