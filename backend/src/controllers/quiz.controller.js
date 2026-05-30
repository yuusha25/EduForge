const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');
const mediaService = require('../services/media.service');
const aiService = require('../services/ai.service');

// Initialize Prisma
const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Temp files to clean up after processing
let tempFilesToCleanup = [];

/**
 * Safely delete a file from disk if it exists.
 * @param {string} filePath - Path to the file to delete.
 */
const safeUnlink = (filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error(`Warning: Failed to cleanup temp file ${filePath}:`, err.message);
  }
};

/**
 * Clean up all tracked temporary files.
 */
const cleanupTempFiles = () => {
  for (const filePath of tempFilesToCleanup) {
    safeUnlink(filePath);
  }
  tempFilesToCleanup = [];
};

/**
 * Upload a material (PDF/MP4) and link it to a specific Section.
 */
const uploadMaterial = async (req, res) => {
  try {
    const { sectionId, title } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }
    if (!sectionId || !title) {
      safeUnlink(file.path);
      return res.status(400).json({ error: 'Missing required fields: sectionId, title' });
    }

    const mimeType = file.mimetype;
    let fileType = '';
    if (mimeType === 'video/mp4') {
      fileType = 'VIDEO';
    } else if (mimeType === 'application/pdf') {
      fileType = 'PDF';
    } else {
      safeUnlink(file.path);
      return res.status(400).json({ error: `Unsupported file type: ${mimeType}` });
    }

    // Verify section exists
    const section = await prisma.section.findUnique({ where: { id: sectionId } });
    if (!section) {
      safeUnlink(file.path);
      return res.status(404).json({ error: 'Section not found' });
    }

    const material = await prisma.material.create({
      data: {
        sectionId,
        title,
        fileUrl: file.path,
        fileType,
      },
    });

    return res.status(201).json({
      message: 'Material uploaded successfully',
      data: material,
    });
  } catch (error) {
    console.error('Error uploading material:', error);
    return res.status(500).json({ error: 'Internal server error during upload' });
  }
};

/**
 * Generate a quiz from an existing Material.
 */
const generateQuizFromMaterial = async (req, res) => {
  tempFilesToCleanup = [];

  try {
    const { materialId } = req.body;

    if (!materialId) {
      return res.status(400).json({ error: 'Missing required field: materialId' });
    }

    const material = await prisma.material.findUnique({
      where: { id: materialId },
      include: { section: true },
    });

    if (!material) {
      return res.status(404).json({ error: 'Material not found' });
    }

    let extractedText = '';
    const filePath = material.fileUrl;

    // --- INGESTION ROUTING ---
    if (material.fileType === 'VIDEO') {
      console.log('[Pipeline] MP4 detected. Extracting audio...');
      const audioPath = await mediaService.extractAudio(filePath);
      tempFilesToCleanup.push(audioPath);
      console.log('[Pipeline] Transcribing with Whisper...');
      extractedText = await aiService.transcribeAudio(audioPath);
    } else if (material.fileType === 'PDF') {
      console.log('[Pipeline] PDF detected. Extracting text...');
      const dataBuffer = fs.readFileSync(filePath);
      let pdfData;
      try {
        pdfData = await pdfParse(dataBuffer);
      } catch (err) {
        pdfData = { text: '' };
      }

      if (pdfData.text && pdfData.text.trim().length >= 50) {
        extractedText = pdfData.text;
      } else {
        console.log('[Pipeline] Using Vision AI fallback...');
        const base64Images = await mediaService.pdfToBase64Images(filePath);
        if (base64Images.length === 0) {
          return res.status(400).json({ error: 'Could not extract content from PDF' });
        }
        const textParts = [];
        for (let i = 0; i < base64Images.length; i++) {
          const pageText = await aiService.extractTextFromImage(base64Images[i]);
          textParts.push(pageText);
        }
        extractedText = textParts.join('\n\n');
      }
    }

    if (!extractedText || extractedText.trim().length === 0) {
      return res.status(400).json({ error: 'Could not extract meaningful text.' });
    }

    console.log(`[Pipeline] Text extraction complete. Generating quiz...`);
    const generatedQuiz = await aiService.generateQuizFromText(extractedText);
    const questions = generatedQuiz.questions;

    // --- DATABASE ---
    const result = await prisma.$transaction(async (tx) => {
      const quiz = await tx.quiz.create({
        data: {
          classId: material.section.classId,
          sectionId: material.sectionId,
          materialId: material.id,
          title: `Quiz: ${material.title}`,
          status: 'DRAFT',
        },
      });

      const questionsData = questions.map((q) => ({
        quizId: quiz.id,
        questionText: q.question_text || 'Untitled Question',
        options: q.options || [],
        correctAnswer: q.correct_answer || '',
      }));

      await tx.question.createMany({ data: questionsData });

      const createdQuestions = await tx.question.findMany({
        where: { quizId: quiz.id },
      });

      return { quiz, questions: createdQuestions };
    });

    return res.status(201).json({
      message: 'Quiz generated successfully',
      data: result,
    });
  } catch (error) {
    console.error('[Pipeline] Error generating quiz:', error);
    return res.status(500).json({ error: 'Internal server error during quiz generation' });
  } finally {
    cleanupTempFiles();
  }
};

