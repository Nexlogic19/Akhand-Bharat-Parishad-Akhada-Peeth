import React, { useState } from 'react';
import type { Product } from '../../types/product';
import { useCart } from '../../context/CartContext';
import { formatINR } from '../../data/mockProductsData';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  const handleIncrement = () => {
    if (quantity < product.stockCount) {
      setQuantity((prev) => prev + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1);
    }
  };

  const handleAddToCart = () => {
    if (!product.inStock) return;
    setIsAdding(true);
    addToCart(product, quantity);
    setTimeout(() => {
      setIsAdding(false);
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs hover:shadow-xl hover:border-[#ee8c2b]/40 transition-all duration-300 flex flex-col justify-between overflow-hidden group">
      {/* Product Image & Badges */}
      <div>
        <div className="relative aspect-4/3 w-full bg-stone-100 overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />

          {/* Gradient Overlay for subtle text contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />

          {/* Top Left: Category & Purity Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
            {product.purityBadge && (
              <span className="bg-[#221910]/85 text-amber-200 backdrop-blur-xs text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border border-amber-300/30">
                {product.purityBadge}
              </span>
            )}
            <span className="bg-white/90 backdrop-blur-xs text-[#374151] text-[11px] font-semibold px-2.5 py-0.5 rounded-md shadow-xs">
              {product.category}
            </span>
          </div>

          {/* Top Right: Stock Status & Popular Badges */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
            {product.isPopular && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ee8c2b] text-white shadow-sm border border-amber-400/30">
                <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                Popular
              </span>
            )}
            {product.inStock ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#4a6741] text-white shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                In Stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-stone-800 text-stone-300 shadow-xs">
                Out of Stock
              </span>
            )}
          </div>
        </div>

        {/* Product Details */}
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#111827] group-hover:text-[#ee8c2b] transition-colors leading-snug">
                {product.name}
              </h3>
              {product.hindiName && (
                <p className="text-xs font-medium text-[#ee8c2b] mt-0.5">
                  {product.hindiName}
                </p>
              )}
            </div>
            <span className="text-xs font-bold px-2 py-1 rounded-md bg-stone-100 text-[#374151] whitespace-nowrap flex-shrink-0">
              {product.unit}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[#4b5563] line-clamp-3 leading-relaxed mb-4">
            {product.description}
          </p>
        </div>
      </div>

      {/* Pricing, Quantity Selector & Action */}
      <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-3 border-t border-stone-100 mt-auto bg-stone-50/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4b5563] block">
              Seva Price
            </span>
            <span className="text-xl sm:text-2xl font-black text-[#111827]">
              {formatINR(product.price)}
            </span>
          </div>

          {/* Quantity Selector */}
          <div className="flex items-center border border-stone-300 bg-white rounded-lg shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={handleDecrement}
              disabled={!product.inStock || quantity <= 1}
              className="w-8 h-8 flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-base font-bold"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-8 text-center text-xs font-bold text-[#111827]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={handleIncrement}
              disabled={!product.inStock || quantity >= product.stockCount}
              className="w-8 h-8 flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-base font-bold"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>

        {/* Add to Cart Button */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!product.inStock || isAdding}
          className={`w-full h-11 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-sm ${
            product.inStock
              ? 'bg-[#ee8c2b] hover:bg-[#d97b1f] active:bg-[#c9701a] text-white shadow-[#ee8c2b]/20 hover:shadow-md'
              : 'bg-stone-200 text-stone-400 cursor-not-allowed'
          }`}
        >
          {isAdding ? (
            <>
              <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>Adding to Cart...</span>
            </>
          ) : product.inStock ? (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span>Add to Cart ({quantity})</span>
            </>
          ) : (
            <span>Currently Unavailable</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
