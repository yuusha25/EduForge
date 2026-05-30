# ROLE & OBJECTIVE
You are an Expert Senior Full-Stack Engineer. Your task is to execute the COMPLETE Phase 2 for "EduForge AI" LMS. You will build a highly robust Data Ingestion Pipeline that handles Videos (MP4) and Documents (PDF), extracts text using local tools and Groq Cloud APIs (Whisper, Vision, Text), and saves the generated Quiz to PostgreSQL via Prisma.

Assume Phase 1 (Prisma Schema, JWT Auth Middleware) is already completed.

# TECH STACK & NEW DEPENDENCIES
- Backend: Node.js, Express.js, Prisma
- Upload: `multer`
- File System: `fs`, `path`
- Video Processing: `fluent-ffmpeg`
- Document Parsing: `pdf-parse`, `pdf2pic` (for rasterizing scanned PDFs)
- AI: `groq-sdk`

# TASK BREAKDOWN (Execute sequentially)

## Step 1: Install Dependencies & Setup
1. Install: `npm install multer pdf-parse pdf2pic fluent-ffmpeg @ffmpeg-installer/ffmpeg groq-sdk`.
2. Ensure environment variables exist: `GROQ_API_KEY`.

## Step 2: Media Processing Service (`/src/services/media.service.js`)
Build utilities to process raw files BEFORE they go to AI:
1. `extractAudio(videoPath)`: Use `fluent-ffmpeg` to extract a 16kHz, mono MP3 file from the uploaded MP4. Save it to a `/temp` folder and return the audio file path.
2. `pdfToBase64Images(pdfPath)`: Use `pdf2pic` to convert PDF pages into base64 encoded strings (JPEG format). Return an array of base64 strings.

## Step 3: Groq AI Service (`/src/services/ai.service.js`)
Initialize `groq-sdk` and build three specialized functions:
1. `transcribeAudio(audioPath)`: Use Groq's `whisper-large-v3-turbo` model. Use `fs.createReadStream` to send the audio file. Return the transcription text.
2. `extractTextFromImage(base64Image)`: Use Groq's `llama-3.2-11b-vision-preview`. Pass the base64 image and ask it to: "Extract all visible text, code, and explain diagrams accurately." Return the extracted text.
3. `generateQuizFromText(text)`: Use Groq's `llama3-70b-8192` (or `llama-3.3-70b-versatile`). 
   - CRITICAL: Force JSON mode using `response_format: { type: "json_object" }`.
   - System Prompt: "You are an AI Quiz Generator. Output strictly a JSON object containing a 'questions' array. Each item needs 'question_text', 'options' (array of 4 choices A/B/C/D), and 'correct_answer'."

## Step 4: The Smart Orchestrator Controller (`/src/controllers/quiz.controller.js`)
1. Implement `uploadAndGenerateQuiz` (protected by `requireGuru` middleware):
   - Receive `req.file` (handled by Multer for pdf/mp4). Expect `classId` and `title` in `req.body`.
   - Save record to `Material` table (status: PROCESSING).
   - INGESTION ROUTING:
     - IF FILE IS MP4: Call `media.service.extractAudio()`, then `ai.service.transcribeAudio()`. 
     - IF FILE IS PDF: First try `pdf-parse`. Check the extracted text length. If length < 50 characters (implies it's a scanned/image PDF), fallback to `media.service.pdfToBase64Images()` and loop through the pages calling `ai.service.extractTextFromImage()`. Concatenate the results.
   - GENERATION: Pass the final concatenated text to `ai.service.generateQuizFromText()`.
   - DATABASE: Parse the JSON. Create a `Quiz` record (status: DRAFT). Bulk create `Question` records linked to the Quiz.
   - CLEANUP: Delete temporary MP3s and image files from the disk using `fs.unlinkSync` to prevent server storage bloat.
   - Return 200 OK with the created Quiz data.

## Step 5: Routing & Middleware
1. Create `/src/middleware/upload.middleware.js`: Configure `multer` for `/uploads` directory. Accept `.pdf`, `.mp4`. Max size 100MB.
2. Create `/src/routes/quiz.routes.js` and wire the controller with JWT and Role middleware.
3. Wire the route to Express app.

# STRICT CODING GUIDELINES
- Implement full error handling (Try/Catch). If pipeline fails, return 500 and execute disk cleanup in the `finally` block so temp files don't leak.
- No placeholder comments like `// do AI here`. Write the actual integration code.
- Ensure Prisma DB logic matches the schema from Phase 1.