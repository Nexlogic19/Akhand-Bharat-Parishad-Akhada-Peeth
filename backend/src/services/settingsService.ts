import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabaseAdmin, createRequestAuthClient } from '../config/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const SETTINGS_FILE = path.join(DATA_DIR, 'site_settings.json');

export interface SiteSettings {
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

const DEFAULT_SETTINGS: SiteSettings = {
  phone: '9536713444',
  email: 'brahmananadmaharaj1@gmail.com',
  address: 'Akhada Peeth Ashram, Mathura Vrindavan, Uttar Pradesh',
  whatsapp: '8755561112',
  hours: '6:00 AM - 8:00 PM',
  facebookUrl: 'https://www.facebook.com/share/1JAe2PLcdN/',
  youtubeUrl: 'https://youtube.com/@dharmpeeth?si=8zFOB0tzHATUzGAK',
  instagramUrl: 'https://www.instagram.com/brmhanadmaharaj_ji?jplx=YmF4anM2dDZxODJr',
  updatedAt: new Date().toISOString(),
};

function readLocalSettings(): SiteSettings {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(SETTINGS_FILE)) {
      const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(DEFAULT_SETTINGS, null, 2), 'utf-8');
    return DEFAULT_SETTINGS;
  } catch (err) {
    console.warn('[SETTINGS SERVICE] Error reading local settings file, using defaults:', err);
    return DEFAULT_SETTINGS;
  }
}

function writeLocalSettings(settings: SiteSettings): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
  } catch (err) {
    console.error('[SETTINGS SERVICE] Failed to write local settings file:', err);
  }
}

/**
 * Fetch current site settings.
 * Checks Supabase table first, falls back to local data file.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const { data, error } = await supabaseAdmin
      .from('site_settings')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      return {
        phone: data.phone || DEFAULT_SETTINGS.phone,
        email: data.email || DEFAULT_SETTINGS.email,
        address: data.address || DEFAULT_SETTINGS.address,
        whatsapp: data.whatsapp || DEFAULT_SETTINGS.whatsapp,
        hours: data.hours || DEFAULT_SETTINGS.hours,
        facebookUrl: data.facebook_url || DEFAULT_SETTINGS.facebookUrl,
        youtubeUrl: data.youtube_url || DEFAULT_SETTINGS.youtubeUrl,
        instagramUrl: data.instagram_url || DEFAULT_SETTINGS.instagramUrl,
        updatedAt: data.updated_at || DEFAULT_SETTINGS.updatedAt,
      };
    }
  } catch (err) {
    console.warn('[SETTINGS SERVICE] Supabase site_settings read failed or table missing, using local store:', err);
  }

  return readLocalSettings();
}

/**
 * Update site contact and organization settings.
 */
export async function updateSiteSettings(input: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSiteSettings();
  const updated: SiteSettings = {
    ...current,
    ...input,
    updatedAt: new Date().toISOString(),
  };

  // 1. Always persist locally
  writeLocalSettings(updated);

  // 2. Try persisting to Supabase if table exists
  try {
    const dbPayload = {
      phone: updated.phone,
      email: updated.email,
      address: updated.address,
      whatsapp: updated.whatsapp,
      hours: updated.hours,
      facebook_url: updated.facebookUrl,
      youtube_url: updated.youtubeUrl,
      instagram_url: updated.instagramUrl,
      updated_at: updated.updatedAt,
    };

    const { data: existing } = await supabaseAdmin
      .from('site_settings')
      .select('id')
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      await supabaseAdmin.from('site_settings').update(dbPayload).eq('id', existing.id);
    } else {
      await supabaseAdmin.from('site_settings').insert([dbPayload]);
    }
  } catch (err) {
    console.warn('[SETTINGS SERVICE] Supabase site_settings sync skipped (table may not exist yet):', err);
  }

  return updated;
}

/**
 * Update Admin Email.
 * Requires verifying the admin's current password for security.
 */
export async function updateAdminEmail(params: {
  adminId: string;
  currentEmail: string;
  currentPassword: string;
  newEmail: string;
}): Promise<{ success: boolean; statusCode: number; message: string; updatedEmail?: string }> {
  const { adminId, currentEmail, currentPassword, newEmail } = params;
  const normalizedNewEmail = (newEmail || '').trim().toLowerCase();

  if (!normalizedNewEmail) {
    return { success: false, statusCode: 400, message: 'New email address is required.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedNewEmail)) {
    return { success: false, statusCode: 400, message: 'Invalid email address format.' };
  }

  if (normalizedNewEmail === currentEmail.toLowerCase()) {
    return { success: false, statusCode: 400, message: 'New email must be different from current email.' };
  }

  // 1. Verify identity by validating current password
  const authClient = createRequestAuthClient();
  const { error: signInError } = await authClient.auth.signInWithPassword({
    email: currentEmail,
    password: currentPassword,
  });

  if (signInError) {
    return { success: false, statusCode: 401, message: 'Current password verification failed.' };
  }

  // 2. Update Supabase Auth User email (auto-confirmed)
  const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(adminId, {
    email: normalizedNewEmail,
    email_confirm: true,
  });

  if (authUpdateError) {
    console.error('[SETTINGS SERVICE] Supabase auth email update error:', authUpdateError);
    return {
      success: false,
      statusCode: 500,
      message: authUpdateError.message || 'Failed to update email in authentication service.',
    };
  }

  // 3. Update admin_profiles table
  const { error: profileError } = await supabaseAdmin
    .from('admin_profiles')
    .update({ email: normalizedNewEmail })
    .eq('id', adminId);

  if (profileError) {
    console.error('[SETTINGS SERVICE] Failed to update email in admin_profiles table:', profileError);
  }

  return {
    success: true,
    statusCode: 200,
    message: 'Admin email updated successfully.',
    updatedEmail: normalizedNewEmail,
  };
}

/**
 * Update Admin Password.
 * Requires verifying the admin's current password.
 */
export async function updateAdminPassword(params: {
  adminId: string;
  currentEmail: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; statusCode: number; message: string }> {
  const { adminId, currentEmail, currentPassword, newPassword } = params;

  if (!currentPassword) {
    return { success: false, statusCode: 400, message: 'Current password is required.' };
  }

  if (!newPassword || newPassword.length < 8) {
    return { success: false, statusCode: 400, message: 'New password must be at least 8 characters long.' };
  }

  if (currentPassword === newPassword) {
    return { success: false, statusCode: 400, message: 'New password must be different from current password.' };
  }

  // 1. Verify identity with current password
  const authClient = createRequestAuthClient();
  const { error: signInError } = await authClient.auth.signInWithPassword({
    email: currentEmail,
    password: currentPassword,
  });

  if (signInError) {
    return { success: false, statusCode: 401, message: 'Current password verification failed.' };
  }

  // 2. Update password in Supabase Auth
  const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(adminId, {
    password: newPassword,
  });

  if (updateError) {
    console.error('[SETTINGS SERVICE] Supabase auth password update error:', updateError);
    return {
      success: false,
      statusCode: 500,
      message: updateError.message || 'Failed to update password.',
    };
  }

  return {
    success: true,
    statusCode: 200,
    message: 'Admin password updated successfully.',
  };
}
