import crypto from 'crypto';
import Razorpay from 'razorpay';
import { supabaseAdmin } from '../config/supabase.js';

export type DonationPaymentMethod = 'direct_upi' | 'razorpay';
export type DonationPaymentStatus = 'pending_verification' | 'verified' | 'rejected';

export interface DonationRecord {
  id: string;
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  amount: number;
  purpose: string;
  donationDate: string;
  paymentMethod: DonationPaymentMethod;
  paymentStatus: DonationPaymentStatus;
  transactionId: string | null;
  razorpayOrderId: string | null;
  isManualEntry: boolean;
  adminRemarks: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DonationStatsSummary {
  totalVerifiedAmount: number;
  donationsToday: number;
  donationsThisMonth: number;
  donationsThisYear: number;
  pendingVerificationCount: number;
  verifiedCount: number;
  rejectedCount: number;
  directUpiCount: number;
  razorpayCount: number;
  directUpiAmount: number;
  razorpayAmount: number;
  monthlyDonations: Array<{ month: string; amount: number }>;
  paymentDistribution: Array<{
    method: 'UPI' | 'Card';
    amount: number;
    count: number;
    percentage: number;
    color: string;
  }>;
}

const NAME_REGEX = /^[A-Za-z\s]{2,100}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;
const TXN_ID_REGEX = /^[A-Za-z0-9_-]{6,50}$/;

export function getPublicUpiConfig() {
  return {
    upiId: (
      process.env.ASHRAM_UPI_ID ||
      'MSAKHANDBHARATPARISHADAKHADAPEETHTRUST.eazypay@icici'
    ).trim(),
    upiName: (
      process.env.ASHRAM_UPI_NAME || 'Akhand Bharat Parishad Akhada Peeth Trust'
    ).trim(),
  };
}

function getRazorpayClient(): { client: Razorpay; keyId: string; keySecret: string } {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  if (!keyId || !keySecret) {
    throw new Error(
      'Razorpay payment gateway is not configured on the server yet. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.'
    );
  }

  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId,
    keySecret,
  };
}

function validateDonorFields(input: {
  donorName?: string;
  donorEmail?: string;
  donorPhone?: string;
  amount?: number;
}) {
  const name = (input.donorName || '').trim();
  const email = (input.donorEmail || '').trim().toLowerCase();
  const phone = (input.donorPhone || '').trim();
  const amount = Number(input.amount);

  if (!NAME_REGEX.test(name)) {
    throw new Error('Full Name must contain alphabets and spaces only (2–100 characters).');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid email address with @ and a valid domain.');
  }
  if (!PHONE_REGEX.test(phone)) {
    throw new Error('Phone Number must contain exactly 10 numerical digits.');
  }
  if (!Number.isFinite(amount) || amount < 1) {
    throw new Error('Donation amount must be at least ₹1.');
  }

  return { name, email, phone, amount: Number(amount.toFixed(2)) };
}

function validateTransactionId(rawTxnId?: string): string {
  const txnId = (rawTxnId || '').trim();
  if (!txnId) {
    throw new Error('Transaction ID / UTR Number is required.');
  }
  if (!TXN_ID_REGEX.test(txnId)) {
    throw new Error(
      'Transaction ID / UTR Number must be 6–50 characters (letters, numbers, - or _ only).'
    );
  }
  return txnId;
}

async function ensureUniqueTransactionId(txnId: string, excludeId?: string): Promise<void> {
  const normalized = txnId.trim().toLowerCase();
  const { data, error } = await supabaseAdmin
    .from('donations')
    .select('id, transaction_id')
    .ilike('transaction_id', normalized);

  if (error) {
    throw new Error(`Failed to verify transaction uniqueness: ${error.message}`);
  }

  const conflict = (data || []).find(
    (row) => row.id !== excludeId && (row.transaction_id || '').trim().toLowerCase() === normalized
  );
  if (conflict) {
    throw new Error(
      `Duplicate Transaction ID / UTR "${txnId}" already exists in the system.`
    );
  }
}

