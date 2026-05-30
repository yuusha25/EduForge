const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

// Initialize Prisma
const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

/**
 * Submit a quiz and auto-grade the student's answers.
 * Only SISWA can submit quizzes.
 *
 * Edge cases handled:
 * - Quiz must exist and be PUBLISHED (not DRAFT).
 * - Student cannot submit the same quiz twice.
 * - Each answer is compared against the stored correctAnswer.
 */
const submitQuiz = async (req, res) => {
  try {
    const { quizId, studentAnswers } = req.body;

    if (!quizId || !studentAnswers || !Array.isArray(studentAnswers)) {
      return res.status(400).json({
        error: 'Missing required fields: quizId and studentAnswers (array of { questionId, answer })',
      });
    }

    // Fetch the quiz and verify it's PUBLISHED
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: true },
    });

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    if (quiz.status !== 'PUBLISHED') {
      return res.status(400).json({ error: 'Cannot submit a quiz that is still in DRAFT status' });
    }

    // Check if student already submitted this quiz
    const existingAttempt = await prisma.quizAttempt.findUnique({
      where: {
        quizId_studentId: {
          quizId: quizId,
          studentId: req.user.id,
        },
      },
    });

    if (existingAttempt) {
      return res.status(409).json({
        error: 'You have already submitted this quiz',
        data: {
          score: existingAttempt.score,
          submittedAt: existingAttempt.createdAt,
        },
      });
    }

    // Build a map of questionId -> correctAnswer for fast lookup
    const answerKey = {};
    for (const question of quiz.questions) {
      answerKey[question.id] = question.correctAnswer;
    }

    const totalQuestions = quiz.questions.length;

    if (totalQuestions === 0) {
      return res.status(400).json({ error: 'This quiz has no questions' });
    }

    // Grade the answers
    let correctCount = 0;
    const gradedAnswers = studentAnswers.map((sa) => {
      const isCorrect = answerKey[sa.questionId] !== undefined &&
        answerKey[sa.questionId] === sa.answer;
      if (isCorrect) correctCount++;
      return {
        questionId: sa.questionId,
        studentAnswer: sa.answer,
        isCorrect: isCorrect,
      };
    });

    const score = (correctCount / totalQuestions) * 100;

    // Save the attempt to the database
    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quizId,
        studentId: req.user.id,
        score: score,
        answers: gradedAnswers,
      },
    });

    return res.status(201).json({
      message: 'Quiz submitted and graded successfully',
      data: {
        attemptId: attempt.id,
        quizId: attempt.quizId,
        score: attempt.score,
        totalQuestions: totalQuestions,
        correctAnswers: correctCount,
        details: gradedAnswers,
      },
    });
  } catch (error) {
    console.error('Error submitting quiz:', error);
    return res.status(500).json({ error: 'Internal server error during quiz submission' });
  }
};

module.exports = {
  submitQuiz,
};
