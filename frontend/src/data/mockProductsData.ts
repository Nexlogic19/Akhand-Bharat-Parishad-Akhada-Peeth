import type { Product } from '../types/product';

/**
 * ============================================================================
 * TEMPORARY MOCK PRODUCT CATALOGUE (3 DEMO ITEMS AS REQUESTED)
 * ============================================================================
 * NOTE: This mock data is strictly separated from UI components and structures.
 * It will be replaced with real Supabase PostgreSQL queries when backend product
 * management and APIs are connected in future stages.
 * ============================================================================
 */

export const mockProducts: Product[] = [
  {
    id: 'prod-gau-ghee-01',
    name: 'Pure Cow Ghee (Shuddh Gau Ghee)',
    hindiName: 'शुद्ध देशी गौ घृत',
    category: 'Dairy Products',
    description:
      'Handcrafted traditional Bilona method A2 cow ghee prepared from pure Desi cow milk. Free from preservatives, rich in natural golden aroma and Vedic medicinal vitality.',
    price: 850,
    unit: '500 ml',
    image: '/products/pure-cow-ghee.jpg',
    inStock: true,
    stockCount: 25,
    isPopular: true,
    purityBadge: '100% Vedic Bilona Churned',
  },
  {
    id: 'prod-gobar-kande-02',
    name: 'Cow Dung Cakes (Gobar Kande / Uple)',
    hindiName: 'गोबर के उपले / कंडे',
    category: 'Cow Dung Products',
    description:
      'Pure sun-dried Desi cow dung cakes crafted by ashram sevaks. Sacred and purifying for Agnihotra, daily hawan, yagya rituals, and creating a sattvic home environment.',
    price: 180,
    unit: 'Pack of 10 Pcs',
    image: '/products/cow-dung-cakes.png',
    inStock: true,
    stockCount: 40,
    isPopular: true,
    purityBadge: 'Desi Gau Mata Dung • Sun-Dried',
  },
  {
    id: 'prod-fresh-curd-03',
    name: 'Fresh Curd (Dahi)',
    hindiName: 'पारंपरिक मिट्टी की हांडी का ताजा दही',
    category: 'Dairy Products',
    description:
      'Thick, naturally cultured probiotic curd fermented slowly in traditional clay pots. Made from pure Gaushala cow milk without any artificial stabilizers or additives.',
    price: 120,
    unit: '1 kg (Earthen Handi)',
    image: '/products/fresh-curd.jpg',
    inStock: true,
    stockCount: 15,
    isPopular: false,
    purityBadge: 'Slow Clay-Pot Fermented',
  },
];

export const productCategories = [
  'All',
  'Dairy Products',
  'Cow Dung Products',
  'Other Ashram Products',
] as const;

/**
 * Currency Formatter Utility for Indian Rupee (₹)
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
