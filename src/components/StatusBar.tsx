import { Scale, Users } from 'lucide-react';
import type { DataSource, PenaltyRules } from '../types';
import { formatShortVnd } from '../utils/penalty';
import { formatLastUpdated } from '../utils/weeks';

interface StatusBarProps {
  dataSource: DataSource;
  lastUpdated: string | null;
  excludeManual: boolean;
  rules: PenaltyRules;
  onToggleExcludeManual: (checked: boolean) => void;
  onOpenRulesModal: () => void;
  onOpenMembersModal: () => void;
}

export function StatusBar({
  dataSource,
  lastUpdated,
  excludeManual,
  rules,
  onToggleExcludeManual,
  onOpenRulesModal,
  onOpenMembersModal,
}: StatusBarProps) {
  const sourceBadge =
    dataSource === 'cloud'
      ? {
          className: 'bg-emerald-100 text-emerald-800',
          dotClass: 'bg-emerald-500',
          label: 'TADA Cloud (Vercel Blob)',
        }
      : dataSource === 'api'
        ? {
            className: 'bg-emerald-100 text-emerald-800',
            dotClass: 'bg-emerald-500',
            label: 'Tự động từ Backend API',
          }
        : dataSource === 'json'
          ? {
              className: 'bg-blue-100 text-blue-800',
              dotClass: 'bg-blue-500',
              label: 'Đã nạp từ JSON',
            }
          : {
              className: 'bg-amber-100 text-amber-800',
              dotClass: 'bg-amber-500',
              label: 'Dữ liệu cục bộ / Mẫu',
            };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${sourceBadge.className}`}
        >
          <span className={`w-2 h-2 rounded-full ${sourceBadge.dotClass}`} aria-hidden="true" />
          {sourceBadge.label}
        </span>
        <span className="text-xs text-slate-500 tabular-nums">
          Cập nhật:{' '}
          <strong className="text-slate-700">{formatLastUpdated(lastUpdated)}</strong>
        </span>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 transition">
          <input
            type="checkbox"
            checked={excludeManual}
            onChange={(e) => onToggleExcludeManual(e.target.checked)}
            className="rounded text-strava-500 accent-strava-500 focus:ring-strava-500 cursor-pointer"
          />
          <span>
            Loại bài nhập tay (<code className="text-slate-700 font-semibold font-mono">manual</code>)
          </span>
        </label>

        <button
          type="button"
          onClick={onOpenRulesModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold transition cursor-pointer whitespace-nowrap"
        >
          <Scale className="w-3.5 h-3.5 text-strava-600" aria-hidden="true" />
          <span className="tabular-nums">
            Luật: &lt;{rules.lowThresholdKm}km ({formatShortVnd(rules.lowFineVnd)}) / &ge;
            {rules.goalKm}km
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenMembersModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold transition cursor-pointer whitespace-nowrap"
        >
          <Users className="w-3.5 h-3.5 text-strava-500" aria-hidden="true" />
          <span>Quản lý nhóm</span>
        </button>
      </div>
    </div>
  );
}
