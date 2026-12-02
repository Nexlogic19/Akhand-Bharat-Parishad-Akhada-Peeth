export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Other';
export type PaymentStatus = 'Success' | 'Pending' | 'Failed';
export type VolunteerStatus =
  | 'Pending'
  | 'Approved'
  | 'Under Review'
  | 'Completed'
  | 'Rejected'
  | 'On Hold'
  | 'Checked In'
  | 'Checked Out'
  | 'Cancelled'
  | 'pending'
  | 'approved'
  | 'on_hold'
  | 'rejected'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled';

export interface VolunteerApplication {
  id: string;
  application_id: string;
  full_name: string;
  age: number;
  gender?: string;
  mobile_number: string;
  email: string;
  city: string;
  state: string;
  preferred_seva: string;
  other_seva?: string;
  expected_arrival_date: string;
  expected_departure_date: string;
  accommodation_required: boolean;
  previous_experience?: string;
  additional_information?: string;
  consent_accepted: boolean;
  consent_accepted_at: string;
  status: VolunteerStatus;
  admin_remarks?: string;
  reviewed_at?: string;
  checked_in_at?: string;
  checked_out_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  id: string;
  adminId: string;
  email: string;
  role?: string;
}

export interface SummaryMetrics {
  donationsToday: number;
  donationsThisMonth: number;
  donationsThisYear: number;
  pendingVolunteerRequests: number;
  volunteersStayingAtAshram: number;
  failedOrPendingPayments: number;
}

export interface MonthlyDonationData {
  month: string;
  amount: number;
}

export interface MonthlyVolunteerData {
  month: string;
  volunteers: number;
}

export interface PaymentDistributionData {
  method: PaymentMethod;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

export interface DonationRecord {
  id: string;
  donorName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  dateTime: string;
  status: PaymentStatus;
  transactionRef?: string;
}

export interface VolunteerRequest {
  id: string;
  volunteerName: string;
  email: string;
  phone: string;
  requestDate: string;
  arrivalDate: string;
  durationDays: number;
  status: VolunteerStatus;
  sevaArea: string;
  city: string;
  notes?: string;
}

export interface UpcomingArrival {
  id: string;
  volunteerName: string;
  expectedArrivalDate: string;
  city: string;
  department: string;
  duration: string;
  contactNumber: string;
  assignedRoomOrBlock: string;
}

export interface SiteContactSettings {
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  hours: string;
  facebookUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  updatedAt?: string;
}

export interface GalleryImageRecord {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  imagePath: string;
  fileSizeBytes: number;
  mimeType: string;
  width?: number;
  height?: number;
  displayOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GalleryStorageStats {
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  usedPercentage: number;
  imageCount: number;
  maxFilesPerUpload: number;
  maxFileSizeBytes: number;
}

export type DonationPaymentMethod = 'direct_upi' | 'razorpay';
export type DonationPaymentStatus = 'pending_verification' | 'verified' | 'rejected';

export interface AdminDonationRecord {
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
  monthlyDonations: MonthlyDonationData[];
  paymentDistribution: PaymentDistributionData[];
}
