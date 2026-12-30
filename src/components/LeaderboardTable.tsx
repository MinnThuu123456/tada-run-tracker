import { Fragment, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Crown,
  PartyPopper,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import type { PenaltyRules, RunnerRow } from '../types';
import { formatVnd } from '../utils/penalty';
import { getInitials } from '../utils/weeks';

interface LeaderboardTableProps {
  rows: RunnerRow[];
  totalMembers: number;
  rules: PenaltyRules;
  excludeManual: boolean;
  onTogglePaid: (memberId: string) => void;
  onCelebrate: (row: RunnerRow) => void;
  onQuickAddRun: (memberId: string) => void;
  onDeleteActivity: (memberId: string, activityIndex: number, activityWeek: string) => void;
  onOpenMembers: () => void;
}

export function LeaderboardTable({
  rows,
  totalMembers,
  rules,
  excludeManual,
  onTogglePaid,
  onCelebrate,
  onQuickAddRun,
  onDeleteActivity,
  onOpenMembers,
}: LeaderboardTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const lowMarkerPct = Math.min(95, Math.max(5, Math.round((rules.lowThresholdKm / rules.goalKm) * 100)));

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Bảng xếp hạng &amp; theo dõi quỹ phạt tuần
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Chỉ tính{' '}
            <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold font-mono">
              Run
            </code>{' '}
            &amp;{' '}
            <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold font-mono">
              TrailRun
            </code>{' '}
            &bull; Bấm vào từng dòng để xem chi tiết / xóa / thêm buổi chạy
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 tabular-nums">
          {rows.length} thành viên
        </span>
      </div>

      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-3 sm:px-4 text-center w-14">Hạng</th>
                <th className="py-3.5 px-3 sm:px-4">Thành viên</th>
                <th className="py-3.5 px-3 sm:px-4 text-right">Tổng km</th>
                <th className="py-3.5 px-3 sm:px-4 text-center hidden sm:table-cell">Buổi</th>
                <th className="py-3.5 px-3 sm:px-4 w-44 sm:w-52">
                  Tiến độ ({rules.lowThresholdKm}km / {rules.goalKm}km)
                </th>
                <th className="py-3.5 px-3 sm:px-4 text-center">Kết quả / Mức phạt</th>
                <th className="py-3.5 px-3 sm:px-4 text-center hidden md:table-cell">
                  Nộp phạt / Thưởng
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rows.map((r) => {
                let rankBadge = (
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold text-xs tabular-nums">
                    {r.rank}
                  </span>
                );
                let avatarBg = 'bg-slate-100 text-slate-700';
                if (r.rank === 1 && r.totalKm > 0) {
                  rankBadge = (
                    <span
                      className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-bold text-xs"
                      title="Hạng 1"
                    >
                      <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  );
                  avatarBg = 'bg-amber-100 text-amber-800';
                } else if (r.rank === 2 && r.totalKm > 0) {
                  rankBadge = (
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 text-slate-700 font-bold text-xs tabular-nums">
                      2
                    </span>
                  );
                  avatarBg = 'bg-slate-200 text-slate-800';
                } else if (r.rank === 3 && r.totalKm > 0) {
                  rankBadge = (
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 text-orange-800 font-bold text-xs tabular-nums">
                      3
                    </span>
                  );
                  avatarBg = 'bg-orange-100 text-orange-800';
                }

                const barColor =
                  r.penalty.tier === 'congrats'
                    ? 'bg-emerald-600'
                    : r.penalty.tier === 'fine_mid'
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
                const isExpanded = expandedId === r.id;

                return (
                  <Fragment key={r.id}>
                    <tr
                      onClick={() => toggleExpand(r.id)}
                      className={`transition cursor-pointer ${
                        r.penalty.tier === 'congrats'
                          ? 'hover:bg-emerald-50/40'
                          : r.penalty.tier === 'fine_high'
                            ? 'hover:bg-rose-50/40'
                            : 'hover:bg-amber-50/40'
                      }`}
                      aria-expanded={isExpanded}
                    >
                      <td className="py-3.5 px-3 sm:px-4 text-center">{rankBadge}</td>
                      <td className="py-3.5 px-3 sm:px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-full ${avatarBg} font-bold text-xs flex items-center justify-center shrink-0`}
                          >
                            {getInitials(r.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 truncate">
                                {r.name}
                              </span>
                              <span className="text-slate-400 shrink-0" aria-hidden="true">
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 sm:hidden tabular-nums mt-0.5">
                              {r.runCount} buổi
                              {r.penalty.fineVnd > 0 && (
                                <span
                                  className={`ml-1.5 font-semibold ${
                                    r.isPaid ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  &bull; {r.isPaid ? 'Đã nộp' : 'Chưa nộp'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 sm:px-4 text-right font-extrabold text-slate-900 whitespace-nowrap tabular-nums">
                        {r.totalKm.toFixed(2)}{' '}
                        <span className="text-xs font-medium text-slate-500">km</span>
                      </td>

                      <td className="py-3.5 px-3 sm:px-4 text-center font-medium text-slate-700 hidden sm:table-cell tabular-nums">
                        {r.runCount}
                      </td>

                      <td className="py-3.5 px-3 sm:px-4">
                        <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                          <span
                            className={`font-bold ${
                              r.penalty.tier === 'congrats'
                                ? 'text-emerald-700'
                                : r.penalty.tier === 'fine_mid'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {r.progressPct}%
                          </span>
                          <span className="text-slate-500">
                            {r.penalty.kmToGoal > 0
                              ? `Thiếu ${r.penalty.kmToGoal.toFixed(1)} km`
                              : `Vượt +${(r.totalKm - rules.goalKm).toFixed(1)} km`}
                          </span>
                        </div>
                        <div className="relative w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className={`${barColor} h-2.5 rounded-full transition-all duration-500`}
                            style={{ width: `${Math.max(r.totalKm > 0 ? 3 : 0, r.progressPct)}%` }}
                          />
                          {/* Marker for lowThresholdKm (5km) */}
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-slate-800/35 pointer-events-none"
                            style={{ left: `${lowMarkerPct}%` }}
                            title={`Mốc ${rules.lowThresholdKm} km (giảm phạt từ ${formatVnd(rules.lowFineVnd)} xuống ${formatVnd(rules.midFineVnd)})`}
                          />
                        </div>
                      </td>

                      {/* Penalty Tier Badge */}
                      <td className="py-3.5 px-3 sm:px-4 text-center">
                        {r.penalty.tier === 'congrats' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                            <PartyPopper className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            <span>Chúc mừng!</span>
                          </span>
                        ) : r.penalty.tier === 'fine_mid' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap tabular-nums">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                            <span>{r.penalty.badgeText}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200 whitespace-nowrap tabular-nums">
                            <AlertOctagon className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                            <span>{r.penalty.badgeText}</span>
                          </span>
                        )}
                      </td>

                      {/* Paid toggle OR Celebrate button */}
                      <td
                        className="py-3.5 px-3 sm:px-4 text-center hidden md:table-cell"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {r.penalty.fineVnd === 0 ? (
                          <button
                            type="button"
                            onClick={() => onCelebrate(r)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition cursor-pointer whitespace-nowrap"
                          >
                            <PartyPopper className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Gửi chúc mừng</span>
                          </button>
                        ) : r.isPaid ? (
                          <button
                            type="button"
                            onClick={() => onTogglePaid(r.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition cursor-pointer whitespace-nowrap"
                            title="Bấm để chuyển về Chưa nộp"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            <span>Đã nộp phạt</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onTogglePaid(r.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer whitespace-nowrap"
                            title="Bấm để đánh dấu Đã nộp phạt"
                          >
                            <Clock className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                            <span>Chưa nộp</span>
                          </button>
                        )}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={7} className="px-4 sm:px-6 py-4 border-b border-slate-100">
                          <div className="space-y-3">
                            {/* Mobile action bar */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                              <div className="text-xs text-slate-600">
                                <span className="font-bold text-slate-800">{r.name}</span> &bull;{' '}
                                {r.penalty.fineVnd === 0 ? (
                                  <span className="text-emerald-700 font-semibold">
                                    Đạt chuẩn &ge; {rules.goalKm}km (Miễn phạt)
                                  </span>
                                ) : (
                                  <span className="text-rose-700 font-semibold tabular-nums">
                                    Cần nộp {formatVnd(r.penalty.fineVnd)} (
                                    {r.isPaid ? 'Đã nộp' : 'Chưa nộp'})
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="md:hidden">
                                  {r.penalty.fineVnd === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => onCelebrate(r)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                                    >
                                      <PartyPopper className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Chúc mừng</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onTogglePaid(r.id)}
                                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                        r.isPaid
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                          : 'bg-rose-50 text-rose-700 border-rose-200'
                                      }`}
                                    >
                                      {r.isPaid ? (
                                        <>
                                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                          <span>Đã nộp</span>
                                        </>
                                      ) : (
                                        <>
                                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                          <span>Đánh dấu đã nộp</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onQuickAddRun(r.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-strava-500 hover:bg-strava-600 text-white text-xs font-bold cursor-pointer transition"
                                >
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Thêm buổi chạy</span>
                                </button>
                              </div>
                            </div>

                            {r.weekActivities.length === 0 ? (
                              <p className="text-xs text-slate-500 py-1">
                                Chưa có hoạt động nào trong tuần này. Hãy bấm &ldquo;Thêm buổi chạy&rdquo;
                                để ghi nhận km cho {r.name}!
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {r.weekActivities.map((act, idx) => {
                                  const isRunType =
                                    act.sport_type === 'Run' || act.sport_type === 'TrailRun';
                                  const excludedByManual = excludeManual && act.manual;
                                  const counted = isRunType && !excludedByManual;
                                  const km = (Number(act.distance) / 1000).toFixed(2);
                                  const reason = !isRunType
                                    ? 'Không phải Run/TrailRun'
                                    : excludedByManual
                                      ? 'Đã lọc (nhập tay)'
                                      : 'Hợp lệ';
                                  return (
                                    <div
                                      key={act.id ?? idx}
                                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs ${
                                        counted
                                          ? 'bg-white border-slate-200 text-slate-800'
                                          : 'bg-slate-100/80 border-slate-200/80 text-slate-500'
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span
                                            className={`font-mono font-semibold ${
                                              !counted ? 'line-through decoration-slate-400/70' : ''
                                            }`}
                                          >
                                            {act.sport_type}
                                          </span>
                                          {act.manual && (
                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                              nhập tay
                                            </span>
                                          )}
                                        </div>
                                        {act.note && (
                                          <p className="text-[11px] text-slate-600 truncate mt-0.5">
                                            {act.note}
                                          </p>
                                        )}
                                        <p className="text-[10px] text-slate-400 mt-0.5">
                                          {act.date ? `${act.date} • ` : ''}
                                          {reason}
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <span
                                          className={`font-extrabold tabular-nums ${
                                            !counted
                                              ? 'line-through text-slate-400'
                                              : 'text-slate-900'
                                          }`}
                                        >
                                          {km} km
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => onDeleteActivity(r.id, idx, act.week)}
                                          className="w-6 h-6 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition"
                                          title="Xóa buổi chạy này"
                                          aria-label="Xóa buổi chạy"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : totalMembers === 0 ? (
        <div className="py-12 px-4 text-center">
          <div className="w-12 h-12 rounded-full bg-strava-50 text-strava-600 flex items-center justify-center mx-auto mb-3">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-slate-800">Chưa có thành viên nào trong nhóm TADA</p>
          <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
            Bấm <strong>Thêm thành viên</strong> để nhập danh sách thủ công, hoặc gửi link{' '}
            <strong>Kết nối Strava</strong> để thành viên tự đăng ký và đồng bộ km hàng tuần.
          </p>
          <button
            type="button"
            onClick={onOpenMembers}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-strava-500 hover:bg-strava-600 text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Thêm thành viên đầu tiên</span>
          </button>
        </div>
      ) : (
        <div className="py-12 px-4 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <Search className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-slate-700">Không có thành viên nào phù hợp</p>
          <p className="text-xs text-slate-600 mt-1">
            Thử đổi bộ lọc mức phạt, xóa từ khóa tìm kiếm hoặc chọn tuần khác.
          </p>
        </div>
      )}
    </section>
  );
}
