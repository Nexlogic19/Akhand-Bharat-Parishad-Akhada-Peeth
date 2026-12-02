import { Router } from 'express';
import {
  getUpiConfigHandler,
  submitUpiDonationHandler,
  createRazorpayOrderHandler,
  verifyRazorpayDonationHandler,
  getAdminDonationsHandler,
  createManualDonationHandler,
  updateAdminDonationHandler,
  deleteAdminDonationHandler,
} from '../controllers/donationController.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

// Public donation endpoints
router.get('/upi-config', getUpiConfigHandler);
router.post('/upi', submitUpiDonationHandler);
router.post('/razorpay/order', createRazorpayOrderHandler);
router.post('/razorpay/verify', verifyRazorpayDonationHandler);

// Protected admin donation endpoints
router.get('/admin', requireAdminAuth, getAdminDonationsHandler);
router.post('/admin', requireAdminAuth, createManualDonationHandler);
router.put('/admin/:id', requireAdminAuth, updateAdminDonationHandler);
router.delete('/admin/:id', requireAdminAuth, deleteAdminDonationHandler);

export default router;
