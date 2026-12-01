import React from 'react';

export interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  iconBgColor?: string;
  iconTextColor?: string;
  badge?: {
    text: string;
    variant: 'positive' | 'warning' | 'neutral' | 'attention';
  };
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  iconBgColor = 'bg-[#ee8c2b]/10',
  iconTextColor = 'text-[#ee8c2b]',
  badge,
}) => {
  const getBadgeClass = (variant: 'positive' | 'warning' | 'neutral' | 'attention') => {
    switch (variant) {
      case 'positive':
        return 'bg-emerald-50 text-[#4a6741] border-[#4a6741]/30';
      case 'warning':
        return 'bg-amber-50 text-amber-800 border-amber-300/60';
      case 'attention':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'neutral':
      default:
        return 'bg-stone-50 text-[#4b5563] border-stone-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs hover:border-[#ee8c2b]/40 transition-all duration-200 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#4b5563] tracking-wider uppercase mb-1">
            {title}
          </p>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight truncate">
            {value}
          </div>
        </div>

        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBgColor} ${iconTextColor}`}
        >
          {icon}
        </div>
      </div>

      {(subtitle || badge) && (
        <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
          {subtitle && (
            <span className="text-[#4b5563] truncate">
              {subtitle}
            </span>
          )}
          {badge && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ml-auto flex-shrink-0 ${getBadgeClass(
                badge.variant
              )}`}
            >
              {badge.text}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default MetricCard;
