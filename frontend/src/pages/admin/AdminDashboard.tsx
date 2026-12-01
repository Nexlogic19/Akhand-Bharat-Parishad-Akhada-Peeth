import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import SummaryCards from '../../components/admin/SummaryCards';
import AnalyticsSection from '../../components/admin/charts/AnalyticsSection';
import RecentActivitiesSection from '../../components/admin/RecentActivitiesSection';
import type {
  SummaryMetrics,
  MonthlyDonationData,
  MonthlyVolunteerData,
  PaymentDistributionData,
  DonationRecord,
  VolunteerRequest,
} from '../../types/admin';

const initialMetrics: SummaryMetrics = {
  donationsToday: 0,
  donationsThisMonth: 0,
  donationsThisYear: 0,
  pendingVolunteerRequests: 0,
  volunteersStayingAtAshram: 0,
  failedOrPendingPayments: 0,
};

export const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // States driven by real database data
  const [metrics, setMetrics] = useState<SummaryMetrics>(initialMetrics);
  const [monthlyDonations] = useState<MonthlyDonationData[]>([]);
  const [monthlyVolunteers, setMonthlyVolunteers] = useState<MonthlyVolunteerData[]>([]);
  const [paymentDistribution] = useState<PaymentDistributionData[]>([]);
  const [latestDonations] = useState<DonationRecord[]>([]);
  const [volunteerRequests, setVolunteerRequests] = useState<VolunteerRequest[]>([]);

  const fetchLiveVolunteerData = async () => {
    try {
      const token = sessionStorage.getItem('admin_token');
      if (!token) return;

      const res = await fetch('http://localhost:5000/api/volunteers/admin/stats', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (res.ok && data.success && data.data) {
        // Update live metrics for volunteers
        setMetrics((prev) => ({
          ...prev,
          pendingVolunteerRequests: data.data.pendingApplications ?? 0,
          volunteersStayingAtAshram: data.data.volunteersStayingAtAshram ?? 0,
        }));

        // Update monthly volunteers bar chart with real database records
        if (data.data.monthlyVolunteers) {
          setMonthlyVolunteers(data.data.monthlyVolunteers);
        }

        // Map real latest applications from Supabase
        const apps = data.data.latestApplications || [];
        const mappedRequests: VolunteerRequest[] = apps.map((app: any) => {
          const arrDate = new Date(app.expected_arrival_date);
          const depDate = new Date(app.expected_departure_date);
          const diffDays = Math.max(1, Math.ceil((depDate.getTime() - arrDate.getTime()) / (1000 * 60 * 60 * 24)));

          let statusLabel: any = 'Pending';
          if (app.status === 'approved') statusLabel = 'Approved';
          else if (app.status === 'on_hold') statusLabel = 'Under Review';
          else if (app.status === 'rejected') statusLabel = 'Rejected';
          else if (app.status === 'checked_in') statusLabel = 'Checked In';
          else if (app.status === 'checked_out') statusLabel = 'Completed';

          return {
            id: app.id,
            volunteerName: app.full_name,
            email: app.email,
            phone: app.mobile_number,
            requestDate: app.created_at ? new Date(app.created_at).toISOString().split('T')[0] : app.expected_arrival_date,
            arrivalDate: app.expected_arrival_date,
            durationDays: diffDays,
            status: statusLabel,
            sevaArea: app.preferred_seva === 'Other' && app.other_seva ? app.other_seva : app.preferred_seva,
            city: app.city,
            notes: app.additional_information || undefined,
          };
        });

        setVolunteerRequests(mappedRequests);
      }
    } catch (err) {
      console.warn('Could not load live volunteer dashboard metrics:', err);
    }
  };

  useEffect(() => {
    fetchLiveVolunteerData().finally(() => {
      setLoading(false);
    });
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLiveVolunteerData();
    setTimeout(() => {
      setRefreshing(false);
    }, 400);
  };

  return (
    <AdminLayout>
      {/* Dashboard Top Welcome Banner */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#ee8c2b]/15 text-[#ee8c2b] flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
              Peeth Administrative Control Center
            </h2>
            <p className="text-xs text-[#4b5563] mt-0.5">
              Live tracking for donations, volunteer intake, and ashram operations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-[#374151] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] disabled:opacity-60"
          >
            <svg
              className={`w-3.5 h-3.5 text-[#ee8c2b] ${refreshing ? 'animate-spin' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>{refreshing ? 'Refreshing...' : 'Refresh Metrics'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#ee8c2b] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-[#4b5563]">Loading administrative dashboard...</p>
        </div>
      ) : (
        <>
          {/* Section 1: Top Summary Cards */}
          <SummaryCards metrics={metrics} />

          {/* Section 2: Middle Analytics and Charts */}
          <AnalyticsSection
            monthlyDonations={monthlyDonations}
            monthlyVolunteers={monthlyVolunteers}
            paymentDistribution={paymentDistribution}
          />

          {/* Section 3: Bottom Recent Activities (Without Upcoming Arrivals) */}
          <RecentActivitiesSection
            donations={latestDonations}
            volunteerRequests={volunteerRequests}
          />
        </>
      )}
    </AdminLayout>
  );
};

export default AdminDashboard;
