import { Calendar, Copy, Download, Search, XCircle } from 'lucide-react';
import type { TierFilter, WeekOption } from '../types';

interface FiltersBarProps {
  weeks: WeekOption[];
  selectedWeek: string;
  searchQuery: string;
  tierFilter: TierFilter;
  counts: {
    all: number;
    congrats: number;
    fineMid: number;
    fineHigh: number;
    unpaid: number;
  };
  onWeekChange: (weekId: string) => void;
  onSearchChange: (value: string) => void;
  onTierFilterChange: (filter: TierFilter) => void;
  onCopyReport: () => void;
  onExportCsv: () => void;
}

export function FiltersBar({
  weeks,
  selectedWeek,
  searchQuery,
  tierFilter,
  counts,
  onWeekChange,
  onSearchChange,
  onTierFilterChange,
  onCopyReport,
  onExportCsv,
}: FiltersBarProps) {
  const filterPills: { id: TierFilter; label: string; count: number; activeClass: string }[] = [
    {
      id: 'all',
      label: 'Tất cả',
      count: counts.all,
      activeClass: 'bg-slate-800 text-white border-slate-800',
    },
    {
      id: 'congrats',
      label: 'Chúc mừng',
      count: counts.congrats,
      activeClass: 'bg-emerald-600 text-white border-emerald-600',
    },
    {
      id: 'fine_mid',
      label: 'Phạt 50k',
      count: counts.fineMid,
      activeClass: 'bg-amber-500 text-white border-amber-500',
    },
    {
      id: 'fine_high',
      label: 'Phạt 100k',
      count: counts.fineHigh,
      activeClass: 'bg-rose-600 text-white border-rose-600',
    },
    {
      id: 'unpaid',
      label: 'Chưa nộp phạt',
      count: counts.unpaid,
      activeClass: 'bg-orange-600 text-white border-orange-600',
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <label
              htmlFor="weekSelect"
              className="text-sm font-semibold text-slate-700 whitespace-nowrap flex items-center gap-1.5"
            >
              <Calendar className="w-4 h-4 text-strava-600" aria-hidden="true" />
              <span>Tuần:</span>
            </label>
            <select
              id="weekSelect"
              value={selectedWeek}
              onChange={(e) => onWeekChange(e.target.value)}
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500 cursor-pointer"
            >
              {weeks.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCopyReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-semibold shadow-sm transition cursor-pointer whitespace-nowrap"
              title="Sao chép báo cáo tuần để dán vào Zalo / Messenger"
            >
              <Copy className="w-3.5 h-3.5 text-strava-600" aria-hidden="true" />
              <span>Sao chép báo cáo</span>
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-semibold shadow-sm transition cursor-pointer whitespace-nowrap"
              title="Xuất bảng kết quả tuần ra file CSV (mở bằng Excel)"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>Xuất CSV</span>
            </button>
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            id="searchInput"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm kiếm tên thành viên..."
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 cursor-pointer"
              title="Xóa tìm kiếm"
              aria-label="Xóa tìm kiếm"
            >
              <XCircle className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterPills.map((pill) => {
          const isActive = tierFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => onTierFilterChange(pill.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
                isActive
                  ? pill.activeClass
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                  isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
