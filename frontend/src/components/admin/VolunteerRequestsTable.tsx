import React, { useState, useEffect } from 'react';
import type { VolunteerRequest } from '../../types/admin';
import StatusBadge from './StatusBadge';

interface VolunteerRequestsTableProps {
  requests: VolunteerRequest[];
  onView: (volunteer: VolunteerRequest) => void;
  onApprove: (volunteer: VolunteerRequest) => void;
}

const PAGE_SIZE = 7;

export const VolunteerRequestsTable: React.FC<VolunteerRequestsTableProps> = ({
  requests,
  onView,
  onApprove,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const isEmpty = !requests || requests.length === 0;

  const totalPages = Math.ceil(requests.length / PAGE_SIZE) || 1;

  // Ensure current page stays within valid range when requests change
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [requests.length, totalPages, currentPage]);

  const displayedRequests = requests.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4a6741]" />
            <h3 className="text-base sm:text-lg font-bold text-[#111827]">
              Volunteer Requests
            </h3>
          </div>
          <p className="text-xs text-[#4b5563] mt-0.5">
            Applications submitted for seva, gau-seva, and ashram residency
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-stone-100 text-[#4b5563] self-start sm:self-auto">
          {requests.length} requests
        </span>
      </div>

      {/* Table Content */}
      {isEmpty ? (
        <div className="py-12 flex flex-col items-center justify-center text-center bg-stone-50/70 rounded-xl border border-dashed border-stone-200">
          <svg className="w-10 h-10 text-stone-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <p className="text-sm font-semibold text-[#111827]">No Volunteer Requests Found</p>
          <p className="text-xs text-[#4b5563] mt-1">There are no pending or recent requests.</p>
        </div>
      ) : (
        <div className="overflow-x-auto -mx-5 sm:mx-0">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/60 text-[11px] font-bold text-[#374151] uppercase tracking-wider">
                <th className="py-3 px-4 rounded-l-lg">Volunteer Name</th>
                <th className="py-3 px-4">Request Date</th>
                <th className="py-3 px-4">Arrival Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right rounded-r-lg">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {displayedRequests.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-stone-50/80 transition-colors group"
                >
                  {/* Name and Seva Area */}
                  <td className="py-3.5 px-4 font-semibold text-[#111827]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#4a6741]/10 text-[#4a6741] font-bold text-xs flex items-center justify-center flex-shrink-0">
                        {item.volunteerName.charAt(0)}
                      </div>
                      <div>
                        <span className="block truncate max-w-[160px] sm:max-w-xs">{item.volunteerName}</span>
                        <span className="text-[11px] text-[#4b5563] block truncate max-w-[160px] sm:max-w-xs">
                          {item.sevaArea}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Request Date */}
                  <td className="py-3.5 px-4 text-xs text-[#4b5563] whitespace-nowrap">
                    {item.requestDate}
                  </td>

                  {/* Arrival Date */}
                  <td className="py-3.5 px-4 text-xs font-semibold text-[#111827] whitespace-nowrap">
                    {item.arrivalDate}
                    <span className="text-[10px] text-[#4b5563] font-normal ml-1">
                      ({item.durationDays}d)
                    </span>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={item.status} />
                  </td>

                  {/* Actions: Approve & View */}
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {/* View Button */}
                      <button
                        type="button"
                        onClick={() => onView(item)}
                        className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-[#374151] hover:bg-stone-100 hover:text-[#111827] transition-colors focus:outline-none focus:ring-1 focus:ring-[#ee8c2b]"
                      >
                        View
                      </button>

                      {/* Approve Button */}
                      <button
                        type="button"
                        onClick={() => onApprove(item)}
                        disabled={item.status === 'Approved'}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-1 focus:ring-[#4a6741] ${
                          item.status === 'Approved'
                            ? 'bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed'
                            : 'bg-[#4a6741] hover:bg-[#3b5334] text-white shadow-xs'
                        }`}
                        title={
                          item.status === 'Approved'
                            ? 'Already Approved'
                            : 'Approve volunteer application'
                        }
                      >
                        {item.status === 'Approved' ? 'Approved' : 'Approve'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Controls */}
      {!isEmpty && totalPages > 1 && (
        <div className="mt-4 pt-3.5 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4b5563]">
          <div>
            Showing <span className="font-bold text-[#111827]">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{' '}
            <span className="font-bold text-[#111827]">{Math.min(currentPage * PAGE_SIZE, requests.length)}</span> of{' '}
            <span className="font-bold text-[#111827]">{requests.length}</span> requests
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-stone-700 transition-colors"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                  currentPage === page
                    ? 'bg-[#ee8c2b] text-white shadow-xs'
                    : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-stone-700 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-[#4b5563]">
        <span>Review background & verified seva records before approval</span>
        <span className="text-[11px] text-[#4a6741] font-semibold">
          Ashram Seva Wing
        </span>
      </div>
    </div>
  );
};

export default VolunteerRequestsTable;
