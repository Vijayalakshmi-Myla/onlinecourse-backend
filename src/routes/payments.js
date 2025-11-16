import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { createCheckoutSession, handleStripeWebhook, getUserPayments } from '../controllers/paymentController.js';

const router = express.Router();

// User must be logged in to start a checkout
router.post('/checkout', authenticate, createCheckoutSession);

// Public webhook endpoint (no auth!)
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }), 
  handleStripeWebhook
);

// Get all payments by user
router.get('/my-payments', authenticate, getUserPayments);

export default router;
