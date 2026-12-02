import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import type { AdminProfile, SiteContactSettings, GalleryStorageStats } from '../../types/admin';

const AdminSettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'security' | 'contact' | 'gallery'>('security');
  const [galleryStats, setGalleryStats] = useState<GalleryStorageStats | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Notification state
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Email form state
  const [emailForm, setEmailForm] = useState({
    newEmail: '',
    currentPassword: '',
  });
  const [emailLoading, setEmailLoading] = useState(false);

  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Contact settings form state
  const [contactSettings, setContactSettings] = useState<SiteContactSettings>({
    phone: '',
    email: '',
    address: '',
    whatsapp: '',
    hours: '',
    facebookUrl: '',
    youtubeUrl: '',
    instagramUrl: '',
  });
  const [contactLoading, setContactLoading] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/email/test`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotification('success', data.message || 'SMTP verified and test email delivered!');
      } else {
        showNotification('error', data.message || 'SMTP test failed.');
      }
    } catch {
      showNotification('error', 'Network error. Please verify the backend server is running.');
    } finally {
      setTestingSmtp(false);
    }
  };

  const getAuthToken = () => sessionStorage.getItem('admin_token') || '';

  // Fetch initial admin profile and site settings
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Load admin profile from storage
        const storedProfile = sessionStorage.getItem('admin_profile');
        if (storedProfile) {
          try {
            setAdminProfile(JSON.parse(storedProfile));
          } catch (e) {
            console.error('Error parsing admin profile:', e);
          }
        }

        // Fetch settings from backend
        const token = getAuthToken();
        const res = await fetch(`${API_BASE_URL}/api/settings`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            if (json.data.admin) {
              setAdminProfile(json.data.admin);
              sessionStorage.setItem('admin_profile', JSON.stringify(json.data.admin));
            }
            if (json.data.settings) {
              setContactSettings({
                phone: json.data.settings.phone || '',
                email: json.data.settings.email || '',
                address: json.data.settings.address || '',
                whatsapp: json.data.settings.whatsapp || '',
                hours: json.data.settings.hours || '',
                facebookUrl: json.data.settings.facebookUrl || '',
                youtubeUrl: json.data.settings.youtubeUrl || '',
                instagramUrl: json.data.settings.instagramUrl || '',
              });
            }
          }
        }

        // Fetch gallery storage stats for the Gallery Management widget
        const galleryRes = await fetch(`${API_BASE_URL}/api/gallery/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (galleryRes.ok) {
          const galleryJson = await galleryRes.json();
          if (galleryJson.success && galleryJson.data) {
            setGalleryStats(galleryJson.data);
          }
        }
      } catch (err) {
        console.error('Error fetching admin settings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Handle Admin Email Change
  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailForm.newEmail || !emailForm.currentPassword) {
      showNotification('error', 'Please fill in both new email and your current password.');
      return;
    }

    setEmailLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/email`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({
          newEmail: emailForm.newEmail,
          currentPassword: emailForm.currentPassword,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showNotification('success', data.message || 'Email updated successfully!');
        if (adminProfile) {
          const updated = { ...adminProfile, email: data.updatedEmail || emailForm.newEmail };
          setAdminProfile(updated);
          sessionStorage.setItem('admin_profile', JSON.stringify(updated));
        }
        setEmailForm({ newEmail: '', currentPassword: '' });
      } else {
        showNotification('error', data.message || 'Failed to update email.');
      }
    } catch {
      showNotification('error', 'Network error. Could not connect to the server.');
    } finally {
      setEmailLoading(false);
    }
  };

  // Handle Admin Password Change
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      showNotification('error', 'Please fill in all password fields.');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      showNotification('error', 'New password must be at least 8 characters long.');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showNotification('error', 'New password and confirmation do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showNotification('success', data.message || 'Password changed successfully!');
        setPasswordForm({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        showNotification('error', data.message || 'Failed to change password.');
      }
    } catch {
      showNotification('error', 'Network error. Could not connect to the server.');
    } finally {
      setPasswordLoading(false);
    }
  };

  // Handle Contact Info Update
  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/contact`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify(contactSettings),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showNotification('success', 'Website contact details updated successfully!');
      } else {
        showNotification('error', data.message || 'Failed to update contact info.');
      }
    } catch {
      showNotification('error', 'Network error. Could not connect to the server.');
    } finally {
      setContactLoading(false);
    }
  };

  return (
    <AdminLayout>
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 border text-sm max-w-md transition-all animate-fade-in ${
            notification.type === 'success'
              ? 'bg-[#15231b] border-emerald-500/40 text-emerald-200'
              : 'bg-[#291415] border-red-500/40 text-red-200'
          }`}
        >
          {notification.type === 'success' ? (
            <svg className="w-5 h-5 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      <div className="space-y-6 max-w-5xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-stone-200">
          <div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2">
              <span className="p-2 bg-orange-100 text-[#ee8c2b] rounded-xl inline-block">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </span>
              Portal Settings
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Manage your administrator credentials and public organization details.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-stone-200 gap-2">
          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2.5 px-4 py-3 font-semibold text-sm transition-all border-b-2 ${
              activeTab === 'security'
                ? 'border-[#ee8c2b] text-[#ee8c2b]'
                : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span>Account & Security</span>
          </button>

          <button
            onClick={() => setActiveTab('contact')}
            className={`flex items-center gap-2.5 px-4 py-3 font-semibold text-sm transition-all border-b-2 ${
              activeTab === 'contact'
                ? 'border-[#ee8c2b] text-[#ee8c2b]'
                : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <span>Website & Contact Info</span>
          </button>

          <button
            onClick={() => setActiveTab('gallery')}
            className={`flex items-center gap-2.5 px-4 py-3 font-semibold text-sm transition-all border-b-2 ${
              activeTab === 'gallery'
                ? 'border-[#ee8c2b] text-[#ee8c2b]'
                : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
            }`}
          >
            <span className="material-icons text-base">photo_library</span>
            <span>Gallery Management</span>
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-stone-400">
            <div className="w-10 h-10 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm font-medium">Loading settings...</p>
          </div>
        ) : (
          <div>
            {/* TAB 1: ACCOUNT & SECURITY */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                {/* Admin Status Card */}
                <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200/60 flex items-center justify-center text-[#ee8c2b] font-bold text-lg">
                      {adminProfile?.email?.charAt(0).toUpperCase() || 'A'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-stone-900">
                          {adminProfile?.adminId || 'admin'}
                        </h3>
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active Administrator
                        </span>
                      </div>
                      <p className="text-sm text-stone-500 mt-0.5">
                        Current Email: <span className="font-semibold text-stone-800">{adminProfile?.email}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Change Email Form */}
                  <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs flex flex-col">
                    <div className="flex items-center gap-3 pb-4 mb-5 border-b border-stone-100">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="font-bold text-stone-900">Change Admin Email</h2>
                        <p className="text-xs text-stone-500">Update your primary administrative login address</p>
                      </div>
                    </div>

                    <form onSubmit={handleUpdateEmail} className="space-y-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                            New Email Address
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="new-email@example.com"
                            value={emailForm.newEmail}
                            onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                            Current Password (for Verification)
                          </label>
                          <input
                            type="password"
                            required
                            placeholder="Enter your current password"
                            value={emailForm.currentPassword}
                            onChange={(e) => setEmailForm({ ...emailForm, currentPassword: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          />
                        </div>
                      </div>

                      <div className="pt-4 border-t border-stone-100 mt-6">
                        <button
                          type="submit"
                          disabled={emailLoading}
                          className="w-full py-2.5 px-4 bg-[#221910] hover:bg-[#38281b] text-white text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                        >
                          {emailLoading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <span>Updating Email...</span>
                            </>
                          ) : (
                            <span>Update Email Address</span>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Change Password Form */}
                  <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs flex flex-col">
                    <div className="flex items-center gap-3 pb-4 mb-5 border-b border-stone-100">
                      <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="font-bold text-stone-900">Change Password</h2>
                        <p className="text-xs text-stone-500">Ensure strong credentials for portal security</p>
                      </div>
                    </div>

                    <form onSubmit={handleUpdatePassword} className="space-y-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                            Current Password
                          </label>
                          <input
                            type="password"
                            required
                            placeholder="Enter current password"
                            value={passwordForm.currentPassword}
                            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                            New Password (min 8 chars)
                          </label>
                          <input
                            type="password"
                            required
                            placeholder="Enter new strong password"
                            value={passwordForm.newPassword}
                            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                            Confirm New Password
                          </label>
                          <input
                            type="password"
                            required
                            placeholder="Confirm new password"
                            value={passwordForm.confirmPassword}
                            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          />
                        </div>
                      </div>

                      <div className="pt-4 border-t border-stone-100 mt-6">
                        <button
                          type="submit"
                          disabled={passwordLoading}
                          className="w-full py-2.5 px-4 bg-[#ee8c2b] hover:bg-[#d97706] text-white text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                        >
                          {passwordLoading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <span>Updating Password...</span>
                            </>
                          ) : (
                            <span>Change Password</span>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* SMTP Email Service Card */}
                <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-stone-900">SMTP Email Delivery Service</h3>
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Gmail SMTP Configured
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1">
                        Handles all transactional emails (contact inquiries, volunteer updates, receipts) through secure SMTP.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestSmtp}
                    disabled={testingSmtp}
                    className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                  >
                    {testingSmtp ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-stone-800 border-t-transparent rounded-full animate-spin"></div>
                        <span>Testing Connection...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 text-[#ee8c2b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                        <span>Send Test Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: WEBSITE & CONTACT INFO */}
            {activeTab === 'contact' && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
                <div className="flex items-start gap-4 pb-4 border-b border-stone-100">
                  <div className="p-3 bg-orange-50 text-[#ee8c2b] rounded-2xl shrink-0">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">Organization & Contact Info</h2>
                    <p className="text-sm text-stone-500">
                      Changes made here instantly update the public <strong>Contact Us</strong> page, <strong>Website Footer</strong>, and public communication.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleUpdateContact} className="space-y-6">
                  {/* Primary Contact Details */}
                  <div>
                    <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-4">
                      Direct Contact Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                          Primary Phone Number
                        </label>
                        <input
                          type="text"
                          required
                          value={contactSettings.phone}
                          onChange={(e) => setContactSettings({ ...contactSettings, phone: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          placeholder="e.g. 9536713444"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                          WhatsApp / Helpline Number
                        </label>
                        <input
                          type="text"
                          value={contactSettings.whatsapp}
                          onChange={(e) => setContactSettings({ ...contactSettings, whatsapp: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          placeholder="e.g. 8755561112"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                          Public Inquiry Email
                        </label>
                        <input
                          type="email"
                          required
                          value={contactSettings.email}
                          onChange={(e) => setContactSettings({ ...contactSettings, email: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          placeholder="e.g. brahmananadmaharaj1@gmail.com"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                          Visiting / Support Hours
                        </label>
                        <input
                          type="text"
                          value={contactSettings.hours}
                          onChange={(e) => setContactSettings({ ...contactSettings, hours: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          placeholder="e.g. 6:00 AM - 8:00 PM"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Physical Address */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                      Ashram & Headquarters Physical Address
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={contactSettings.address}
                      onChange={(e) => setContactSettings({ ...contactSettings, address: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                      placeholder="Enter full Ashram address..."
                    />
                  </div>

                  {/* Social Media Links */}
                  <div className="pt-4 border-t border-stone-100">
                    <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-4">
                      Official Social Media Links
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                          Facebook URL
                        </label>
                        <input
                          type="url"
                          value={contactSettings.facebookUrl}
                          onChange={(e) => setContactSettings({ ...contactSettings, facebookUrl: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          placeholder="https://facebook.com/..."
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                          YouTube URL
                        </label>
                        <input
                          type="url"
                          value={contactSettings.youtubeUrl}
                          onChange={(e) => setContactSettings({ ...contactSettings, youtubeUrl: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          placeholder="https://youtube.com/..."
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                          Instagram URL
                        </label>
                        <input
                          type="url"
                          value={contactSettings.instagramUrl}
                          onChange={(e) => setContactSettings({ ...contactSettings, instagramUrl: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                          placeholder="https://instagram.com/..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4 border-t border-stone-100 flex justify-end">
                    <button
                      type="submit"
                      disabled={contactLoading}
                      className="px-6 py-2.5 bg-[#ee8c2b] hover:bg-[#d97706] text-white font-bold text-sm rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
                    >
                      {contactLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          <span>Save Contact Settings</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 3: GALLERY MANAGEMENT WIDGET */}
            {activeTab === 'gallery' && (
              <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#ee8c2b] flex items-center justify-center shrink-0">
                      <span className="material-icons text-2xl">photo_library</span>
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-stone-900">
                        Public Gallery Management
                      </h2>
                      <p className="text-xs text-stone-500 mt-1">
                        Upload, replace, and remove Ashram photos stored in Supabase Storage &amp; Database.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/admin/gallery"
                    className="px-5 py-2.5 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-sm font-bold shadow-sm transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                  >
                    <span>Open Gallery Manager</span>
                    <span className="material-icons text-base">arrow_forward</span>
                  </Link>
                </div>

                {/* Live Storage Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/70">
                    <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                      Total Uploaded Photos
                    </span>
                    <p className="text-2xl font-black text-stone-900 mt-1">
                      {galleryStats ? galleryStats.imageCount : '—'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/70">
                    <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                      Storage Used
                    </span>
                    <p className="text-2xl font-black text-[#ee8c2b] mt-1">
                      {galleryStats
                        ? `${(galleryStats.usedBytes / (1024 * 1024)).toFixed(2)} MB`
                        : '—'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/70">
                    <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                      Remaining Capacity
                    </span>
                    <p className="text-2xl font-black text-emerald-700 mt-1">
                      {galleryStats
                        ? `${(galleryStats.remainingBytes / (1024 * 1024)).toFixed(2)} MB`
                        : '—'}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200/60 text-xs text-stone-700 space-y-1.5">
                  <p className="font-bold text-[#c96e15]">Upload &amp; Optimization Policy</p>
                  <ul className="list-disc list-inside space-y-1 text-stone-600">
                    <li>Maximum <strong>6 images</strong> per upload batch, up to <strong>8 MB</strong> per image.</li>
                    <li>All images are automatically compressed to <strong>WebP</strong> before saving in Supabase Storage.</li>
                    <li>Replacing or deleting an image automatically removes the old file from Supabase Storage.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
