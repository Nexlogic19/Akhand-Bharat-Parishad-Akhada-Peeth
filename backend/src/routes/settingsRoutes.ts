import { Router } from 'express';
import {
  getPublicSettingsHandler,
  getAdminSettingsHandler,
  updateContactSettingsHandler,
  updateAdminEmailHandler,
  updateAdminPasswordHandler,
} from '../controllers/settingsController.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

// Public route: site contact and info
router.get('/public', getPublicSettingsHandler);

// Protected admin routes: requires authenticated administrator session
router.get('/', requireAdminAuth, getAdminSettingsHandler);
router.put('/contact', requireAdminAuth, updateContactSettingsHandler);
router.put('/email', requireAdminAuth, updateAdminEmailHandler);
router.put('/password', requireAdminAuth, updateAdminPasswordHandler);

export default router;
