import crypto from 'crypto';
import sharp from 'sharp';
import { supabaseAdmin } from '../config/supabase.js';

export const GALLERY_BUCKET = 'gallery-images';
export const MAX_UPLOAD_FILES = 6;
export const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB per image
export const GALLERY_MAX_STORAGE_BYTES =
  Number(process.env.GALLERY_MAX_STORAGE_BYTES) || 300 * 1024 * 1024; // 300 MB default

export interface GalleryImageRecord {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  imagePath: string;
  fileSizeBytes: number;
  mimeType: string;
  width?: number;
  height?: number;
  displayOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GalleryStorageStats {
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  usedPercentage: number;
  imageCount: number;
  maxFilesPerUpload: number;
  maxFileSizeBytes: number;
}

export interface UploadedGalleryFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

export interface GalleryUploadMetadata {
  title?: string;
  description?: string;
  isPublished?: boolean;
}

export interface UpdateGalleryImageInput {
  title?: string;
  description?: string;
  displayOrder?: number;
  isPublished?: boolean;
}

let bucketVerified = false;

/**
 * Ensures the `gallery-images` bucket exists and is public.
 */
async function ensureGalleryBucket(): Promise<string> {
  if (bucketVerified) return GALLERY_BUCKET;

  try {
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (!error && buckets) {
      const exists = buckets.some((b) => b.name === GALLERY_BUCKET);
      if (!exists) {
        const { error: createError } = await supabaseAdmin.storage.createBucket(GALLERY_BUCKET, {
          public: true,
          fileSizeLimit: MAX_FILE_SIZE_BYTES,
          allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        });
        if (createError) {
          console.warn('[GALLERY SERVICE] Bucket creation note:', createError.message);
        }
      }
      bucketVerified = true;
    }
  } catch (err) {
    console.warn('[GALLERY SERVICE] Bucket verification warning:', err);
  }

  return GALLERY_BUCKET;
}

function mapRowToGalleryImage(row: any): GalleryImageRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    imageUrl: row.image_url,
    imagePath: row.image_path,
    fileSizeBytes: Number(row.file_size_bytes) || 0,
    mimeType: row.mime_type || 'image/webp',
    width: row.width ? Number(row.width) : undefined,
    height: row.height ? Number(row.height) : undefined,
    displayOrder: Number(row.display_order) || 0,
    isPublished: Boolean(row.is_published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Compresses and optimizes an uploaded image buffer into WebP (max 1400px longest side).
 * Strips EXIF/GPS metadata after auto-orienting, and steps quality down if still > 500 KB.
 */
async function compressImageBuffer(buffer: Buffer): Promise<{
  buffer: Buffer;
  width: number;
  height: number;
  mimeType: string;
}> {
  const pipeline = sharp(buffer)
    .rotate()
    .resize({
      width: 1400,
      height: 1400,
      fit: 'inside',
      withoutEnlargement: true,
    });

  let { data, info } = await pipeline
    .clone()
    .webp({ quality: 80, effort: 5 })
    .toBuffer({ resolveWithObject: true });

  // Safety net: if an unusually dense image exceeds 500 KB, compress slightly further
  if (data.length > 500 * 1024) {
    const recompressed = await pipeline
      .clone()
      .webp({ quality: 70, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    data = recompressed.data;
    info = recompressed.info;
  }

  return {
    buffer: data,
    width: info.width,
    height: info.height,
    mimeType: 'image/webp',
  };
}

/**
 * Calculates total used and remaining gallery storage from Supabase DB.
 */
export async function getGalleryStorageStats(): Promise<GalleryStorageStats> {
  const { data, error } = await supabaseAdmin
    .from('gallery_images')
    .select('file_size_bytes');

  if (error) {
    console.error('[GALLERY SERVICE] Error fetching storage stats:', error.message);
    throw new Error(`Failed to fetch gallery storage stats: ${error.message}`);
  }

  const rows = data || [];
  const usedBytes = rows.reduce((sum, row) => sum + (Number(row.file_size_bytes) || 0), 0);
  const remainingBytes = Math.max(0, GALLERY_MAX_STORAGE_BYTES - usedBytes);
  const usedPercentage =
    GALLERY_MAX_STORAGE_BYTES > 0
      ? Math.min(100, Number(((usedBytes / GALLERY_MAX_STORAGE_BYTES) * 100).toFixed(2)))
      : 0;

  return {
    usedBytes,
    limitBytes: GALLERY_MAX_STORAGE_BYTES,
    remainingBytes,
    usedPercentage,
    imageCount: rows.length,
    maxFilesPerUpload: MAX_UPLOAD_FILES,
    maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
  };
}

/**
 * Fetches published gallery images for the public website.
 */
export async function getPublicGalleryImages(): Promise<GalleryImageRecord[]> {
  const { data, error } = await supabaseAdmin
    .from('gallery_images')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[GALLERY SERVICE] Error fetching public gallery images:', error.message);
    throw new Error(`Failed to load gallery images: ${error.message}`);
  }

  return (data || []).map(mapRowToGalleryImage);
}

/**
 * Fetches all gallery images and storage stats for the Admin Panel.
 */
export async function getAdminGalleryData(): Promise<{
  images: GalleryImageRecord[];
  stats: GalleryStorageStats;
}> {
  const { data, error } = await supabaseAdmin
    .from('gallery_images')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[GALLERY SERVICE] Error fetching admin gallery images:', error.message);
    throw new Error(`Failed to load admin gallery: ${error.message}`);
  }

  const images = (data || []).map(mapRowToGalleryImage);
  const usedBytes = images.reduce((sum, img) => sum + img.fileSizeBytes, 0);
  const remainingBytes = Math.max(0, GALLERY_MAX_STORAGE_BYTES - usedBytes);
  const usedPercentage =
    GALLERY_MAX_STORAGE_BYTES > 0
      ? Math.min(100, Number(((usedBytes / GALLERY_MAX_STORAGE_BYTES) * 100).toFixed(2)))
      : 0;

  return {
    images,
    stats: {
      usedBytes,
      limitBytes: GALLERY_MAX_STORAGE_BYTES,
      remainingBytes,
      usedPercentage,
      imageCount: images.length,
      maxFilesPerUpload: MAX_UPLOAD_FILES,
      maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
    },
  };
}

function deriveTitleFromFilename(filename: string): string {
  const base = filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
  return base || 'Ashram Moment';
}

/**
 * Validates, compresses, and uploads up to 6 gallery images atomically.
 * Rolls back storage uploads if database insertion fails.
 */
export async function uploadGalleryImages(
  files: UploadedGalleryFile[],
  metadataList: GalleryUploadMetadata[] = []
): Promise<{ images: GalleryImageRecord[]; stats: GalleryStorageStats }> {
  if (!files || files.length === 0) {
    throw new Error('Please select at least one image to upload.');
  }

  if (files.length > MAX_UPLOAD_FILES) {
    throw new Error(`You can upload a maximum of ${MAX_UPLOAD_FILES} images at a time.`);
  }

  for (const file of files) {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`"${file.originalname}" exceeds the maximum allowed size of 8 MB.`);
    }
  }