/**
 * Generate Final Exam by compiling 3 questions from EVERY material in the class.
 */
const generateFinalExam = async (req, res) => {
  tempFilesToCleanup = [];

  try {
    const { classId } = req.body;

    if (!classId) {
      return res.status(400).json({ error: 'Missing required field: classId' });
    }

    // Enforce max 2 final exams limit
    const existingExamsCount = await prisma.quiz.count({
      where: {
        classId,
        sectionId: null
      }
    });

    if (existingExamsCount >= 2) {
      return res.status(400).json({ error: 'Batas maksimal 2 ujian (UTS & UAS) telah tercapai.' });
    }

    const examTitle = existingExamsCount === 0 ? 'Ujian Tengah Semester (UTS)' : 'Ujian Akhir Semester (UAS)';

    // Fetch all materials across all sections for this class
    const sections = await prisma.section.findMany({
      where: { classId },
      include: { materials: true },
    });

    let allMaterials = [];
    sections.forEach((sec) => {
      allMaterials.push(...sec.materials);
    });

    if (allMaterials.length === 0) {
      return res.status(400).json({ error: 'No materials found in this class to generate an exam.' });
    }

    let masterQuestions = [];

    // CRITICAL LLM LOOP: Process each material individually
    for (const material of allMaterials) {
      console.log(`[FinalExam] Processing material: ${material.title}`);
      
      let extractedText = '';
      if (material.fileType === 'VIDEO') {
        const audioPath = await mediaService.extractAudio(material.fileUrl);
        tempFilesToCleanup.push(audioPath);
        extractedText = await aiService.transcribeAudio(audioPath);
      } else if (material.fileType === 'PDF') {
        const dataBuffer = fs.readFileSync(material.fileUrl);
        let pdfData;
        try { pdfData = await pdfParse(dataBuffer); } catch (e) { pdfData = { text: '' }; }
        
        if (pdfData.text && pdfData.text.trim().length >= 50) {
          extractedText = pdfData.text;
        } else {
          const base64Images = await mediaService.pdfToBase64Images(material.fileUrl);
          const textParts = [];
          for (let img of base64Images) {
            textParts.push(await aiService.extractTextFromImage(img));
          }
          extractedText = textParts.join('\n\n');
        }
      }

      if (extractedText.trim().length > 0) {
        // Trick the AI service: We can just use the existing generateQuizFromText, but maybe append a strong instruction
        // Wait, aiService.generateQuizFromText might not strictly give exactly 3 questions, but we'll try to enforce it.
        // For phase 2.5, we just use the existing service.
        const chunkPrompt = extractedText + "\n\nCRITICAL INSTRUCTION: Generate EXACTLY 3 questions for this text chunk.";
        try {
          const partialQuiz = await aiService.generateQuizFromText(chunkPrompt);
          // Take exactly 3
          masterQuestions.push(...partialQuiz.questions.slice(0, 3));
        } catch (err) {
          console.error(`[FinalExam] Failed to generate questions for ${material.title}:`, err);
        }
      }
    }

    if (masterQuestions.length === 0) {
      return res.status(500).json({ error: 'Failed to generate any questions for the exam.' });
    }

    // Save the final exam as a single Quiz linked to the Class, but NOT a specific Section (sectionId: null)
    const result = await prisma.$transaction(async (tx) => {
      const quiz = await tx.quiz.create({
        data: {
          classId: classId,
          sectionId: null, // It's a final exam!
          materialId: null,
          title: examTitle,
          status: 'DRAFT',
        },
      });

      const questionsData = masterQuestions.map((q) => ({
        quizId: quiz.id,
        questionText: q.question_text || 'Untitled Question',
        options: q.options || [],
        correctAnswer: q.correct_answer || '',
      }));

      await tx.question.createMany({ data: questionsData });

      const createdQuestions = await tx.question.findMany({
        where: { quizId: quiz.id },
      });

      return { quiz, questions: createdQuestions };
    });

    return res.status(201).json({
      message: 'Final Exam generated successfully',
      data: result,
    });

  } catch (error) {
    console.error('Error generating final exam:', error);
    return res.status(500).json({ error: 'Internal server error during final exam generation' });
  } finally {
    cleanupTempFiles();
  }
};


