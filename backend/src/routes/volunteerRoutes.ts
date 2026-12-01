import { Router } from 'express';
import {
  submitApplicationHandler,
  getApplicationsHandler,
  getApplicationByIdHandler,
  updateStatusHandler,
  checkInHandler,
  checkOutHandler,
  updateRemarksHandler,
  getStatsHandler,
} from '../controllers/volunteerController.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

// Public volunteer application endpoint
router.post('/apply', submitApplicationHandler);

// Protected Admin volunteer endpoints
router.get('/admin/stats', requireAdminAuth, getStatsHandler);
router.get('/admin/applications', requireAdminAuth, getApplicationsHandler);
router.get('/admin/applications/:id', requireAdminAuth, getApplicationByIdHandler);
router.patch('/admin/applications/:id/status', requireAdminAuth, updateStatusHandler);
router.post('/admin/applications/:id/check-in', requireAdminAuth, checkInHandler);
router.post('/admin/applications/:id/check-out', requireAdminAuth, checkOutHandler);
router.patch('/admin/applications/:id/remarks', requireAdminAuth, updateRemarksHandler);

export default router;
