import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import {
  getPublicProductsHandler,
  getAdminProductsHandler,
  createProductHandler,
  updateProductHandler,
  deleteProductHandler,
} from '../controllers/productController.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

// Memory storage for file buffers to stream directly to Supabase Storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG, WebP) are allowed.'));
    }
  },
});

// Middleware wrapper to return clean JSON error if multer fails (size limit or invalid mime)
function handleImageUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single('image')(req, res, (err: any) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({
          success: false,
          message: 'Image file size exceeds the 5MB limit.',
        });
        return;
      }
      res.status(400).json({
        success: false,
        message: `Image upload error: ${err.message}`,
      });
      return;
    } else if (err) {
      res.status(400).json({
        success: false,
        message: err.message || 'Invalid image file upload.',
      });
      return;
    }
    next();
  });
}

// Public catalog route
router.get('/', getPublicProductsHandler);

// Protected admin routes
router.get('/admin', requireAdminAuth, getAdminProductsHandler);
router.post('/admin', requireAdminAuth, handleImageUpload, createProductHandler);
router.put('/admin/:id', requireAdminAuth, handleImageUpload, updateProductHandler);
router.delete('/admin/:id', requireAdminAuth, deleteProductHandler);

export default router;
