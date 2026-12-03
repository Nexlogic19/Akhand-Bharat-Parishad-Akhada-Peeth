import { Router } from 'express';
import {
  createCustomerOrderHandler,
  createRazorpayCheckoutOrderHandler,
  getAdminOrdersHandler,
  getCustomerOrderQuoteHandler,
  updateAdminOrderHandler,
  verifyRazorpayCheckoutPaymentHandler,
} from '../controllers/orderController.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/quote', getCustomerOrderQuoteHandler);
router.post('/', createCustomerOrderHandler);
router.post('/razorpay/order', createRazorpayCheckoutOrderHandler);
router.post('/razorpay/verify', verifyRazorpayCheckoutPaymentHandler);

router.get('/admin', requireAdminAuth, getAdminOrdersHandler);
router.patch('/admin/:id', requireAdminAuth, updateAdminOrderHandler);

export default router;