function mapRowToDonation(row: any): DonationRecord {
  return {
    id: row.id,
    donorName: row.donor_name,
    donorEmail: row.donor_email,
    donorPhone: row.donor_phone,
    amount: Number(row.amount),
    purpose: row.purpose || 'Gaushala Donation',
    donationDate: row.donation_date,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    transactionId: row.transaction_id || null,
    razorpayOrderId: row.razorpay_order_id || null,
    isManualEntry: Boolean(row.is_manual_entry),
    adminRemarks: row.admin_remarks || '',
    verifiedBy: row.verified_by || null,
    verifiedAt: row.verified_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Public: Submit Direct UPI donation details with Pending Verification status.
 */
export async function submitDirectUpiDonation(input: {
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  amount: number;
  transactionId: string;
  purpose?: string;
  donationDate?: string;
}): Promise<DonationRecord> {
  const { name, email, phone, amount } = validateDonorFields(input);
  const txnId = validateTransactionId(input.transactionId);
  const purpose = (input.purpose || 'Gaushala Donation').trim() || 'Gaushala Donation';
  const donationDate = input.donationDate?.trim() || new Date().toISOString().slice(0, 10);

  await ensureUniqueTransactionId(txnId);

  const { data, error } = await supabaseAdmin
    .from('donations')
    .insert({
      donor_name: name,
      donor_email: email,
      donor_phone: phone,
      amount,
      purpose,
      donation_date: donationDate,
      payment_method: 'direct_upi',
      payment_status: 'pending_verification',
      transaction_id: txnId,
      is_manual_entry: false,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Duplicate Transaction ID / UTR "${txnId}" has already been submitted.`);
    }
    throw new Error(`Failed to save donation details: ${error.message}`);
  }

  return mapRowToDonation(data);
}

/**
 * Public: Create a Razorpay Order for Debit/Credit Card payment.
 */
export async function createRazorpayDonationOrder(input: {
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  amount: number;
  purpose?: string;
}): Promise<{
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}> {
  const { name, email, phone, amount } = validateDonorFields(input);
  const { client, keyId } = getRazorpayClient();
  const amountPaise = Math.round(amount * 100);

  const order = await client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: `don_${Date.now()}`,
    notes: {
      donorName: name,
      donorEmail: email,
      donorPhone: phone,
      purpose: (input.purpose || 'Gaushala Donation').trim(),
    },
  });

  return {
    orderId: order.id,
    amountPaise,
    currency: 'INR',
    keyId,
  };
}

/**
 * Public: Verify Razorpay HMAC signature and store verified donation in Supabase.
 */
export async function verifyRazorpayDonation(input: {
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  amount: number;
  purpose?: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<DonationRecord> {
  const { name, email, phone, amount } = validateDonorFields(input);
  const { keySecret } = getRazorpayClient();

  const orderId = (input.razorpayOrderId || '').trim();
  const paymentId = (input.razorpayPaymentId || '').trim();
  const signature = (input.razorpaySignature || '').trim();

  if (!orderId || !paymentId || !signature) {
    throw new Error('Missing Razorpay payment verification parameters.');
  }

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  if (expectedSignature !== signature) {
    throw new Error('Payment signature verification failed.');
  }

  await ensureUniqueTransactionId(paymentId);

  const { data, error } = await supabaseAdmin
    .from('donations')
    .insert({
      donor_name: name,
      donor_email: email,
      donor_phone: phone,
      amount,
      purpose: (input.purpose || 'Gaushala Donation').trim() || 'Gaushala Donation',
      donation_date: new Date().toISOString().slice(0, 10),
      payment_method: 'razorpay',
      payment_status: 'verified',
      transaction_id: paymentId,
      razorpay_order_id: orderId,
      razorpay_signature: signature,
      is_manual_entry: false,
      verified_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Transaction "${paymentId}" has already been recorded.`);
    }
    throw new Error(`Failed to record verified Razorpay donation: ${error.message}`);
  }

  return mapRowToDonation(data);
}

function buildStatsFromRows(donations: DonationRecord[]): DonationStatsSummary {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let totalVerifiedAmount = 0;
  let donationsToday = 0;
  let donationsThisMonth = 0;
  let donationsThisYear = 0;
  let pendingVerificationCount = 0;
  let verifiedCount = 0;
  let rejectedCount = 0;
  let directUpiCount = 0;
  let razorpayCount = 0;
  let directUpiAmount = 0;
  let razorpayAmount = 0;

  const monthlyMap = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - i, 1);
    const label = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    monthlyMap.set(label, 0);
  }

  for (const d of donations) {
    if (d.paymentStatus === 'pending_verification') pendingVerificationCount++;
    else if (d.paymentStatus === 'verified') verifiedCount++;
    else if (d.paymentStatus === 'rejected') rejectedCount++;

    if (d.paymentMethod === 'direct_upi') {
      directUpiCount++;
      if (d.paymentStatus === 'verified') directUpiAmount += d.amount;
    } else {
      razorpayCount++;
      if (d.paymentStatus === 'verified') razorpayAmount += d.amount;
    }

    if (d.paymentStatus === 'verified') {
      totalVerifiedAmount += d.amount;
      const dateObj = new Date(d.donationDate || d.createdAt);
      const dateStr = (d.donationDate || d.createdAt).slice(0, 10);

      if (dateStr === todayStr) donationsToday += d.amount;
      if (dateObj.getFullYear() === currentYear) {
        donationsThisYear += d.amount;
        if (dateObj.getMonth() === currentMonth) {
          donationsThisMonth += d.amount;
        }
      }

      const monthLabel = dateObj.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      if (monthlyMap.has(monthLabel)) {
        monthlyMap.set(monthLabel, (monthlyMap.get(monthLabel) || 0) + d.amount);
      }
    }
  }

  const totalMethodAmount = directUpiAmount + razorpayAmount;
  const paymentDistribution: DonationStatsSummary['paymentDistribution'] = [
    {
      method: 'UPI',
      amount: directUpiAmount,
      count: directUpiCount,
      percentage:
        totalMethodAmount > 0 ? Math.round((directUpiAmount / totalMethodAmount) * 100) : 0,
      color: '#ee8c2b',
    },
    {
      method: 'Card',
      amount: razorpayAmount,
      count: razorpayCount,
      percentage:
        totalMethodAmount > 0 ? Math.round((razorpayAmount / totalMethodAmount) * 100) : 0,
      color: '#4a6741',
    },
  ];

  return {
    totalVerifiedAmount,
    donationsToday,
    donationsThisMonth,
    donationsThisYear,
    pendingVerificationCount,
    verifiedCount,
    rejectedCount,
    directUpiCount,
    razorpayCount,
    directUpiAmount,
    razorpayAmount,
    monthlyDonations: Array.from(monthlyMap.entries()).map(([month, amount]) => ({
      month,
      amount,
    })),
    paymentDistribution,
  };
}

