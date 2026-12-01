import React from 'react';
import type { DonationRecord } from '../../types/admin';
import { formatINR } from '../../data/mockDashboardData';
import StatusBadge from './StatusBadge';

interface LatestDonationsTableProps {
  donations: DonationRecord[];
}

export const LatestDonationsTable: React.FC<LatestDonationsTableProps> = ({ donations }) => {
  const isEmpty = !donations || donations.length === 0;

  const getMethodBadge = (method: string) => {
    switch (method) {
      case 'UPI':
        return 'bg-orange-50 text-[#ee8c2b] border-[#ee8c2b]/30';
      case 'Card':
        return 'bg-emerald-50 text-[#4a6741] border-[#4a6741]/30';
      case 'Cash':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      default:
        return 'bg-stone-100 text-[#374151] border-stone-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ee8c2b]" />
            <h3 className="text-base sm:text-lg font-bold text-[#111827]">
              Latest 10 Donations
            </h3>
          </div>
          <p className="text-xs text-[#4b5563] mt-0.5">
            Most recent transactions recorded across online and cash counters
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-stone-100 text-[#4b5563] self-start sm:self-auto">
          {donations.length} records shown
        </span>
      </div>

      {/* Table Content */}
      {isEmpty ? (
        <div className="py-12 flex flex-col items-center justify-center text-center bg-stone-50/70 rounded-xl border border-dashed border-stone-200">
          <svg className="w-10 h-10 text-stone-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm font-semibold text-[#111827]">No Recent Donations Found</p>
          <p className="text-xs text-[#4b5563] mt-1">There are no recent donation records to display.</p>
        </div>
      ) : (
        <div className="overflow-x-auto -mx-5 sm:mx-0">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/60 text-[11px] font-bold text-[#374151] uppercase tracking-wider">
                <th className="py-3 px-4 rounded-l-lg">Donor Name</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4 rounded-r-lg">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {donations.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-stone-50/80 transition-colors group"
                >
                  {/* Donor Name */}
                  <td className="py-3.5 px-4 font-semibold text-[#111827] flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[#ee8c2b]/10 text-[#ee8c2b] font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {item.donorName.charAt(0)}
                    </div>
                    <div>
                      <span className="block truncate max-w-[180px] sm:max-w-xs">{item.donorName}</span>
                      <span className="text-[10px] text-stone-400 font-mono block">
                        {item.id}
                      </span>
                    </div>
                  </td>

                  {/* Amount */}
                  <td className="py-3.5 px-4 font-bold text-[#111827] whitespace-nowrap">
                    {formatINR(item.amount)}
                  </td>

                  {/* Payment Method */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${getMethodBadge(
                        item.paymentMethod
                      )}`}
                    >
                      {item.paymentMethod}
                    </span>
                  </td>

                  {/* Date & Time */}
                  <td className="py-3.5 px-4 text-xs text-[#4b5563] whitespace-nowrap">
                    {item.dateTime}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-[#4b5563]">
        <span>Showing latest 10 transactions</span>
        <span className="font-semibold text-[#ee8c2b]">
          ABPAP Secure Gateway
        </span>
      </div>
    </div>
  );
};

export default LatestDonationsTable;
