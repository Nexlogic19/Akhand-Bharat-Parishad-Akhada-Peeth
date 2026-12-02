import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import type { GalleryImageRecord, GalleryStorageStats } from '../../types/admin';

const MAX_FILES = 6;
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface PendingUploadItem {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
  description: string;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const AdminGallery: React.FC = () => {
  const [images, setImages] = useState<GalleryImageRecord[]>([]);
  const [stats, setStats] = useState<GalleryStorageStats>({
    usedBytes: 0,
    limitBytes: 300 * 1024 * 1024,
    remainingBytes: 300 * 1024 * 1024,
    usedPercentage: 0,
    imageCount: 0,
    maxFilesPerUpload: MAX_FILES,
    maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
  });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cleaningOrphans, setCleaningOrphans] = useState(false);

  const [pendingFiles, setPendingFiles] = useState<PendingUploadItem[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Edit metadata modal
  const [editingImage, setEditingImage] = useState<GalleryImageRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState<GalleryImageRecord | null>(null);

  // Toast notification
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetRef = useRef<GalleryImageRecord | null>(null);

  const getAuthToken = () => sessionStorage.getItem('admin_token') || '';

  const showToast = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const fetchGalleryData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/gallery/admin`, {
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setImages(json.data.images || []);
        if (json.data.stats) setStats(json.data.stats);
      } else {
        showToast('error', json.message || 'Failed to load gallery data.');
      }
    } catch {
      showToast('error', 'Network error. Please ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGalleryData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup preview object URLs on unmount
  useEffect(() => {
    return () => {
      pendingFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [pendingFiles]);

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setValidationError(null);

    const incoming = Array.from(fileList);

    if (pendingFiles.length + incoming.length > MAX_FILES) {
      setValidationError(
        `Maximum ${MAX_FILES} images allowed per upload. You currently have ${pendingFiles.length} queued.`
      );
      return;
    }

    const validItems: PendingUploadItem[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(`"${file.name}" is not a supported image (only JPG, PNG, WebP allowed).`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(
          `"${file.name}" is ${formatBytes(file.size)}, which exceeds the 8 MB per-image limit.`
        );
        continue;
      }

      const defaultTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      validItems.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        title: defaultTitle || 'Ashram Moment',
        description: '',
      });
    }

    if (errors.length > 0) {
      setValidationError(errors.join(' '));
    }

    if (validItems.length > 0) {
      setPendingFiles((prev) => [...prev, ...validItems]);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePendingFile = (id: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
    setValidationError(null);
  };

  const clearPendingFiles = () => {
    pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPendingFiles([]);
    setValidationError(null);
  };

  const handleBatchUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingFiles.length === 0) {
      setValidationError('Please select at least 1 image (max 6) to upload.');
      return;
    }

    setUploading(true);
    setValidationError(null);

    try {
      const formData = new FormData();
      const metadata = pendingFiles.map((item) => ({
        title: item.title.trim() || 'Ashram Moment',
        description: item.description.trim(),
        isPublished: true,
      }));

      pendingFiles.forEach((item) => {
        formData.append('images', item.file);
      });
      formData.append('metadata', JSON.stringify(metadata));

      const res = await fetch(`${API_BASE_URL}/api/gallery/admin`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: formData,
      });

      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', json.message || 'Images compressed and uploaded successfully!');
        clearPendingFiles();
        if (json.data?.images) {
          setImages((prev) => [...json.data.images, ...prev]);
        } else {
          await fetchGalleryData();
        }
        if (json.data?.stats) {
          setStats(json.data.stats);
        }
      } else {
        setValidationError(json.message || 'Upload failed.');
        showToast('error', json.message || 'Upload failed.');
      }
    } catch {
      showToast('error', 'Network error while uploading images.');
    } finally {
      setUploading(false);
    }
  };

  const triggerReplace = (img: GalleryImageRecord) => {
    replaceTargetRef.current = img;
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = replaceTargetRef.current;
    e.target.value = '';
    if (!file || !target) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('error', `"${file.name}" is not a supported image (JPG, PNG, WebP only).`);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      showToast(
        'error',
        `"${file.name}" is ${formatBytes(file.size)}, which exceeds the 8 MB limit.`
      );
      return;
    }

    setReplacingId(target.id);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch(`${API_BASE_URL}/api/gallery/admin/${target.id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: formData,
      });

      const json = await res.json();
      if (res.ok && json.success && json.data?.image) {
        setImages((prev) =>
          prev.map((item) => (item.id === target.id ? json.data.image : item))
        );
        if (json.data.stats) setStats(json.data.stats);
        showToast('success', 'Image replaced and old file removed from storage.');
      } else {
        showToast('error', json.message || 'Failed to replace image.');
      }
    } catch {
      showToast('error', 'Network error while replacing image.');
    } finally {
      setReplacingId(null);
      replaceTargetRef.current = null;
    }
  };

  const handleTogglePublish = async (img: GalleryImageRecord) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/gallery/admin/${img.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({ isPublished: !img.isPublished }),
      });

      const json = await res.json();
      if (res.ok && json.success && json.data?.image) {
        setImages((prev) =>
          prev.map((item) => (item.id === img.id ? json.data.image : item))
        );
        showToast(
          'success',
          json.data.image.isPublished
            ? 'Image is now visible on the public gallery.'
            : 'Image hidden from the public gallery.'
        );
      } else {
        showToast('error', json.message || 'Failed to update visibility.');
      }
    } catch {
      showToast('error', 'Network error while updating image.');
    }
  };

  const openEditModal = (img: GalleryImageRecord) => {
    setEditingImage(img);
    setEditTitle(img.title);
    setEditDescription(img.description || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingImage) return;
    if (!editTitle.trim()) {
      showToast('error', 'Title cannot be empty.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/gallery/admin/${editingImage.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok && json.success && json.data?.image) {
        setImages((prev) =>
          prev.map((item) => (item.id === editingImage.id ? json.data.image : item))
        );
        setEditingImage(null);
        showToast('success', 'Image details updated.');
      } else {
        showToast('error', json.message || 'Failed to update image details.');
      }
    } catch {
      showToast('error', 'Network error while saving changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setDeletingId(target.id);

    try {
      const res = await fetch(`${API_BASE_URL}/api/gallery/admin/${target.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setImages((prev) => prev.filter((item) => item.id !== target.id));
        if (json.data?.stats) setStats(json.data.stats);
        setConfirmDelete(null);
        showToast('success', 'Image permanently deleted from storage and database.');
      } else {
        showToast('error', json.message || 'Failed to delete image.');
      }
    } catch {
      showToast('error', 'Network error while deleting image.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCleanupOrphans = async () => {
    setCleaningOrphans(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/gallery/admin/cleanup-orphans`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        if (json.data?.stats) setStats(json.data.stats);
        showToast('success', json.message || 'Storage cleanup completed.');
      } else {
        showToast('error', json.message || 'Cleanup failed.');
      }
    } catch {
      showToast('error', 'Network error during storage cleanup.');
    } finally {
      setCleaningOrphans(false);
    }
  };

  return (
    <AdminLayout>
      {/* Hidden input for replacing individual images */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleReplaceFileSelected}
      />

      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 border text-sm max-w-md ${
            notification.type === 'success'
              ? 'bg-[#15231b] border-emerald-500/40 text-emerald-200'
              : 'bg-[#291415] border-red-500/40 text-red-200'
          }`}
        >
          <span className="material-icons text-lg shrink-0">
            {notification.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      <div className="space-y-6 max-w-6xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 mb-1">
              <Link to="/admin/settings" className="hover:text-[#ee8c2b] transition-colors">
                Settings
              </Link>
              <span>/</span>
              <span className="text-[#ee8c2b]">Gallery Management</span>
            </div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-orange-100 text-[#ee8c2b] rounded-xl inline-flex">
                <span className="material-icons text-xl">photo_library</span>
              </span>
              Gallery Management
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Upload, replace, and manage public Ashram gallery photos stored in Supabase.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCleanupOrphans}
              disabled={cleaningOrphans}
              className="px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50"
              title="Remove any unreferenced files from Supabase Storage"
            >
              <span className="material-icons text-base text-[#ee8c2b]">cleaning_services</span>
              <span>{cleaningOrphans ? 'Cleaning...' : 'Clean Unused Files'}</span>
            </button>
            <Link
              to="/gallery"
              target="_blank"
              className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
            >
              <span>View Live Gallery</span>
              <span className="material-icons text-sm">open_in_new</span>
            </Link>
          </div>
        </div>

        {/* Storage Capacity Widget */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
            <div>
              <h2 className="text-sm font-bold text-stone-800 flex items-center gap-2">
                <span className="material-icons text-[#ee8c2b] text-lg">cloud_done</span>
                Supabase Gallery Storage Capacity
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                All uploads are automatically compressed to WebP (max 1400px) to maximize storage.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-lg font-black text-stone-900">
                {formatBytes(stats.usedBytes)}{' '}
                <span className="text-xs font-semibold text-stone-400">
                  / {formatBytes(stats.limitBytes)}
                </span>
              </div>
              <p className="text-xs font-semibold text-emerald-700">
                {formatBytes(stats.remainingBytes)} remaining • {stats.imageCount} photo
                {stats.imageCount === 1 ? '' : 's'} stored
              </p>
            </div>
          </div>

          <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                stats.usedPercentage > 85
                  ? 'bg-red-500'
                  : stats.usedPercentage > 65
                  ? 'bg-amber-500'
                  : 'bg-[#ee8c2b]'
              }`}
              style={{ width: `${Math.min(100, Math.max(stats.usedPercentage, stats.usedBytes > 0 ? 1.5 : 0))}%` }}
            />
          </div>
        </div>

        {/* Upload New Images Section */}
        <form
          onSubmit={handleBatchUpload}
          className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-stone-900">Upload Gallery Images</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Select up to <strong>6 images</strong> per upload • Max <strong>8 MB</strong> per image (JPG, PNG, WebP)
              </p>
            </div>
            {pendingFiles.length > 0 && (
              <button
                type="button"
                onClick={clearPendingFiles}
                className="text-xs font-semibold text-red-600 hover:text-red-700 self-start sm:self-auto"
              >
                Clear Selection ({pendingFiles.length})
              </button>
            )}
          </div>

          {/* Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesSelected(e.dataTransfer.files);
            }}
            className="border-2 border-dashed border-stone-300 hover:border-[#ee8c2b] bg-[#fcfaf8] hover:bg-orange-50/40 rounded-2xl p-8 text-center cursor-pointer transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
            <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#ee8c2b] flex items-center justify-center mx-auto mb-3">
              <span className="material-icons text-2xl">add_photo_alternate</span>
            </div>
            <p className="text-sm font-bold text-stone-800">
              Click to select images or drag &amp; drop here
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Up to 6 images at a time • Max 8 MB each • Auto-optimized before saving
            </p>
          </div>

          {validationError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-start gap-2.5">
              <span className="material-icons text-base text-red-600 shrink-0">warning</span>
              <span>{validationError}</span>
            </div>
          )}

          {/* Pending Queue Previews */}
          {pendingFiles.length > 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingFiles.map((item) => (
                  <div
                    key={item.id}
                    className="border border-stone-200 rounded-xl p-3 bg-stone-50/60 space-y-2.5 relative"
                  >
                    <button
                      type="button"
                      onClick={() => removePendingFile(item.id)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition-colors z-10"
                      title="Remove from queue"
                    >
                      <span className="material-icons text-sm">close</span>
                    </button>
                    <div className="aspect-video rounded-lg overflow-hidden bg-stone-200">
                      <img
                        src={item.previewUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-[11px] font-semibold text-stone-500 flex justify-between">
                      <span className="truncate max-w-[160px]">{item.file.name}</span>
                      <span>{formatBytes(item.file.size)}</span>
                    </div>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        setPendingFiles((prev) =>
                          prev.map((p) => (p.id === item.id ? { ...p, title: e.target.value } : p))
                        )
                      }
                      placeholder="Image title"
                      className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                    />
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        setPendingFiles((prev) =>
                          prev.map((p) =>
                            p.id === item.id ? { ...p, description: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Short caption (optional)"
                      className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-6 py-2.5 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-sm font-bold shadow-sm transition-colors flex items-center gap-2 disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Compressing &amp; Uploading...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-icons text-base">cloud_upload</span>
                      <span>
                        Upload {pendingFiles.length} Image{pendingFiles.length > 1 ? 's' : ''}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Uploaded Gallery Grid */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-900">
              Uploaded Gallery Photos ({images.length})
            </h2>
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-stone-400">
              <div className="w-9 h-9 border-3 border-[#ee8c2b] border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm font-medium">Loading gallery images...</p>
            </div>
          ) : images.length === 0 ? (
            <div className="py-14 text-center border border-dashed border-stone-200 rounded-2xl bg-[#fcfaf8]">
              <span className="material-icons text-4xl text-stone-300 mb-2">collections</span>
              <p className="text-sm font-bold text-stone-700">No gallery images uploaded yet</p>
              <p className="text-xs text-stone-500 mt-1">
                Use the uploader above to add up to 6 photos at a time.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {images.map((img) => {
                const isReplacing = replacingId === img.id;
                return (
                  <div
                    key={img.id}
                    className="border border-stone-200 rounded-2xl overflow-hidden bg-white shadow-xs flex flex-col"
                  >
                    <div className="relative aspect-square bg-stone-100 overflow-hidden">
                      <img
                        src={img.imageUrl}
                        alt={img.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      {isReplacing && (
                        <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white text-xs font-bold gap-2">
                          <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Replacing...</span>
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${
                            img.isPublished
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-700 text-stone-200'
                          }`}
                        >
                          {img.isPublished ? 'Published' : 'Hidden'}
                        </span>
                      </div>
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-semibold">
                        {formatBytes(img.fileSizeBytes)}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-bold text-sm text-stone-900 truncate">{img.title}</h3>
                        <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">
                          {img.description || 'No description'}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-stone-100 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => triggerReplace(img)}
                          disabled={isReplacing}
                          className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#c96e15] text-xs font-bold flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
                        >
                          <span className="material-icons text-sm">swap_horiz</span>
                          <span>Replace</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(img)}
                          className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                        >
                          <span className="material-icons text-sm">edit</span>
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(img)}
                          className="px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                        >
                          <span className="material-icons text-sm">
                            {img.isPublished ? 'visibility_off' : 'visibility'}
                          </span>
                          <span>{img.isPublished ? 'Hide' : 'Show'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(img)}
                          className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                        >
                          <span className="material-icons text-sm">delete</span>
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Metadata Modal */}
      {editingImage && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-bold text-stone-900">Edit Image Details</h3>
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                Title
              </label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingImage(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-xs font-bold disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <span className="material-icons">delete_forever</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">Delete Gallery Image?</h3>
                <p className="text-xs text-stone-500">
                  This permanently removes "{confirmDelete.title}" from Supabase Storage and the website.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={Boolean(deletingId)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={Boolean(deletingId)}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-60"
              >
                {deletingId ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminGallery;
