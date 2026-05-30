const express = require('express');
const { verifyToken, requireGuru, requireSiswa } = require('../middleware/auth.middleware');
const classController = require('../controllers/class.controller');

const router = express.Router();

// GURU only: Create a new class
router.post('/create', verifyToken, requireGuru, classController.createClass);

// SISWA only: Join a class
router.post('/join', verifyToken, requireSiswa, classController.joinClass);

// All authenticated users: Get my classes
router.get('/my', verifyToken, classController.getMyClasses);

module.exports = router;
