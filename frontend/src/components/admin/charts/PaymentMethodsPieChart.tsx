import React, { useState } from 'react';
import type { PaymentDistributionData } from '../../../types/admin';
import { formatINR } from '../../../data/mockDashboardData';

interface PaymentMethodsPieChartProps {
  data: PaymentDistributionData[];
}

export const PaymentMethodsPieChart: React.FC<PaymentMethodsPieChartProps> = ({ data }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const isEmpty = !data || data.length === 0 || data.every((d) => d.percentage === 0);

  const totalAmount = data.reduce((sum, item) => sum + item.amount, 0);
  const totalCount = data.reduce((sum, item) => sum + item.count, 0);

  // SVG Donut geometry
  const size = 260;
  const strokeWidth = 38;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Compute stroke-dasharray offsets
  let accumulatedPercent = 0;
  const slices = data.map((item, index) => {
    const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
    // Start angle from top (-90 degrees)
    const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
    accumulatedPercent += item.percentage;

    return {
      ...item,
      index,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const activeItem = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ee8c2b]" />
          <h3 className="text-base sm:text-lg font-bold text-[#111827]">
            Payment Methods Share
          </h3>
        </div>
        <p className="text-xs text-[#4b5563] mt-0.5">
          Verified distribution across Direct UPI &amp; Razorpay Card
        </p>
      </div>

      {/* Visual / Empty state */}
      {isEmpty ? (
        <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-stone-50/70 rounded-xl border border-dashed border-stone-200">
          <svg className="w-12 h-12 text-stone-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
          </svg>
          <p className="text-sm font-semibold text-[#111827]">No Payment Distribution Data</p>
          <p className="text-xs text-[#4b5563] mt-1 max-w-xs">
            Payment transactions have not yet been recorded for analysis.
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 my-2">
          {/* Donut Chart SVG */}
          <div className="relative w-[210px] h-[210px] flex-shrink-0 flex items-center justify-center select-none">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="w-full h-full transform -rotate-90"
            >
              {/* Background ring */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#f3f4f6"
                strokeWidth={strokeWidth}
              />

              {/* Slices */}
              {slices.map((slice) => {
                const isHovered = hoveredIndex === slice.index;
                return (
                  <circle
                    key={slice.method}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isHovered ? strokeWidth + 6 : strokeWidth}
                    strokeDasharray={slice.strokeDasharray}
                    strokeDashoffset={slice.strokeDashoffset}
                    className="cursor-pointer transition-all duration-200 origin-center"
                    onMouseEnter={() => setHoveredIndex(slice.index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  />
                );
              })}
            </svg>

            {/* Center Information Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
                {activeItem ? activeItem.method : 'Total Processed'}
              </span>
              <span className="text-lg font-extrabold text-[#111827]">
                {activeItem ? `${activeItem.percentage}%` : formatINR(totalAmount)}
              </span>
              <span className="text-[10px] text-[#4b5563] font-medium">
                {activeItem ? `${activeItem.count} txns` : `${totalCount} transactions`}
              </span>
            </div>
          </div>

          {/* Detailed Legend and Metrics List */}
          <div className="flex-1 w-full space-y-2.5">
            {data.map((item, idx) => {
              const isHovered = hoveredIndex === idx;
              return (
                <div
                  key={item.method}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isHovered
                      ? 'bg-stone-50 border-[#ee8c2b]/50 shadow-xs scale-[1.01]'
                      : 'bg-white border-stone-100 hover:border-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <div>
                      <span className="text-xs font-bold text-[#111827]">
                        {item.method}
                      </span>
                      <span className="text-[11px] text-[#4b5563] ml-2">
                        ({item.count} txns)
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-extrabold text-[#111827] block">
                      {formatINR(item.amount)}
                    </span>
                    <span className="text-[11px] font-semibold text-[#4a6741]">
                      {item.percentage}% of volume
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4b5563]">
        <span className="text-[11px]">
          {(() => {
            const top = [...data].sort((a, b) => b.amount - a.amount)[0];
            return top && totalAmount > 0
              ? `${top.method} leads with ${top.percentage}% of verified volume`
              : 'Awaiting verified donations';
          })()}
        </span>
        <span className="text-[11px] text-[#4b5563]/80">
          Source: Direct UPI &amp; Razorpay
        </span>
      </div>
    </div>
  );
};

export default PaymentMethodsPieChart;