  const bucket = await ensureGalleryBucket();

  // 1. Compress all images in memory first and validate actual image binary headers
  const processed = await Promise.all(
    files.map(async (file, idx) => {
      try {
        const compressed = await compressImageBuffer(file.buffer);
        const meta = metadataList[idx] || {};
        return {
          title: meta.title?.trim() || deriveTitleFromFilename(file.originalname),
          description: meta.description?.trim() || '',
          isPublished: meta.isPublished ?? true,
          ...compressed,
        };
      } catch {
        throw new Error(`"${file.originalname}" is not a valid or supported image file.`);
      }
    })
  );

  // 2. Check storage quota before uploading anything to Supabase Storage
  const currentStats = await getGalleryStorageStats();
  const batchBytes = processed.reduce((sum, item) => sum + item.buffer.length, 0);

  if (currentStats.usedBytes + batchBytes > currentStats.limitBytes) {
    const remainingMb = (currentStats.remainingBytes / (1024 * 1024)).toFixed(2);
    const neededMb = (batchBytes / (1024 * 1024)).toFixed(2);
    throw new Error(
      `Storage limit exceeded. Needed ${neededMb} MB after compression, but only ${remainingMb} MB remains.`
    );
  }

  // 3. Upload each compressed WebP image to Supabase Storage
  const uploadedPaths: string[] = [];
  const dbRowsToInsert: Array<Record<string, any>> = [];

