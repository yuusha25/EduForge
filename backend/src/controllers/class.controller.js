const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

// Initialize Prisma
const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

/**
 * Create a new class. Only GURU can create classes.
 * The teacherId is taken from the authenticated user's JWT.
 */
const createClass = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Missing required field: name' });
    }

    const newClass = await prisma.class.create({
      data: {
        teacherId: req.user.id,
        name,
        description: description || null,
      },
    });

    return res.status(201).json({
      message: 'Class created successfully',
      data: newClass,
    });
  } catch (error) {
    console.error('Error creating class:', error);
    return res.status(500).json({ error: 'Internal server error while creating class' });
  }
};

/**
 * Join a class. Only SISWA can join classes.
 * Prevents duplicate joins using the composite primary key constraint.
 */
const joinClass = async (req, res) => {
  try {
    const { classId } = req.body;

    if (!classId) {
      return res.status(400).json({ error: 'Missing required field: classId' });
    }

    // Check if class exists
    const classExists = await prisma.class.findUnique({
      where: { id: classId },
    });

    if (!classExists) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check for duplicate membership
    const existingMembership = await prisma.classMember.findUnique({
      where: {
        classId_studentId: {
          classId: classId,
          studentId: req.user.id,
        },
      },
    });

    if (existingMembership) {
      return res.status(409).json({ error: 'You have already joined this class' });
    }

    const membership = await prisma.classMember.create({
      data: {
        classId: classId,
        studentId: req.user.id,
      },
    });

    return res.status(201).json({
      message: 'Successfully joined the class',
      data: membership,
    });
  } catch (error) {
    console.error('Error joining class:', error);
    return res.status(500).json({ error: 'Internal server error while joining class' });
  }
};

/**
 * Get classes for the authenticated user.
 * - GURU: Returns classes they teach.
 * - SISWA: Returns classes they have joined.
 */
const getMyClasses = async (req, res) => {
  try {
    const { id, role } = req.user;

    let classes;

    if (role === 'GURU') {
      classes = await prisma.class.findMany({
        where: { teacherId: id },
        include: {
          _count: { select: { members: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else if (role === 'SISWA') {
      const memberships = await prisma.classMember.findMany({
        where: { studentId: id },
        include: {
          class: {
            include: {
              teacher: { select: { id: true, name: true, email: true } },
              _count: { select: { members: true } },
            },
          },
        },
        orderBy: { class: { createdAt: 'desc' } },
      });

      classes = memberships.map((m) => m.class);
    } else {
      return res.status(403).json({ error: 'Invalid role' });
    }

    return res.status(200).json({
      message: 'Classes retrieved successfully',
      data: classes,
    });
  } catch (error) {
    console.error('Error fetching classes:', error);
    return res.status(500).json({ error: 'Internal server error while fetching classes' });
  }
};

module.exports = {
  createClass,
  joinClass,
  getMyClasses,
};
