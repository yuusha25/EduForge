const express = require('express');
const { verifyToken, requireSiswa } = require('../middleware/auth.middleware');
const examController = require('../controllers/exam.controller');

const router = express.Router();

// SISWA only: Submit a quiz for auto-grading
router.post('/submit', verifyToken, requireSiswa, examController.submitQuiz);

module.exports = router;
