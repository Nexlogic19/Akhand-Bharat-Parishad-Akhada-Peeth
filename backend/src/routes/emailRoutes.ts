import { Router } from 'express';
import {
  submitContactMessageHandler,
  testSmtpHandler,
  sendCustomEmailHandler,
} from '../controllers/emailController.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

// Public route: submit contact message from Contact Us page
router.post('/contact', submitContactMessageHandler);

// Protected admin routes: requires authenticated administrator session
router.post('/test', requireAdminAuth, testSmtpHandler);
router.post('/send', requireAdminAuth, sendCustomEmailHandler);

export default router;
