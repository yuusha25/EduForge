const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

// Initialize Prisma
const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

/**
 * Fetch all quiz results based on role.
 * SISWA: Only their own attempts.
 * GURU: All attempts for quizzes belonging to their classes.
 */
const getResults = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    if (role === 'SISWA') {
      const results = await prisma.quizAttempt.findMany({
        where: {
          studentId: userId,
        },
        include: {
          quiz: {
            select: {
              title: true,
              class: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return res.status(200).json({
        message: 'Results retrieved successfully',
        data: results,
      });
    } 
    
    if (role === 'GURU') {
      const results = await prisma.quizAttempt.findMany({
        where: {
          quiz: {
            class: {
              teacherId: userId,
            },
          },
        },
        include: {
          student: {
            select: {
              name: true,
              email: true,
            },
          },
          quiz: {
            select: {
              title: true,
              class: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return res.status(200).json({
        message: 'Results retrieved successfully',
        data: results,
      });
    }

    return res.status(403).json({ error: 'Role not authorized to view results' });
  } catch (error) {
    console.error('Error fetching results:', error);
    return res.status(500).json({ error: 'Internal server error while fetching results' });
  }
};

module.exports = {
  getResults,
};
