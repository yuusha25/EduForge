const express = require('express');
const { verifyToken } = require('../middleware/auth.middleware');
const resultController = require('../controllers/result.controller');

const router = express.Router();

// Get results based on user role (GURU or SISWA)
router.get('/', verifyToken, resultController.getResults);

module.exports = router;
