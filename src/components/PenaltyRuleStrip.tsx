import { AlertOctagon, AlertTriangle, PartyPopper, Settings2 } from 'lucide-react';
import type { PenaltyRules, TierFilter } from '../types';
import { formatVnd } from '../utils/penalty';

interface PenaltyRuleStripProps {
  rules: PenaltyRules;
  highFineCount: number;
  midFineCount: number;
  congratsCount: number;
  activeFilter: TierFilter;
  onSelectFilter: (filter: TierFilter) => void;
  onEditRules: () => void;
}

export function PenaltyRuleStrip({
  rules,
  highFineCount,
  midFineCount,
  congratsCount,
  activeFilter,
  onSelectFilter,
  onEditRules,
}: PenaltyRuleStripProps) {
  const handleToggle = (tier: TierFilter) => {
    onSelectFilter(activeFilter === tier ? 'all' : tier);
  };

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
      aria-label="Quy định mức phạt chạy bộ hàng tuần"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Quy định phạt &amp; thưởng theo tuần (bấm vào từng mức để lọc danh sách)
        </p>
        <button
          type="button"
          onClick={onEditRules}
          className="inline-flex items-center gap-1 text-xs font-semibold text-strava-700 hover:text-strava-600 cursor-pointer whitespace-nowrap"
        >
          <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tùy chỉnh luật</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Tier 1: < 5km => 100k */}
        <button
          type="button"
          onClick={() => handleToggle('fine_high')}
          className={`text-left rounded-xl p-3.5 border transition cursor-pointer flex items-center justify-between gap-3 ${
            activeFilter === 'fine_high'
              ? 'bg-rose-100/90 border-rose-400 ring-2 ring-rose-300/60'
              : 'bg-rose-50/70 border-rose-200 hover:bg-rose-50 hover:border-rose-300'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <AlertOctagon className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-rose-800">
                Dưới {rules.lowThresholdKm} km / tuần
              </p>
              <p className="text-sm font-extrabold text-rose-700 tabular-nums">
                Nộp phạt {formatVnd(rules.lowFineVnd)}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white border border-rose-200 text-rose-700 text-xs font-extrabold tabular-nums shrink-0">
            {highFineCount} người
          </span>
        </button>

        {/* Tier 2: 5 to < 15km => 50k */}
        <button
          type="button"
          onClick={() => handleToggle('fine_mid')}
          className={`text-left rounded-xl p-3.5 border transition cursor-pointer flex items-center justify-between gap-3 ${
            activeFilter === 'fine_mid'
              ? 'bg-amber-100/90 border-amber-400 ring-2 ring-amber-300/60'
              : 'bg-amber-50/70 border-amber-200 hover:bg-amber-50 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-800">
                Từ {rules.lowThresholdKm} đến dưới {rules.goalKm} km
              </p>
              <p className="text-sm font-extrabold text-amber-700 tabular-nums">
                Nộp phạt {formatVnd(rules.midFineVnd)}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white border border-amber-200 text-amber-700 text-xs font-extrabold tabular-nums shrink-0">
            {midFineCount} người
          </span>
        </button>

        {/* Tier 3: >= 15km => Congrats */}
        <button
          type="button"
          onClick={() => handleToggle('congrats')}
          className={`text-left rounded-xl p-3.5 border transition cursor-pointer flex items-center justify-between gap-3 ${
            activeFilter === 'congrats'
              ? 'bg-emerald-100/90 border-emerald-400 ring-2 ring-emerald-300/60'
              : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <PartyPopper className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-emerald-800">
                Đủ {rules.goalKm} km trở lên
              </p>
              <p className="text-sm font-extrabold text-emerald-700">
                Được chúc mừng &amp; Miễn phạt
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 text-xs font-extrabold tabular-nums shrink-0">
            {congratsCount} người
          </span>
        </button>
      </div>
    </section>
  );
}
