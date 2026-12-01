import React from 'react';
import { productCategories } from '../../data/mockProductsData';

interface ProductFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  inStockOnly: boolean;
  onInStockToggle: () => void;
  sortBy: 'default' | 'price-asc' | 'price-desc';
  onSortChange: (sort: 'default' | 'price-asc' | 'price-desc') => void;
  totalFiltered: number;
  onResetFilters: () => void;
}

export const ProductFilters: React.FC<ProductFiltersProps> = ({
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  inStockOnly,
  onInStockToggle,
  sortBy,
  onSortChange,
  totalFiltered,
  onResetFilters,
}) => {
  const isFiltered = searchTerm !== '' || selectedCategory !== 'All' || inStockOnly || sortBy !== 'default';

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs mb-8 space-y-5">
      {/* Search Input & Sort Dropdown */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        {/* Search Bar */}
        <div className="relative flex-1">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products (e.g. Cow Ghee, Gobar Kande, Curd)..."
            className="w-full h-12 pl-11 pr-4 rounded-xl border border-stone-300 bg-stone-50/50 text-sm text-[#111827] placeholder-stone-400 focus:outline-none focus:border-[#ee8c2b] focus:ring-2 focus:ring-[#ee8c2b]/20 transition-all"
          />
          <svg
            className="w-5 h-5 text-stone-400 absolute left-3.5 top-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {searchTerm && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-3 text-stone-400 hover:text-stone-600 p-1"
              aria-label="Clear search"
            >
              &times;
            </button>
          )}
        </div>

        {/* Sort & Availability Toggles */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Availability Checkbox Button */}
          <button
            type="button"
            onClick={onInStockToggle}
            className={`h-12 px-4 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 ${
              inStockOnly
                ? 'bg-[#4a6741] text-white border-[#4a6741]'
                : 'bg-white text-[#374151] border-stone-300 hover:border-stone-400'
            }`}
          >
            <span
              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] ${
                inStockOnly ? 'bg-white text-[#4a6741]' : 'border border-stone-400'
              }`}
            >
              {inStockOnly && '✓'}
            </span>
            <span>In Stock Only</span>
          </button>

          {/* Sort Dropdown */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as 'default' | 'price-asc' | 'price-desc')}
              className="h-12 pl-4 pr-10 rounded-xl border border-stone-300 bg-white text-xs font-bold text-[#374151] focus:outline-none focus:border-[#ee8c2b] appearance-none cursor-pointer"
            >
              <option value="default">Sort By: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <svg
              className="w-4 h-4 text-stone-500 absolute right-3 top-4 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Category Pills & Filter Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#4b5563] mr-1 hidden sm:inline">
            Categories:
          </span>
          {productCategories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-[#ee8c2b] text-white shadow-xs shadow-[#ee8c2b]/20 font-bold'
                    : 'bg-stone-100 text-[#4b5563] hover:bg-stone-200/80 hover:text-[#111827]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-[#4b5563]">
          <span className="font-semibold">
            Showing <strong className="text-[#111827]">{totalFiltered}</strong> products
          </span>

          {isFiltered && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-[#ee8c2b] hover:text-[#d97b1f] font-bold underline transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductFilters;