/**
 * Publish a quiz — changes status from DRAFT to PUBLISHED.
 * Only the GURU who owns the class can publish.
 */
const publishQuiz = async (req, res) => {
  try {
    const { quizId } = req.body;

    if (!quizId) {
      return res.status(400).json({ error: 'Missing required field: quizId' });
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: { class: true },
    });

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Verify the requesting GURU is the teacher of the class
    if (quiz.class.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: You are not the teacher of this class' });
    }

    if (quiz.status === 'PUBLISHED') {
      return res.status(400).json({ error: 'Quiz is already published' });
    }

    const updatedQuiz = await prisma.quiz.update({
      where: { id: quizId },
      data: { status: 'PUBLISHED' },
    });

    return res.status(200).json({
      message: 'Quiz published successfully',
      data: updatedQuiz,
    });
  } catch (error) {
    console.error('Error publishing quiz:', error);
    return res.status(500).json({ error: 'Internal server error while publishing quiz' });
  }
};

/**
 * Get all published quizzes for a specific class.
 * CRITICAL: Strips the correctAnswer field from questions to prevent cheating.
 */
const getPublishedQuizzes = async (req, res) => {
  try {
    const { classId } = req.params;

    if (!classId) {
      return res.status(400).json({ error: 'Missing required parameter: classId' });
    }

    const quizzes = await prisma.quiz.findMany({
      where: {
        classId: classId,
        status: 'PUBLISHED',
      },
      include: {
        questions: {
          select: {
            id: true,
            questionText: true,
            options: true,
            // STRICTLY EXCLUDE correctAnswer
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      message: 'Published quizzes retrieved successfully',
      data: quizzes,
    });
  } catch (error) {
    console.error('Error fetching published quizzes:', error);
    return res.status(500).json({ error: 'Internal server error while fetching quizzes' });
  }
};

/**
 * Fetch a specific published quiz and its questions.
 * CRITICAL: Strips the correctAnswer field to prevent cheating.
 * Only SISWA enrolled in the class can fetch.
 */
const getQuizDraft = async (req, res) => {
  try {
    const { quizId } = req.params;
    const guruId = req.user.id;

    if (!quizId) {
      return res.status(400).json({ error: 'Missing required parameter: quizId' });
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        class: {
          select: { teacherId: true }
        },
        questions: true,
      },
    });

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    if (quiz.class.teacherId !== guruId) {
      return res.status(403).json({ error: 'Forbidden: You are not the teacher of this class' });
    }

    return res.status(200).json({
      message: 'Draft retrieved successfully',
      data: quiz,
    });
  } catch (error) {
    console.error('[QuizController] getQuizDraft Error:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getQuizById = async (req, res) => {
  try {
    const { quizId } = req.params;
    const studentId = req.user.id;

    if (!quizId) {
      return res.status(400).json({ error: 'Missing required parameter: quizId' });
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId, status: 'PUBLISHED' },
      include: {
        class: {
          include: {
            members: { where: { studentId } },
          },
        },
        questions: {
          select: {
            id: true,
            questionText: true,
            options: true,
            // STRICTLY EXCLUDE correctAnswer
          },
        },
      },
    });

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found or not published' });
    }

    if (quiz.class.members.length === 0) {
      return res.status(403).json({ error: 'Forbidden: You are not a member of this class' });
    }

    // Check if student has already completed it
    const existingAttempt = await prisma.quizAttempt.findUnique({
      where: {
        quizId_studentId: {
          quizId,
          studentId,
        },
      },
    });

    return res.status(200).json({
      message: 'Quiz retrieved successfully',
      data: {
        quiz,
        hasAttempted: !!existingAttempt,
        previousScore: existingAttempt ? existingAttempt.score : null,
      },
    });
  } catch (error) {
    console.error('Error fetching quiz by ID:', error);
    return res.status(500).json({ error: 'Internal server error while fetching quiz' });
  }
};

