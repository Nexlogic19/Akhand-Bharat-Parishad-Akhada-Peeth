import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import type { AdminProfile } from '../../types/admin';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('admin_profile');
      if (stored) {
        setAdminProfile(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to parse admin profile:', e);
    }
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    sessionStorage.removeItem('admin_token');
    sessionStorage.removeItem('admin_profile');
    navigate('/admin', { replace: true });
  };

  const showModuleNotice = (moduleName: string) => {
    setToastMessage(
      `${moduleName} section is reserved for future database & API implementation.`
    );
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      ),
      active: location.pathname === '/admin/dashboard',
      path: '/admin/dashboard',
    },
    {
      id: 'donations',
      label: 'Donations',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      active: false,
    },
    {
      id: 'volunteers',
      label: 'Volunteers',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      active: location.pathname === '/admin/volunteers',
      path: '/admin/volunteers',
    },
    {
      id: 'products',
      label: 'Products',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      active: location.pathname === '/admin/products',
      path: '/admin/products',
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      ),
      active: false,
    },
    {
      id: 'payments',
      label: 'Payments',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
      ),
      active: false,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      active: location.pathname === '/admin/settings',
      path: '/admin/settings',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8f7f6] flex flex-col font-display text-[#111827]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#221910] text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-[#ee8c2b]/30 animate-fade-in text-sm max-w-sm">
          <svg className="w-5 h-5 text-[#ee8c2b] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-auto text-stone-400 hover:text-white"
          >
            &times;
          </button>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-stone-200 animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-orange-50 text-[#ee8c2b] flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-center text-[#111827] mb-1">
              Confirm Logout
            </h3>
            <p className="text-sm text-[#4b5563] text-center mb-6">
              Are you sure you want to end your current administrative session?
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 px-4 rounded-lg border border-gray-300 text-sm font-semibold text-[#374151] hover:bg-stone-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 px-4 rounded-lg bg-[#ee8c2b] hover:bg-[#d97b1f] text-sm font-semibold text-white transition-colors shadow-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-screen">
        {/* Desktop Sidebar (Theme: Background Dark #221910) */}
        <aside className="hidden lg:flex lg:flex-col w-64 bg-[#221910] text-stone-200 border-r border-stone-800 flex-shrink-0 select-none sticky top-0 h-screen z-30">
          {/* Logo and Brand Header */}
          <div className="h-20 px-6 flex items-center gap-3 border-b border-stone-800/80">
            <img
              src="/logo/NGO's_logo.svg"
              alt="ABPAP Logo"
              className="w-10 h-10 object-contain flex-shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-extrabold text-sm tracking-tight text-white truncate">
                Akhand Bharat
              </span>
              <span className="text-[10px] font-semibold tracking-wider uppercase text-[#ee8c2b] truncate">
                Akhada Peeth Admin
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            <div className="px-3 pb-2 text-[11px] font-bold tracking-wider uppercase text-stone-400">
              Main Menu
            </div>
            {navItems.map((item) => {
              const isActive = item.active;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.path) {
                      navigate(item.path);
                    } else {
                      showModuleNotice(item.label);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                    isActive
                      ? 'bg-[#ee8c2b] text-white font-semibold shadow-md shadow-[#ee8c2b]/20'
                      : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`${
                        isActive ? 'text-white' : 'text-stone-400 group-hover:text-[#ee8c2b]'
                      } transition-colors`}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {!item.path && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-stone-800 text-stone-400 group-hover:text-stone-300">
                      Soon
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Bottom Sidebar Session & Logout */}
          <div className="p-4 border-t border-stone-800/80">
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-stone-300 hover:text-white hover:bg-red-500/10 hover:border-red-500/20 transition-all border border-transparent"
            >
              <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar Overlay */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/60 lg:hidden backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Mobile Slide-over Drawer */}
        <div
          className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#221910] text-stone-200 transform transition-transform duration-300 ease-in-out lg:hidden flex flex-col ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-20 px-6 flex items-center justify-between border-b border-stone-800">
            <div className="flex items-center gap-3">
              <img
                src="/logo/NGO's_logo.svg"
                alt="ABPAP Logo"
                className="w-10 h-10 object-contain"
              />
              <div className="flex flex-col">
                <span className="font-extrabold text-sm tracking-tight text-white">
                  Akhand Bharat
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-[#ee8c2b]">
                  Admin Portal
                </span>
              </div>
            </div>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="p-2 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800"
              aria-label="Close menu"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            <div className="px-3 pb-2 text-[11px] font-bold tracking-wider uppercase text-stone-400">
              Navigation
            </div>
            {navItems.map((item) => {
              const isActive = item.active;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    if (item.path) {
                      navigate(item.path);
                    } else {
                      showModuleNotice(item.label);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#ee8c2b] text-white font-semibold'
                      : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={isActive ? 'text-white' : 'text-stone-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {!item.path && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-stone-800 text-stone-400">
                      Soon
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-stone-800">
            <button
              onClick={() => {
                setMobileSidebarOpen(false);
                setShowLogoutConfirm(true);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-stone-300 hover:text-white hover:bg-red-500/10 transition-colors"
            >
              <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar Header */}
          <header className="h-20 bg-white border-b border-stone-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
            {/* Left Header Area: Mobile Hamburger + Title */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden p-2 text-[#374151] hover:text-[#111827] hover:bg-stone-100 rounded-lg focus:outline-none"
                aria-label="Open sidebar menu"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                  Admin Dashboard
                </h1>
                <p className="text-xs text-[#4b5563] hidden sm:block">
                  Akhand Bharat Parishad Akhada Peeth &bull; Administrative Overview
                </p>
              </div>
            </div>

            {/* Right Header Area: Ashram Status & Admin Profile */}
            <div className="flex items-center gap-3 sm:gap-4">
              {/* Ashram Live Status Badge */}
              <div className="hidden md:flex items-center gap-2 bg-[#4a6741]/10 text-[#4a6741] px-3 py-1.5 rounded-full text-xs font-semibold border border-[#4a6741]/20">
                <span className="w-2 h-2 rounded-full bg-[#4a6741] animate-pulse" />
                Ashram & Gaushala Live
              </div>

              {/* Today's Date */}
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-[#111827]">
                  {new Date().toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <span className="text-[11px] text-[#4b5563]">IST (UTC+05:30)</span>
              </div>

              {/* Admin Profile Chip */}
              <div className="flex items-center gap-2.5 pl-3 border-l border-stone-200">
                <div className="w-9 h-9 rounded-full bg-[#ee8c2b]/15 text-[#ee8c2b] border border-[#ee8c2b]/30 flex items-center justify-center font-bold text-sm">
                  {adminProfile?.email ? adminProfile.email.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="hidden md:flex flex-col">
                  <span className="text-xs font-bold text-[#111827] max-w-[140px] truncate">
                    {adminProfile?.email || 'Administrator'}
                  </span>
                  <span className="text-[10px] font-medium text-[#4a6741]">
                    Authorized Admin
                  </span>
                </div>
              </div>

              {/* Top Bar Quick Logout button */}
              <button
                onClick={() => setShowLogoutConfirm(true)}
                title="Logout"
                className="p-2 text-[#4b5563] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                aria-label="Logout"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </header>

          {/* Page Content Viewport */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
