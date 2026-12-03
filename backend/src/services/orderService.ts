import crypto from 'crypto';
import Razorpay from 'razorpay';
import { supabaseAdmin } from '../config/supabase.js';

type OrderStatus = 'Pending' | 'Packed' | 'Out for Delivery' | 'Received by Customer';
type OrderPaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
type OrderPaymentMethod = 'Direct UPI' | 'Razorpay Card' | 'Cash on Delivery';

interface CheckoutItemInput {
  productId: string;
  quantity: number;
}

interface CheckoutCustomerInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  pinCode: string;
  items: CheckoutItemInput[];
}

interface ProductQuoteRow {
  id: string;
  name: string;
  image_url: string | null;
  unit: string;
  price: number | string;
  in_stock: boolean;
  stock_count: number;
  is_published: boolean;
}

interface OrderItemRow {
  id: string;
  product_id: string | null;
  product_name: string;
  product_image: string | null;
  unit: string;
  unit_price: number | string;
  quantity: number;
  line_total: number | string;
}

interface OrderStatusHistoryRow {
  status: OrderStatus;
  changed_at: string;
  note: string | null;
}

interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  pin_code: string;
  subtotal: number | string;
  delivery_charges: number | string;
  total_amount: number | string;
  payment_method: OrderPaymentMethod;
  payment_status: OrderPaymentStatus;
  transaction_id: string | null;
  order_status: OrderStatus;
  courier_name: string | null;
  tracking_id: string | null;
  estimated_delivery: string | null;
  admin_remarks: string | null;
  created_at: string;
  order_items: OrderItemRow[];
  order_status_history: OrderStatusHistoryRow[];
}

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  pinCode: string;
  items: Array<{
    productId: string;
    name: string;
    image: string;
    unitPrice: number;
    quantity: number;
    unit: string;
  }>;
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
  statusHistory: Array<{
    status: OrderStatus;
    timestamp: string;
    note?: string;
  }>;
}

export class OrderServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;
const PIN_CODE_REGEX = /^\d{6}$/;
const TRANSACTION_ID_REGEX = /^[A-Za-z0-9_-]{6,50}$/;
const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Packed',
  'Out for Delivery',
  'Received by Customer',
];
const PAYMENT_STATUSES: OrderPaymentStatus[] = ['Pending', 'Paid', 'Failed', 'Refunded'];

function requiredText(value: unknown, label: string, minLength: number, maxLength: number): string {
  if (typeof value !== 'string') {
    throw new OrderServiceError(`${label} is required.`, 400);
  }
  const result = value.trim();
  if (result.length < minLength || result.length > maxLength) {
    throw new OrderServiceError(
      `${label} must be between ${minLength} and ${maxLength} characters.`,
      400
    );
  }
  return result;
}

function validateCustomer(input: CheckoutCustomerInput): CheckoutCustomerInput {
  if (!input || typeof input !== 'object') {
    throw new OrderServiceError('Checkout details are required.', 400);
  }
  const customerName = requiredText(input.customerName, 'Name', 2, 100);
  const customerEmail = requiredText(input.customerEmail, 'Email', 5, 254).toLowerCase();
  const customerPhone = requiredText(input.customerPhone, 'Phone number', 10, 10);
  const deliveryAddress = requiredText(input.deliveryAddress, 'Delivery address', 10, 500);
  const pinCode = requiredText(input.pinCode, 'PIN code', 6, 6);

  if (!EMAIL_REGEX.test(customerEmail)) {
    throw new OrderServiceError('Please enter a valid email address.', 400);
  }
  if (!PHONE_REGEX.test(customerPhone)) {
    throw new OrderServiceError('Phone number must contain 10 digits.', 400);
  }
  if (!PIN_CODE_REGEX.test(pinCode)) {
    throw new OrderServiceError('PIN code must contain 6 digits.', 400);
  }
  const items = normalizeCheckoutItems(input.items);

  return {
    customerName,
    customerEmail,
    customerPhone,
    deliveryAddress,
    pinCode,
    items,
  };
}

