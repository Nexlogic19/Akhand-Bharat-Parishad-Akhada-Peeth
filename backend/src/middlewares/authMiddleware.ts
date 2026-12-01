import { Request, Response, NextFunction } from 'express';
import { verifyAdminToken } from '../services/authService.js';

export interface AuthenticatedAdminRequest extends Request {
  admin?: {
    id: string;
    adminId: string;
    email: string;
  };
}

/**
 * Express middleware that enforces authentication and admin authorization.
 * Verifies Bearer JWT token authenticity with Supabase and checks active admin status by UUID.
 */
export async function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Authentication token is required.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  const result = await verifyAdminToken(token);

  if (!result.success) {
    res.status(result.statusCode).json({
      success: false,
      message: result.message,
    });
    return;
  }

  req.admin = result.admin;
  next();
}
