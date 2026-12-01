import { Router } from 'express';
import { loginHandler, verifyHandler } from '../controllers/authController.js';

const router = Router();

// POST /api/auth/login - Authenticate admin with email and password
router.post('/login', loginHandler);

// GET /api/auth/verify - Verify session token authenticity and admin authorization
router.get('/verify', verifyHandler);

export default router;
