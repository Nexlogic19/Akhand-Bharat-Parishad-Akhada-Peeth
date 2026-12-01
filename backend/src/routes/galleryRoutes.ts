import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import {
  getPublicGalleryHandler,
  getAdminGalleryHandler,
  getGalleryStatsHandler,
  uploadGalleryHandler,
  updateGalleryHandler,
  deleteGalleryHandler,
  cleanupOrphansHandler,
} from '../controllers/galleryController.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';
import { MAX_FILE_SIZE_BYTES, MAX_UPLOAD_FILES } from '../services/galleryService.js';

const router = Router();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES, // 8 MB per image
    files: MAX_UPLOAD_FILES, // max 6 images per upload
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }
  },
});

function formatMulterError(err: any): string {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return 'One or more images exceed the maximum allowed size of 8 MB per image.';
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return `You can upload a maximum of ${MAX_UPLOAD_FILES} images at a time.`;
    }
    return `Image upload error: ${err.message}`;
  }
  return err?.message || 'Invalid image upload.';
}

function handleBatchUpload(req: Request, res: Response, next: NextFunction): void {
  upload.array('images', MAX_UPLOAD_FILES)(req, res, (err: any) => {
    if (err) {
      res.status(400).json({
        success: false,
        message: formatMulterError(err),
      });
      return;
    }
    next();
  });
}

function handleSingleReplace(req: Request, res: Response, next: NextFunction): void {
  upload.single('image')(req, res, (err: any) => {
    if (err) {
      res.status(400).json({
        success: false,
        message: formatMulterError(err),
      });
      return;
    }
    next();
  });
}

// Public gallery endpoint
router.get('/', getPublicGalleryHandler);

// Protected admin gallery endpoints
router.get('/admin', requireAdminAuth, getAdminGalleryHandler);
router.get('/admin/stats', requireAdminAuth, getGalleryStatsHandler);
router.post('/admin', requireAdminAuth, handleBatchUpload, uploadGalleryHandler);
router.put('/admin/:id', requireAdminAuth, handleSingleReplace, updateGalleryHandler);
router.delete('/admin/:id', requireAdminAuth, deleteGalleryHandler);
router.post('/admin/cleanup-orphans', requireAdminAuth, cleanupOrphansHandler);

export default router;
