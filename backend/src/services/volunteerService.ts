import { supabaseAdmin } from '../config/supabase.js';

export type VolunteerStatus =
  | 'pending'
  | 'approved'
  | 'on_hold'
  | 'rejected'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled';

export interface VolunteerApplicationRecord {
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

export interface CreateVolunteerInput {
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
}

// In-memory rate limiting map for public submission anti-spam
const submissionIpTimestamps = new Map<string, number[]>();

export function checkSubmissionRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 hour
  const maxSubmissions = 5;

  const timestamps = submissionIpTimestamps.get(ip) || [];
  const validTimestamps = timestamps.filter((t) => now - t < windowMs);

  if (validTimestamps.length >= maxSubmissions) {
    return false; // Rate limit exceeded
  }

  validTimestamps.push(now);
  submissionIpTimestamps.set(ip, validTimestamps);
  return true;
}

/**
 * Validates allowed status transitions to ensure strict lifecycle integrity.
 */
export function validateStatusTransition(currentStatus: VolunteerStatus, newStatus: VolunteerStatus): { valid: boolean; reason?: string } {
  if (currentStatus === newStatus) {
    return { valid: true };
  }

  switch (currentStatus) {
    case 'pending':
      if (['approved', 'on_hold', 'rejected', 'cancelled'].includes(newStatus)) {
        return { valid: true };
      }
      return { valid: false, reason: `Cannot transition directly from Pending to ${newStatus}. Application must first be Approved.` };

    case 'on_hold':
      if (['approved', 'rejected', 'cancelled'].includes(newStatus)) {
        return { valid: true };
      }
      return { valid: false, reason: `On Hold applications can only transition to Approved, Rejected, or Cancelled.` };

    case 'approved':
      if (['checked_in', 'cancelled'].includes(newStatus)) {
        return { valid: true };
      }
      return { valid: false, reason: `Approved volunteers can only be Checked In or Cancelled.` };

    case 'checked_in':
      if (newStatus === 'checked_out') {
        return { valid: true };
      }
      return { valid: false, reason: `Checked In volunteers can only transition to Checked Out.` };

    case 'checked_out':
      return { valid: false, reason: `Completed volunteer stays (Checked Out) cannot change status.` };

    case 'rejected':
    case 'cancelled':
      // Admin may re-open if needed to 'on_hold' or 'pending'
      if (['pending', 'on_hold'].includes(newStatus)) {
        return { valid: true };
      }
      return { valid: false, reason: `Cancelled or Rejected applications can only be reopened to Pending or On Hold.` };

    default:
      return { valid: false, reason: `Unknown transition from ${currentStatus} to ${newStatus}.` };
  }
}

/**
 * Generates the next safe sequential application reference ID (VOL-0001, VOL-0002, etc.)
 */
async function generateNextApplicationId(): Promise<string> {
  try {
    const { data } = await supabaseAdmin
      .from('volunteer_applications')
      .select('application_id')
      .order('created_at', { ascending: false })
      .limit(1);

    if (data && data.length > 0 && data[0]?.application_id) {
      const match = data[0].application_id.match(/VOL-(\d+)/);
      if (match) {
        const nextNum = parseInt(match[1], 10) + 1;
        return `VOL-${nextNum.toString().padStart(4, '0')}`;
      }
    }
  } catch (err) {
    console.warn('[VOLUNTEER SERVICE] Could not query last application ID, checking count:', err);
  }

  try {
    const { count } = await supabaseAdmin
      .from('volunteer_applications')
      .select('id', { count: 'exact', head: true });

    const num = (count || 0) + 1;
    return `VOL-${num.toString().padStart(4, '0')}`;
  } catch {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `VOL-${randomSuffix}`;
  }
}

/**
 * Creates a new volunteer application in Supabase.
 */
