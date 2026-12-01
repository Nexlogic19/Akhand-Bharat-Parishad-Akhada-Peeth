import { Request, Response } from 'express';
import { authenticateAdmin, verifyAdminToken } from '../services/authService.js';

export async function loginHandler(req: Request, res: Response): Promise<void> {
  try {
    const { email, adminId, password } = req.body;
    const loginEmail = email || adminId;

    if (!loginEmail || !password) {
      res.status(400).json({
        success: false,
        statusCode: 400,
        message: 'Email and password are required.',
      });
      return;
    }

    const result = await authenticateAdmin(loginEmail, password);
    res.status(result.statusCode).json(result);
  } catch (error: unknown) {
    console.error('[AUTH CONTROLLER ERROR] Unhandled exception in loginHandler:', error);
    res.status(500).json({
      success: false,
      statusCode: 500,
      message: 'An unexpected internal server error occurred.',
    });
  }
}

export async function verifyHandler(req: Request, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        statusCode: 401,
        message: 'Authentication token is required.',
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    const result = await verifyAdminToken(token);
    res.status(result.statusCode).json(result);
  } catch (error: unknown) {
    console.error('[AUTH CONTROLLER ERROR] Unhandled exception in verifyHandler:', error);
    res.status(500).json({
      success: false,
      statusCode: 500,
      message: 'An unexpected internal server error occurred.',
    });
  }
}
