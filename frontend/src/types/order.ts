export type OrderStatus =
  | 'Pending'
  | 'Packed'
  | 'Out for Delivery'
  | 'Received by Customer';

export type OrderPaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export type OrderPaymentMethod = 'Direct UPI' | 'Razorpay Card' | 'Cash on Delivery';

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  unit: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  pinCode: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharges: number;
  totalAmount: number;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: OrderPaymentStatus;
  transactionId: string;
  orderDateTime: string;
  orderStatus: OrderStatus;
  deliveryInfo: {
    courierName: string;
    trackingId: string;
    estimatedDelivery: string;
  };
  adminRemarks: string;
  statusHistory: OrderStatusHistoryEntry[];
}
