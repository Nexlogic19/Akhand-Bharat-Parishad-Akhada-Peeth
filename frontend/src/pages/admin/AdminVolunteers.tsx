import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import StatusBadge from '../../components/admin/StatusBadge';
import DownloadReportModal, {
  DownloadReportButton,
} from '../../components/admin/DownloadReportModal';
import {
  exportStyledExcelReport,
  formatIstDateTime,
  isDateWithinIstRange,
  type ResolvedDateRange,
} from '../../utils/excelExport';
import type { VolunteerApplication, VolunteerStatus } from '../../types/admin';

interface DashboardStats {
  totalApplications: number;
  pendingApplications: number;
  approvedApplications: number;
  volunteersStayingAtAshram: number;
  completedVisits: number;
  upcomingArrivalsCount: number;
}

const AdminVolunteers: React.FC = () => {
  const [applications, setApplications] = useState<VolunteerApplication[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statsLoading, setStatsLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalApplications: 0,
    pendingApplications: 0,
    approvedApplications: 0,
    volunteersStayingAtAshram: 0,
    completedVisits: 0,
    upcomingArrivalsCount: 0,
  });

  // Search, filter, and pagination states
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sevaFilter, setSevaFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Modals state
  const [selectedApp, setSelectedApp] = useState<VolunteerApplication | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject' | 'on_hold' | 'cancel' | 'check_in' | 'check_out';
    targetApp: VolunteerApplication;
    title: string;
    description: string;
    buttonText: string;
    buttonColor: string;
    remarksRequired?: boolean;
  } | null>(null);

  // Remarks state
  const [adminRemarks, setAdminRemarks] = useState<string>('');
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  const getAuthToken = () => sessionStorage.getItem('admin_token') || '';

  // Fetch Dashboard Stats
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/volunteers/admin/stats', {
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStats({
          totalApplications: data.data.totalApplications,
          pendingApplications: data.data.pendingApplications,
          approvedApplications: data.data.approvedApplications,
          volunteersStayingAtAshram: data.data.volunteersStayingAtAshram,
          completedVisits: data.data.completedVisits,
          upcomingArrivalsCount: data.data.upcomingArrivalsCount,
        });
      }
    } catch {
      console.error('Could not fetch volunteer stats');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch Applications List
  const fetchApplications = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (sevaFilter !== 'all') params.append('seva', sevaFilter);
      if (searchTerm.trim()) params.append('search', searchTerm.trim());

      const res = await fetch(`http://localhost:5000/api/volunteers/admin/applications?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setApplications(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalCount(data.pagination?.total || 0);
        setCurrentPage(page);
      } else {
        showNotification('error', data.message || 'Failed to retrieve applications.');
      }
    } catch {
      showNotification('error', 'Unable to connect to backend server on port 5000.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter, sevaFilter]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchApplications(1);
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [fetchApplications]);

  // Open Details Modal
  const handleOpenDetails = (app: VolunteerApplication) => {
    setSelectedApp(app);
    setAdminRemarks(app.admin_remarks || '');
    setIsDetailModalOpen(true);
  };

  // Open Status Confirmation Dialog
  const triggerStatusConfirm = (
    type: 'approve' | 'reject' | 'on_hold' | 'cancel' | 'check_in' | 'check_out',
    targetApp: VolunteerApplication
  ) => {
    let title = '';
    let description = '';
    let buttonText = '';
    let buttonColor = 'bg-[#ee8c2b] hover:bg-[#d97b1f]';

    switch (type) {
      case 'approve':
        title = `Approve Volunteer ${targetApp.full_name}?`;
        description = `Application ${targetApp.application_id} will be marked as Approved. The applicant may now arrive on ${targetApp.expected_arrival_date}.`;
        buttonText = 'Confirm Approval';
        buttonColor = 'bg-[#4a6741] hover:bg-[#3d5536]';
        break;
      case 'reject':
        title = `Reject Volunteer ${targetApp.full_name}?`;
        description = `Application ${targetApp.application_id} will be declined. Please enter internal remarks explaining the rejection.`;
        buttonText = 'Confirm Rejection';
        buttonColor = 'bg-red-600 hover:bg-red-700';
        break;
      case 'on_hold':
        title = `Put ${targetApp.full_name}'s Application On Hold?`;
        description = `Mark application ${targetApp.application_id} as On Hold while awaiting further information or committee review.`;
        buttonText = 'Put On Hold';
        buttonColor = 'bg-blue-600 hover:bg-blue-700';
        break;
      case 'cancel':
        title = `Cancel Application ${targetApp.application_id}?`;
        description = `This will cancel the planned seva visit for ${targetApp.full_name}.`;
        buttonText = 'Confirm Cancellation';
        buttonColor = 'bg-stone-600 hover:bg-stone-700';
        break;
      case 'check_in':
        title = `Check In ${targetApp.full_name} at the Ashram?`;
        description = `This confirms the volunteer has arrived on campus. The actual arrival timestamp will be recorded and on-campus volunteer count incremented.`;
        buttonText = 'Confirm Check-In';
        buttonColor = 'bg-teal-600 hover:bg-teal-700';
        break;
      case 'check_out':
        title = `Check Out ${targetApp.full_name}?`;
        description = `This records that ${targetApp.full_name} has completed their seva stay and left the Ashram campus.`;
        buttonText = 'Confirm Check-Out';
        buttonColor = 'bg-stone-800 hover:bg-stone-900';
        break;
    }

    setConfirmAction({
      type,
      targetApp,
      title,
      description,
      buttonText,
      buttonColor,
      remarksRequired: type === 'reject',
    });
    setAdminRemarks(targetApp.admin_remarks || '');
    setIsConfirmModalOpen(true);
  };

  // Execute Action
  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    const { type, targetApp } = confirmAction;

    setActionLoading(true);
    try {
      let endpoint = '';
      let method = 'PATCH';
      let payload: Record<string, any> = {};

      if (type === 'check_in') {
        endpoint = `http://localhost:5000/api/volunteers/admin/applications/${targetApp.id}/check-in`;
        method = 'POST';
        payload = { remarks: adminRemarks };
      } else if (type === 'check_out') {
        endpoint = `http://localhost:5000/api/volunteers/admin/applications/${targetApp.id}/check-out`;
        method = 'POST';
        payload = { remarks: adminRemarks };
      } else {
        endpoint = `http://localhost:5000/api/volunteers/admin/applications/${targetApp.id}/status`;
        method = 'PATCH';
        let newStatus: VolunteerStatus = 'pending';
        if (type === 'approve') newStatus = 'approved';
        if (type === 'reject') newStatus = 'rejected';
        if (type === 'on_hold') newStatus = 'on_hold';
        if (type === 'cancel') newStatus = 'cancelled';
        payload = { status: newStatus, remarks: adminRemarks };
      }

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Operation failed.');
      }

      showNotification('success', data.message || 'Action executed successfully.');
      setIsConfirmModalOpen(false);
      setConfirmAction(null);

      // If details modal was open for this app, update its data
      if (selectedApp && selectedApp.id === targetApp.id) {
        setSelectedApp(data.data);
      }

      // Refresh list and stats
      fetchApplications(currentPage);
      fetchStats();
    } catch (err: any) {
      showNotification('error', err.message || 'Error executing action.');
    } finally {
      setActionLoading(false);
    }
  };

  // Save Remarks Independently from Details Modal
  const handleSaveRemarks = async () => {
    if (!selectedApp) return;
    setActionLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/volunteers/admin/applications/${selectedApp.id}/remarks`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({ remarks: adminRemarks }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotification('success', 'Remarks updated.');
        setSelectedApp(data.data);
        fetchApplications(currentPage);
      } else {
        showNotification('error', data.message || 'Failed to update remarks.');
      }
    } catch {
      showNotification('error', 'Network error updating remarks.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportVolunteersExcel = async (range: ResolvedDateRange) => {
    const params = new URLSearchParams({
      page: '1',
      limit: '1000',
    });
    if (statusFilter !== 'all') params.append('status', statusFilter);
    if (sevaFilter !== 'all') params.append('seva', sevaFilter);
    if (searchTerm.trim()) params.append('search', searchTerm.trim());

    const res = await fetch(
      `${API_BASE_URL}/api/volunteers/admin/applications?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
        },
      }
    );
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch volunteer records for export.');
    }

    const allRows: VolunteerApplication[] = json.data || [];
    const matching = allRows.filter((v) => isDateWithinIstRange(v.created_at, range));

    if (matching.length === 0) {
      return { exportedCount: 0 };
    }

    await exportStyledExcelReport({
      reportTitle: 'Volunteers Report',
      sheetName: 'Volunteers Report',
      fileName: `Volunteers_Report_${range.fileSuffix}.xlsx`,
      periodLabel: range.label,
      columns: [
        { header: 'Volunteer ID', key: 'applicationId', type: 'text', minWidth: 16 },
        { header: 'Volunteer Name', key: 'fullName', type: 'text', minWidth: 20 },
        { header: 'Email Address', key: 'email', type: 'text', minWidth: 24 },
        { header: 'Mobile Number', key: 'mobile', type: 'text', minWidth: 15 },
        { header: 'Area of Service', key: 'sevaArea', type: 'text', minWidth: 22 },
        { header: 'Application Date', key: 'applicationDate', type: 'text', minWidth: 20 },
        { header: 'Expected Arrival Date', key: 'expectedArrival', type: 'text', minWidth: 18 },
        { header: 'Expected Departure Date', key: 'expectedDeparture', type: 'text', minWidth: 18 },
        { header: 'Actual Check-in Date', key: 'checkedInAt', type: 'text', minWidth: 20 },
        { header: 'Actual Check-out Date', key: 'checkedOutAt', type: 'text', minWidth: 20 },
        { header: 'Service Duration', key: 'duration', type: 'text', minWidth: 16 },
        { header: 'Volunteer Status', key: 'status', type: 'text', minWidth: 16 },
        { header: 'Admin Remarks', key: 'remarks', type: 'text', minWidth: 26 },
      ],
      rows: matching.map((v) => {
        const arr = new Date(v.expected_arrival_date);
        const dep = new Date(v.expected_departure_date);
        const days =
          !Number.isNaN(arr.getTime()) && !Number.isNaN(dep.getTime())
            ? Math.max(1, Math.ceil((dep.getTime() - arr.getTime()) / (1000 * 60 * 60 * 24)))
            : 1;
        const sevaArea =
          v.preferred_seva === 'Other' && v.other_seva ? v.other_seva : v.preferred_seva;

        return {
          applicationId: v.application_id || v.id,
          fullName: v.full_name,
          email: v.email,
          mobile: v.mobile_number,
          sevaArea,
          applicationDate: formatIstDateTime(v.created_at),
          expectedArrival: v.expected_arrival_date || '—',
          expectedDeparture: v.expected_departure_date || '—',
          checkedInAt: formatIstDateTime(v.checked_in_at),
          checkedOutAt: formatIstDateTime(v.checked_out_at),
          duration: `${days} day${days > 1 ? 's' : ''}`,
          status: String(v.status).replace(/_/g, ' ').toUpperCase(),
          remarks: v.admin_remarks || '—',
        };
      }),
      summaryRows: [
        {
          label: `Total Volunteer Count: ${matching.length}`,
          values: {},
        },
      ],
    });

    showNotification('success', `Downloaded Volunteers Report (${matching.length} records).`);
    return { exportedCount: matching.length };
  };

  return (
    <AdminLayout>
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 max-w-md p-4 rounded-2xl shadow-xl border flex items-start gap-3 transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-red-50 text-red-900 border-red-300'
          }`}
        >
          <span className="material-icons text-xl flex-shrink-0 mt-0.5">
            {notification.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <div className="flex-1 text-sm font-medium">{notification.message}</div>
          <button onClick={() => setNotification(null)} className="text-stone-400 hover:text-stone-700">
            <span className="material-icons text-sm">close</span>
          </button>
        </div>
      )}

      {/* Top Banner Header */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#ee8c2b]/15 text-[#ee8c2b] flex items-center justify-center flex-shrink-0">
            <span className="material-icons text-2xl">diversity_3</span>
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
              Volunteer Seva Management
            </h1>
            <p className="text-xs text-[#4b5563] mt-0.5">
              Review volunteer intake, approve seva duties, track arrivals, and manage on-campus residency.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              fetchStats();
              fetchApplications(currentPage);
            }}
            disabled={loading || statsLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-[#374151] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
          >
            <span className={`material-icons text-sm text-[#ee8c2b] ${loading ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <span>Refresh Table</span>
          </button>
          <DownloadReportButton onClick={() => setIsReportModalOpen(true)} />
        </div>
      </div>

      {/* REAL-TIME STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {/* Total Applications */}
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-stone-500">Total Registered</span>
            <span className="w-8 h-8 rounded-lg bg-stone-100 text-stone-600 flex items-center justify-center">
              <span className="material-icons text-base">folder_shared</span>
            </span>
          </div>
          <div className="text-2xl font-extrabold text-[#111827]">
            {statsLoading ? '...' : stats.totalApplications}
          </div>
          <p className="text-[11px] text-stone-400 mt-0.5">All-time applications</p>
        </div>

        {/* Pending Review */}
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-amber-600">Pending Review</span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <span className="material-icons text-base">hourglass_top</span>
            </span>
          </div>
          <div className="text-2xl font-extrabold text-amber-600">
            {statsLoading ? '...' : stats.pendingApplications}
          </div>
          <p className="text-[11px] text-stone-400 mt-0.5">Awaiting decision</p>
        </div>

        {/* Approved */}
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-[#4a6741]">Approved</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#4a6741] flex items-center justify-center">
              <span className="material-icons text-base">verified</span>
            </span>
          </div>
          <div className="text-2xl font-extrabold text-[#4a6741]">
            {statsLoading ? '...' : stats.approvedApplications}
          </div>
          <p className="text-[11px] text-stone-400 mt-0.5">Ready for arrival</p>
        </div>

        {/* In Ashram (Checked In) */}
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-teal-700">Currently Staying</span>
            <span className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <span className="material-icons text-base">night_shelter</span>
            </span>
          </div>
          <div className="text-2xl font-extrabold text-teal-700">
            {statsLoading ? '...' : stats.volunteersStayingAtAshram}
          </div>
          <p className="text-[11px] text-stone-400 mt-0.5">Checked In on-campus</p>
        </div>

        {/* Completed Visits */}
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-stone-600">Completed Visits</span>
            <span className="w-8 h-8 rounded-lg bg-stone-100 text-stone-600 flex items-center justify-center">
              <span className="material-icons text-base">task_alt</span>
            </span>
          </div>
          <div className="text-2xl font-extrabold text-stone-700">
            {statsLoading ? '...' : stats.completedVisits}
          </div>
          <p className="text-[11px] text-stone-400 mt-0.5">Checked Out stays</p>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs mb-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          {/* Search Field */}
          <div className="md:col-span-5 relative">
            <span className="material-icons absolute left-3.5 top-2.5 text-stone-400 text-lg">search</span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, ID (VOL-XXXX), phone, email, or city..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-700"
              >
                <span className="material-icons text-sm">clear</span>
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="on_hold">On Hold</option>
              <option value="checked_in">Checked In</option>
              <option value="checked_out">Checked Out</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Seva Filter */}
          <div className="md:col-span-4">
            <select
              value={sevaFilter}
              onChange={(e) => setSevaFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
            >
              <option value="all">All Seva Areas</option>
              <option value="Gau Seva">Gau Seva</option>
              <option value="Kitchen Seva">Kitchen Seva</option>
              <option value="Ashram Maintenance">Ashram Maintenance</option>
              <option value="Event Management">Event Management</option>
              <option value="General Seva">General Seva</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* APPLICATIONS TABLE */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ee8c2b]" />
            <h2 className="text-base sm:text-lg font-bold text-[#111827]">
              Volunteer Applications Registry
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-stone-100 text-[#4b5563]">
            {totalCount} Total Found
          </span>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#ee8c2b]/20 border-t-[#ee8c2b] rounded-full animate-spin mb-3" />
            <p className="text-sm font-semibold text-stone-600">Loading volunteer applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="py-16 text-center px-4">
            <div className="w-14 h-14 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-3 text-stone-400">
              <span className="material-icons text-3xl">inbox</span>
            </div>
            <h3 className="text-base font-bold text-stone-900">No Volunteer Applications Found</h3>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
              There are no applications matching the current search query or filter selection.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[950px]">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-bold text-[#374151] uppercase tracking-wider">
                  <th className="py-3 px-4">App ID</th>
                  <th className="py-3 px-4">Volunteer Name</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Preferred Seva</th>
                  <th className="py-3 px-4">Arrival / Departure</th>
                  <th className="py-3 px-4 text-center">Stay</th>
                  <th className="py-3 px-4">Applied On</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-stone-50/60 transition-colors">
                    {/* App ID */}
                    <td className="py-3 px-4 font-mono font-bold text-stone-900">
                      {app.application_id}
                    </td>

                    {/* Name & Age */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#111827]">{app.full_name}</div>
                      <div className="text-[11px] text-stone-400">
                        {app.age} yrs • {app.city}, {app.state}
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-stone-800">{app.mobile_number}</div>
                      <div className="text-[11px] text-stone-500 truncate max-w-[150px]">{app.email}</div>
                    </td>

                    {/* Seva */}
                    <td className="py-3 px-4">
                      <span className="font-semibold text-[#ee8c2b]">
                        {app.preferred_seva === 'Other' && app.other_seva ? app.other_seva : app.preferred_seva}
                      </span>
                    </td>

                    {/* Dates */}
                    <td className="py-3 px-4">
                      <div className="text-stone-900 font-medium">{app.expected_arrival_date}</div>
                      <div className="text-[11px] text-stone-400">to {app.expected_departure_date}</div>
                    </td>

                    {/* Accommodation */}
                    <td className="py-3 px-4 text-center">
                      {app.accommodation_required ? (
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[11px] font-bold">
                          Yes
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-500 text-[11px] font-semibold">
                          No
                        </span>
                      )}
                    </td>

                    {/* Application Date */}
                    <td className="py-3 px-4 text-stone-500 text-xs">
                      {new Date(app.created_at).toLocaleDateString()}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <StatusBadge status={app.status} />
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* View Details */}
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(app)}
                          title="View Full Details"
                          className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
                        >
                          <span className="material-icons text-base">visibility</span>
                        </button>

                        {/* Lifecycle Specific Action Buttons */}
                        {app.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => triggerStatusConfirm('approve', app)}
                              title="Approve Application"
                              className="px-2.5 py-1 rounded-lg bg-[#4a6741] text-white font-semibold text-xs hover:bg-[#3d5536] transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerStatusConfirm('on_hold', app)}
                              title="Put On Hold"
                              className="px-2.5 py-1 rounded-lg border border-blue-200 text-blue-700 font-semibold text-xs hover:bg-blue-50 transition-colors"
                            >
                              Hold
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerStatusConfirm('reject', app)}
                              title="Reject Application"
                              className="px-2 py-1 rounded-lg border border-red-200 text-red-600 font-semibold text-xs hover:bg-red-50 transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {app.status === 'on_hold' && (
                          <>
                            <button
                              type="button"
                              onClick={() => triggerStatusConfirm('approve', app)}
                              className="px-2.5 py-1 rounded-lg bg-[#4a6741] text-white font-semibold text-xs hover:bg-[#3d5536] transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerStatusConfirm('reject', app)}
                              className="px-2 py-1 rounded-lg border border-red-200 text-red-600 font-semibold text-xs hover:bg-red-50 transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {app.status === 'approved' && (
                          <>
                            <button
                              type="button"
                              onClick={() => triggerStatusConfirm('check_in', app)}
                              title="Check In Volunteer"
                              className="px-2.5 py-1 rounded-lg bg-teal-600 text-white font-semibold text-xs hover:bg-teal-700 transition-colors"
                            >
                              Check In
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerStatusConfirm('cancel', app)}
                              title="Cancel Visit"
                              className="px-2 py-1 rounded-lg border border-stone-200 text-stone-600 font-semibold text-xs hover:bg-stone-50 transition-colors"
                            >
                              Cancel
                            </button>
                          </>
                        )}

                        {app.status === 'checked_in' && (
                          <button
                            type="button"
                            onClick={() => triggerStatusConfirm('check_out', app)}
                            title="Check Out Volunteer"
                            className="px-2.5 py-1 rounded-lg bg-stone-800 text-white font-semibold text-xs hover:bg-black transition-colors"
                          >
                            Check Out
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && totalPages > 1 && (
          <div className="p-4 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
            <div>
              Showing page <span className="font-bold text-stone-900">{currentPage}</span> of{' '}
              <span className="font-bold text-stone-900">{totalPages}</span> ({totalCount} items)
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage <= 1}
                onClick={() => fetchApplications(currentPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-50 font-semibold"
              >
                Previous
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => fetchApplications(currentPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-50 font-semibold"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FULL DETAILS MODAL */}
      {isDetailModalOpen && selectedApp && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ee8c2b]/15 text-[#ee8c2b] flex items-center justify-center font-bold">
                  {selectedApp.full_name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-stone-900">{selectedApp.full_name}</h3>
                  <p className="text-xs text-stone-500 font-mono">ID: {selectedApp.application_id}</p>
                </div>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <span className="material-icons text-xl">close</span>
              </button>
            </div>

            {/* Application Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Status</span>
                <div className="mt-1">
                  <StatusBadge status={selectedApp.status} />
                </div>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Age & Gender</span>
                <span className="font-bold text-stone-900 mt-1 block">
                  {selectedApp.age} years • {selectedApp.gender || 'Not specified'}
                </span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Seva Choice</span>
                <span className="font-bold text-[#ee8c2b] mt-1 block">
                  {selectedApp.preferred_seva === 'Other' && selectedApp.other_seva
                    ? selectedApp.other_seva
                    : selectedApp.preferred_seva}
                </span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Mobile Number</span>
                <span className="font-bold text-stone-900 mt-1 block">{selectedApp.mobile_number}</span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Email Address</span>
                <span className="font-bold text-stone-900 mt-1 block truncate">{selectedApp.email}</span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Location</span>
                <span className="font-bold text-stone-900 mt-1 block">
                  {selectedApp.city}, {selectedApp.state}
                </span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Expected Arrival</span>
                <span className="font-bold text-stone-900 mt-1 block">{selectedApp.expected_arrival_date}</span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Expected Departure</span>
                <span className="font-bold text-stone-900 mt-1 block">{selectedApp.expected_departure_date}</span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl">
                <span className="text-[11px] text-stone-500 block">Accommodation</span>
                <span className="font-bold text-purple-700 mt-1 block">
                  {selectedApp.accommodation_required ? 'Required (On Campus)' : 'Not Required'}
                </span>
              </div>
            </div>

            {/* Check-In / Check-Out Timestamps if present */}
            {(selectedApp.checked_in_at || selectedApp.checked_out_at) && (
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-xs space-y-1">
                {selectedApp.checked_in_at && (
                  <p className="text-teal-900">
                    <strong>Actual Check-In Timestamp:</strong>{' '}
                    {new Date(selectedApp.checked_in_at).toLocaleString()}
                  </p>
                )}
                {selectedApp.checked_out_at && (
                  <p className="text-teal-900">
                    <strong>Actual Check-Out Timestamp:</strong>{' '}
                    {new Date(selectedApp.checked_out_at).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            {/* Experience & Notes */}
            <div className="space-y-3">
              <div>
                <span className="text-xs font-bold text-stone-700 block uppercase">
                  Past Volunteering Experience
                </span>
                <div className="mt-1 p-3 bg-stone-50 rounded-xl text-xs sm:text-sm text-stone-800 border border-stone-200/80">
                  {selectedApp.previous_experience || 'No previous experience mentioned.'}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-stone-700 block uppercase">
                  Special Requirements / Additional Notes
                </span>
                <div className="mt-1 p-3 bg-stone-50 rounded-xl text-xs sm:text-sm text-stone-800 border border-stone-200/80">
                  {selectedApp.additional_information || 'None specified.'}
                </div>
              </div>
            </div>

            {/* Internal Admin Remarks */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-stone-700 uppercase">Internal Admin Remarks</span>
                <button
                  type="button"
                  onClick={handleSaveRemarks}
                  disabled={actionLoading}
                  className="text-xs font-bold text-[#ee8c2b] hover:underline"
                >
                  Save Remarks
                </button>
              </div>
              <textarea
                rows={3}
                value={adminRemarks}
                onChange={(e) => setAdminRemarks(e.target.value)}
                placeholder="Add confidential administrative notes, verification remarks, room allocation, or contact logs..."
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
              />
            </div>

            {/* Quick Action Footer */}
            <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 hover:bg-stone-50"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                {selectedApp.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDetailModalOpen(false);
                        triggerStatusConfirm('approve', selectedApp);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#4a6741] text-white text-xs font-bold hover:bg-[#3d5536]"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDetailModalOpen(false);
                        triggerStatusConfirm('reject', selectedApp);
                      }}
                      className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </>
                )}

                {selectedApp.status === 'approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsDetailModalOpen(false);
                      triggerStatusConfirm('check_in', selectedApp);
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
                  >
                    Check In Volunteer
                  </button>
                )}

                {selectedApp.status === 'checked_in' && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsDetailModalOpen(false);
                      triggerStatusConfirm('check_out', selectedApp);
                    }}
                    className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-black"
                  >
                    Check Out Volunteer
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG MODAL */}
      {isConfirmModalOpen && confirmAction && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-5">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center mx-auto mb-3">
                <span className="material-icons text-stone-600 text-2xl">help_outline</span>
              </div>
              <h3 className="text-lg font-bold text-stone-900">{confirmAction.title}</h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">{confirmAction.description}</p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-700 mb-1">
                Admin Remarks {confirmAction.remarksRequired && <span className="text-red-500">*</span>}
              </label>
              <textarea
                rows={2}
                value={adminRemarks}
                onChange={(e) => setAdminRemarks(e.target.value)}
                placeholder="Optional notes or remarks for this action..."
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setConfirmAction(null);
                }}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading || (confirmAction.remarksRequired && !adminRemarks.trim())}
                onClick={executeConfirmedAction}
                className={`px-5 py-2 rounded-xl text-white text-xs font-bold transition shadow-sm disabled:opacity-50 ${confirmAction.buttonColor}`}
              >
                {actionLoading ? 'Processing...' : confirmAction.buttonText}
              </button>
            </div>
          </div>
        </div>
      )}

      <DownloadReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Download Volunteers Report"
        description="Export matching volunteer applications as a formatted Excel (.xlsx) file."
        onExport={handleExportVolunteersExcel}
      />
    </AdminLayout>
  );
};

export default AdminVolunteers;
