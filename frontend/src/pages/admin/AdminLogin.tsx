import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/admin/AuthLayout';

export const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const [errors, setErrors] = useState<{
    adminId?: string;
    password?: string;
  }>({});

  const [touched, setTouched] = useState<{
    adminId?: boolean;
    password?: boolean;
  }>({});

  // If already authenticated with a valid session, navigate directly to dashboard
  useEffect(() => {
    const token = sessionStorage.getItem('admin_token');
    if (!token) return;

    fetch(`${API_BASE_URL}/api/auth/verify`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          navigate('/admin/dashboard', { replace: true });
        } else {
          sessionStorage.removeItem('admin_token');
          sessionStorage.removeItem('admin_profile');
        }
      })
      .catch(() => {
        // Leave user on login form if backend cannot be reached
      });
  }, [navigate]);

  const validate = () => {
    const newErrors: { adminId?: string; password?: string } = {};

    if (!adminId.trim()) {
      newErrors.adminId = 'Admin Email is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(adminId.trim())) {
        newErrors.adminId = 'Please enter a valid email address';
      }
    }

    if (!password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBlur = (field: 'adminId' | 'password') => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validate();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ adminId: true, password: true });

    if (!validate()) {
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: adminId.trim(),
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setStatusMessage({
          type: 'error',
          text: data.message || 'Invalid email or password.',
        });
        return;
      }

      // Store admin session token securely
      sessionStorage.setItem('admin_token', data.token);
      sessionStorage.setItem('admin_profile', JSON.stringify(data.admin));

      // Immediately redirect to admin dashboard
      navigate('/admin/dashboard', { replace: true });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Unable to connect to the backend server. Please make sure the backend is running on port 5000.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Admin Login"
      subtitle="Sign in with your authorized administrator credentials to manage the platform."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Status Message (Success / Error) */}
        {statusMessage && (
          <div
            role="status"
            className={`rounded-lg p-3.5 text-xs flex items-start gap-2.5 ${
              statusMessage.type === 'success'
                ? 'bg-green-50 border border-[#4a6741]/30 text-[#4a6741]'
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <svg
                className="w-4 h-4 text-[#4a6741] flex-shrink-0 mt-0.5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            ) : (
              <svg
                className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            )}
            <span className="leading-relaxed font-medium">
              {statusMessage.text}
            </span>
          </div>
        )}

        {/* Admin Email Field */}
        <div>
          <label
            htmlFor="adminEmail"
            className="block text-sm font-semibold text-[#374151] mb-1.5"
          >
            Admin Email <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="adminEmail"
              name="adminEmail"
              type="email"
              autoComplete="username"
              value={adminId}
              onChange={(e) => {
                setAdminId(e.target.value);
                if (errors.adminId) {
                  setErrors((prev) => ({ ...prev, adminId: undefined }));
                }
              }}
              onBlur={() => handleBlur('adminId')}
              disabled={loading}
              placeholder="githubnexlogic@gmail.com"
              className={`w-full h-12 px-4 rounded-lg bg-white border text-sm text-[#111827] placeholder-gray-400 transition-colors outline-none focus:ring-2 disabled:bg-gray-50 disabled:cursor-not-allowed ${
                touched.adminId && errors.adminId
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-gray-300 focus:border-[#ee8c2b] focus:ring-[#ee8c2b]/20'
              }`}
              aria-invalid={Boolean(touched.adminId && errors.adminId)}
              aria-describedby={
                touched.adminId && errors.adminId ? 'adminEmail-error' : undefined
              }
            />
          </div>
          {touched.adminId && errors.adminId && (
            <p
              id="adminEmail-error"
              className="mt-1.5 text-xs text-red-600 flex items-center gap-1"
            >
              <svg
                className="w-3.5 h-3.5 flex-shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              {errors.adminId}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-[#374151]"
            >
              Password <span className="text-red-500">*</span>
            </label>
            <Link
              to="/admin/forgot-password"
              className="text-xs font-semibold text-[#d97b1f] hover:text-[#ee8c2b] transition-colors focus:outline-none focus:underline"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              onBlur={() => handleBlur('password')}
              disabled={loading}
              placeholder="Enter your password"
              className={`w-full h-12 pl-4 pr-11 rounded-lg bg-white border text-sm text-[#111827] placeholder-gray-400 transition-colors outline-none focus:ring-2 disabled:bg-gray-50 disabled:cursor-not-allowed ${
                touched.password && errors.password
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-gray-300 focus:border-[#ee8c2b] focus:ring-[#ee8c2b]/20'
              }`}
              aria-invalid={Boolean(touched.password && errors.password)}
              aria-describedby={
                touched.password && errors.password ? 'password-error' : undefined
              }
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-0 top-0 h-12 w-11 flex items-center justify-center text-gray-500 hover:text-gray-700 focus:outline-none focus:text-[#ee8c2b] transition-colors"
            >
              {showPassword ? (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
              )}
            </button>
          </div>
          {touched.password && errors.password && (
            <p
              id="password-error"
              className="mt-1.5 text-xs text-red-600 flex items-center gap-1"
            >
              <svg
                className="w-3.5 h-3.5 flex-shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              {errors.password}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 mt-2 bg-[#ee8c2b] hover:bg-[#d97b1f] active:bg-[#c9701a] text-white font-semibold rounded-lg shadow-sm transition-all duration-200 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Authenticating...</span>
            </>
          ) : (
            <span>Login to Admin Portal</span>
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default AdminLogin;
