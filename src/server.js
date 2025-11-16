import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import studentRoutes from './routes/student.js';
import paymentRoutes from './routes/payments.js';
import adminRoutes from './routes/admin.js';
import instructorRoutes from './routes/instructor.js';
import courseRoutes from './routes/courses.js';

dotenv.config();

const app = express();
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/courses',courseRoutes)
app.use('/api/payments', paymentRoutes);
app.use('/api/instructor',instructorRoutes)
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT;
app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
