import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  markVideoCompleted,
  getCourseProgress,
  submitQuiz,
  getQuizResults,
} from '../controllers/progressController.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.post('/video', markVideoCompleted);
router.get('/course/:course_id', getCourseProgress);
router.post('/quiz', submitQuiz);
router.get('/quiz-results', getQuizResults);

export default router;