/**
 * Admin: Fetch all donation records and live stats.
 */
export async function getAdminDonationsData(): Promise<{
  donations: DonationRecord[];
  stats: DonationStatsSummary;
}> {
  const { data, error } = await supabaseAdmin
    .from('donations')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load donations: ${error.message}`);
  }

  const donations = (data || []).map(mapRowToDonation);
  return {
    donations,
    stats: buildStatsFromRows(donations),
  };
}

/**
 * Admin: Manually add a donation record (e.g., from bank statement).
 */
export async function createManualDonation(
  input: {
    donorName: string;
    donorEmail: string;
    donorPhone: string;
    amount: number;
    transactionId: string;
    purpose?: string;
    donationDate?: string;
    paymentStatus?: DonationPaymentStatus;
    adminRemarks?: string;
  },
  adminId: string
): Promise<DonationRecord> {
  const { name, email, phone, amount } = validateDonorFields(input);
  const txnId = validateTransactionId(input.transactionId);
  const status: DonationPaymentStatus = input.paymentStatus || 'verified';

  await ensureUniqueTransactionId(txnId);

  const { data, error } = await supabaseAdmin
    .from('donations')
    .insert({
      donor_name: name,
      donor_email: email,
      donor_phone: phone,
      amount,
      purpose: (input.purpose || 'Gaushala Donation').trim() || 'Gaushala Donation',
      donation_date: input.donationDate?.trim() || new Date().toISOString().slice(0, 10),
      payment_method: 'direct_upi',
      payment_status: status,
      transaction_id: txnId,
      is_manual_entry: true,
      admin_remarks: (input.adminRemarks || '').trim(),
      verified_by: status === 'verified' ? adminId : null,
      verified_at: status === 'verified' ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Duplicate Transaction ID / UTR "${txnId}" already exists.`);
    }
    throw new Error(`Failed to add manual donation: ${error.message}`);
  }

  return mapRowToDonation(data);
}

