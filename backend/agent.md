# ROLE & OBJECTIVE
You are an Expert Senior Full-Stack Engineer. Your task is to initialize the backend for "EduForge AI", an AI-powered Learning Management System (LMS). Focus EXCLUSIVELY on Phase 1: Project Initialization, PostgreSQL Database Setup via Prisma ORM, and JWT-based Role-Based Access Control (RBAC).

# TECH STACK
- Backend: Node.js, Express.js
- Database: PostgreSQL
- ORM: Prisma
- Security: bcrypt (password hashing), jsonwebtoken (JWT)
- Env Management: dotenv
- Dev Tools: nodemon

# TASK BREAKDOWN (Execute sequentially)

## Step 1: Project Initialization
1. Initialize a new Node.js project.
2. Install required dependencies: `express`, `pg`, `prisma`, `@prisma/client`, `bcrypt`, `jsonwebtoken`, `dotenv`, `cors`.
3. Install dev dependencies: `nodemon`.
4. Setup `package.json` with a `"dev": "nodemon src/server.js"` script.
5. Create a basic folder structure: `/src`, `/src/controllers`, `/src/routes`, `/src/middleware`, `/src/config`.

## Step 2: Prisma Setup & Schema
1. Initialize Prisma (`npx prisma init`).
2. Create the following schema in `prisma/schema.prisma` mapping EXACTLY to these requirements:
   - `User`: id (UUID), name, email (unique), passwordHash, role (Enum: GURU, SISWA), createdAt.
   - `Class`: id (UUID), teacherId (relation to User), name, description, createdAt.
   - `ClassMember`: Join table (Many-to-Many) between Class and User(Siswa) with classId and studentId as composite primary key.
   - `Material`: id (UUID), classId (relation to Class), title, fileUrl, fileType (Enum: PDF, PPT, VIDEO), createdAt.
   - `Quiz`: id (UUID), classId (relation to Class), materialId (optional relation to Material), title, status (Enum: DRAFT, PUBLISHED), createdAt.
   - `Question`: id (UUID), quizId (relation to Quiz), questionText, options (JSON), correctAnswer.
3. Generate the Prisma Client.

## Step 3: Auth & RBAC Middleware
1. Create `/src/middleware/auth.middleware.js`.
2. Implement `verifyToken`: Extract JWT from the `Authorization: Bearer <token>` header, verify it using `process.env.JWT_SECRET`, and attach the decoded payload (`id`, `role`) to `req.user`. Return 401 if missing, 403 if invalid.
3. Implement `requireGuru`: Check if `req.user.role === 'GURU'`. Return 403 if false.

## Step 4: Auth Controllers & Routes
1. Create `/src/controllers/auth.controller.js` with two functions:
   - `register`: Expects `name`, `email`, `password`, `role`. Hash password with `bcrypt` (salt rounds 10). Save to DB. Handle unique email constraint errors gracefully.
   - `login`: Expects `email`, `password`. Verify user exists and password matches. Sign a JWT containing `{ id, role }` valid for 24h. Return token and user data.
2. Create `/src/routes/auth.routes.js` mapping to the controllers.
3. Wire the routes in `/src/server.js`.

# STRICT CODING GUIDELINES
- No fluff. Do not write placeholder comments like "// Add logic here". Write the actual implementation.
- Error Handling: Wrap all controller async functions in a try-catch block or use an async wrapper. Always return standard JSON error responses (`{ error: "message" }`) with appropriate HTTP status codes (400, 401, 403, 404, 500).
- Modularity: Keep controllers, routes, and middlewares strictly separated.
- Database operations MUST use Prisma Client securely.
- Ensure CORS is enabled for all routes in `server.js`.
- Provide a `.env.example` file with required variables (`DATABASE_URL`, `JWT_SECRET`, `PORT`).

Execute the initialization now and provide a brief summary of the created files once finished.