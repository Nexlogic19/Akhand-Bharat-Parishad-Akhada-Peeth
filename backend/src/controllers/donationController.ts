import { Request, Response } from 'express';
import { AuthenticatedAdminRequest } from '../middlewares/authMiddleware.js';
import {
  getPublicUpiConfig,
  submitDirectUpiDonation,
  createRazorpayDonationOrder,
  verifyRazorpayDonation,
  getAdminDonationsData,
  createManualDonation,
  updateAdminDonation,
  deleteAdminDonation,
} from '../services/donationService.js';

export async function getUpiConfigHandler(_req: Request, res: Response): Promise<void> {
  res.status(200).json({
    success: true,
    data: getPublicUpiConfig(),
  });
}

export async function submitUpiDonationHandler(req: Request, res: Response): Promise<void> {
  try {
    const record = await submitDirectUpiDonation(req.body);
    res.status(201).json({
      success: true,
      message: 'Thank you! Your donation details have been shared with the Ashram Admin for verification.',
      data: record,
    });
  } catch (error: any) {
    const isDuplicate = error.message?.includes('Duplicate');
    const isValidation =
      isDuplicate ||
      error.message?.includes('must') ||
      error.message?.includes('valid') ||
      error.message?.includes('required');
    res.status(isDuplicate ? 409 : isValidation ? 400 : 500).json({
      success: false,
      message: error.message || 'Failed to submit UPI donation details.',
    });
  }
}

export async function createRazorpayOrderHandler(req: Request, res: Response): Promise<void> {
  try {
    const order = await createRazorpayDonationOrder(req.body);
    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error: any) {
    const isConfigMissing = error.message?.includes('not configured');
    const isValidation =
      error.message?.includes('must') || error.message?.includes('valid');
    res.status(isConfigMissing ? 503 : isValidation ? 400 : 500).json({
      success: false,
      message: error.message || 'Failed to initialize Razorpay payment.',
    });
  }
}

export async function verifyRazorpayDonationHandler(req: Request, res: Response): Promise<void> {
  try {
    const record = await verifyRazorpayDonation(req.body);
    res.status(201).json({
      success: true,
      message: 'Donation payment verified and recorded successfully!',
      data: record,
    });
  } catch (error: any) {
    const isBadRequest =
      error.message?.includes('signature') ||
      error.message?.includes('Missing') ||
      error.message?.includes('Duplicate');
    res.status(isBadRequest ? 400 : 500).json({
      success: false,
      message: error.message || 'Failed to verify Razorpay payment.',
    });
  }
}

export async function getAdminDonationsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const result = await getAdminDonationsData();
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch donation records.',
    });
  }
}

export async function createManualDonationHandler(
  req: AuthenticatedAdminRequest,
  res: Response
): Promise<void> {
  try {
    const adminId = req.admin?.id || '';
    const record = await createManualDonation(req.body, adminId);
    res.status(201).json({
      success: true,
      message: 'Manual donation record added successfully.',
      data: record,
    });
  } catch (error: any) {
    const isDuplicate = error.message?.includes('Duplicate');
    const isValidation =
      isDuplicate ||
      error.message?.includes('must') ||
      error.message?.includes('valid') ||
      error.message?.includes('required');
    res.status(isDuplicate ? 409 : isValidation ? 400 : 500).json({
      success: false,
      message: error.message || 'Failed to add donation record.',
    });
  }
}

export async function updateAdminDonationHandler(
  req: AuthenticatedAdminRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);
    const adminId = req.admin?.id || '';
    const record = await updateAdminDonation(id, req.body, adminId);
    res.status(200).json({
      success: true,
      message: 'Donation record updated successfully.',
      data: record,
    });
  } catch (error: any) {
    const isNotFound = error.message === 'Donation record not found.';
    const isDuplicate = error.message?.includes('Duplicate');
    const isValidation =
      isDuplicate ||
      error.message?.includes('must') ||
      error.message?.includes('valid') ||
      error.message?.includes('required');
    res.status(isNotFound ? 404 : isDuplicate ? 409 : isValidation ? 400 : 500).json({
      success: false,
      message: error.message || 'Failed to update donation record.',
    });
  }
}

export async function deleteAdminDonationHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    await deleteAdminDonation(id);
    res.status(200).json({
      success: true,
      message: 'Donation record deleted.',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete donation record.',
    });
  }
}
