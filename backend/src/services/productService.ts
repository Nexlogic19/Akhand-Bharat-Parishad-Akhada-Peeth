import { supabaseAdmin } from '../config/supabase.js';

export interface ProductRecord {
  id: string;
  name: string;
  hindiName?: string;
  category: 'Dairy Products' | 'Cow Dung Products' | 'Other Ashram Products';
  description: string;
  price: number;
  unit: string;
  image: string;
  imagePath: string;
  inStock: boolean;
  stockCount: number;
  isPopular?: boolean;
  purityBadge?: string;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProductInput {
  name: string;
  hindiName?: string;
  category: 'Dairy Products' | 'Cow Dung Products' | 'Other Ashram Products';
  description: string;
  price: number;
  unit: string;
  inStock: boolean;
  stockCount: number;
  isPopular?: boolean;
  purityBadge?: string;
  isPublished?: boolean;
}

export interface UpdateProductInput {
  name?: string;
  hindiName?: string;
  category?: 'Dairy Products' | 'Cow Dung Products' | 'Other Ashram Products';
  description?: string;
  price?: number;
  unit?: string;
  inStock?: boolean;
  stockCount?: number;
  isPopular?: boolean;
  purityBadge?: string;
  isPublished?: boolean;
}

export interface UploadedFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

let activeBucket: string | null = null;

async function getStorageBucket(): Promise<string> {
  if (activeBucket) return activeBucket;

  try {
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    if (buckets && buckets.length > 0) {
      const found = buckets.find((b) => b.name === 'product-image' || b.name === 'product-images');
      if (found) {
        activeBucket = found.name;
        return activeBucket;
      }
    }
  } catch (err) {
    console.warn('[PRODUCT SERVICE] Could not query buckets list:', err);
  }

  activeBucket = 'product-image';
  return activeBucket;
}

function mapDbRowToProduct(row: any): ProductRecord {
  return {
    id: row.id,
    name: row.name,
    hindiName: row.hindi_name || undefined,
    category: row.category,
    description: row.description,
    price: Number(row.price),
    unit: row.unit,
    image: row.image_url,
    imagePath: row.image_path,
    inStock: Boolean(row.in_stock),
    stockCount: Number(row.stock_count),
    isPopular: Boolean(row.is_popular),
    purityBadge: row.purity_badge || undefined,
    isPublished: Boolean(row.is_published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Fetches all published products for public catalog.
 */
export async function getPublicProducts(): Promise<ProductRecord[]> {
  const { data, error } = await supabaseAdmin
    .from('products')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[PRODUCT SERVICE] Error fetching public products:', error.message);
    throw new Error('Failed to retrieve products from database');
  }

  return (data || []).map(mapDbRowToProduct);
}

/**
 * Fetches all products (including drafts) for admin management portal.
 */
export async function getAllAdminProducts(): Promise<ProductRecord[]> {
  const { data, error } = await supabaseAdmin
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[PRODUCT SERVICE] Error fetching admin products:', error.message);
    throw new Error('Failed to retrieve products from database');
  }

  return (data || []).map(mapDbRowToProduct);
}

/**
 * Creates a new product with an uploaded image.
 */
export async function createProduct(
  input: CreateProductInput,
  imageFile: UploadedFile
): Promise<ProductRecord> {
  if (!imageFile || !imageFile.buffer) {
    throw new Error('Product image is required');
  }

  // 1. Upload image to Supabase Storage
  const bucket = await getStorageBucket();
  const fileExt = imageFile.originalname.split('.').pop()?.toLowerCase() || 'jpg';
  const fileName = `products/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from(bucket)
    .upload(fileName, imageFile.buffer, {
      contentType: imageFile.mimetype,
      upsert: false,
    });

  if (uploadError) {
    console.error('[PRODUCT SERVICE] Storage upload error:', uploadError.message);
    throw new Error(`Failed to upload product image to storage: ${uploadError.message}`);
  }

  // 2. Get public URL for uploaded file
  const { data: urlData } = supabaseAdmin.storage
    .from(bucket)
    .getPublicUrl(fileName);

  const publicUrl = urlData.publicUrl;

  // 3. Insert record into PostgreSQL products table
  const insertPayload = {
    name: input.name.trim(),
    hindi_name: input.hindiName ? input.hindiName.trim() : null,
    category: input.category,
    description: input.description.trim(),
    price: Number(input.price),
    unit: input.unit.trim(),
    image_url: publicUrl,
    image_path: fileName,
    in_stock: input.inStock,
    stock_count: Number(input.stockCount),
    is_popular: Boolean(input.isPopular),
    purity_badge: input.purityBadge ? input.purityBadge.trim() : null,
    is_published: input.isPublished ?? true,
  };

  const { data: insertedData, error: insertError } = await supabaseAdmin
    .from('products')
    .insert(insertPayload)
    .select()
    .single();

  if (insertError) {
    console.error('[PRODUCT SERVICE] Database insert error:', insertError.message);
    // Cleanup uploaded storage image if database insertion fails
    await supabaseAdmin.storage.from(bucket).remove([fileName]);
    throw new Error(`Failed to save product details: ${insertError.message}`);
  }

  return mapDbRowToProduct(insertedData);
}

/**
 * Updates an existing product, optionally replacing its image.
 */
export async function updateProduct(
  id: string,
  input: UpdateProductInput,
  newImageFile?: UploadedFile
): Promise<ProductRecord> {
  // 1. Fetch current product to check existence and retrieve old image path
  const bucket = await getStorageBucket();
  const { data: currentProduct, error: fetchError } = await supabaseAdmin
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !currentProduct) {
    throw new Error('Product not found');
  }

  let newImagePath: string | null = null;
  let newImageUrl: string | null = null;

  // 2. Upload new image if provided
  if (newImageFile && newImageFile.buffer) {
    const fileExt = newImageFile.originalname.split('.').pop()?.toLowerCase() || 'jpg';
    newImagePath = `products/${id}-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(newImagePath, newImageFile.buffer, {
        contentType: newImageFile.mimetype,
        upsert: false,
      });

    if (uploadError) {
      console.error('[PRODUCT SERVICE] New image upload error:', uploadError.message);
      throw new Error(`Failed to upload replacement image: ${uploadError.message}`);
    }

    const { data: urlData } = supabaseAdmin.storage
      .from(bucket)
      .getPublicUrl(newImagePath);

    newImageUrl = urlData.publicUrl;
  }

  // 3. Prepare update payload
  const updatePayload: Record<string, any> = {};
  if (input.name !== undefined) updatePayload.name = input.name.trim();
  if (input.hindiName !== undefined) updatePayload.hindi_name = input.hindiName ? input.hindiName.trim() : null;
  if (input.category !== undefined) updatePayload.category = input.category;
  if (input.description !== undefined) updatePayload.description = input.description.trim();
  if (input.price !== undefined) updatePayload.price = Number(input.price);
  if (input.unit !== undefined) updatePayload.unit = input.unit.trim();
  if (input.inStock !== undefined) updatePayload.in_stock = input.inStock;
  if (input.stockCount !== undefined) updatePayload.stock_count = Number(input.stockCount);
  if (input.isPopular !== undefined) updatePayload.is_popular = Boolean(input.isPopular);
  if (input.purityBadge !== undefined) updatePayload.purity_badge = input.purityBadge ? input.purityBadge.trim() : null;
  if (input.isPublished !== undefined) updatePayload.is_published = Boolean(input.isPublished);

  if (newImageUrl && newImagePath) {
    updatePayload.image_url = newImageUrl;
    updatePayload.image_path = newImagePath;
  }

  // 4. Update row in database
  const { data: updatedData, error: updateError } = await supabaseAdmin
    .from('products')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    console.error('[PRODUCT SERVICE] Database update error:', updateError.message);
    // If we uploaded a new image, clean it up since DB update failed
    if (newImagePath) {
      await supabaseAdmin.storage.from(bucket).remove([newImagePath]);
    }
    throw new Error(`Failed to update product: ${updateError.message}`);
  }

