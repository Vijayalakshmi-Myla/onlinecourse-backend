import express from "express";
import {
  createCourse,
  uploadVideo,
  listInstructorCourses,
  courseDetails
} from "../controllers/instructorController.js";
import { authenticate } from "../middleware/auth.js"; 
import multer from "multer";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Protect all instructor routes
router.use(authenticate);

router.post("/create-course", createCourse);
router.post("/:courseId/upload-video", authenticate,
                              upload.single("video"), 
                               uploadVideo);
router.get("/courses", listInstructorCourses);
router.get("/course/:courseId", courseDetails)

export default router;
