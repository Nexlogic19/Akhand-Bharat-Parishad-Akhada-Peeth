import React, { useState } from 'react';
import type { MonthlyDonationData } from '../../../types/admin';
import { formatINR } from '../../../data/mockDashboardData';

interface DonationsLineChartProps {
  data: MonthlyDonationData[];
}

export const DonationsLineChart: React.FC<DonationsLineChartProps> = ({ data }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const isEmpty = !data || data.length === 0 || data.every((d) => d.amount === 0);

  // Chart dimensions & margins
  const width = 640;
  const height = 240;
  const paddingLeft = 60;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const rawMax = Math.max(...data.map((d) => d.amount), 0);
  const step =
    rawMax <= 1000 ? 1000 : rawMax <= 10000 ? 2000 : rawMax <= 100000 ? 25000 : 50000;
  const yCeiling = Math.max(1000, Math.ceil(rawMax / step) * step);

  const totalPeriod = data.reduce((acc, curr) => acc + curr.amount, 0);
  const periodMonths = data.length || 6;

  // Compute point coordinates
  const points = data.map((item, index) => {
    const x = paddingLeft + (index / (data.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - (item.amount / yCeiling) * chartHeight;
    return { x, y, item, index };
  });

  // Generate SVG path for line and area fill
  const linePath = points.length > 0
    ? points.reduce((acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`), '')
    : '';

  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`
    : '';

  const yTicks = [0, yCeiling * 0.25, yCeiling * 0.5, yCeiling * 0.75, yCeiling];

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col justify-between">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ee8c2b]" />
            <h3 className="text-base sm:text-lg font-bold text-[#111827]">
              Donations Trend (Last {periodMonths} Months)
            </h3>
          </div>
          <p className="text-xs text-[#4b5563] mt-0.5">
            Monthly contribution volume across all donation channels
          </p>
        </div>

        {!isEmpty && (
          <div className="text-left sm:text-right">
            <span className="text-[11px] font-semibold text-[#4b5563] uppercase tracking-wider block">
              {periodMonths}-Month Total
            </span>
            <span className="text-sm sm:text-base font-extrabold text-[#ee8c2b]">
              {formatINR(totalPeriod)}
            </span>
          </div>
        )}
      </div>

      {/* Chart Visual / Empty State */}
      {isEmpty ? (
        <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-stone-50/70 rounded-xl border border-dashed border-stone-200">
          <svg className="w-12 h-12 text-stone-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-sm font-semibold text-[#111827]">No Donation Analytics Available</p>
          <p className="text-xs text-[#4b5563] mt-1 max-w-xs">
            There are currently no recorded donations in this 12-month period.
          </p>
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto min-w-[540px] overflow-visible select-none"
          >
            <defs>
              <linearGradient id="donationAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ee8c2b" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#ee8c2b" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines & Y-axis labels */}
            {yTicks.map((tickVal, i) => {
              const y = paddingTop + chartHeight - (tickVal / yCeiling) * chartHeight;
              const formattedTick =
                tickVal === 0
                  ? '₹0'
                  : tickVal >= 100000
                  ? `₹${(tickVal / 100000).toFixed(1).replace('.0', '')}L`
                  : tickVal >= 1000
                  ? `₹${(tickVal / 1000).toFixed(1).replace('.0', '')}k`
                  : `₹${Math.round(tickVal)}`;

              return (
                <g key={i}>
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={width - paddingRight}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeDasharray={i === 0 ? '0' : '4 4'}
                    strokeWidth={1}
                  />
                  <text
                    x={paddingLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={10}
                    fill="#6b7280"
                    fontWeight="500"
                  >
                    {formattedTick}
                  </text>
                </g>
              );
            })}

            {/* Gradient Area Fill */}
            <path d={areaPath} fill="url(#donationAreaGradient)" />

            {/* Trend Line */}
            <path
              d={linePath}
              fill="none"
              stroke="#ee8c2b"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Points & Interactive Tooltip triggers */}
            {points.map((pt) => {
              const isHovered = hoveredIndex === pt.index;

              return (
                <g key={pt.index}>
                  {/* Invisible larger hover area */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={14}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(pt.index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  />

                  {/* Visible Point Marker */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 6 : 4}
                    fill={isHovered ? '#ee8c2b' : '#ffffff'}
                    stroke="#ee8c2b"
                    strokeWidth={isHovered ? 3 : 2.5}
                    className="transition-all duration-150 pointer-events-none"
                  />

                  {/* Active Vertical Guideline */}
                  {isHovered && (
                    <line
                      x1={pt.x}
                      y1={paddingTop}
                      x2={pt.x}
                      y2={paddingTop + chartHeight}
                      stroke="#ee8c2b"
                      strokeDasharray="3 3"
                      strokeWidth={1}
                      className="pointer-events-none"
                    />
                  )}

                  {/* X-axis Month Label */}
                  <text
                    x={pt.x}
                    y={height - 12}
                    textAnchor="middle"
                    fontSize={9.5}
                    fill={isHovered ? '#ee8c2b' : '#6b7280'}
                    fontWeight={isHovered ? '700' : '500'}
                  >
                    {pt.item.month.split(' ')[0]}
                  </text>
                </g>
              );
            })}

            {/* Floating Tooltip Box */}
            {hoveredIndex !== null && points[hoveredIndex] && (
              <g
                transform={`translate(${
                  // Boundary check so tooltip doesn't clip on edges
                  Math.min(
                    Math.max(points[hoveredIndex].x - 65, 10),
                    width - 140
                  )
                }, ${Math.max(points[hoveredIndex].y - 50, 10)})`}
                className="pointer-events-none"
              >
                <rect
                  width={130}
                  height={42}
                  rx={8}
                  fill="#221910"
                  fillOpacity={0.96}
                  stroke="#ee8c2b"
                  strokeWidth={1}
                />
                <text
                  x={65}
                  y={16}
                  textAnchor="middle"
                  fill="#d1d5db"
                  fontSize={10}
                  fontWeight="600"
                >
                  {points[hoveredIndex].item.month}
                </text>
                <text
                  x={65}
                  y={33}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={12}
                  fontWeight="bold"
                >
                  {formatINR(points[hoveredIndex].item.amount)}
                </text>
              </g>
            )}
          </svg>
        </div>
      )}

      {/* Legend & Note */}
      <div className="mt-3 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between text-xs text-[#4b5563]">
        <div className="flex items-center gap-2">
          <span className="w-3 h-1 bg-[#ee8c2b] rounded-full inline-block" />
          <span>Monthly Donations Trend (INR ₹)</span>
        </div>
        <span className="text-[11px] text-[#4b5563]/80">
          Hover data points for exact amounts
        </span>
      </div>
    </div>
  );
};

export default DonationsLineChart;
