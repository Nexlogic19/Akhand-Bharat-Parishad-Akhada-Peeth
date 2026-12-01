import React from 'react';
import MetricCard from './MetricCard';
import type { SummaryMetrics } from '../../types/admin';
import { formatINR } from '../../data/mockDashboardData';

interface SummaryCardsProps {
  metrics: SummaryMetrics;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ metrics }) => {
  return (
    <section aria-labelledby="summary-cards-heading">
      <h2 id="summary-cards-heading" className="sr-only">
        Key Metrics Summary
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Card 1: Donations Received Today */}
        <MetricCard
          title="Donations Today"
          value={formatINR(metrics.donationsToday)}
          subtitle="Real-time today's total"
          badge={{ text: 'Live Today', variant: 'positive' }}
          iconBgColor="bg-[#ee8c2b]/10"
          iconTextColor="text-[#ee8c2b]"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />

        {/* Card 2: Donations Received This Month */}
        <MetricCard
          title="Donations This Month"
          value={formatINR(metrics.donationsThisMonth)}
          subtitle="Current calendar month"
          badge={{ text: '+14.2% vs last mo', variant: 'positive' }}
          iconBgColor="bg-[#4a6741]/10"
          iconTextColor="text-[#4a6741]"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
        />

        {/* Card 3: Donations Received This Year */}
        <MetricCard
          title="Donations This Year"
          value={formatINR(metrics.donationsThisYear)}
          subtitle="Financial Year 2026-27"
          badge={{ text: 'Annual Total', variant: 'neutral' }}
          iconBgColor="bg-[#d97b1f]/10"
          iconTextColor="text-[#d97b1f]"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          }
        />

        {/* Card 4: Pending Volunteer Requests */}
        <MetricCard
          title="Pending Volunteer Requests"
          value={metrics.pendingVolunteerRequests}
          subtitle="Awaiting administrative review"
          badge={{ text: 'Action Needed', variant: 'warning' }}
          iconBgColor="bg-amber-500/10"
          iconTextColor="text-amber-600"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          }
        />

        {/* Card 5: Volunteers Currently Staying at Ashram */}
        <MetricCard
          title="Volunteers in Ashram"
          value={metrics.volunteersStayingAtAshram}
          subtitle="Active on-campus sevaks"
          badge={{ text: 'On Campus', variant: 'positive' }}
          iconBgColor="bg-[#4a6741]/10"
          iconTextColor="text-[#4a6741]"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
        />

        {/* Card 6: Failed or Pending Payments Requiring Attention */}
        <MetricCard
          title="Failed / Pending Payments"
          value={metrics.failedOrPendingPayments}
          subtitle="Transactions needing reconciliation"
          badge={{ text: 'Requires Attention', variant: 'attention' }}
          iconBgColor="bg-red-500/10"
          iconTextColor="text-red-600"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          }
        />
      </div>
    </section>
  );
};

export default SummaryCards;