export async function createVolunteerApplication(input: CreateVolunteerInput): Promise<VolunteerApplicationRecord> {
  // Check for duplicate pending application within the last 15 minutes with same mobile or email
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data: recentSubmissions, error: dupCheckError } = await supabaseAdmin
    .from('volunteer_applications')
    .select('id, application_id, created_at')
    .or(`mobile_number.eq.${input.mobile_number},email.eq.${input.email}`)
    .gte('created_at', fifteenMinutesAgo);

  if (!dupCheckError && recentSubmissions && recentSubmissions.length > 0) {
    throw new Error('A recent volunteer application has already been submitted with this mobile number or email. Please wait a few minutes before submitting again.');
  }

  const applicationId = await generateNextApplicationId();

  // Insert into Supabase
  const payload = {
    application_id: applicationId,
    full_name: input.full_name.trim(),
    age: Number(input.age),
    gender: input.gender || null,
    mobile_number: input.mobile_number.trim(),
    email: input.email.trim().toLowerCase(),
    city: input.city.trim(),
    state: input.state.trim(),
    preferred_seva: input.preferred_seva,
    other_seva: input.preferred_seva === 'Other' ? (input.other_seva || '').trim() : null,
    expected_arrival_date: input.expected_arrival_date,
    expected_departure_date: input.expected_departure_date,
    accommodation_required: Boolean(input.accommodation_required),
    previous_experience: input.previous_experience ? input.previous_experience.trim() : null,
    additional_information: input.additional_information ? input.additional_information.trim() : null,
    consent_accepted: true,
    consent_accepted_at: new Date().toISOString(),
    status: 'pending',
  };

  const { data, error } = await supabaseAdmin
    .from('volunteer_applications')
    .insert([payload])
    .select('*')
    .single();

  if (error) {
    console.error('[VOLUNTEER SERVICE] Error inserting application:', error);
    throw new Error(error.message || 'Failed to submit volunteer application.');
  }

  return data as VolunteerApplicationRecord;
}

/**
 * Retrieves all volunteer applications with search, status filtering, and pagination for admin portal.
 */
export async function getVolunteerApplications(options: {
  search?: string;
  status?: string;
  seva?: string;
  page?: number;
  limit?: number;
}): Promise<{
  applications: VolunteerApplicationRecord[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(100, Math.max(1, options.limit || 10));
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('volunteer_applications')
    .select('*', { count: 'exact' });

  // Status Filter
  if (options.status && options.status !== 'all') {
    query = query.eq('status', options.status);
  }

  // Seva Filter
  if (options.seva && options.seva !== 'all') {
    query = query.eq('preferred_seva', options.seva);
  }

  // Search Filter
  if (options.search && options.search.trim()) {
    const term = options.search.trim();
    query = query.or(
      `full_name.ilike.%${term}%,application_id.ilike.%${term}%,mobile_number.ilike.%${term}%,email.ilike.%${term}%,city.ilike.%${term}%`
    );
  }

  // Sort by created_at DESC
  query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    console.error('[VOLUNTEER SERVICE] Error fetching applications:', error);
    throw new Error(error.message || 'Failed to retrieve volunteer applications.');
  }

  const total = count || 0;
  const totalPages = Math.ceil(total / limit) || 1;

  return {
    applications: (data || []) as VolunteerApplicationRecord[],
    total,
    page,
    totalPages,
  };
}

/**
 * Retrieves single application by UUID or application_id.
 */
export async function getVolunteerApplicationById(id: string): Promise<VolunteerApplicationRecord> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  let query = supabaseAdmin.from('volunteer_applications').select('*');
  if (isUuid) {
    query = query.eq('id', id);
  } else {
    query = query.eq('application_id', id);
  }

  const { data, error } = await query.single();

  if (error || !data) {
    throw new Error('Volunteer application not found.');
  }

  return data as VolunteerApplicationRecord;
}

/**
 * Updates application status with transition validation.
 */
