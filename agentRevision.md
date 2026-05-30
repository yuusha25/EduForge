# ROLE & OBJECTIVE
You are an Expert Senior Full-Stack Engineer. Your task is to build the "EduForge AI" LMS. 
You will execute a Backend Refactor (introducing a modular "Section/Pertemuan" architecture and a "Final Exam" AI logic) AND build the Frontend Teacher Dashboard using Next.js (strictly for DESKTOP WEB).

# TECH STACK
- Backend: Node.js, Express.js, Prisma, Groq/vLLM SDK.
- Frontend: Next.js (App Router), Tailwind CSS, shadcn/ui, Axios.

# PART 1: BACKEND REFACTOR & API EXTENSION
Execute these backend tasks first to ensure the data contract is ready.

## Step 1.1: Prisma Schema Update
1. Inject a `Section` model: `id` (UUID), `classId` (relation to Class), `title` (e.g., "Pertemuan 1"), `orderIndex` (Int), `createdAt`.
2. Modify `Material` and `Quiz` models: 
   - Remove `classId`. Add `sectionId` (relation to Section).
   - For `Quiz`, make `sectionId` OPTIONAL (nullable). Re-add `classId` specifically to allow a "Final Exam" Quiz to belong directly to a Class rather than a single Section.
3. Run `npx prisma db push`.

## Step 1.2: Section & Exam Controllers
1. Create `/src/controllers/section.controller.js`: Implement `createSection`, `getSectionsByClass` (must `include` related Materials and Quizzes).
2. Open `/src/controllers/quiz.controller.js` and add `generateFinalExam` (protected by `requireGuru`):
   - Receive `classId`. Fetch ALL `Section`s and their `Material`s for this class.
   - CRITICAL LLM LOOP (Context Window Protection): Loop through each material, extract text, and send to `ai.service.generateQuizFromText()` asking for exactly 3 questions per material. Do NOT concatenate all texts into one massive string.
   - Push all returned questions into a `masterQuestions` array.
   - Create a single `Quiz` (title: "Ujian Evaluasi Akhir", classId: provided ID, sectionId: null).
   - Bulk create the `Question`s using `masterQuestions`.
3. Wire the new routes in `/src/routes`.

# PART 2: FRONTEND UI/UX (DESKTOP EXCLUSIVE)
Move to the frontend directory. Build the UI strictly for Desktop view. Do not clutter the design with mobile-responsive constraints.

## Step 2.1: Next.js & shadcn/ui Setup
1. Initialize Next.js and `shadcn/ui`.
2. Add required components: `npx shadcn@latest add accordion card button input dialog toast separator badge table`.
3. Set up Axios interceptors to inject `Authorization: Bearer <token>`.

## Step 2.2: The Modular Classroom Layout (`/dashboard/classes/[id]`)
Design the Class Detail page mirroring a classic LMS (like Moodle) with two vertical areas:
1. TOP PANEL: A wide banner (Card) showing Class Name, Enrolled Students, and a rich-text syllabus (Capaian Pembelajaran).
2. BOTTOM PANEL (Meetings): A vertically stacked list using the shadcn `Accordion` component. Each accordion item represents a `Section` (e.g., "Pertemuan 1", "Pertemuan 2").

## Step 2.3: The "Pertemuan" (Section) Component
Inside the expanded Accordion for each Meeting, render:
1. Material List: Render uploaded files (PDF/MP4).
2. Teacher Actions (Check `user.role === 'GURU'`):
   - "Upload Material" button.
   - "✨ Generate AI Quiz" button placed exactly next to each material.
3. Final Exam Action: At the very bottom of the page, outside the Accordion, add a massive "✨ Generate Ujian Evaluasi Akhir" button that triggers the backend loop logic.

## Step 2.4: AI Quiz Editor (Split-Pane Dialog)
1. When a Teacher clicks the AI Generate buttons, show a persistent shadcn `Toast` loading state.
2. On success, open a large shadcn `Dialog` (Modal, 80% screen width).
3. Inside the Modal, build a Split-Pane UI (CSS Grid `grid-cols-2`):
   - Left Panel (Preview): A scrollable list of the generated questions.
   - Right Panel (Editor): A form to edit the currently selected question's text, options, and correct answer.
4. Add a "Save & Publish" button that finalizes the Quiz in the DB and updates the UI to show a "Quiz Available" badge in that specific Section.

# STRICT CODING GUIDELINES
- Modularity: Keep UI components separate from API fetching logic.
- Error Handling: Handle AI timeouts or PDF parsing failures gracefully using `Toaster`.
- No placeholders. Write the full implementation for both backend logic and frontend components.