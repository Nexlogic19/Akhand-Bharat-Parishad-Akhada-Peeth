import React from 'react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  children,
}) => {
  return (
    <div className="min-h-screen w-full bg-[#f8f7f6] flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 font-display">
      {/* Centered Auth Card Container */}
      <div className="w-full max-w-md">
        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-stone-900/5 border border-stone-200/80 p-6 sm:p-8 md:p-10 transition-all">
          {/* Header & Logo */}
          <div className="text-center mb-8">
            <Link
              to="/"
              className="inline-flex items-center justify-center mb-4 transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] rounded-lg p-1"
              title="Return to website home"
            >
              <img
                src="/logo/NGO's_logo.svg"
                alt="Akhand Bharat Parishad Akhada Peeth Logo"
                className="h-16 w-auto object-contain"
              />
            </Link>

            <div className="text-xs font-bold uppercase tracking-wider text-[#ee8c2b] mb-1">
              Akhand Bharat Parishad Akhada Peeth
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              {title}
            </h1>

            {subtitle && (
              <p className="mt-2 text-sm text-[#4b5563] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {/* Form Content */}
          {children}
        </div>

        {/* Security & Access Notice */}
        <div className="mt-6 text-center">
          <p className="text-xs text-[#4b5563] flex items-center justify-center gap-1.5">
            <svg
              className="w-3.5 h-3.5 text-[#4a6741]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            Authorized Administrator Access Only
          </p>
          <p className="text-[11px] text-[#4b5563]/70 mt-1">
            Akhand Bharat Parishad Akhada Peeth &bull; Admin Portal
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
