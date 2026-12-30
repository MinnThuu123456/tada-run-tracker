import { PartyPopper, Route, Trophy, Wallet } from 'lucide-react';
import type { RunnerRow } from '../types';
import { formatVnd } from '../utils/penalty';

interface SummaryCardsProps {
  totalGroupKm: number;
  totalGroupRuns: number;
  achievedCount: number;
  totalMembers: number;
  goalKm: number;
  totalFineVnd: number;
  collectedFineVnd: number;
  unpaidFineVnd: number;
  leader: RunnerRow | null;
  onEditRules: () => void;
}

export function SummaryCards({
  totalGroupKm,
  totalGroupRuns,
  achievedCount,
  totalMembers,
  goalKm,
  totalFineVnd,
  collectedFineVnd,
  unpaidFineVnd,
  leader,
  onEditRules,
}: SummaryCardsProps) {
  return (
    <section
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      aria-label="Chỉ số tổng hợp tuần"
    >
      {/* Card 1: Tổng km toàn nhóm */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-start justify-between hover:border-slate-300 transition">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Tổng km toàn nhóm
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
              {totalGroupKm.toFixed(1)}
            </span>
            <span className="text-sm font-semibold text-slate-500">km</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {totalGroupRuns} buổi chạy hợp lệ
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-strava-50 text-strava-500 flex items-center justify-center shrink-0">
          <Route className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>

      {/* Card 2: Số thành viên đạt mục tiêu */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-start justify-between hover:border-slate-300 transition">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Được chúc mừng
            </p>
            <button
              type="button"
              onClick={onEditRules}
              className="text-xs text-strava-700 hover:text-strava-600 font-semibold underline cursor-pointer"
            >
              Sửa
            </button>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-emerald-700 tracking-tight tabular-nums">
              {achievedCount}
            </span>
            <span className="text-sm font-semibold text-slate-600 tabular-nums">
              / {totalMembers} người
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            Đạt mốc <strong className="text-slate-800">&ge; {goalKm} km</strong>/tuần
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
          <PartyPopper className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>

      {/* Card 3: Tổng quỹ phạt tuần */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-start justify-between hover:border-slate-300 transition">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Quỹ phạt tuần
          </p>
          <div className="mt-2 flex items-baseline gap-1">
            <span
              className={`text-2xl sm:text-[26px] font-extrabold tracking-tight tabular-nums ${
                totalFineVnd > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {formatVnd(totalFineVnd)}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {totalFineVnd === 0 ? (
              <span className="text-emerald-700 font-semibold">Cả nhóm đều đạt chuẩn!</span>
            ) : (
              <>
                Đã thu: <strong className="text-emerald-700">{formatVnd(collectedFineVnd)}</strong>
                {' '}&bull; Thiếu:{' '}
                <strong className={unpaidFineVnd > 0 ? 'text-rose-700' : 'text-slate-700'}>
                  {formatVnd(unpaidFineVnd)}
                </strong>
              </>
            )}
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
          <Wallet className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>

      {/* Card 4: Thành viên dẫn đầu */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-start justify-between hover:border-slate-300 transition">
        <div className="min-w-0 pr-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Dẫn đầu tuần
          </p>
          <p className="mt-2 text-lg font-extrabold text-slate-900 truncate">
            {leader ? leader.name : 'Chưa có'}
          </p>
          <p className="mt-1.5 text-xs font-bold text-strava-700 tabular-nums">
            {leader ? `${leader.totalKm.toFixed(2)} km • ${leader.runCount} buổi` : '0.00 km'}
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
          <Trophy className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
