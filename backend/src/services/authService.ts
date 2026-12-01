import { createRequestAuthClient, supabaseAdmin } from '../config/supabase.js';

export interface AdminAuthResult {
  success: boolean;
  statusCode: number;
  message: string;
  token?: string;
  admin?: {
    id: string;
    adminId: string;
    email: string;
  };
}

/**
 * Authenticates the admin using registered email address and exact password.
 * 1. Normalizes email only (lowercase, trimmed). Password is left completely unmodified.
 * 2. Uses request-scoped Supabase client to prevent shared session pollution.
 * 3. Verifies admin authorization against admin_profiles using the authenticated user UUID.
 * 4. Strictly differentiates 400, 401, 403, 429, and 503 errors.
 */
export async function authenticateAdmin(
  emailInput: string,
  passwordInput: string
): Promise<AdminAuthResult> {
  const normalizedEmail = (emailInput || '').trim().toLowerCase();
  const password = passwordInput || '';

  if (!normalizedEmail || !password) {
    return {
      success: false,
      statusCode: 400,
      message: 'Email and password are required.',
    };
  }

  // 1. Authenticate with Supabase Auth using a request-scoped client
  const authClient = createRequestAuthClient();
  let authData;
  let authError;

  try {
    const res = await authClient.auth.signInWithPassword({
      email: normalizedEmail,
      password: password, // Passed exactly as entered
    });
    authData = res.data;
    authError = res.error;
  } catch (err: unknown) {
    console.error('[AUTH ERROR] Supabase connection error during signInWithPassword:', err);
    return {
      success: false,
      statusCode: 503,
      message: 'Authentication service is temporarily unavailable. Please try again shortly.',
    };
  }

  if (authError || !authData?.session || !authData?.user) {
    if (authError?.status === 429) {
      return {
        success: false,
        statusCode: 429,
        message: 'Too many authentication attempts. Please wait a few minutes before trying again.',
      };
    }

    if (authError?.status === 500 || authError?.status === 502 || authError?.status === 503) {
      return {
        success: false,
        statusCode: 503,
        message: 'Authentication service is temporarily unavailable. Please try again shortly.',
      };
    }

    // Invalid credentials (e.g. status 400 from GoTrue for bad password or user not found)
    return {
      success: false,
      statusCode: 401,
      message: 'Invalid email or password.',
    };
  }

  const userUuid = authData.user.id;

  // 2. Verify admin authorization using authenticated user's unique Supabase UUID
  let profile;
  let profileError;

  try {
    const res = await supabaseAdmin
      .from('admin_profiles')
      .select('id, admin_id, email, is_active')
      .eq('id', userUuid)
      .single();

    profile = res.data;
    profileError = res.error;
  } catch (err: unknown) {
    console.error('[AUTH ERROR] Database exception while querying admin profile:', err);
    return {
      success: false,
      statusCode: 503,
      message: 'Database service is temporarily unavailable. Please try again shortly.',
    };
  }

  if (profileError) {
    // If table query returned PGRST116 (0 rows), user is in Auth but not authorized in admin_profiles
    if (profileError.code === 'PGRST116') {
      return {
        success: false,
        statusCode: 403,
        message: 'Access denied. Account is not registered as an authorized administrator.',
      };
    }

    console.error('[AUTH ERROR] Database query error on admin_profiles:', profileError.message);
    return {
      success: false,
      statusCode: 503,
      message: 'Database service is temporarily unavailable. Please try again shortly.',
    };
  }

  if (!profile || profile.is_active !== true) {
    return {
      success: false,
      statusCode: 403,
      message: 'Access denied. Administrator account is inactive.',
    };
  }

  // 3. Return verified admin session and token
  return {
    success: true,
    statusCode: 200,
    message: 'Authentication successful.',
    token: authData.session.access_token,
    admin: {
      id: profile.id,
      adminId: profile.admin_id,
      email: profile.email,
    },
  };
}

/**
 * Verifies a JWT access token's authenticity with Supabase and checks active admin authorization.
 */
export async function verifyAdminToken(token: string): Promise<AdminAuthResult> {
  if (!token) {
    return {
      success: false,
      statusCode: 401,
      message: 'Authentication token is missing.',
    };
  }

  const authClient = createRequestAuthClient();
  let userData;
  let userError;

  try {
    const res = await authClient.auth.getUser(token);
    userData = res.data;
    userError = res.error;
  } catch (err: unknown) {
    console.error('[AUTH ERROR] Supabase connection error during token verification:', err);
    return {
      success: false,
      statusCode: 503,
      message: 'Authentication service is temporarily unavailable.',
    };
  }

  if (userError || !userData?.user) {
    return {
      success: false,
      statusCode: 401,
      message: 'Authentication session is invalid or has expired.',
    };
  }

  // Verify active admin authorization using UUID
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('admin_profiles')
    .select('id, admin_id, email, is_active')
    .eq('id', userData.user.id)
    .single();

  if (profileError || !profile || profile.is_active !== true) {
    if (profileError?.code === 'PGRST116' || !profile) {
      return {
        success: false,
        statusCode: 403,
        message: 'Access denied. Account is not authorized as an administrator.',
      };
    }

    return {
      success: false,
      statusCode: 503,
      message: 'Database service is temporarily unavailable.',
    };
  }

  return {
    success: true,
    statusCode: 200,
    message: 'Session verified.',
    admin: {
      id: profile.id,
      adminId: profile.admin_id,
      email: profile.email,
    },
  };
}
