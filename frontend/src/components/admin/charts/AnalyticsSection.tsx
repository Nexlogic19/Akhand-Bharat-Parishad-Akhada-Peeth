import React from 'react';
import DonationsLineChart from './DonationsLineChart';
import VolunteersBarChart from './VolunteersBarChart';
import PaymentMethodsPieChart from './PaymentMethodsPieChart';
import type {
  MonthlyDonationData,
  MonthlyVolunteerData,
  PaymentDistributionData,
} from '../../../types/admin';

interface AnalyticsSectionProps {
  monthlyDonations: MonthlyDonationData[];
  monthlyVolunteers: MonthlyVolunteerData[];
  paymentDistribution: PaymentDistributionData[];
}

export const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({
  monthlyDonations,
  monthlyVolunteers,
  paymentDistribution,
}) => {
  return (
    <section aria-labelledby="analytics-section-heading" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2
            id="analytics-section-heading"
            className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight"
          >
            Analytics & Insights
          </h2>
          <p className="text-xs text-[#4b5563]">
            Performance indicators for donations, seva participation, and channel performance
          </p>
        </div>
      </div>

      {/* Grid: Line Chart (2 cols on xl) + Pie Chart (1 col on xl) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <DonationsLineChart data={monthlyDonations} />
        </div>
        <div className="xl:col-span-1">
          <PaymentMethodsPieChart data={paymentDistribution} />
        </div>
      </div>

      {/* Full Width Bar Chart for Volunteers */}
      <div>
        <VolunteersBarChart data={monthlyVolunteers} />
      </div>
    </section>
  );
};

export default AnalyticsSection;