  try {
    for (const item of processed) {
      const uniquePath = `uploads/${crypto.randomUUID()}-${Date.now()}.webp`;

      const { error: uploadError } = await supabaseAdmin.storage
        .from(bucket)
        .upload(uniquePath, item.buffer, {
          contentType: item.mimeType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Failed to upload "${item.title}": ${uploadError.message}`);
      }

      uploadedPaths.push(uniquePath);

      const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(uniquePath);

      dbRowsToInsert.push({
        title: item.title,
        description: item.description,
        image_url: urlData.publicUrl,
        image_path: uniquePath,
        file_size_bytes: item.buffer.length,
        mime_type: item.mimeType,
        width: item.width,
        height: item.height,
        is_published: item.isPublished,
      });
    }

    // 4. Insert all rows into Supabase DB
    const { data: insertedRows, error: insertError } = await supabaseAdmin
      .from('gallery_images')
      .insert(dbRowsToInsert)
      .select();

    if (insertError || !insertedRows) {
      throw new Error(`Database error: ${insertError?.message || 'Failed to save image records.'}`);
    }

    const updatedStats = await getGalleryStorageStats();
    return {
      images: insertedRows.map(mapRowToGalleryImage),
      stats: updatedStats,
    };
  } catch (err) {
    // Rollback any uploaded files on partial failure so no orphans remain
    if (uploadedPaths.length > 0) {
      await supabaseAdmin.storage.from(bucket).remove(uploadedPaths).catch((cleanupErr) => {
        console.error('[GALLERY SERVICE] Rollback storage cleanup error:', cleanupErr);
      });
    }
    throw err;
  }
}

/**
 * Updates metadata and/or safely replaces an existing gallery image.
 * Upload new -> update DB -> delete old (guarantees zero broken links or orphans on failure).
 */
export async function updateGalleryImage(
  id: string,
  input: UpdateGalleryImageInput,
  newFile?: UploadedGalleryFile
): Promise<{ image: GalleryImageRecord; stats: GalleryStorageStats }> {
  const bucket = await ensureGalleryBucket();

  // 1. Fetch existing record
  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('gallery_images')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existing) {
    throw new Error('Gallery image not found.');
  }

  let newPath: string | null = null;
  let newUrl: string | null = null;
  let newSizeBytes: number | null = null;
  let newWidth: number | undefined;
  let newHeight: number | undefined;

  if (newFile) {
    if (newFile.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`"${newFile.originalname}" exceeds the maximum allowed size of 8 MB.`);
    }

    let compressed;
    try {
      compressed = await compressImageBuffer(newFile.buffer);
    } catch {
      throw new Error(`"${newFile.originalname}" is not a valid or supported image file.`);
    }

    // Check quota accounting for the old file being replaced
    const currentStats = await getGalleryStorageStats();
    const oldSizeBytes = Number(existing.file_size_bytes) || 0;
    const projectedUsed = currentStats.usedBytes - oldSizeBytes + compressed.buffer.length;

    if (projectedUsed > currentStats.limitBytes) {
      throw new Error('Replacing this image would exceed the allocated gallery storage limit.');
    }

    newPath = `uploads/${id}-${Date.now()}.webp`;
    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(newPath, compressed.buffer, {
        contentType: compressed.mimeType,
        cacheControl: '31536000',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Failed to upload replacement image: ${uploadError.message}`);
    }

    const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(newPath);
    newUrl = urlData.publicUrl;
    newSizeBytes = compressed.buffer.length;
    newWidth = compressed.width;
    newHeight = compressed.height;
  }

  // 2. Update database record
  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };

  if (input.title !== undefined) updatePayload.title = input.title.trim() || existing.title;
  if (input.description !== undefined) updatePayload.description = input.description.trim();
  if (input.displayOrder !== undefined) updatePayload.display_order = Number(input.displayOrder);
  if (input.isPublished !== undefined) updatePayload.is_published = Boolean(input.isPublished);

