import { Request, Response } from 'express';
import {
  getPublicProducts,
  getAllAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  UploadedFile,
} from '../services/productService.js';

export async function getPublicProductsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const products = await getPublicProducts();
    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error: any) {
    console.error('[PRODUCT CONTROLLER] Error in getPublicProductsHandler:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error while fetching products',
    });
  }
}

export async function getAdminProductsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const products = await getAllAdminProducts();
    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error: any) {
    console.error('[PRODUCT CONTROLLER] Error in getAdminProductsHandler:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error while fetching admin products',
    });
  }
}

export async function createProductHandler(req: Request, res: Response): Promise<void> {
  try {
    const {
      name,
      hindiName,
      category,
      description,
      price,
      unit,
      inStock,
      stockCount,
      isPopular,
      purityBadge,
      isPublished,
    } = req.body;

    // Field validations
    if (!name || !category || !description || price === undefined || !unit) {
      res.status(400).json({
        success: false,
        message: 'Name, category, description, price, and unit are required fields.',
      });
      return;
    }

    const validCategories = ['Dairy Products', 'Cow Dung Products', 'Other Ashram Products'];
    if (!validCategories.includes(category)) {
      res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${validCategories.join(', ')}`,
      });
      return;
    }

    const numericPrice = Number(price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      res.status(400).json({
        success: false,
        message: 'Price must be a valid positive number.',
      });
      return;
    }

    const numericStockCount = stockCount !== undefined ? Number(stockCount) : 0;
    if (isNaN(numericStockCount) || numericStockCount < 0) {
      res.status(400).json({
        success: false,
        message: 'Stock count must be a non-negative number.',
      });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({
        success: false,
        message: 'A product image file is required.',
      });
      return;
    }

    const uploadedFile: UploadedFile = {
      originalname: file.originalname,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size,
    };

    const parsedInStock = inStock === 'true' || inStock === true;
    const parsedIsPopular = isPopular === 'true' || isPopular === true;
    const parsedIsPublished = isPublished === undefined ? true : (isPublished === 'true' || isPublished === true);

    const newProduct = await createProduct(
      {
        name,
        hindiName,
        category,
        description,
        price: numericPrice,
        unit,
        inStock: parsedInStock,
        stockCount: numericStockCount,
        isPopular: parsedIsPopular,
        purityBadge,
        isPublished: parsedIsPublished,
      },
      uploadedFile
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: newProduct,
    });
  } catch (error: any) {
    console.error('[PRODUCT CONTROLLER] Error in createProductHandler:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error while creating product',
    });
  }
}

export async function updateProductHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Product ID is required.',
      });
      return;
    }

    const {
      name,
      hindiName,
      category,
      description,
      price,
      unit,
      inStock,
      stockCount,
      isPopular,
      purityBadge,
      isPublished,
    } = req.body;

    const updatePayload: Record<string, any> = {};

    if (name !== undefined) updatePayload.name = name;
    if (hindiName !== undefined) updatePayload.hindiName = hindiName;
    if (category !== undefined) {
      const validCategories = ['Dairy Products', 'Cow Dung Products', 'Other Ashram Products'];
      if (!validCategories.includes(category)) {
        res.status(400).json({
          success: false,
          message: `Invalid category. Must be one of: ${validCategories.join(', ')}`,
        });
        return;
      }
      updatePayload.category = category;
    }
    if (description !== undefined) updatePayload.description = description;

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (isNaN(numericPrice) || numericPrice < 0) {
        res.status(400).json({
          success: false,
          message: 'Price must be a valid positive number.',
        });
        return;
      }
      updatePayload.price = numericPrice;
    }

    if (unit !== undefined) updatePayload.unit = unit;

    if (stockCount !== undefined) {
      const numericStockCount = Number(stockCount);
      if (isNaN(numericStockCount) || numericStockCount < 0) {
        res.status(400).json({
          success: false,
          message: 'Stock count must be a non-negative number.',
        });
        return;
      }
      updatePayload.stockCount = numericStockCount;
    }

    if (inStock !== undefined) {
      updatePayload.inStock = inStock === 'true' || inStock === true;
    }

    if (isPopular !== undefined) {
      updatePayload.isPopular = isPopular === 'true' || isPopular === true;
    }

    if (purityBadge !== undefined) {
      updatePayload.purityBadge = purityBadge;
    }

    if (isPublished !== undefined) {
      updatePayload.isPublished = isPublished === 'true' || isPublished === true;
    }

    let uploadedFile: UploadedFile | undefined;
    if (req.file) {
      uploadedFile = {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        buffer: req.file.buffer,
        size: req.file.size,
      };
    }

    const updatedProduct = await updateProduct(id, updatePayload, uploadedFile);

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct,
    });
  } catch (error: any) {
    console.error('[PRODUCT CONTROLLER] Error in updateProductHandler:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error while updating product',
    });
  }
}

export async function deleteProductHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Product ID is required.',
      });
      return;
    }

    const result = await deleteProduct(id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
      data: result,
    });
  } catch (error: any) {
    console.error('[PRODUCT CONTROLLER] Error in deleteProductHandler:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error while deleting product',
    });
  }
}