/**
 * Admin: Update / verify / reject / edit an existing donation row.
 */
export async function updateAdminDonation(
  id: string,
  input: {
    donorName?: string;
    donorEmail?: string;
    donorPhone?: string;
    amount?: number;
    transactionId?: string;
    purpose?: string;
    donationDate?: string;
    paymentStatus?: DonationPaymentStatus;
    adminRemarks?: string;
  },
  adminId: string
): Promise<DonationRecord> {
  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('donations')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existing) {
    throw new Error('Donation record not found.');
  }

  const merged = validateDonorFields({
    donorName: input.donorName ?? existing.donor_name,
    donorEmail: input.donorEmail ?? existing.donor_email,
    donorPhone: input.donorPhone ?? existing.donor_phone,
    amount: input.amount ?? existing.amount,
  });

  const nextTxnId =
    input.transactionId !== undefined
      ? validateTransactionId(input.transactionId)
      : existing.transaction_id;

  if (nextTxnId) {
    await ensureUniqueTransactionId(nextTxnId, id);
  }

  const nextStatus: DonationPaymentStatus = input.paymentStatus ?? existing.payment_status;

  const updatePayload: Record<string, any> = {
    donor_name: merged.name,
    donor_email: merged.email,
    donor_phone: merged.phone,
    amount: merged.amount,
    purpose:
      input.purpose !== undefined
        ? input.purpose.trim() || 'Gaushala Donation'
        : existing.purpose,
    donation_date: input.donationDate ?? existing.donation_date,
    transaction_id: nextTxnId,
    payment_status: nextStatus,
    admin_remarks:
      input.adminRemarks !== undefined ? input.adminRemarks.trim() : existing.admin_remarks,
    updated_at: new Date().toISOString(),
  };

  if (nextStatus === 'verified' && existing.payment_status !== 'verified') {
    updatePayload.verified_by = adminId;
    updatePayload.verified_at = new Date().toISOString();
  } else if (nextStatus !== 'verified') {
    updatePayload.verified_by = null;
    updatePayload.verified_at = null;
  }

  const { data: updated, error: updateError } = await supabaseAdmin
    .from('donations')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updated) {
    if (updateError?.code === '23505') {
      throw new Error(`Duplicate Transaction ID / UTR "${nextTxnId}" already exists.`);
    }
    throw new Error(`Failed to update donation: ${updateError?.message || 'Unknown error'}`);
  }

  return mapRowToDonation(updated);
}

/**
 * Admin: Delete a donation record.
 */
export async function deleteAdminDonation(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from('donations').delete().eq('id', id);
  if (error) {
    throw new Error(`Failed to delete donation record: ${error.message}`);
  }
}
