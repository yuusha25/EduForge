# ROLE & OBJECTIVE
You are an Expert Senior Frontend Engineer. Your task is to execute Phase 3 for "EduForge AI". You will initialize the Next.js application and build the Teacher Dashboard and Quiz Editor interfaces using shadcn/ui.

Assume the Express.js Backend API (Phase 1 & 2) is running on `http://localhost:3000`.

# TECH STACK
- Framework: Next.js (App Router)
- Styling: Tailwind CSS
- UI Components: shadcn/ui
- State Management: React Hooks
- HTTP Client: Axios

# UI/UX ARCHITECTURE RULES (CRITICAL)
- DESKTOP-EXCLUSIVE DESIGN: This is an operational dashboard for teachers. Build the layout strictly for desktop web platforms. Maximize screen real estate using sidebars, wide data tables, and multi-column layouts. Do not compromise or clutter the design with mobile-responsive constraints.

# TASK BREAKDOWN (Execute sequentially)

## Step 1: Project & shadcn/ui Setup
1. Initialize Next.js with Tailwind CSS (`npx create-next-app@latest`). Install `axios`.
2. Initialize shadcn/ui (`npx shadcn@latest init` with default styling and neutral colors).
3. Add essential shadcn components: `npx shadcn@latest add button input card dialog table toast`.
4. Create `/login` and `/register` pages using shadcn Cards and Inputs.
5. Build logic to hit the backend `/api/auth/login`. On success, store the JWT in `localStorage` and redirect to `/dashboard`.

## Step 2: Dashboard Layout & Class Management
1. Create a persistent Desktop Sidebar (Navigation: Classes, Results, Settings).
2. Create the main `/dashboard` page. Fetch and display the list of the teacher's classes using the shadcn `Table` component.
3. Build a "Create Class" modal using the shadcn `Dialog` component that posts to `/api/classes`.

## Step 3: Class Detail & AI Ingestion Trigger
1. Create `/dashboard/classes/[id]` page.
2. Build a clear drag-and-drop file upload zone for Materials (PDF/MP4).
3. Connect the upload form to the `/api/quizzes/generate` endpoint.
4. CRITICAL: Use shadcn `Toast` to provide a clear, persistent loading state (e.g., "AI is extracting text and generating quiz...") while waiting for the LLM response.

## Step 4: AI Quiz Editor (Split-Pane Interface)
1. Once the AI returns the generated Quiz JSON, render an Editor interface.
2. Use a split-screen layout (CSS Grid: `grid-cols-2`): 
   - Left Panel (Preview): List of generated questions using shadcn `Card`.
   - Right Panel (Editor): A form to edit the selected question's text, options, and the correct answer.
3. Provide a "Save & Publish" Button that hits the `/api/quizzes/publish` endpoint.

# STRICT CODING GUIDELINES
- Implement an API interceptor with Axios to automatically attach the `Authorization: Bearer <token>` header to all requests.
- Wrap the entire application in a shadcn `Toaster` provider for centralized error and success notifications.
- Keep UI components clean and delegate state logic to custom hooks where necessary.