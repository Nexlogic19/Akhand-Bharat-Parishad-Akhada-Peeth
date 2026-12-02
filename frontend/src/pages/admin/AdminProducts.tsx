import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import type { Product, ProductCategory } from '../../types/product';
import { formatINR } from '../../data/mockProductsData';

interface ProductFormData {
  name: string;
  hindiName: string;
  category: ProductCategory;
  description: string;
  price: string;
  unit: string;
  stockCount: string;
  inStock: boolean;
  isPublished: boolean;
  isPopular: boolean;
  purityBadge: string;
}

const initialFormData: ProductFormData = {
  name: '',
  hindiName: '',
  category: 'Dairy Products',
  description: '',
  price: '',
  unit: '',
  stockCount: '10',
  inStock: true,
  isPublished: true,
  isPopular: false,
  purityBadge: '',
};

export const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(initialFormData);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete modal state
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Fetch admin products from backend
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE_URL}/api/products/admin`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setProducts(data.data || []);
      } else {
        showNotification('error', data.message || 'Failed to fetch products');
      }
    } catch {
      showNotification('error', 'Unable to reach backend server. Please verify backend is running on port 5000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Filter products by search and category
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.hindiName && p.hindiName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormData(initialFormData);
    setSelectedFile(null);
    setPreviewUrl(null);
    setFormErrors({});
    setIsFormOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      hindiName: product.hindiName || '',
      category: product.category,
      description: product.description,
      price: product.price.toString(),
      unit: product.unit,
      stockCount: product.stockCount.toString(),
      inStock: product.inStock,
      isPublished: product.isPublished ?? true,
      isPopular: Boolean(product.isPopular),
      purityBadge: product.purityBadge || '',
    });
    setSelectedFile(null);
    setPreviewUrl(product.image); // Initial preview is existing image URL
    setFormErrors({});
    setIsFormOpen(true);
  };

  // Close Form Modal & Cleanup
  const handleCloseForm = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setIsFormOpen(false);
    setEditingProduct(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    setFormErrors({});
  };

  // Handle Image Selection (Local Preview only - no instant upload)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormErrors((prev) => ({ ...prev, image: 'Please select a valid image file (JPG, PNG, WebP).' }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormErrors((prev) => ({ ...prev, image: 'Image size must be less than 5MB.' }));
      return;
    }

    // Revoke previous blob URL if exists
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFormErrors((prev) => {
      const copy = { ...prev };
      delete copy.image;
      return copy;
    });
  };

  // Validate form fields
  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) errors.name = 'Product name is required';
    if (!formData.description.trim()) errors.description = 'Product description is required';
    if (!formData.unit.trim()) errors.unit = 'Unit or measurement is required';

    const numPrice = Number(formData.price);
    if (!formData.price || isNaN(numPrice) || numPrice < 0) {
      errors.price = 'Please enter a valid price (₹)';
    }

    const numStock = Number(formData.stockCount);
    if (!formData.stockCount || isNaN(numStock) || numStock < 0) {
      errors.stockCount = 'Please enter a valid stock quantity';
    }

    // On create, an image is required
    if (!editingProduct && !selectedFile) {
      errors.image = 'Product image is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Create or Edit Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    const token = sessionStorage.getItem('admin_token');

    try {
      const payload = new FormData();
      payload.append('name', formData.name.trim());
      if (formData.hindiName.trim()) payload.append('hindiName', formData.hindiName.trim());
      payload.append('category', formData.category);
      payload.append('description', formData.description.trim());
      payload.append('price', formData.price);
      payload.append('unit', formData.unit.trim());
      payload.append('stockCount', formData.stockCount);
      payload.append('inStock', String(formData.inStock));
      payload.append('isPublished', String(formData.isPublished));
      payload.append('isPopular', String(formData.isPopular));
      if (formData.purityBadge.trim()) payload.append('purityBadge', formData.purityBadge.trim());

      if (selectedFile) {
        payload.append('image', selectedFile);
      }

      const url = editingProduct
        ? `${API_BASE_URL}/api/products/admin/${editingProduct.id}`
        : `${API_BASE_URL}/api/products/admin`;

      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: payload,
      });

      const data = await res.json();

      if (res.ok && data.success) {
        showNotification(
          'success',
          editingProduct ? 'Product updated successfully.' : 'New product created and published successfully.'
        );
        handleCloseForm();
        fetchProducts(); // Refresh list
      } else {
        showNotification('error', data.message || 'Failed to save product');
      }
    } catch {
      showNotification('error', 'Error connecting to the backend server.');
    } finally {
      setSubmitting(false);
    }
  };

  // Quick toggle publication status directly from table
  const handleTogglePublish = async (product: Product) => {
    const token = sessionStorage.getItem('admin_token');
    const newStatus = !product.isPublished;

    try {
      const payload = new FormData();
      payload.append('isPublished', String(newStatus));

      const res = await fetch(`${API_BASE_URL}/api/products/admin/${product.id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: payload,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, isPublished: newStatus } : p))
        );
        showNotification('success', `Product is now ${newStatus ? 'Published' : 'Draft (Unpublished)'}.`);
      } else {
        showNotification('error', data.message || 'Failed to update publication status');
      }
    } catch {
      showNotification('error', 'Connection error while updating status');
    }
  };

  // Quick toggle stock status directly from table
  const handleToggleStock = async (product: Product) => {
    const token = sessionStorage.getItem('admin_token');
    const newStock = !product.inStock;

    try {
      const payload = new FormData();
      payload.append('inStock', String(newStock));

      const res = await fetch(`${API_BASE_URL}/api/products/admin/${product.id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: payload,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, inStock: newStock } : p))
        );
        showNotification('success', `Product marked as ${newStock ? 'In Stock' : 'Out of Stock'}.`);
      } else {
        showNotification('error', data.message || 'Failed to update stock status');
      }
    } catch {
      showNotification('error', 'Connection error while updating stock');
    }
  };

  // Delete product action
  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    setIsDeleting(true);
    const token = sessionStorage.getItem('admin_token');

    try {
      const res = await fetch(`${API_BASE_URL}/api/products/admin/${deletingProduct.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showNotification('success', `Product "${deletingProduct.name}" deleted successfully.`);
        setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
        setDeletingProduct(null);
      } else {
        showNotification('error', data.message || 'Failed to delete product');
      }
    } catch {
      showNotification('error', 'Connection error while deleting product');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AdminLayout>
      {/* Toast Notification */}
      {notification && (
        <div
          role="status"
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 text-sm max-w-md border animate-fade-in ${
            notification.type === 'success'
              ? 'bg-[#221910] text-emerald-300 border-emerald-500/30'
              : 'bg-[#221910] text-rose-300 border-rose-500/30'
          }`}
        >
          {notification.type === 'success' ? (
            <svg className="w-5 h-5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-rose-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
          <span>{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="ml-auto text-stone-400 hover:text-white"
          >
            &times;
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ee8c2b]/15 text-[#ee8c2b] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
                Product Inventory Management
              </h2>
              <p className="text-xs text-[#4b5563] mt-0.5">
                Manage ashram products, pricing, Vedic purity tags, stock levels, and publication status.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white text-xs font-bold transition-all shadow-sm shadow-[#ee8c2b]/20"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Add New Product</span>
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs mb-6 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products by title, Hindi name, or keywords..."
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-stone-200 bg-stone-50/50 text-xs text-[#111827] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
          />
          <svg
            className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {(['All', 'Dairy Products', 'Cow Dung Products', 'Other Ashram Products'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#221910] text-white shadow-xs'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-3 border-[#ee8c2b] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-stone-500">Loading ashram products catalog...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-stone-800">No products found</h3>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
              {searchTerm || selectedCategory !== 'All'
                ? 'Try adjusting your search criteria or category filter.'
                : 'Get started by creating your first product using the "Add New Product" button above.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50/80 border-b border-stone-200/80 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Seva Price</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Availability</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-stone-50/50 transition-colors">
                    {/* Product Name & Image */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-12 h-12 rounded-lg object-cover bg-stone-100 border border-stone-200 flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/logo/NGO\'s_logo.svg';
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-stone-900 truncate max-w-xs">{product.name}</h4>
                            {product.isPopular && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                                ★ Popular
                              </span>
                            )}
                          </div>
                          {product.hindiName && (
                            <p className="text-[11px] text-[#ee8c2b] font-medium truncate">{product.hindiName}</p>
                          )}
                          <span className="text-[10px] text-stone-400">{product.unit}</span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700">
                        {product.category}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="py-3.5 px-4 font-bold text-stone-900">
                      {formatINR(product.price)}
                    </td>

                    {/* Stock Count */}
                    <td className="py-3.5 px-4">
                      <span className={`font-semibold ${product.stockCount <= 5 ? 'text-amber-600' : 'text-stone-700'}`}>
                        {product.stockCount} {product.stockCount <= 5 ? '(Low)' : ''}
                      </span>
                    </td>

                    {/* In Stock Toggle */}
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(product)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                          product.inStock
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-stone-100 text-stone-600 border border-stone-200 hover:bg-stone-200'
                        }`}
                        title="Click to toggle availability"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${product.inStock ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                      </button>
                    </td>

                    {/* Publication Status Toggle */}
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(product)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                          product.isPublished
                            ? 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                        }`}
                        title="Click to toggle publication"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${product.isPublished ? 'bg-blue-500' : 'bg-amber-500'}`} />
                        {product.isPublished ? 'Published' : 'Draft'}
                      </button>
                    </td>

                    {/* Action Buttons */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(product)}
                          className="p-1.5 rounded-lg text-stone-600 hover:text-[#ee8c2b] hover:bg-[#ee8c2b]/10 transition-colors"
                          title="Edit Product"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProduct(product)}
                          className="p-1.5 rounded-lg text-stone-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Product"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE & EDIT MODAL */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  {editingProduct ? 'Edit Ashram Product' : 'Add New Ashram Product'}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  {editingProduct
                    ? 'Update pricing, details, stock, or replace cover image.'
                    : 'Fill details below. Image will only be uploaded upon form submission.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseForm}
                className="p-2 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Product Name & Hindi Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Product Title (English) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Pure Cow Ghee (Shuddh Gau Ghee)"
                    className="w-full h-10 px-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                  />
                  {formErrors.name && <p className="text-[11px] text-red-500 mt-1">{formErrors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Hindi Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.hindiName}
                    onChange={(e) => setFormData({ ...formData, hindiName: e.target.value })}
                    placeholder="e.g. à¤¶à¥à¤¦à¥à¤§ à¤¦à¥‡à¤¶à¥€ à¤—à¥Œ à¤˜à¥ƒà¤¤"
                    className="w-full h-10 px-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                  />
                </div>
              </div>

              {/* Category & Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as ProductCategory })}
                    className="w-full h-10 px-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b] bg-white"
                  >
                    <option value="Dairy Products">Dairy Products</option>
                    <option value="Cow Dung Products">Cow Dung Products</option>
                    <option value="Other Ashram Products">Other Ashram Products</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Unit / Quantity Measure <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="e.g. 500 ml, Pack of 10 Pcs, 1 kg"
                    className="w-full h-10 px-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                  />
                  {formErrors.unit && <p className="text-[11px] text-red-500 mt-1">{formErrors.unit}</p>}
                </div>
              </div>

              {/* Price & Stock Count */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Seva Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="e.g. 850"
                    className="w-full h-10 px-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                  />
                  {formErrors.price && <p className="text-[11px] text-red-500 mt-1">{formErrors.price}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Available Stock Count <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={formData.stockCount}
                    onChange={(e) => setFormData({ ...formData, stockCount: e.target.value })}
                    placeholder="e.g. 25"
                    className="w-full h-10 px-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                  />
                  {formErrors.stockCount && <p className="text-[11px] text-red-500 mt-1">{formErrors.stockCount}</p>}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Product Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the product preparation, Vedic significance, and ashram seva proceeds..."
                  className="w-full p-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                />
                {formErrors.description && <p className="text-[11px] text-red-500 mt-1">{formErrors.description}</p>}
              </div>

              {/* Purity Badge (Optional) */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Vedic Purity Badge (Optional Tag)
                </label>
                <input
                  type="text"
                  value={formData.purityBadge}
                  onChange={(e) => setFormData({ ...formData, purityBadge: e.target.value })}
                  placeholder="e.g. 100% Vedic Bilona Churned, Sun-Dried"
                  className="w-full h-10 px-3.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                />
              </div>

              {/* Image Selection & Local Preview */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Product Image {!editingProduct && <span className="text-red-500">*</span>}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-4">
                  {previewUrl ? (
                    <div className="relative group w-24 h-24 rounded-xl overflow-hidden border border-stone-200 bg-stone-50 flex-shrink-0">
                      <img
                        src={previewUrl}
                        alt="Product preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute inset-0 bg-black/50 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="w-24 h-24 rounded-xl border-2 border-dashed border-stone-300 hover:border-[#ee8c2b] flex flex-col items-center justify-center text-stone-400 hover:text-[#ee8c2b] cursor-pointer transition-colors flex-shrink-0"
                    >
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-[10px] mt-1 font-semibold">Upload</span>
                    </div>
                  )}

                  <div className="flex-1 text-xs text-stone-500">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50 transition-colors"
                    >
                      {previewUrl ? 'Choose Different Image' : 'Select Image File'}
                    </button>
                    <p className="text-[11px] text-stone-400 mt-1">
                      Supports JPG, PNG, WebP up to 5MB. Upload occurs only upon form save.
                    </p>
                    {formErrors.image && <p className="text-[11px] text-red-500 mt-1">{formErrors.image}</p>}
                  </div>
                </div>
              </div>

              {/* Status Toggles: Stock, Published, Popular */}
              <div className="pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.inStock}
                    onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
                    className="w-4 h-4 text-[#ee8c2b] rounded focus:ring-[#ee8c2b]"
                  />
                  <div>
                    <span className="text-xs font-bold text-stone-800 block">In Stock</span>
                    <span className="text-[10px] text-stone-500">Available to order</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                    className="w-4 h-4 text-[#ee8c2b] rounded focus:ring-[#ee8c2b]"
                  />
                  <div>
                    <span className="text-xs font-bold text-stone-800 block">Published</span>
                    <span className="text-[10px] text-stone-500">Visible to public</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPopular}
                    onChange={(e) => setFormData({ ...formData, isPopular: e.target.checked })}
                    className="w-4 h-4 text-[#ee8c2b] rounded focus:ring-[#ee8c2b]"
                  />
                  <div>
                    <span className="text-xs font-bold text-stone-800 block">Popular Tag</span>
                    <span className="text-[10px] text-stone-500">Featured badge</span>
                  </div>
                </label>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 disabled:opacity-60"
                >
                  {submitting && (
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  )}
                  <span>{submitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-stone-200">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-center text-stone-900 mb-1">
              Delete Product?
            </h3>
            <p className="text-xs text-stone-500 text-center mb-6 leading-relaxed">
              Are you sure you want to permanently delete <strong>"{deletingProduct.name}"</strong>? This will remove the database record and delete its image from Supabase Storage.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white transition-colors shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {isDeleting && (
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                )}
                <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminProducts;
