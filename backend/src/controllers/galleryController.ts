import { Request, Response } from 'express';
import {
  getPublicGalleryImages,
  getAdminGalleryData,
  getGalleryStorageStats,
  uploadGalleryImages,
  updateGalleryImage,
  deleteGalleryImage,
  cleanupOrphanedGalleryFiles,
  GalleryUploadMetadata,
} from '../services/galleryService.js';

/**
 * Public endpoint: GET /api/gallery
 */
export async function getPublicGalleryHandler(_req: Request, res: Response): Promise<void> {
  try {
    const images = await getPublicGalleryImages();
    res.status(200).json({
      success: true,
      data: images,
    });
  } catch (error: any) {
    console.error('[GALLERY CONTROLLER] getPublicGallery error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to load gallery images.',
    });
  }
}

/**
 * Admin endpoint: GET /api/gallery/admin
 */
export async function getAdminGalleryHandler(_req: Request, res: Response): Promise<void> {
  try {
    const result = await getAdminGalleryData();
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('[GALLERY CONTROLLER] getAdminGallery error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to load admin gallery.',
    });
  }
}

/**
 * Admin endpoint: GET /api/gallery/admin/stats
 */
export async function getGalleryStatsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const stats = await getGalleryStorageStats();
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('[GALLERY CONTROLLER] getGalleryStats error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to load gallery storage stats.',
    });
  }
}

/**
 * Admin endpoint: POST /api/gallery/admin
 * Accepts up to 6 images (`images` field), max 8 MB each.
 */
export async function uploadGalleryHandler(req: Request, res: Response): Promise<void> {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) {
      res.status(400).json({
        success: false,
        message: 'Please select at least one image to upload (maximum 6 images, 8 MB each).',
      });
      return;
    }

    let metadataList: GalleryUploadMetadata[] = [];
    if (req.body.metadata) {
      try {
        const parsed =
          typeof req.body.metadata === 'string'
            ? JSON.parse(req.body.metadata)
            : req.body.metadata;
        if (Array.isArray(parsed)) {
          metadataList = parsed;
        }
      } catch {
        // Ignore malformed metadata JSON and fall back to filenames
      }
    }

    const result = await uploadGalleryImages(
      files.map((f) => ({
        originalname: f.originalname,
        mimetype: f.mimetype,
        buffer: f.buffer,
        size: f.size,
      })),
      metadataList
    );

    res.status(201).json({
      success: true,
      message: `${result.images.length} image${result.images.length > 1 ? 's' : ''} compressed and uploaded successfully.`,
      data: result,
    });
  } catch (error: any) {
    console.error('[GALLERY CONTROLLER] uploadGallery error:', error.message);
    const isValidation =
      error.message?.includes('exceeds') ||
      error.message?.includes('maximum') ||
      error.message?.includes('Storage limit') ||
      error.message?.includes('not a valid') ||
      error.message?.includes('Please select');

    res.status(isValidation ? 400 : 500).json({
      success: false,
      message: error.message || 'Failed to upload gallery images.',
    });
  }
}

/**
 * Admin endpoint: PUT /api/gallery/admin/:id
 * Updates metadata and/or replaces the image safely.
 */
export async function updateGalleryHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { title, description, displayOrder, isPublished } = req.body;

    const newFile = req.file
      ? {
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          buffer: req.file.buffer,
          size: req.file.size,
        }
      : undefined;

    const parsedOrder =
      displayOrder !== undefined && displayOrder !== '' ? Number(displayOrder) : undefined;

    const parsedPublished =
      isPublished !== undefined
        ? isPublished === true || isPublished === 'true'
        : undefined;

    const result = await updateGalleryImage(
      id,
      {
        title,
        description,
        displayOrder: parsedOrder,
        isPublished: parsedPublished,
      },
      newFile
    );

    res.status(200).json({
      success: true,
      message: newFile
        ? 'Gallery image replaced and optimized successfully.'
        : 'Gallery image details updated successfully.',
      data: result,
    });
  } catch (error: any) {
    console.error('[GALLERY CONTROLLER] updateGallery error:', error.message);
    const isNotFound = error.message === 'Gallery image not found.';
    const isValidation =
      error.message?.includes('exceeds') ||
      error.message?.includes('Storage') ||
      error.message?.includes('not a valid');

    res.status(isNotFound ? 404 : isValidation ? 400 : 500).json({
      success: false,
      message: error.message || 'Failed to update gallery image.',
    });
  }
}

/**
 * Admin endpoint: DELETE /api/gallery/admin/:id
 */
export async function deleteGalleryHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const result = await deleteGalleryImage(id);

    res.status(200).json({
      success: true,
      message: 'Gallery image permanently deleted from storage and database.',
      data: result,
    });
  } catch (error: any) {
    console.error('[GALLERY CONTROLLER] deleteGallery error:', error.message);
    const status = error.message === 'Gallery image not found.' ? 404 : 500;
    res.status(status).json({
      success: false,
      message: error.message || 'Failed to delete gallery image.',
    });
  }
}

/**
 * Admin endpoint: POST /api/gallery/admin/cleanup-orphans
 */
export async function cleanupOrphansHandler(_req: Request, res: Response): Promise<void> {
  try {
    const result = await cleanupOrphanedGalleryFiles();
    res.status(200).json({
      success: true,
      message:
        result.removedCount > 0
          ? `Removed ${result.removedCount} unused file(s) from storage.`
          : 'Storage is clean — no unused files found.',
      data: result,
    });
  } catch (error: any) {
    console.error('[GALLERY CONTROLLER] cleanupOrphans error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to clean up unused storage files.',
    });
  }
}
