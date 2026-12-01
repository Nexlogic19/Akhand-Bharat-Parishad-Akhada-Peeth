import React from 'react';
import type { PaymentStatus, VolunteerStatus } from '../../types/admin';

interface StatusBadgeProps {
  status: PaymentStatus | VolunteerStatus | string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let badgeStyle = 'bg-stone-100 text-stone-700 border-stone-200';
  let dotColor = 'bg-stone-400';

  switch (status) {
    case 'Success':
    case 'Approved':
    case 'approved':
      badgeStyle = 'bg-emerald-50 text-[#4a6741] border-[#4a6741]/30';
      dotColor = 'bg-[#4a6741]';
      break;
    case 'Pending':
    case 'pending':
      badgeStyle = 'bg-amber-50 text-amber-800 border-amber-300/60';
      dotColor = 'bg-amber-500';
      break;
    case 'Under Review':
    case 'On Hold':
    case 'on_hold':
      badgeStyle = 'bg-blue-50 text-blue-700 border-blue-200';
      dotColor = 'bg-blue-500';
      break;
    case 'Checked In':
    case 'checked_in':
      badgeStyle = 'bg-teal-50 text-teal-800 border-teal-300';
      dotColor = 'bg-teal-600';
      break;
    case 'Checked Out':
    case 'checked_out':
    case 'Completed':
      badgeStyle = 'bg-stone-100 text-[#374151] border-stone-300';
      dotColor = 'bg-[#374151]';
      break;
    case 'Failed':
    case 'Rejected':
    case 'rejected':
      badgeStyle = 'bg-red-50 text-red-700 border-red-200';
      dotColor = 'bg-red-500';
      break;
    case 'Cancelled':
    case 'cancelled':
      badgeStyle = 'bg-stone-100 text-stone-500 border-stone-200 line-through';
      dotColor = 'bg-stone-400';
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeStyle}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      {status}
    </span>
  );
};

export default StatusBadge;