  // 5. Clean up old image if a new image was successfully uploaded and old image wasn't local
  if (newImagePath && currentProduct.image_path && !currentProduct.image_path.startsWith('local:')) {
    try {
      await supabaseAdmin.storage.from(bucket).remove([currentProduct.image_path]);
    } catch (cleanupErr) {
      console.warn('[PRODUCT SERVICE] Failed to remove previous image from storage:', cleanupErr);
    }
  }

  return mapDbRowToProduct(updatedData);
}

/**
 * Deletes a product and removes its associated storage image.
 */
export async function deleteProduct(id: string): Promise<{ success: boolean; id: string }> {
  const bucket = await getStorageBucket();
  // 1. Fetch product to obtain image path
  const { data: currentProduct, error: fetchError } = await supabaseAdmin
    .from('products')
    .select('id, image_path')
    .eq('id', id)
    .single();

  if (fetchError || !currentProduct) {
    throw new Error('Product not found');
  }

  // 2. Delete database record first
  const { error: deleteError } = await supabaseAdmin
    .from('products')
    .delete()
    .eq('id', id);

  if (deleteError) {
    console.error('[PRODUCT SERVICE] Database delete error:', deleteError.message);
    throw new Error(`Failed to delete product record: ${deleteError.message}`);
  }

  // 3. Remove image from storage if it is stored in Supabase
  if (currentProduct.image_path && !currentProduct.image_path.startsWith('local:')) {
    try {
      await supabaseAdmin.storage.from(bucket).remove([currentProduct.image_path]);
    } catch (storageErr) {
      console.warn('[PRODUCT SERVICE] Warning: could not delete storage file:', storageErr);
    }
  }

  return { success: true, id };
}
