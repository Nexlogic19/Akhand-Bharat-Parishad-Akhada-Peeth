import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/admin/AuthLayout';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const [errors, setErrors] = useState<{
    email?: string;
  }>({});

  const [touched, setTouched] = useState<{
    email?: boolean;
  }>({});

  const validate = () => {
    const newErrors: { email?: string } = {};

    if (!email.trim()) {
      newErrors.email = 'Registered email address is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBlur = () => {
    setTouched({ email: true });
    validate();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true });

    if (!validate()) {
      return;
    }

    setLoading(true);
    setSubmittedNotice(null);

    // Simulate standard request lifecycle for UI validation
    setTimeout(() => {
      setLoading(false);
      setSubmittedNotice(
        'Password recovery email service is not yet connected to the backend. Automated reset link delivery will be active once email services are configured.'
      );
    }, 800);
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your registered admin email address and we'll send you instructions to reset your password."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Informational Status Notice */}
        {submittedNotice && (
          <div
            role="status"
            className="rounded-lg bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 flex items-start gap-2.5 animate-fadeIn"
          >
            <svg
              className="w-4 h-4 text-[#ee8c2b] flex-shrink-0 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="leading-relaxed">{submittedNotice}</span>
          </div>
        )}

        {/* Registered Email Field */}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-semibold text-[#374151] mb-1.5"
          >
            Registered Email Address <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              onBlur={handleBlur}
              disabled={loading}
              placeholder="e.g. admin@abpap.org"
              className={`w-full h-12 px-4 rounded-lg bg-white border text-sm text-[#111827] placeholder-gray-400 transition-colors outline-none focus:ring-2 disabled:bg-gray-50 disabled:cursor-not-allowed ${
                touched.email && errors.email
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-gray-300 focus:border-[#ee8c2b] focus:ring-[#ee8c2b]/20'
              }`}
              aria-invalid={Boolean(touched.email && errors.email)}
              aria-describedby={
                touched.email && errors.email ? 'email-error' : undefined
              }
            />
          </div>
          {touched.email && errors.email && (
            <p
              id="email-error"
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
              {errors.email}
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
              <span>Sending Reset Link...</span>
            </>
          ) : (
            <span>Send Reset Link</span>
          )}
        </button>

        {/* Back to Login Link */}
        <div className="pt-2 text-center">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#d97b1f] hover:text-[#ee8c2b] transition-colors focus:outline-none focus:underline"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to Login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ForgotPassword;
