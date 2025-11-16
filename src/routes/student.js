import express from 'express';
import { authenticate } from '../middleware/auth.js'
import { getMyCourses,markVideoCompleted,submitQuiz,getQuizResults, getCourseProgress } from "../controllers/studentController.js";

const router = express.Router();


router.get('/', authenticate, getMyCourses);
router.post ('/completedVideos', authenticate, markVideoCompleted);
router.post('/submitQuiz',authenticate,submitQuiz);
router.get('/getQuizResults',authenticate,getQuizResults);
router.get('/progress/:courseId', authenticate, getCourseProgress );


export default router;