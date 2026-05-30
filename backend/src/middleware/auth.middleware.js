const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, role }
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
  }
};

const requireGuru = (req, res, next) => {
  if (req.user && req.user.role === 'GURU') {
    next();
  } else {
    return res.status(403).json({ error: 'Forbidden: Requires GURU role' });
  }
};

const requireSiswa = (req, res, next) => {
  if (req.user && req.user.role === 'SISWA') {
    next();
  } else {
    return res.status(403).json({ error: 'Forbidden: Requires SISWA role' });
  }
};

module.exports = { verifyToken, requireGuru, requireSiswa };