  if (newPath && newUrl && newSizeBytes !== null) {
    updatePayload.image_url = newUrl;
    updatePayload.image_path = newPath;
    updatePayload.file_size_bytes = newSizeBytes;
    updatePayload.mime_type = 'image/webp';
    if (newWidth) updatePayload.width = newWidth;
    if (newHeight) updatePayload.height = newHeight;
  }

  const { data: updatedRow, error: updateError } = await supabaseAdmin
    .from('gallery_images')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedRow) {
    // Rollback newly uploaded image if DB update fails
    if (newPath) {
      await supabaseAdmin.storage.from(bucket).remove([newPath]).catch((err) => {
        console.error('[GALLERY SERVICE] Failed to rollback replacement image:', err);
      });
    }
    throw new Error(`Failed to update gallery image: ${updateError?.message || 'Unknown error'}`);
  }

  // 3. Only AFTER DB update succeeds, delete the old image from Supabase Storage
  if (newPath && existing.image_path && existing.image_path !== newPath) {
    const { error: removeError } = await supabaseAdmin.storage
      .from(bucket)
      .remove([existing.image_path]);

    if (removeError) {
      console.warn(
        `[GALLERY SERVICE] Old image "${existing.image_path}" could not be removed immediately:`,
        removeError.message
      );
    }
  }

  const stats = await getGalleryStorageStats();
  return {
    image: mapRowToGalleryImage(updatedRow),
    stats,
  };
}

/**
 * Permanently deletes a gallery image from DB and Supabase Storage.
 */
export async function deleteGalleryImage(id: string): Promise<{ stats: GalleryStorageStats }> {
  const bucket = await ensureGalleryBucket();

  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('gallery_images')
    .select('id, image_path')
    .eq('id', id)
    .single();

  if (fetchError || !existing) {
    throw new Error('Gallery image not found.');
  }

  const { error: deleteError } = await supabaseAdmin
    .from('gallery_images')
    .delete()
    .eq('id', id);

  if (deleteError) {
    throw new Error(`Failed to delete gallery record: ${deleteError.message}`);
  }

  if (existing.image_path) {
    const { error: storageError } = await supabaseAdmin.storage
      .from(bucket)
      .remove([existing.image_path]);

    if (storageError) {
      console.warn(
        `[GALLERY SERVICE] Storage file "${existing.image_path}" removal warning:`,
        storageError.message
      );
    }
  }

  const stats = await getGalleryStorageStats();
  return { stats };
}

/**
 * Scans `gallery-images/uploads` and deletes any orphaned files not referenced in `gallery_images`.
 */
export async function cleanupOrphanedGalleryFiles(): Promise<{
  removedCount: number;
  stats: GalleryStorageStats;
}> {
  const bucket = await ensureGalleryBucket();

  const { data: dbRows, error: dbError } = await supabaseAdmin
    .from('gallery_images')
    .select('image_path');

  if (dbError) {
    throw new Error(`Failed to query gallery records: ${dbError.message}`);
  }

  const activePaths = new Set((dbRows || []).map((r) => r.image_path));

  const { data: storageObjects, error: listError } = await supabaseAdmin.storage
    .from(bucket)
    .list('uploads', { limit: 1000 });

  if (listError) {
    throw new Error(`Failed to list storage objects: ${listError.message}`);
  }

  const orphanPaths = (storageObjects || [])
    .filter((obj) => obj.name && obj.name !== '.emptyFolderPlaceholder')
    .map((obj) => `uploads/${obj.name}`)
    .filter((fullPath) => !activePaths.has(fullPath));

  if (orphanPaths.length > 0) {
    const { error: removeError } = await supabaseAdmin.storage
      .from(bucket)
      .remove(orphanPaths);

    if (removeError) {
      throw new Error(`Failed to remove orphaned files: ${removeError.message}`);
    }
  }

  const stats = await getGalleryStorageStats();
  return {
    removedCount: orphanPaths.length,
    stats,
  };
}
