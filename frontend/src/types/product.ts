export type ProductCategory = 'Dairy Products' | 'Cow Dung Products' | 'Other Ashram Products';

export interface Product {
  id: string;
  name: string;
  hindiName?: string;
  category: ProductCategory;
  description: string;
  price: number;
  unit: string;
  image: string;
  inStock: boolean;
  stockCount: number;
  isPopular?: boolean;
  purityBadge?: string;
  isPublished?: boolean;
  imagePath?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}
