import React from 'react';
import type { VolunteerRequest } from '../../types/admin';
import StatusBadge from './StatusBadge';

interface VolunteerDetailModalProps {
  volunteer: VolunteerRequest | null;
  onClose: () => void;
  onApproveClick: (volunteer: VolunteerRequest) => void;
}

export const VolunteerDetailModal: React.FC<VolunteerDetailModalProps> = ({
  volunteer,
  onClose,
  onApproveClick,
}) => {
  if (!volunteer) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="volunteer-modal-title"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 animate-scale-up max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-stone-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#4a6741]/15 text-[#4a6741] font-bold text-base flex items-center justify-center">
              {volunteer.volunteerName.charAt(0)}
            </div>
            <div>
              <h3 id="volunteer-modal-title" className="text-lg font-bold text-[#111827]">
                {volunteer.volunteerName}
              </h3>
              <p className="text-xs text-[#4b5563]">
                Application ID: <span className="font-mono text-[#111827]">{volunteer.id}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            aria-label="Close modal"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3 bg-stone-50 p-3.5 rounded-xl border border-stone-200/60">
            <div>
              <span className="text-[11px] font-semibold text-[#4b5563] uppercase tracking-wider block">
                Current Status
              </span>
              <div className="mt-1">
                <StatusBadge status={volunteer.status} />
              </div>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#4b5563] uppercase tracking-wider block">
                Seva Area
              </span>
              <span className="text-xs font-bold text-[#111827] block mt-1">
                {volunteer.sevaArea}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="text-xs font-semibold text-[#4b5563] block">Phone Number</span>
              <span className="text-sm font-medium text-[#111827]">{volunteer.phone}</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#4b5563] block">Email Address</span>
              <span className="text-sm font-medium text-[#111827] truncate block">{volunteer.email}</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#4b5563] block">Request Submitted</span>
              <span className="text-sm font-medium text-[#111827]">{volunteer.requestDate}</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#4b5563] block">Expected Arrival</span>
              <span className="text-sm font-bold text-[#ee8c2b]">{volunteer.arrivalDate}</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#4b5563] block">Stay Duration</span>
              <span className="text-sm font-medium text-[#111827]">{volunteer.durationDays} Days</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#4b5563] block">Hometown / City</span>
              <span className="text-sm font-medium text-[#111827]">{volunteer.city}</span>
            </div>
          </div>

          {volunteer.notes && (
            <div className="pt-2">
              <span className="text-xs font-semibold text-[#4b5563] block mb-1">
                Application Notes / Background
              </span>
              <p className="text-xs text-[#374151] bg-stone-50 p-3 rounded-lg border border-stone-200 leading-relaxed">
                {volunteer.notes}
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-stone-300 text-sm font-semibold text-[#374151] hover:bg-stone-50 transition-colors"
          >
            Close
          </button>
          {volunteer.status !== 'Approved' && (
            <button
              type="button"
              onClick={() => onApproveClick(volunteer)}
              className="px-4 py-2 rounded-lg bg-[#4a6741] hover:bg-[#3b5334] text-white text-sm font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>Approve Request</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default VolunteerDetailModal;
