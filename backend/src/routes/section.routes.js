const express = require('express');
const { verifyToken, requireGuru } = require('../middleware/auth.middleware');
const sectionController = require('../controllers/section.controller');

const router = express.Router();

// GURU only: Create a new section
router.post('/create', verifyToken, requireGuru, sectionController.createSection);

// Get all sections for a class (authenticated users)
router.get('/class/:classId', verifyToken, sectionController.getSectionsByClass);

module.exports = router;
