const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

// Initialize Prisma
const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

/**
 * Create a new Section for a specific class.
 * Only the GURU who owns the class can create sections.
 */
const createSection = async (req, res) => {
  try {
    const { classId, title, orderIndex } = req.body;

    if (!classId || !title || orderIndex === undefined) {
      return res.status(400).json({ error: 'Missing required fields: classId, title, orderIndex' });
    }

    // Verify the class exists and the user is the teacher
    const existingClass = await prisma.class.findUnique({
      where: { id: classId },
    });

    if (!existingClass) {
      return res.status(404).json({ error: 'Class not found' });
    }

    if (existingClass.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: You do not own this class' });
    }

    const newSection = await prisma.section.create({
      data: {
        classId,
        title,
        orderIndex,
      },
    });

    return res.status(201).json({
      message: 'Section created successfully',
      data: newSection,
    });
  } catch (error) {
    console.error('Error creating section:', error);
    return res.status(500).json({ error: 'Internal server error while creating section' });
  }
};

/**
 * Fetch all sections for a class, including materials and quizzes.
 */
const getSectionsByClass = async (req, res) => {
  try {
    const { classId } = req.params;

    if (!classId) {
      return res.status(400).json({ error: 'Missing classId' });
    }

    const sections = await prisma.section.findMany({
      where: { classId },
      include: {
        materials: true,
        quizzes: true,
      },
      orderBy: { orderIndex: 'asc' },
    });

    const finalExams = await prisma.quiz.findMany({
      where: {
        classId,
        sectionId: null,
      },
      orderBy: { createdAt: 'asc' },
    });

    return res.status(200).json({
      message: 'Sections retrieved successfully',
      data: { sections, finalExams },
    });
  } catch (error) {
    console.error('Error fetching sections:', error);
    return res.status(500).json({ error: 'Internal server error while fetching sections' });
  }
};

module.exports = {
  createSection,
  getSectionsByClass,
};