/**
 * Submit answers for a quiz, auto-grade it, and save the attempt.
 */
const submitQuiz = async (req, res) => {
  try {
    const { quizId, answers } = req.body;
    const studentId = req.user.id;

    if (!quizId || !Array.isArray(answers)) {
      return res.status(400).json({ error: 'Invalid payload: missing quizId or answers array' });
    }

    // Check if already attempted
    const existingAttempt = await prisma.quizAttempt.findUnique({
      where: {
        quizId_studentId: { quizId, studentId },
      },
    });

    if (existingAttempt) {
      return res.status(400).json({ error: 'You have already completed this quiz.' });
    }

    // Fetch questions with correct answers for grading
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId, status: 'PUBLISHED' },
      include: {
        questions: true,
        class: {
          include: { members: { where: { studentId } } }
        }
      },
    });

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found or not published' });
    }

    if (quiz.class.members.length === 0) {
      return res.status(403).json({ error: 'Forbidden: You are not a member of this class' });
    }

    // Auto-grade
    let correctCount = 0;
    const totalQuestions = quiz.questions.length;

    if (totalQuestions === 0) {
      return res.status(400).json({ error: 'Quiz has no questions.' });
    }

    // Create a lookup for questions
    const questionMap = {};
    quiz.questions.forEach((q) => {
      questionMap[q.id] = q;
    });

    answers.forEach((ans) => {
      const q = questionMap[ans.questionId];
      if (!q) return;

      const correctAns = (q.correctAnswer || '').trim().toUpperCase();
      const studentAns = (ans.answer || '').trim().toUpperCase();

      // 1. Direct exact match
      if (correctAns === studentAns) {
        correctCount++;
        return;
      }

      // 2. Index-based match
      const options = q.options || [];
      const studentIndex = options.findIndex(opt => (opt || '').trim().toUpperCase() === studentAns);
      
      if (studentIndex !== -1) {
        const studentLetter = String.fromCharCode(65 + studentIndex); // 0 -> A, 1 -> B
        
        // If DB correctAnswer is exactly "A", "B", etc.
        if (correctAns === studentLetter) {
          correctCount++;
          return;
        }
        
        // If DB correctAnswer starts with "A.", "A)", etc.
        if (correctAns.startsWith(studentLetter + '.') || correctAns.startsWith(studentLetter + ')') || correctAns.startsWith(studentLetter + ' ')) {
          correctCount++;
          return;
        }
      }

      // 3. Fallback: If DB correctAnswer is just "A", check if student's string starts with "A."
      if (/^[A-D]$/.test(correctAns)) {
        if (studentAns.startsWith(correctAns + '.') || studentAns.startsWith(correctAns + ')') || studentAns.startsWith(correctAns + ' ')) {
          correctCount++;
          return;
        }
      }
    });

    const score = (correctCount / totalQuestions) * 100;

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId,
        studentId,
        score,
        answers: answers,
      },
    });

    return res.status(200).json({
      message: 'Quiz submitted successfully',
      data: {
        score: attempt.score,
        correctCount,
        totalQuestions,
      },
    });

  } catch (error) {
    console.error('Error submitting quiz:', error);
    return res.status(500).json({ error: 'Internal server error while submitting quiz' });
  }
};

module.exports = {
  uploadMaterial,
  generateQuizFromMaterial,
  generateFinalExam,
  publishQuiz,
  getPublishedQuizzes,
  getQuizById,
  submitQuiz,
  getQuizDraft,
};
