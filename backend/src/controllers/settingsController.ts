import { Request, Response } from 'express';
import {
  getSiteSettings,
  updateSiteSettings,
  updateAdminEmail,
  updateAdminPassword,
} from '../services/settingsService.js';
import { AuthenticatedAdminRequest } from '../middlewares/authMiddleware.js';

export async function getPublicSettingsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const settings = await getSiteSettings();
    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error: unknown) {
    console.error('[SETTINGS CONTROLLER] Error in getPublicSettingsHandler:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve site contact settings.',
    });
  }
}

export async function getAdminSettingsHandler(req: AuthenticatedAdminRequest, res: Response): Promise<void> {
  try {
    const settings = await getSiteSettings();
    res.status(200).json({
      success: true,
      data: {
        admin: req.admin,
        settings,
      },
    });
  } catch (error: unknown) {
    console.error('[SETTINGS CONTROLLER] Error in getAdminSettingsHandler:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve admin settings.',
    });
  }
}

export async function updateContactSettingsHandler(req: AuthenticatedAdminRequest, res: Response): Promise<void> {
  try {
    const { phone, email, address, whatsapp, hours, facebookUrl, youtubeUrl, instagramUrl } = req.body;

    const updated = await updateSiteSettings({
      phone,
      email,
      address,
      whatsapp,
      hours,
      facebookUrl,
      youtubeUrl,
      instagramUrl,
    });

    res.status(200).json({
      success: true,
      message: 'Contact and organization settings updated successfully.',
      data: updated,
    });
  } catch (error: unknown) {
    console.error('[SETTINGS CONTROLLER] Error in updateContactSettingsHandler:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update contact settings.',
    });
  }
}

export async function updateAdminEmailHandler(req: AuthenticatedAdminRequest, res: Response): Promise<void> {
  try {
    const admin = req.admin;
    if (!admin) {
      res.status(401).json({ success: false, message: 'Unauthorized session.' });
      return;
    }

    const { currentPassword, newEmail } = req.body;
    if (!currentPassword || !newEmail) {
      res.status(400).json({
        success: false,
        message: 'Current password and new email address are required.',
      });
      return;
    }

    const result = await updateAdminEmail({
      adminId: admin.id,
      currentEmail: admin.email,
      currentPassword,
      newEmail,
    });

    res.status(result.statusCode).json(result);
  } catch (error: unknown) {
    console.error('[SETTINGS CONTROLLER] Error in updateAdminEmailHandler:', error);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred while updating admin email.',
    });
  }
}

export async function updateAdminPasswordHandler(req: AuthenticatedAdminRequest, res: Response): Promise<void> {
  try {
    const admin = req.admin;
    if (!admin) {
      res.status(401).json({ success: false, message: 'Unauthorized session.' });
      return;
    }

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
      return;
    }

    const result = await updateAdminPassword({
      adminId: admin.id,
      currentEmail: admin.email,
      currentPassword,
      newPassword,
    });

    res.status(result.statusCode).json(result);
  } catch (error: unknown) {
    console.error('[SETTINGS CONTROLLER] Error in updateAdminPasswordHandler:', error);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred while updating admin password.',
    });
  }
}
