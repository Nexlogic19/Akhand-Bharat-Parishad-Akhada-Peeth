import type { Request, Response } from 'express';
import type { AuthenticatedAdminRequest } from '../middlewares/authMiddleware.js';
import {
  createCustomerOrder,
  createRazorpayCheckoutOrder,
  getCustomerOrderQuote,
  getAdminOrders,
  OrderServiceError,
  updateAdminOrder,
  verifyRazorpayCheckoutPayment,
} from '../services/orderService.js';

function handleOrderError(res: Response, error: unknown, fallback: string): void {
  if (error instanceof OrderServiceError) {
    res.status(error.statusCode).json({ success: false, message: error.message });
    return;
  }
  console.error('[ORDER CONTROLLER] Request failed:', error);
  res.status(500).json({ success: false, message: fallback });
}

export async function getCustomerOrderQuoteHandler(req: Request, res: Response): Promise<void> {
  try {
    const quote = await getCustomerOrderQuote(req.body);
    res.status(200).json({ success: true, data: quote });
  } catch (error: unknown) {
    handleOrderError(res, error, 'Unable to calculate the current order total.');
  }
}

export async function createCustomerOrderHandler(req: Request, res: Response): Promise<void> {
  try {
    const order = await createCustomerOrder(req.body);
    res.status(201).json({
      success: true,
      message: 'Your order has been placed. Direct UPI payments remain pending until verified.',
      data: order,
    });
  } catch (error: unknown) {
    handleOrderError(res, error, 'Unable to place your order. Please try again.');
  }
}

export async function createRazorpayCheckoutOrderHandler(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const checkoutOrder = await createRazorpayCheckoutOrder(req.body);
    res.status(200).json({ success: true, data: checkoutOrder });
  } catch (error: unknown) {
    handleOrderError(res, error, 'Unable to start online payment.');
  }
}

export async function verifyRazorpayCheckoutPaymentHandler(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const order = await verifyRazorpayCheckoutPayment(req.body);
    res.status(201).json({
      success: true,
      message: 'Payment verified and order placed.',
      data: order,
    });
  } catch (error: unknown) {
    handleOrderError(res, error, 'Unable to verify payment and place the order.');
  }
}

export async function getAdminOrdersHandler(_req: Request, res: Response): Promise<void> {
  try {
    const orders = await getAdminOrders();
    res.status(200).json({ success: true, data: orders });
  } catch (error: unknown) {
    handleOrderError(res, error, 'Unable to load orders.');
  }
}

export async function updateAdminOrderHandler(
  req: AuthenticatedAdminRequest,
  res: Response
): Promise<void> {
  try {
    const order = await updateAdminOrder(String(req.params.id), req.body);
    res.status(200).json({
      success: true,
      message: 'Order updated successfully.',
      data: order,
    });
  } catch (error: unknown) {
    handleOrderError(res, error, 'Unable to update the order.');
  }
}
