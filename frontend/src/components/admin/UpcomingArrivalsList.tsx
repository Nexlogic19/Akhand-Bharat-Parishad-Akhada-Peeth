import React from 'react';
import type { UpcomingArrival } from '../../types/admin';

interface UpcomingArrivalsListProps {
  arrivals: UpcomingArrival[];
}

export const UpcomingArrivalsList: React.FC<UpcomingArrivalsListProps> = ({ arrivals }) => {
  const isEmpty = !arrivals || arrivals.length === 0;

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#d97b1f]" />
            <h3 className="text-base sm:text-lg font-bold text-[#111827]">
              Upcoming Ashram Arrivals (Next 7 Days)
            </h3>
          </div>
          <p className="text-xs text-[#4b5563] mt-0.5">
            Volunteers and sevaks scheduled to reach the ashram campus this week
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50 text-[#d97b1f] border border-orange-200/60 self-start sm:self-auto">
          {arrivals.length} Sevaks Expected
        </span>
      </div>

      {/* Content */}
      {isEmpty ? (
        <div className="py-12 flex flex-col items-center justify-center text-center bg-stone-50/70 rounded-xl border border-dashed border-stone-200">
          <svg className="w-10 h-10 text-stone-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm font-semibold text-[#111827]">No Arrivals Expected in Next 7 Days</p>
          <p className="text-xs text-[#4b5563] mt-1">Ashram guest and volunteer arrival queue is currently clear.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {arrivals.map((arrival) => (
            <div
              key={arrival.id}
              className="p-4 rounded-xl border border-stone-200/90 bg-stone-50/40 hover:bg-stone-50 hover:border-[#ee8c2b]/50 transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Header: Name and Date */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#ee8c2b]/15 text-[#ee8c2b] font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {arrival.volunteerName.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-[#111827] truncate group-hover:text-[#ee8c2b] transition-colors">
                        {arrival.volunteerName}
                      </h4>
                      <span className="text-[11px] text-[#4b5563] truncate block">
                        {arrival.city}
                      </span>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-md bg-[#4a6741]/10 text-[#4a6741] text-[11px] font-bold border border-[#4a6741]/20 flex-shrink-0">
                    {arrival.expectedArrivalDate}
                  </span>
                </div>

                {/* Details Pills */}
                <div className="space-y-1.5 text-xs mt-3 pt-2.5 border-t border-stone-200/60">
                  <div className="flex items-center justify-between text-[#4b5563]">
                    <span className="text-[11px]">Seva Wing:</span>
                    <span className="font-semibold text-[#111827]">{arrival.department}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#4b5563]">
                    <span className="text-[11px]">Stay Duration:</span>
                    <span className="font-medium text-[#111827]">{arrival.duration}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#4b5563]">
                    <span className="text-[11px]">Room / Block:</span>
                    <span className="font-mono text-[11px] font-semibold text-[#ee8c2b]">
                      {arrival.assignedRoomOrBlock}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact Footer */}
              <div className="mt-3 pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px] text-[#4b5563]">
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {arrival.contactNumber}
                </span>
                <span className="font-semibold text-stone-400">{arrival.id}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-[#4b5563]">
        <span>Ashram Accommodation & Seva Scheduling Office</span>
        <span className="font-semibold text-[#ee8c2b]">
          Verified Registrations
        </span>
      </div>
    </div>
  );
};

export default UpcomingArrivalsList;
