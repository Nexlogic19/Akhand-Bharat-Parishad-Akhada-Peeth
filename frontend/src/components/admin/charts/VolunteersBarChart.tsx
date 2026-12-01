import React, { useState } from 'react';
import type { MonthlyVolunteerData } from '../../../types/admin';

interface VolunteersBarChartProps {
  data: MonthlyVolunteerData[];
}

export const VolunteersBarChart: React.FC<VolunteersBarChartProps> = ({ data }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const isEmpty = !data || data.length === 0 || data.every((d) => d.volunteers === 0);

  const width = 640;
  const height = 240;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const maxVal = Math.max(...(data.map((d) => d.volunteers) || [0]), 10);
  const yCeiling = Math.ceil(maxVal / 10) * 10;

  const totalVolunteers = data.reduce((acc, curr) => acc + curr.volunteers, 0);
  const avgVolunteers = data.length > 0 ? Math.round(totalVolunteers / data.length) : 0;

  const barCount = data.length;
  const slotWidth = chartWidth / barCount;
  const barWidth = Math.min(Math.max(slotWidth * 0.55, 14), 28);

  const yTicks = [0, yCeiling * 0.25, yCeiling * 0.5, yCeiling * 0.75, yCeiling];

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4a6741]" />
            <h3 className="text-base sm:text-lg font-bold text-[#111827]">
              Volunteers Recruited / Active
            </h3>
          </div>
          <p className="text-xs text-[#4b5563] mt-0.5">
            Monthly registered sevak arrivals and on-site contributors
          </p>
        </div>

        {!isEmpty && (
          <div className="flex items-center gap-4 text-left sm:text-right">
            <div>
              <span className="text-[11px] font-semibold text-[#4b5563] uppercase tracking-wider block">
                Average / Month
              </span>
              <span className="text-sm sm:text-base font-extrabold text-[#4a6741]">
                {avgVolunteers} Sevaks
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#4b5563] uppercase tracking-wider block">
                Total Seva
              </span>
              <span className="text-sm sm:text-base font-extrabold text-[#111827]">
                {totalVolunteers}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Visual / Empty state */}
      {isEmpty ? (
        <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-stone-50/70 rounded-xl border border-dashed border-stone-200">
          <svg className="w-12 h-12 text-stone-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <p className="text-sm font-semibold text-[#111827]">No Volunteer Analytics Available</p>
          <p className="text-xs text-[#4b5563] mt-1 max-w-xs">
            There are currently no recorded volunteer stays in this time frame.
          </p>
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto min-w-[540px] overflow-visible select-none"
          >
            {/* Gridlines & Y-axis labels */}
            {yTicks.map((tickVal, i) => {
              const y = paddingTop + chartHeight - (tickVal / yCeiling) * chartHeight;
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
                    x={paddingLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={10}
                    fill="#6b7280"
                    fontWeight="500"
                  >
                    {Math.round(tickVal)}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {data.map((item, index) => {
              const xCenter = paddingLeft + index * slotWidth + slotWidth / 2;
              const barX = xCenter - barWidth / 2;
              const barHeight = (item.volunteers / yCeiling) * chartHeight;
              const barY = paddingTop + chartHeight - barHeight;
              const isHovered = hoveredIndex === index;

              return (
                <g key={index}>
                  {/* Invisible broad hover detector */}
                  <rect
                    x={paddingLeft + index * slotWidth}
                    y={paddingTop}
                    width={slotWidth}
                    height={chartHeight}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  />

                  {/* Active background column highlight */}
                  {isHovered && (
                    <rect
                      x={barX - 4}
                      y={paddingTop}
                      width={barWidth + 8}
                      height={chartHeight}
                      fill="#4a6741"
                      fillOpacity={0.08}
                      rx={6}
                      className="pointer-events-none"
                    />
                  )}

                  {/* Rendered Bar */}
                  <rect
                    x={barX}
                    y={barY}
                    width={barWidth}
                    height={Math.max(barHeight, 2)}
                    rx={5}
                    fill={isHovered ? '#3b5334' : '#4a6741'}
                    className="transition-colors duration-150 pointer-events-none"
                  />

                  {/* Top value label on bar */}
                  <text
                    x={xCenter}
                    y={barY - 5}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight="bold"
                    fill={isHovered ? '#4a6741' : '#6b7280'}
                    className="pointer-events-none"
                  >
                    {item.volunteers}
                  </text>

                  {/* X-axis Month Label */}
                  <text
                    x={xCenter}
                    y={height - 12}
                    textAnchor="middle"
                    fontSize={9.5}
                    fill={isHovered ? '#4a6741' : '#6b7280'}
                    fontWeight={isHovered ? '700' : '500'}
                    className="pointer-events-none"
                  >
                    {item.month.split(' ')[0]}
                  </text>
                </g>
              );
            })}

            {/* Hover Tooltip Box */}
            {hoveredIndex !== null && data[hoveredIndex] && (
              <g
                transform={`translate(${
                  Math.min(
                    Math.max(
                      paddingLeft + hoveredIndex * slotWidth + slotWidth / 2 - 60,
                      10
                    ),
                    width - 130
                  )
                }, ${Math.max(
                  paddingTop + chartHeight - (data[hoveredIndex].volunteers / yCeiling) * chartHeight - 48,
                  8
                )})`}
                className="pointer-events-none"
              >
                <rect
                  width={120}
                  height={38}
                  rx={8}
                  fill="#221910"
                  fillOpacity={0.96}
                  stroke="#4a6741"
                  strokeWidth={1}
                />
                <text
                  x={60}
                  y={15}
                  textAnchor="middle"
                  fill="#d1d5db"
                  fontSize={10}
                  fontWeight="600"
                >
                  {data[hoveredIndex].month}
                </text>
                <text
                  x={60}
                  y={30}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={11.5}
                  fontWeight="bold"
                >
                  {data[hoveredIndex].volunteers} Sevaks
                </text>
              </g>
            )}
          </svg>
        </div>
      )}

      {/* Footer / Legend */}
      <div className="mt-3 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between text-xs text-[#4b5563]">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 bg-[#4a6741] rounded-xs inline-block" />
          <span>Active Volunteers / Sevaks per month</span>
        </div>
        <span className="text-[11px] text-[#4b5563]/80">
          Showing rolling 12 months record
        </span>
      </div>
    </div>
  );
};

export default VolunteersBarChart;