function normalizeCheckoutItems(itemsInput: unknown): CheckoutItemInput[] {
  if (!Array.isArray(itemsInput) || itemsInput.length === 0 || itemsInput.length > 20) {
    throw new OrderServiceError('Your cart must contain between 1 and 20 products.', 400);
  }

  const mergedItems = new Map<string, number>();
  for (const item of itemsInput) {
    if (!item || typeof item.productId !== 'string' || !UUID_REGEX.test(item.productId)) {
      throw new OrderServiceError('A product in your cart is invalid. Refresh and try again.', 400);
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) {
      throw new OrderServiceError('Product quantity must be between 1 and 50.', 400);
    }
    const productId = item.productId.toLowerCase();
    const quantity = (mergedItems.get(productId) || 0) + item.quantity;
    if (quantity > 50) {
      throw new OrderServiceError('Product quantity cannot exceed 50.', 400);
    }
    mergedItems.set(productId, quantity);
  }

  return Array.from(mergedItems, ([productId, quantity]) => ({ productId, quantity }));
}

function mapOrderRow(row: OrderRow): AdminOrderRecord {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    deliveryAddress: row.delivery_address,
    pinCode: row.pin_code,
    items: (row.order_items || []).map((item) => ({
      productId: item.product_id || item.id,
      name: item.product_name,
      image: item.product_image || '',
      unitPrice: Number(item.unit_price),
      quantity: item.quantity,
      unit: item.unit,
    })),
    subtotal: Number(row.subtotal),
    deliveryCharges: Number(row.delivery_charges),
    totalAmount: Number(row.total_amount),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    transactionId: row.transaction_id || '—',
    orderDateTime: row.created_at,
    orderStatus: row.order_status,
    deliveryInfo: {
      courierName: row.courier_name || '',
      trackingId: row.tracking_id || '',
      estimatedDelivery: row.estimated_delivery || '',
    },
    adminRemarks: row.admin_remarks || '',
    statusHistory: (row.order_status_history || [])
      .slice()
      .sort((a, b) => a.changed_at.localeCompare(b.changed_at))
      .map((entry) => ({
        status: entry.status,
        timestamp: entry.changed_at,
        note: entry.note || undefined,
      })),
  };
}

const ORDER_SELECT =
  '*, order_items(*), order_status_history(status, changed_at, note)';

async function getOrderById(id: string): Promise<AdminOrderRecord> {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select(ORDER_SELECT)
    .eq('id', id)
    .single();

  if (error || !data) {
    throw new Error(`Failed to load order details: ${error?.message || 'Order not found.'}`);
  }
  return mapOrderRow(data as unknown as OrderRow);
}

async function quoteProducts(items: CheckoutItemInput[]): Promise<number> {
  const productIds = items.map((item) => item.productId);
  const { data, error } = await supabaseAdmin
    .from('products')
    .select('id, name, image_url, unit, price, in_stock, stock_count, is_published')
    .in('id', productIds);

  if (error) {
    console.error('[ORDER SERVICE] Product lookup failed:', error.message);
    throw new Error('Unable to verify cart products right now.');
  }

  const products = (data || []) as ProductQuoteRow[];
  if (products.length !== productIds.length) {
    throw new OrderServiceError('A product in your cart is no longer available.', 409);
  }

  const byId = new Map(products.map((product) => [product.id.toLowerCase(), product]));
  let subtotal = 0;
  for (const item of items) {
    const product = byId.get(item.productId.toLowerCase());
    if (!product || !product.is_published) {
      throw new OrderServiceError('A product in your cart is no longer available.', 409);
    }
    if (!product.in_stock || Number(product.stock_count) < item.quantity) {
      throw new OrderServiceError(`${product.name} does not have enough stock.`, 409);
    }
    const price = Number(product.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new Error(`Product "${product.name}" has an invalid price in the database.`);
    }
    subtotal += price * item.quantity;
  }
  return Number(subtotal.toFixed(2));
}

