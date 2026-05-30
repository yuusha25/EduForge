const express = require('express');
const { verifyToken, requireGuru, requireSiswa } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const quizController = require('../controllers/quiz.controller');

const router = express.Router();

// GURU only: Upload material
router.post(
  '/upload-material',
  verifyToken,
  requireGuru,
  upload.single('document'),
  quizController.uploadMaterial
);

// GURU only: Generate quiz from material
router.post('/generate', verifyToken, requireGuru, quizController.generateQuizFromMaterial);

// GURU only: Generate final exam
router.post('/generate-final', verifyToken, requireGuru, quizController.generateFinalExam);

// GURU only: Publish a quiz (DRAFT -> PUBLISHED)
router.patch('/publish', verifyToken, requireGuru, quizController.publishQuiz);

// GURU only: Get a specific draft quiz by ID
router.get('/draft/:quizId', verifyToken, requireGuru, quizController.getQuizDraft);

// SISWA only: Get published quizzes for a class (correctAnswer is EXCLUDED)
router.get('/class/:classId', verifyToken, requireSiswa, quizController.getPublishedQuizzes);

// SISWA only: Submit a quiz attempt
router.post('/submit', verifyToken, requireSiswa, quizController.submitQuiz);

// SISWA only: Get a specific published quiz by ID
router.get('/:quizId', verifyToken, requireSiswa, quizController.getQuizById);

module.exports = router;
