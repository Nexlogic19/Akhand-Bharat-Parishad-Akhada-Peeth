import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/products/ProductCard';
import ProductFilters from '../components/products/ProductFilters';
import { mockProducts } from '../data/mockProductsData';
import { useCart } from '../context/CartContext';
import type { Product } from '../types/product';

export const Products: React.FC = () => {
  const { totalItems, subtotal } = useCart();
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');

  // Fetch dynamic published products from backend API
  useEffect(() => {
    let isMounted = true;
    const fetchLiveProducts = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/products`);
        const data = await res.json();
        if (isMounted && res.ok && data.success && Array.isArray(data.data) && data.data.length > 0) {
          setProducts(data.data);
        }
      } catch (err) {
        console.warn('Could not fetch live products from backend, falling back to cached catalog:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchLiveProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (p.hindiName && p.hindiName.toLowerCase().includes(searchTerm.toLowerCase())) ||
          p.description.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesCategory =
          selectedCategory === 'All' || p.category === selectedCategory;

        const matchesStock = inStockOnly ? p.inStock : true;

        return matchesSearch && matchesCategory && matchesStock;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        return 0;
      });
  }, [products, searchTerm, selectedCategory, inStockOnly, sortBy]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('All');
    setInStockOnly(false);
    setSortBy('default');
  };

  return (
    <div className="min-h-screen bg-[#f8f7f6] pt-24 pb-16 font-display">
      {/* Hero Header Section */}
      <section className="relative overflow-hidden bg-[#221910] text-white py-16 sm:py-20 mb-10">
        {/* Subtle patterned background */}
        <div className="absolute inset-0 opacity-10 bg-pattern pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ee8c2b]/20 border border-[#ee8c2b]/30 text-[#ee8c2b] text-xs font-bold uppercase tracking-widest mb-4">
            <span className="w-2 h-2 rounded-full bg-[#ee8c2b] animate-ping" />
            Ashram Authentic Products & Seva
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white mb-4">
            Sacred Gau & Ashram Products
          </h1>

          <p className="text-base sm:text-lg text-stone-300 max-w-2xl mx-auto leading-relaxed mb-8">
            Experience the divine purity of Desi cow milk derivatives, traditional bilona cow ghee, and sanctified hawan samagri crafted with Vedic devotion at our Gaushala.
          </p>

          {/* Ashram Values Trust Badges */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto text-left">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-center gap-3">
              <span className="material-icons text-[#ee8c2b] text-2xl">verified</span>
              <div>
                <span className="block text-xs font-bold text-white">100% Vedic Pure</span>
                <span className="text-[11px] text-stone-400">Zero adulteration</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-center gap-3">
              <span className="material-icons text-[#4a6741] text-2xl">eco</span>
              <div>
                <span className="block text-xs font-bold text-white">Traditional Bilona</span>
                <span className="text-[11px] text-stone-400">Churned from curd</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-center gap-3">
              <span className="material-icons text-[#ee8c2b] text-2xl">local_fire_department</span>
              <div>
                <span className="block text-xs font-bold text-white">Yagya Hawan Ready</span>
                <span className="text-[11px] text-stone-400">Sacred cow dung kande</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-center gap-3">
              <span className="material-icons text-[#4a6741] text-2xl">favorite</span>
              <div>
                <span className="block text-xs font-bold text-white">100% Seva Proceeds</span>
                <span className="text-[11px] text-stone-400">Supports Gau Mata care</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalogue Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Active Cart Floating Callout */}
        {totalItems > 0 && (
          <div className="mb-6 bg-gradient-to-r from-orange-50 to-amber-50 border border-[#ee8c2b]/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#ee8c2b] text-white flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#111827]">
                  You have {totalItems} {totalItems === 1 ? 'item' : 'items'} in your Seva Cart
                </h4>
                <p className="text-xs text-[#4b5563]">
                  Subtotal: <strong className="text-[#ee8c2b]">₹{subtotal.toLocaleString('en-IN')}</strong>
                </p>
              </div>
            </div>

            <Link
              to="/cart"
              className="px-5 py-2.5 rounded-xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
            >
              <span>View Cart & Checkout</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
          </div>
        )}

        {/* Search, Filter, and Sort Controls */}
        <ProductFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          inStockOnly={inStockOnly}
          onInStockToggle={() => setInStockOnly((prev) => !prev)}
          sortBy={sortBy}
          onSortChange={setSortBy}
          totalFiltered={filteredProducts.length}
          onResetFilters={handleResetFilters}
        />

        {/* Products Grid / Empty State */}
        {loading && products.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-3 border-[#ee8c2b] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-stone-500">Loading ashram products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-stone-200/80 shadow-xs max-w-lg mx-auto my-12">
            <div className="w-16 h-16 rounded-full bg-orange-50 text-[#ee8c2b] flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-[#111827] mb-2">No Matching Products Found</h3>
            <p className="text-sm text-[#4b5563] mb-6">
              We couldn't find any ashram items matching your current search or filter criteria.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-6 py-2.5 rounded-xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white text-xs font-bold transition-all shadow-sm"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Ashram Seva Pledge Banner */}
        <div className="mt-16 bg-white rounded-3xl p-6 sm:p-8 border border-[#4a6741]/30 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#4a6741]/10 text-[#4a6741] flex items-center justify-center flex-shrink-0">
              <span className="material-icons text-3xl">volunteer_activism</span>
            </div>
            <div>
              <h4 className="text-base sm:text-lg font-bold text-[#111827]">
                Seva & Gaushala Welfare Commitment
              </h4>
              <p className="text-xs sm:text-sm text-[#4b5563] mt-0.5">
                All contributions from product orders directly support fodder, green grass, shelter maintenance, and veterinary treatments for cows living under ashram protection.
              </p>
            </div>
          </div>

          <Link
            to="/donate"
            className="px-6 py-3 rounded-xl bg-[#4a6741] hover:bg-[#3b5334] text-white text-xs font-bold whitespace-nowrap transition-colors shadow-sm flex items-center gap-2"
          >
            <span>Direct Gaushala Donation</span>
            <span className="material-icons text-sm">arrow_forward</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Products;