function createOrderNumber(): string {
  return `ABPAP-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function validateExpectedSubtotal(value: unknown, actualSubtotal: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new OrderServiceError('Refresh the cart to get the current order total.', 400);
  }
  if (Number(value.toFixed(2)) !== actualSubtotal) {
    throw new OrderServiceError(
      'Product prices or stock changed. Refresh your cart and try again.',
      409
    );
  }
}

async function persistOrder(input: {
  customer: CheckoutCustomerInput;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: OrderPaymentStatus;
  transactionId: string | null;
  razorpayOrderId: string | null;
  subtotal: number;
}): Promise<AdminOrderRecord> {
  const { data, error } = await supabaseAdmin.rpc('create_store_order', {
    p_order_number: createOrderNumber(),
    p_customer_name: input.customer.customerName,
    p_customer_email: input.customer.customerEmail,
    p_customer_phone: input.customer.customerPhone,
    p_delivery_address: input.customer.deliveryAddress,
    p_pin_code: input.customer.pinCode,
    p_payment_method: input.paymentMethod,
    p_payment_status: input.paymentStatus,
    p_transaction_id: input.transactionId,
    p_razorpay_order_id: input.razorpayOrderId,
    p_expected_subtotal: input.subtotal,
    p_items: input.customer.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    })),
  });

  if (error || typeof data !== 'string') {
    if (error?.code === '23505') {
      throw new OrderServiceError('This payment reference has already been used.', 409);
    }
    if (error?.code === 'P0001') {
      throw new OrderServiceError(error.message, 409);
    }
    console.error('[ORDER SERVICE] Order creation failed:', error?.message || 'No order ID returned.');
    throw new Error('Unable to save the order. Please contact the site administrator.');
  }

  return getOrderById(data);
}

function getRazorpayClient(): { client: Razorpay; keyId: string; keySecret: string } {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    throw new OrderServiceError('Online payment is not configured yet.', 503);
  }
  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId,
    keySecret,
  };
}

export async function getAdminOrders(): Promise<AdminOrderRecord[]> {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select(ORDER_SELECT)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[ORDER SERVICE] Could not fetch orders:', error.message);
    throw new Error('Unable to load orders from the database.');
  }
  return ((data || []) as unknown as OrderRow[]).map(mapOrderRow);
}

export async function createCustomerOrder(input: CheckoutCustomerInput & {
  paymentMethod: string;
  transactionId?: string;
  expectedSubtotal?: number;
}): Promise<AdminOrderRecord> {
  const customer = validateCustomer(input);
  const subtotal = await quoteProducts(customer.items);
  validateExpectedSubtotal(input.expectedSubtotal, subtotal);
  let transactionId: string | null = null;

  if (input.paymentMethod === 'Direct UPI') {
    transactionId = requiredText(input.transactionId, 'UPI transaction ID / UTR', 6, 50);
    if (!TRANSACTION_ID_REGEX.test(transactionId)) {
      throw new OrderServiceError('UPI transaction ID / UTR must be 6–50 letters, numbers, - or _.', 400);
    }
  } else if (input.paymentMethod !== 'Cash on Delivery') {
    throw new OrderServiceError('Select a supported payment method.', 400);
  }

  return persistOrder({
    customer,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'Pending',
    transactionId,
    razorpayOrderId: null,
    subtotal,
  });
}

export async function createRazorpayCheckoutOrder(
  input: CheckoutCustomerInput & { expectedSubtotal?: number }
): Promise<{ orderId: string; amountPaise: number; currency: string; keyId: string }> {
  const customer = validateCustomer(input);
  const subtotal = await quoteProducts(customer.items);
  validateExpectedSubtotal(input.expectedSubtotal, subtotal);
  const { client, keyId } = getRazorpayClient();
  const amountPaise = Math.round(subtotal * 100);
  const gatewayOrder = await client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: `abpap_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`,
  });

  return {
    orderId: gatewayOrder.id,
    amountPaise,
    currency: 'INR',
    keyId,
  };
}

export async function getCustomerOrderQuote(input: {
  items?: unknown;
} | null | undefined): Promise<{ subtotal: number; deliveryCharges: number; totalAmount: number }> {
  const items = normalizeCheckoutItems(input?.items);
  const subtotal = await quoteProducts(items);
  return { subtotal, deliveryCharges: 0, totalAmount: subtotal };
}

export async function verifyRazorpayCheckoutPayment(input: CheckoutCustomerInput & {
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}): Promise<AdminOrderRecord> {
  const customer = validateCustomer(input);
  const orderId = requiredText(input.razorpayOrderId, 'Razorpay order ID', 1, 100);
  const paymentId = requiredText(input.razorpayPaymentId, 'Razorpay payment ID', 1, 100);
  const signature = requiredText(input.razorpaySignature, 'Razorpay signature', 1, 200);
  const { client, keySecret } = getRazorpayClient();

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const supplied = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
    throw new OrderServiceError('Razorpay payment signature verification failed.', 400);
  }

  const existing = await supabaseAdmin
    .from('orders')
    .select('id, razorpay_order_id')
    .eq('transaction_id', paymentId)
    .maybeSingle();
  if (existing.error) {
    throw new Error(`Unable to check for an existing payment: ${existing.error.message}`);
  }
  if (existing.data) {
    if (existing.data.razorpay_order_id !== orderId) {
      throw new OrderServiceError('This payment has already been recorded against another order.', 409);
    }
    return getOrderById(existing.data.id);
  }

  const [gatewayOrder, payment] = await Promise.all([
    client.orders.fetch(orderId),
    client.payments.fetch(paymentId),
  ]).catch((error: unknown) => {
    console.error('[ORDER SERVICE] Could not confirm Razorpay payment status:', {
      paymentId,
      error: error instanceof Error ? error.message : 'Unknown Razorpay API error.',
    });
    throw new OrderServiceError(
      `Unable to confirm payment status. If money was deducted, contact support with payment reference ${paymentId}.`,
      502
    );
  });
  if (
    gatewayOrder.id !== orderId ||
    gatewayOrder.currency !== 'INR' ||
    payment.order_id !== orderId ||
    payment.amount !== gatewayOrder.amount ||
    payment.currency !== 'INR' ||
    payment.status !== 'captured'
  ) {
    throw new OrderServiceError(
      'Payment could not be confirmed as captured for this cart. Contact support if money was deducted.',
      400
    );
  }

  let subtotal: number;
  try {
    subtotal = await quoteProducts(customer.items);
    if (gatewayOrder.amount !== Math.round(subtotal * 100)) {
      throw new OrderServiceError('The current cart total no longer matches the captured payment.', 409);
    }
    return await persistOrder({
      customer,
      paymentMethod: 'Razorpay Card',
      paymentStatus: 'Paid',
      transactionId: paymentId,
      razorpayOrderId: orderId,
      subtotal,
    });
  } catch (error) {
    console.error('[ORDER SERVICE] Captured payment could not be placed as an order:', {
      paymentId,
      error: error instanceof Error ? error.message : 'Unknown order persistence error.',
    });
    throw new OrderServiceError(
      `Payment was captured, but the order could not be completed. Contact support with payment reference ${paymentId}.`,
      502
    );
  }
}

export async function updateAdminOrder(
  orderId: string,
  input: {
    orderStatus?: OrderStatus;
    paymentStatus?: OrderPaymentStatus;
    statusNote?: string;
    adminRemarks?: string;
    deliveryInfo?: {
      courierName: string;
      trackingId: string;
      estimatedDelivery: string;
    };
  }
): Promise<AdminOrderRecord> {
  if (!UUID_REGEX.test(orderId)) {
    throw new OrderServiceError('Invalid order ID.', 400);
  }

  const changes: Record<string, string> = {};
  if (input.orderStatus !== undefined) {
    if (!ORDER_STATUSES.includes(input.orderStatus)) {
      throw new OrderServiceError('Invalid order status.', 400);
    }
    changes.order_status = input.orderStatus;
    if (input.statusNote !== undefined) {
      changes.status_note = input.statusNote.trim().slice(0, 500);
    }
  }
  if (input.paymentStatus !== undefined) {
    if (!PAYMENT_STATUSES.includes(input.paymentStatus)) {
      throw new OrderServiceError('Invalid payment status.', 400);
    }
    changes.payment_status = input.paymentStatus;
  }
  if (input.adminRemarks !== undefined) {
    changes.admin_remarks = input.adminRemarks.trim().slice(0, 2000);
  }
  if (input.deliveryInfo !== undefined) {
    changes.courier_name = input.deliveryInfo.courierName.trim().slice(0, 150);
    changes.tracking_id = input.deliveryInfo.trackingId.trim().slice(0, 150);
    changes.estimated_delivery = input.deliveryInfo.estimatedDelivery.trim();
    if (
      changes.estimated_delivery &&
      !/^\d{4}-\d{2}-\d{2}$/.test(changes.estimated_delivery)
    ) {
      throw new OrderServiceError('Estimated delivery must be a valid date.', 400);
    }
  }
  if (Object.keys(changes).length === 0) {
    throw new OrderServiceError('No order changes were provided.', 400);
  }

  const { error } = await supabaseAdmin.rpc('update_store_order_admin', {
    p_order_id: orderId,
    p_changes: changes,
  });
  if (error) {
    if (error.code === 'P0001') {
      throw new OrderServiceError(error.message, 404);
    }
    console.error('[ORDER SERVICE] Admin order update failed:', error.message);
    throw new Error('Unable to update the order.');
  }
  return getOrderById(orderId);
}