export async function updateVolunteerStatus(
  id: string,
  newStatus: VolunteerStatus,
  adminRemarks?: string
): Promise<VolunteerApplicationRecord> {
  const current = await getVolunteerApplicationById(id);

  const validation = validateStatusTransition(current.status, newStatus);
  if (!validation.valid) {
    throw new Error(validation.reason || `Invalid status transition to ${newStatus}.`);
  }

  const updates: Record<string, any> = {
    status: newStatus,
    reviewed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (adminRemarks !== undefined) {
    updates.admin_remarks = adminRemarks.trim();
  }

  const { data, error } = await supabaseAdmin
    .from('volunteer_applications')
    .update(updates)
    .eq('id', current.id)
    .select('*')
    .single();

  if (error) {
    console.error('[VOLUNTEER SERVICE] Error updating status:', error);
    throw new Error(error.message || 'Failed to update application status.');
  }

  return data as VolunteerApplicationRecord;
}

/**
 * Checks in an approved volunteer when they arrive at the Ashram.
 */
export async function checkInVolunteer(id: string, adminRemarks?: string): Promise<VolunteerApplicationRecord> {
  const current = await getVolunteerApplicationById(id);

  if (current.status !== 'approved') {
    throw new Error(`Only approved volunteers can be checked in. Current status: ${current.status}.`);
  }

  const updates: Record<string, any> = {
    status: 'checked_in',
    checked_in_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (adminRemarks !== undefined && adminRemarks.trim()) {
    updates.admin_remarks = adminRemarks.trim();
  }

  const { data, error } = await supabaseAdmin
    .from('volunteer_applications')
    .update(updates)
    .eq('id', current.id)
    .select('*')
    .single();

  if (error) {
    console.error('[VOLUNTEER SERVICE] Error checking in volunteer:', error);
    throw new Error(error.message || 'Failed to check in volunteer.');
  }

  return data as VolunteerApplicationRecord;
}

/**
 * Checks out a volunteer when their stay completes.
 */
export async function checkOutVolunteer(id: string, adminRemarks?: string): Promise<VolunteerApplicationRecord> {
  const current = await getVolunteerApplicationById(id);

  if (current.status !== 'checked_in') {
    throw new Error(`Only currently checked-in volunteers can be checked out. Current status: ${current.status}.`);
  }

  const updates: Record<string, any> = {
    status: 'checked_out',
    checked_out_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (adminRemarks !== undefined && adminRemarks.trim()) {
    updates.admin_remarks = adminRemarks.trim();
  }

  const { data, error } = await supabaseAdmin
    .from('volunteer_applications')
    .update(updates)
    .eq('id', current.id)
    .select('*')
    .single();

  if (error) {
    console.error('[VOLUNTEER SERVICE] Error checking out volunteer:', error);
    throw new Error(error.message || 'Failed to check out volunteer.');
  }

  return data as VolunteerApplicationRecord;
}

/**
 * Updates or appends administrative remarks.
 */
export async function updateVolunteerRemarks(id: string, adminRemarks: string): Promise<VolunteerApplicationRecord> {
  const current = await getVolunteerApplicationById(id);

  const { data, error } = await supabaseAdmin
    .from('volunteer_applications')
    .update({
      admin_remarks: adminRemarks.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', current.id)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update remarks.');
  }

  return data as VolunteerApplicationRecord;
}

/**
 * Computes live real-time statistics for Admin Dashboard and Volunteer Portal.
 */
export async function getVolunteerDashboardStats() {
  const todayDate = new Date().toISOString().split('T')[0];
  const next7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  // Run aggregate queries concurrently
  const [
    totalRes,
    pendingRes,
    approvedRes,
    stayingRes,
    completedRes,
    upcomingRes,
    latestRes,
    allAppsRes,
  ] = await Promise.all([
    supabaseAdmin.from('volunteer_applications').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('volunteer_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabaseAdmin.from('volunteer_applications').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
    supabaseAdmin.from('volunteer_applications').select('id', { count: 'exact', head: true }).eq('status', 'checked_in'),
    supabaseAdmin.from('volunteer_applications').select('id', { count: 'exact', head: true }).eq('status', 'checked_out'),
    supabaseAdmin
      .from('volunteer_applications')
      .select('*')
      .eq('status', 'approved')
      .gte('expected_arrival_date', todayDate)
      .lte('expected_arrival_date', next7Days)
      .order('expected_arrival_date', { ascending: true }),
    supabaseAdmin
      .from('volunteer_applications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(35),
    supabaseAdmin
      .from('volunteer_applications')
      .select('created_at, status, preferred_seva, other_seva')
      .order('created_at', { ascending: true }),
  ]);

  // Compute monthly volunteers distribution for the last 6 months
  const monthlyCounts: Record<string, number> = {};
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  // Initialize last 6 months with 0
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    monthlyCounts[label] = 0;
  }

  // Compute weekly volunteers distribution for the last 6 weeks (7-day buckets)
  const weeklyBuckets: Array<{ week: string; startMs: number; endMs: number; total: number; approved: number }> = [];
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  for (let w = 5; w >= 0; w--) {
    const endMs = todayEnd - w * 7 * 24 * 60 * 60 * 1000;
    const startMs = endMs - 7 * 24 * 60 * 60 * 1000 + 1;
    const sDate = new Date(startMs);
    const eDate = new Date(endMs);
    const label = `${sDate.getDate()} ${monthNames[sDate.getMonth()]} - ${eDate.getDate()} ${monthNames[eDate.getMonth()]}`;
    weeklyBuckets.push({ week: label, startMs, endMs, total: 0, approved: 0 });
  }

  // Compute service type classification
  const serviceMap = new Map<
    string,
    { service: string; total: number; pending: number; approved: number; staying: number }
  >();

  if (allAppsRes.data) {
    allAppsRes.data.forEach((app: any) => {
      const d = new Date(app.created_at);
      const label = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
      if (monthlyCounts[label] !== undefined) {
        monthlyCounts[label] += 1;
      }

      const createdMs = d.getTime();
      const bucket = weeklyBuckets.find((b) => createdMs >= b.startMs && createdMs <= b.endMs);
      if (bucket) {
        bucket.total += 1;
        if (app.status === 'approved' || app.status === 'checked_in' || app.status === 'checked_out') {
          bucket.approved += 1;
        }
      }

      const serviceName =
        app.preferred_seva === 'Other' && app.other_seva
          ? String(app.other_seva).trim()
          : String(app.preferred_seva || 'General Seva').trim();

      const existing = serviceMap.get(serviceName) || {
        service: serviceName,
        total: 0,
        pending: 0,
        approved: 0,
        staying: 0,
      };
      existing.total += 1;
      if (app.status === 'pending') existing.pending += 1;
      if (app.status === 'approved') existing.approved += 1;
      if (app.status === 'checked_in') existing.staying += 1;
      serviceMap.set(serviceName, existing);
    });
  }

  const monthlyVolunteers = Object.entries(monthlyCounts).map(([month, count]) => ({
    month,
    volunteers: count,
  }));

  const weeklyVolunteers = weeklyBuckets.map(({ week, total, approved }) => ({
    week,
    total,
    approved,
  }));

  const serviceClassification = Array.from(serviceMap.values()).sort((a, b) => b.total - a.total);

  return {
    totalApplications: totalRes.count || 0,
    pendingApplications: pendingRes.count || 0,
    approvedApplications: approvedRes.count || 0,
    volunteersStayingAtAshram: stayingRes.count || 0,
    completedVisits: completedRes.count || 0,
    upcomingArrivalsCount: upcomingRes.data ? upcomingRes.data.length : 0,
    upcomingArrivals: (upcomingRes.data || []).map((v: any) => ({
      id: v.id,
      applicationId: v.application_id,
      volunteerName: v.full_name,
      expectedArrivalDate: v.expected_arrival_date,
      expectedDepartureDate: v.expected_departure_date,
      city: v.city,
      department: v.preferred_seva === 'Other' && v.other_seva ? v.other_seva : v.preferred_seva,
      contactNumber: v.mobile_number,
      accommodationRequired: v.accommodation_required,
    })),
    latestApplications: latestRes.data || [],
    monthlyVolunteers,
    weeklyVolunteers,
    serviceClassification,
  };
}
