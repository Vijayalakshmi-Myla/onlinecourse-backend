import express from "express";
import { authenticate } from "../middleware/auth.js";
import {
  getAllUsers,
  getPlatformStats,
  getAdminStats,
  getAllCourses,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(authenticate);

router.get("/users", getAllUsers);
router.get("/platform-stats", getPlatformStats);
router.get("/stats", getAdminStats);
router.get("/courses", getAllCourses);

export default router;
