import React, { useState } from 'react';
import CustomSelect from './CustomSelect';
import {
  DATE_RANGE_OPTIONS,
  getTodayIstDateString,
  resolveIstDateRange,
  type DateRangePreset,
  type ResolvedDateRange,
} from '../../utils/excelExport';

interface DownloadReportButtonProps {
  onClick: () => void;
}

export const DownloadReportButton: React.FC<DownloadReportButtonProps> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="px-4 py-2.5 rounded-xl bg-[#4a6741] hover:bg-[#3b5334] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
  >
    <span className="material-icons text-base">download</span>
    <span>Download Report</span>
  </button>
);

interface DownloadReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onExport: (range: ResolvedDateRange) => Promise<{ exportedCount: number } | void>;
}

export const DownloadReportModal: React.FC<DownloadReportModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  onExport,
}) => {
  const [preset, setPreset] = useState<DateRangePreset>('last_30_days');
  const [customStart, setCustomStart] = useState(() => getTodayIstDateString());
  const [customEnd, setCustomEnd] = useState(() => getTodayIstDateString());
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  if (!isOpen) return null;

  const handleDownload = async () => {
    setError(null);

    const token = sessionStorage.getItem('admin_token');
    if (!token) {
      setError('Unauthorized: Please sign in as an administrator to download reports.');
      return;
    }

    const resolved = resolveIstDateRange(preset, customStart, customEnd);
    if (resolved.error || !resolved.range) {
      setError(resolved.error || 'Invalid date range selected.');
      return;
    }

    setExporting(true);
    try {
      const result = await onExport(resolved.range);
      if (result && result.exportedCount === 0) {
        setError(`No records found for ${resolved.range.label}.`);
        return;
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to generate Excel report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-5"
      >
        <div className="flex items-start justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4a6741]/15 text-[#4a6741] flex items-center justify-center shrink-0">
              <span className="material-icons text-xl">table_view</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">{title}</h3>
              <p className="text-xs text-stone-500 mt-0.5">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center"
          >
            <span className="material-icons text-lg">close</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
              Select Reporting Period (IST)
            </label>
            <CustomSelect
              value={preset}
              onChange={(val) => {
                setPreset(val as DateRangePreset);
                setError(null);
              }}
              buttonClassName="py-2.5 font-bold"
              options={DATE_RANGE_OPTIONS}
            />
          </div>

          {preset === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#fcfaf8] border border-stone-200">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => {
                    setCustomStart(e.target.value);
                    setError(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => {
                    setCustomEnd(e.target.value);
                    setError(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
              <span className="material-icons text-base shrink-0">error_outline</span>
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={exporting}
            className="px-5 py-2 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-60"
          >
            {exporting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Generating .xlsx...</span>
              </>
            ) : (
              <>
                <span className="material-icons text-sm">download</span>
                <span>Export Excel (.xlsx)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DownloadReportModal;
