import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import DownloadReportModal, {
  DownloadReportButton,
} from '../../components/admin/DownloadReportModal';
import {
  exportStyledExcelReport,
  formatIstDateTime,
  isDateWithinIstRange,
  type ResolvedDateRange,
} from '../../utils/excelExport';
import { API_BASE_URL } from '../../config/api';
import type {
  AdminDonationRecord,
  DonationPaymentStatus,
  DonationStatsSummary,
} from '../../types/admin';

const STATUS_LABELS: Record<DonationPaymentStatus, string> = {
  pending_verification: 'Pending Verification',
  verified: 'Verified',
  rejected: 'Rejected',
};

const STATUS_BADGES: Record<DonationPaymentStatus, string> = {
  pending_verification: 'bg-amber-100 text-amber-800 border-amber-300',
  verified: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  rejected: 'bg-red-100 text-red-800 border-red-300',
};

const AdminDonations: React.FC = () => {
  const [donations, setDonations] = useState<AdminDonationRecord[]>([]);
  const [stats, setStats] = useState<DonationStatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upi' | 'razorpay'>('upi');
  const [statusFilter, setStatusFilter] = useState<'all' | DonationPaymentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Inline Excel-style editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<AdminDonationRecord>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  // Manual entry row state
  const [showAddRow, setShowAddRow] = useState(false);
  const [addingRow, setAddingRow] = useState(false);
  const [newRow, setNewRow] = useState({
    donorName: '',
    donorEmail: '',
    donorPhone: '',
    transactionId: '',
    amount: '',
    purpose: 'Gaushala Donation',
    donationDate: new Date().toISOString().slice(0, 10),
    paymentStatus: 'verified' as DonationPaymentStatus,
    adminRemarks: '',
  });

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const getAuthToken = () => sessionStorage.getItem('admin_token') || '';

  const showToast = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const fetchDonations = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/donations/admin`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` },
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setDonations(json.data.donations || []);
        setStats(json.data.stats || null);
      } else {
        showToast('error', json.message || 'Failed to load donation records.');
      }
    } catch {
      showToast('error', 'Network error while loading donations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredDonations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return donations.filter((d) => {
      const methodMatch =
        activeTab === 'upi' ? d.paymentMethod === 'direct_upi' : d.paymentMethod === 'razorpay';
      if (!methodMatch) return false;
      if (statusFilter !== 'all' && d.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        d.donorName.toLowerCase().includes(q) ||
        d.donorEmail.toLowerCase().includes(q) ||
        d.donorPhone.includes(q) ||
        (d.transactionId || '').toLowerCase().includes(q) ||
        d.purpose.toLowerCase().includes(q)
      );
    });
  }, [donations, activeTab, statusFilter, searchQuery]);

  const startEditing = (row: AdminDonationRecord) => {
    setEditingId(row.id);
    setEditDraft({
      donorName: row.donorName,
      donorEmail: row.donorEmail,
      donorPhone: row.donorPhone,
      transactionId: row.transactionId || '',
      amount: row.amount,
      purpose: row.purpose,
      donationDate: row.donationDate,
      paymentStatus: row.paymentStatus,
      adminRemarks: row.adminRemarks || '',
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditDraft({});
  };

  const handleSaveRow = async (id: string) => {
    setSavingId(id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/donations/admin/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify(editDraft),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', 'Donation record updated.');
        setEditingId(null);
        setEditDraft({});
        await fetchDonations();
      } else {
        showToast('error', json.message || 'Failed to save changes.');
      }
    } catch {
      showToast('error', 'Network error while saving donation.');
    } finally {
      setSavingId(null);
    }
  };

  const handleQuickStatusChange = async (
    row: AdminDonationRecord,
    nextStatus: DonationPaymentStatus
  ) => {
    setSavingId(row.id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/donations/admin/${row.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({ paymentStatus: nextStatus }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', `Marked as ${STATUS_LABELS[nextStatus]}.`);
        await fetchDonations();
      } else {
        showToast('error', json.message || 'Failed to update status.');
      }
    } catch {
      showToast('error', 'Network error while updating status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAddManualDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingRow(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/donations/admin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({
          ...newRow,
          amount: Number(newRow.amount),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', 'Manual donation record added.');
        setShowAddRow(false);
        setNewRow({
          donorName: '',
          donorEmail: '',
          donorPhone: '',
          transactionId: '',
          amount: '',
          purpose: 'Gaushala Donation',
          donationDate: new Date().toISOString().slice(0, 10),
          paymentStatus: 'verified',
          adminRemarks: '',
        });
        await fetchDonations();
      } else {
        showToast('error', json.message || 'Failed to add manual donation.');
      }
    } catch {
      showToast('error', 'Network error while adding donation.');
    } finally {
      setAddingRow(false);
    }
  };

  const handleDeleteRow = async (row: AdminDonationRecord) => {
    if (!window.confirm(`Delete donation record for "${row.donorName}"?`)) return;
    setSavingId(row.id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/donations/admin/${row.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getAuthToken()}` },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', 'Donation record deleted.');
        await fetchDonations();
      } else {
        showToast('error', json.message || 'Failed to delete record.');
      }
    } catch {
      showToast('error', 'Network error while deleting record.');
    } finally {
      setSavingId(null);
    }
  };

  const handleExportDonationsExcel = async (range: ResolvedDateRange) => {
    const q = searchQuery.trim().toLowerCase();
    const matching = donations.filter((d) => {
      if (statusFilter !== 'all' && d.paymentStatus !== statusFilter) return false;
      if (
        q &&
        !(
          d.donorName.toLowerCase().includes(q) ||
          d.donorEmail.toLowerCase().includes(q) ||
          d.donorPhone.includes(q) ||
          (d.transactionId || '').toLowerCase().includes(q) ||
          d.purpose.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return isDateWithinIstRange(d.donationDate || d.createdAt, range);
    });

    if (matching.length === 0) {
      return { exportedCount: 0 };
    }

    const totalVerifiedAmount = matching
      .filter((d) => d.paymentStatus === 'verified')
      .reduce((sum, d) => sum + Number(d.amount || 0), 0);

    await exportStyledExcelReport({
      reportTitle: 'Donations Report',
      sheetName: 'Donations Report',
      fileName: `Donations_Report_${range.fileSuffix}.xlsx`,
      periodLabel: range.label,
      columns: [
        { header: 'Donation ID', key: 'id', type: 'text', minWidth: 16 },
        { header: 'Donor Name', key: 'donorName', type: 'text', minWidth: 20 },
        { header: 'Email Address', key: 'donorEmail', type: 'text', minWidth: 24 },
        { header: 'Mobile Number', key: 'donorPhone', type: 'text', minWidth: 15 },
        { header: 'Donation Purpose', key: 'purpose', type: 'text', minWidth: 20 },
        { header: 'Donation Amount', key: 'amount', type: 'currency', minWidth: 16 },
        { header: 'Payment Method', key: 'paymentMethod', type: 'text', minWidth: 16 },
        { header: 'Transaction ID / UTR', key: 'transactionId', type: 'text', minWidth: 20 },
        { header: 'Donation Date and Time', key: 'dateTime', type: 'text', minWidth: 22 },
        { header: 'Verification Status', key: 'status', type: 'text', minWidth: 18 },
        { header: 'Admin Remarks', key: 'remarks', type: 'text', minWidth: 24 },
      ],
      rows: matching.map((d) => ({
        id: d.id,
        donorName: d.donorName,
        donorEmail: d.donorEmail,
        donorPhone: d.donorPhone,
        purpose: d.purpose,
        amount: d.amount,
        paymentMethod: d.paymentMethod === 'direct_upi' ? 'Direct UPI' : 'Razorpay Card',
        transactionId: d.transactionId || '—',
        dateTime: formatIstDateTime(d.createdAt || d.donationDate),
        status: STATUS_LABELS[d.paymentStatus],
        remarks: d.adminRemarks || '—',
      })),
      summaryRows: [
        {
          label: `Total Verified Donation Amount (${matching.length} records)`,
          values: {
            amount: totalVerifiedAmount,
          },
        },
      ],
    });

    showToast('success', `Downloaded Donations Report (${matching.length} records).`);
    return { exportedCount: matching.length };
  };

  return (
    <AdminLayout>
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 border text-sm max-w-md ${
            notification.type === 'success'
              ? 'bg-[#15231b] border-emerald-500/40 text-emerald-200'
              : 'bg-[#291415] border-red-500/40 text-red-200'
          }`}
        >
          <span className="material-icons text-lg shrink-0">
            {notification.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-stone-200">
          <div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-orange-100 text-[#ee8c2b] rounded-xl inline-flex">
                <span className="material-icons text-xl">volunteer_activism</span>
              </span>
              Donations &amp; UPI Verification
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Review, verify, edit, and manually record Ashram donations against bank statements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('upi');
                setShowAddRow((v) => !v);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <span className="material-icons text-base">add</span>
              <span>Add Manual Donation</span>
            </button>
            <DownloadReportButton onClick={() => setIsReportModalOpen(true)} />
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
              Total Verified Donations
            </span>
            <p className="text-2xl font-black text-emerald-700 mt-1">
              ₹{(stats?.totalVerifiedAmount ?? 0).toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-stone-500 mt-1">{stats?.verifiedCount ?? 0} verified</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
              Pending Verification
            </span>
            <p className="text-2xl font-black text-amber-600 mt-1">
              {stats?.pendingVerificationCount ?? 0}
            </p>
            <p className="text-xs text-stone-500 mt-1">Awaiting bank check</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
              Direct UPI Donations
            </span>
            <p className="text-2xl font-black text-[#ee8c2b] mt-1">
              ₹{(stats?.directUpiAmount ?? 0).toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-stone-500 mt-1">{stats?.directUpiCount ?? 0} submissions</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
              Razorpay Card Donations
            </span>
            <p className="text-2xl font-black text-stone-900 mt-1">
              ₹{(stats?.razorpayAmount ?? 0).toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-stone-500 mt-1">{stats?.razorpayCount ?? 0} transactions</p>
          </div>
        </div>

        {/* Section Tabs & Filters */}
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-5 pt-4 pb-3 border-b border-stone-200">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('upi')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  activeTab === 'upi'
                    ? 'bg-[#ee8c2b] text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                UPI Payments ({stats?.directUpiCount ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('razorpay')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  activeTab === 'razorpay'
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                Razorpay Card Payments ({stats?.razorpayCount ?? 0})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search donor, UTR, phone..."
                className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | DonationPaymentStatus)}
                className="px-3 py-2 rounded-xl border border-stone-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30"
              >
                <option value="all">All Statuses</option>
                <option value="pending_verification">Pending Verification</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Manual Entry Form */}
          {showAddRow && activeTab === 'upi' && (
            <form
              onSubmit={handleAddManualDonation}
              className="p-5 bg-orange-50/60 border-b border-orange-200/70 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#c96e15] uppercase tracking-wider">
                  Add Manual UPI Donation Record
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddRow(false)}
                  className="text-xs font-bold text-stone-500 hover:text-stone-800"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Donor Name (alphabets)"
                  value={newRow.donorName}
                  onChange={(e) =>
                    setNewRow({ ...newRow, donorName: e.target.value.replace(/[^A-Za-z\s]/g, '') })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={newRow.donorEmail}
                  onChange={(e) => setNewRow({ ...newRow, donorEmail: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                />
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="10-digit Phone"
                  value={newRow.donorPhone}
                  onChange={(e) =>
                    setNewRow({
                      ...newRow,
                      donorPhone: e.target.value.replace(/\D/g, '').slice(0, 10),
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Transaction ID / UTR"
                  value={newRow.transactionId}
                  onChange={(e) => setNewRow({ ...newRow, transactionId: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-mono"
                />
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="Amount (₹)"
                  value={newRow.amount}
                  onChange={(e) => setNewRow({ ...newRow, amount: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Purpose"
                  value={newRow.purpose}
                  onChange={(e) => setNewRow({ ...newRow, purpose: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                />
                <input
                  type="date"
                  required
                  value={newRow.donationDate}
                  onChange={(e) => setNewRow({ ...newRow, donationDate: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                />
                <select
                  value={newRow.paymentStatus}
                  onChange={(e) =>
                    setNewRow({
                      ...newRow,
                      paymentStatus: e.target.value as DonationPaymentStatus,
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold"
                >
                  <option value="verified">Verified</option>
                  <option value="pending_verification">Pending Verification</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={addingRow}
                  className="px-5 py-2 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-xs font-bold disabled:opacity-50"
                >
                  {addingRow ? 'Saving...' : 'Save Donation Row'}
                </button>
              </div>
            </form>
          )}

          {/* Excel-Style Editable Spreadsheet Table */}
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-stone-400">
              <div className="w-8 h-8 border-3 border-[#ee8c2b] border-t-transparent rounded-full animate-spin mb-2" />
              <p className="text-xs font-medium">Loading donation records...</p>
            </div>
          ) : filteredDonations.length === 0 ? (
            <div className="py-14 text-center text-stone-500 text-sm">
              No {activeTab === 'upi' ? 'Direct UPI' : 'Razorpay'} donation records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-100 text-stone-700 font-bold uppercase tracking-wider border-b border-stone-300">
                    <th className="px-3 py-3 border-r border-stone-200">#</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[150px]">Donor Name</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[170px]">Email &amp; Phone</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[160px]">Transaction ID / UTR</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[100px]">Amount (₹)</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[150px]">Purpose</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[115px]">Date</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[150px]">Status</th>
                    <th className="px-3 py-3 border-r border-stone-200 min-w-[140px]">Remarks</th>
                    <th className="px-3 py-3 min-w-[140px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {filteredDonations.map((row, index) => {
                    const isEditing = editingId === row.id;
                    const isSaving = savingId === row.id;

                    return (
                      <tr
                        key={row.id}
                        className={`${
                          isEditing ? 'bg-orange-50/70' : 'hover:bg-stone-50/80'
                        } transition-colors`}
                      >
                        <td className="px-3 py-2.5 border-r border-stone-200 text-stone-400 font-mono">
                          {index + 1}
                        </td>

                        {/* Donor Name */}
                        <td className="px-3 py-2.5 border-r border-stone-200 font-semibold text-stone-900">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDraft.donorName || ''}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  donorName: e.target.value.replace(/[^A-Za-z\s]/g, ''),
                                })
                              }
                              className="w-full px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs"
                            />
                          ) : (
                            row.donorName
                          )}
                        </td>

                        {/* Email & Phone */}
                        <td className="px-3 py-2.5 border-r border-stone-200 text-stone-600">
                          {isEditing ? (
                            <div className="space-y-1">
                              <input
                                type="email"
                                value={editDraft.donorEmail || ''}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, donorEmail: e.target.value })
                                }
                                className="w-full px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs"
                              />
                              <input
                                type="tel"
                                maxLength={10}
                                value={editDraft.donorPhone || ''}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    donorPhone: e.target.value.replace(/\D/g, '').slice(0, 10),
                                  })
                                }
                                className="w-full px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="truncate max-w-[180px]">{row.donorEmail}</div>
                              <div className="text-[11px] text-stone-400">{row.donorPhone}</div>
                            </div>
                          )}
                        </td>

                        {/* Transaction ID / UTR */}
                        <td className="px-3 py-2.5 border-r border-stone-200 font-mono text-stone-800">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDraft.transactionId || ''}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, transactionId: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs font-mono"
                            />
                          ) : (
                            <span>{row.transactionId || '—'}</span>
                          )}
                        </td>

                        {/* Amount */}
                        <td className="px-3 py-2.5 border-r border-stone-200 font-bold text-stone-900">
                          {isEditing ? (
                            <input
                              type="number"
                              min={1}
                              value={editDraft.amount ?? 0}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  amount: Number(e.target.value) || 0,
                                })
                              }
                              className="w-24 px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs"
                            />
                          ) : (
                            `₹${row.amount.toLocaleString('en-IN')}`
                          )}
                        </td>

                        {/* Purpose */}
                        <td className="px-3 py-2.5 border-r border-stone-200 text-stone-700">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDraft.purpose || ''}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, purpose: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs"
                            />
                          ) : (
                            row.purpose
                          )}
                        </td>

                        {/* Date */}
                        <td className="px-3 py-2.5 border-r border-stone-200 text-stone-600">
                          {isEditing ? (
                            <input
                              type="date"
                              value={editDraft.donationDate || ''}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, donationDate: e.target.value })
                              }
                              className="px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs"
                            />
                          ) : (
                            row.donationDate
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-3 py-2.5 border-r border-stone-200">
                          {isEditing ? (
                            <select
                              value={editDraft.paymentStatus || row.paymentStatus}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  paymentStatus: e.target.value as DonationPaymentStatus,
                                })
                              }
                              className="w-full px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs font-semibold"
                            >
                              <option value="pending_verification">Pending Verification</option>
                              <option value="verified">Verified</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          ) : (
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                STATUS_BADGES[row.paymentStatus]
                              }`}
                            >
                              {STATUS_LABELS[row.paymentStatus]}
                            </span>
                          )}
                        </td>

                        {/* Remarks */}
                        <td className="px-3 py-2.5 border-r border-stone-200 text-stone-600">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDraft.adminRemarks || ''}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, adminRemarks: e.target.value })
                              }
                              placeholder="Bank note..."
                              className="w-full px-2 py-1 border border-[#ee8c2b] rounded bg-white text-xs"
                            />
                          ) : (
                            <span className="truncate block max-w-[150px]">
                              {row.adminRemarks || '—'}
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-3 py-2.5">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSaveRow(row.id)}
                                disabled={isSaving}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] disabled:opacity-50"
                              >
                                {isSaving ? '...' : 'Save'}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditing}
                                className="px-2 py-1 rounded-lg border border-stone-300 text-stone-600 hover:bg-stone-100 font-bold text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {row.paymentMethod === 'direct_upi' &&
                                row.paymentStatus === 'pending_verification' && (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStatusChange(row, 'verified')}
                                    disabled={isSaving}
                                    className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px]"
                                    title="Mark as Verified after checking bank statement"
                                  >
                                    Verify
                                  </button>
                                )}
                              <button
                                type="button"
                                onClick={() => startEditing(row)}
                                className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-[11px]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(row)}
                                disabled={isSaving}
                                className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-[11px]"
                              >
                                Del
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <DownloadReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Download Donations Report"
        description="Export filtered donation records as a formatted Excel (.xlsx) file."
        onExport={handleExportDonationsExcel}
      />
    </AdminLayout>
  );
};

export default AdminDonations;
