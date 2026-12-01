import React, { useState } from 'react';
import LatestDonationsTable from './LatestDonationsTable';
import VolunteerRequestsTable from './VolunteerRequestsTable';
import VolunteerDetailModal from './VolunteerDetailModal';
import type { DonationRecord, VolunteerRequest } from '../../types/admin';

interface RecentActivitiesSectionProps {
  donations: DonationRecord[];
  volunteerRequests: VolunteerRequest[];
}

export const RecentActivitiesSection: React.FC<RecentActivitiesSectionProps> = ({
  donations,
  volunteerRequests,
}) => {
  const [selectedVolunteer, setSelectedVolunteer] = useState<VolunteerRequest | null>(null);
  const [approvalNotice, setApprovalNotice] = useState<{
    volunteerName: string;
    show: boolean;
  } | null>(null);

  const handleView = (volunteer: VolunteerRequest) => {
    setSelectedVolunteer(volunteer);
  };

  const handleApprove = (volunteer: VolunteerRequest) => {
    // As per requirement: Do not simulate successful volunteer approval or other backend operations.
    // Structure the dashboard for future backend and API integration.
    setApprovalNotice({
      volunteerName: volunteer.volunteerName,
      show: true,
    });
  };

  return (
    <section aria-labelledby="recent-activities-heading" className="space-y-6">
      <div>
        <h2
          id="recent-activities-heading"
          className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight"
        >
          Recent Activities & Ashram Operations
        </h2>
        <p className="text-xs text-[#4b5563]">
          Real-time logs for donations, sevak intake applications, and scheduled guest arrivals
        </p>
      </div>

      {/* Backend Integration Informational Modal for Approval */}
      {approvalNotice?.show && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-center text-[#111827] mb-2">
              Backend Integration Notice
            </h3>
            <p className="text-xs text-[#4b5563] text-center leading-relaxed mb-6">
              Volunteer approval for <strong className="text-[#111827]">{approvalNotice.volunteerName}</strong> has been structured for backend execution. Once the volunteer database table and approval endpoints are connected in the upcoming phase, this action will update the volunteer record and issue confirmation SMS/email automatically.
            </p>
            <button
              type="button"
              onClick={() => setApprovalNotice(null)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white text-xs font-bold transition-colors"
            >
              Acknowledged
            </button>
          </div>
        </div>
      )}

      {/* Modal for Viewing Full Volunteer Details */}
      <VolunteerDetailModal
        volunteer={selectedVolunteer}
        onClose={() => setSelectedVolunteer(null)}
        onApproveClick={(vol) => {
          setSelectedVolunteer(null);
          handleApprove(vol);
        }}
      />

      {/* Grid: Latest Donations (Table) */}
      <LatestDonationsTable donations={donations} />

      {/* Grid: Latest Volunteer Requests (Table) */}
      <VolunteerRequestsTable
        requests={volunteerRequests}
        onView={handleView}
        onApprove={handleApprove}
      />
    </section>
  );
};

export default RecentActivitiesSection;
