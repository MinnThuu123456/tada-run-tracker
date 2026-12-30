import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, PartyPopper, Plus, X } from 'lucide-react';
import type { Activity, Member, PenaltyRules, ToastType, WeekOption } from '../types';
import { evaluatePenalty } from '../utils/penalty';
import { getTodayIsoVN } from '../utils/weeks';

interface LogRunModalProps {
  open: boolean;
  members: Member[];
  weeks: WeekOption[];
  selectedWeek: string;
  initialMemberId: string | null;
  rules: PenaltyRules;
  excludeManual: boolean;
  onClose: () => void;
  onLogRun: (memberId: string, activity: Activity) => void;
  onToast: (message: string, type?: ToastType) => void;
}

export function LogRunModal({
  open,
  members,
  weeks,
  selectedWeek,
  initialMemberId,
  rules,
  excludeManual,
  onClose,
  onLogRun,
  onToast,
}: LogRunModalProps) {
  const [memberId, setMemberId] = useState('');
  const [weekId, setWeekId] = useState(selectedWeek);
  const [distanceKm, setDistanceKm] = useState('5');
  const [sportType, setSportType] = useState('Run');
  const [manual, setManual] = useState(false);
  const [date, setDate] = useState(getTodayIsoVN());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setMemberId(initialMemberId || members[0]?.id || '');
      setWeekId(selectedWeek);
      setDistanceKm('5');
      setSportType('Run');
      setManual(false);
      setDate(getTodayIsoVN());
      setNote('');
    }
  }, [open, initialMemberId, members, selectedWeek]);

  const preview = useMemo(() => {
    const member = members.find((m) => m.id === memberId);
    if (!member) return null;
    const currentMeters = (member.activities || [])
      .filter((a) => {
        const matchWeek = a.week === weekId;
        const isRun = a.sport_type === 'Run' || a.sport_type === 'TrailRun';
        const allowed = excludeManual ? !a.manual : true;
        return matchWeek && isRun && allowed;
      })
      .reduce((s, a) => s + (Number(a.distance) || 0), 0);

    const addKm = Number(distanceKm) || 0;
    const countsThisRun =
      (sportType === 'Run' || sportType === 'TrailRun') && (!excludeManual || !manual);
    const beforeKm = Number((currentMeters / 1000).toFixed(2));
    const afterKm = Number((beforeKm + (countsThisRun ? addKm : 0)).toFixed(2));
    return {
      beforeKm,
      afterKm,
      countsThisRun,
      beforeEval: evaluatePenalty(beforeKm, rules),
      afterEval: evaluatePenalty(afterKm, rules),
    };
  }, [members, memberId, weekId, distanceKm, sportType, manual, excludeManual, rules]);

  if (!open) return null;

  const handleSubmit = () => {
    if (!memberId) {
      onToast('Vui lòng chọn thành viên.', 'warning');
      return;
    }
    const kmVal = Number(distanceKm);
    if (!kmVal || kmVal <= 0) {
      onToast('Số km phải lớn hơn 0.', 'warning');
      return;
    }
    const activity: Activity = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      week: weekId,
      sport_type: sportType,
      distance: Math.round(kmVal * 1000),
      manual,
      date: date || undefined,
      note: note.trim() || undefined,
    };
    onLogRun(memberId, activity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logRunModalTitle"
    >
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4 animate-modal-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 id="logRunModalTitle" className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-strava-50 text-strava-600 flex items-center justify-center">
              <Plus className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Ghi nhận buổi chạy mới</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="logMemberSelect" className="block text-xs font-semibold text-slate-600 mb-1">
              Thành viên
            </label>
            <select
              id="logMemberSelect"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500 bg-white"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="logDistanceInput" className="block text-xs font-semibold text-slate-600 mb-1">
                Quãng đường (km)
              </label>
              <input
                type="number"
                id="logDistanceInput"
                min="0.1"
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
              />
            </div>

            <div>
              <label htmlFor="logSportSelect" className="block text-xs font-semibold text-slate-600 mb-1">
                Loại hoạt động
              </label>
              <select
                id="logSportSelect"
                value={sportType}
                onChange={(e) => setSportType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500 bg-white"
              >
                <option value="Run">Run (Chạy bộ)</option>
                <option value="TrailRun">TrailRun (Chạy trail)</option>
                <option value="Walk">Walk (Đi bộ - không tính)</option>
                <option value="Ride">Ride (Đạp xe - không tính)</option>
              </select>
            </div>
          </div>

          {/* Quick distance presets */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {['2', '3', '5', '7', '10', '15'].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setDistanceKm(val)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer tabular-nums ${
                  distanceKm === val
                    ? 'bg-strava-500 text-white border-strava-500'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                +{val} km
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="logWeekSelect" className="block text-xs font-semibold text-slate-600 mb-1">
                Tuần tính thành tích
              </label>
              <select
                id="logWeekSelect"
                value={weekId}
                onChange={(e) => setWeekId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500 bg-white"
              >
                {weeks.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="logDateInput" className="block text-xs font-semibold text-slate-600 mb-1">
                Ngày chạy
              </label>
              <input
                type="date"
                id="logDateInput"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="logNoteInput" className="block text-xs font-semibold text-slate-600 mb-1">
              Ghi chú (tùy chọn)
            </label>
            <input
              type="text"
              id="logNoteInput"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Chạy sáng Hồ Tây, tempo..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={manual}
              onChange={(e) => setManual(e.target.checked)}
              className="rounded accent-strava-500"
            />
            <span>Đánh dấu là hoạt động nhập tay (manual)</span>
          </label>

          {/* Live status preview */}
          {preview && (
            <div
              className={`rounded-xl p-3 border text-xs ${
                preview.afterEval.tier === 'congrats'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : preview.afterEval.tier === 'fine_mid'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 font-bold tabular-nums">
                  <span>{preview.beforeKm.toFixed(2)} km</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{preview.afterKm.toFixed(2)} km</span>
                </div>
                <span className="font-extrabold inline-flex items-center gap-1">
                  {preview.afterEval.tier === 'congrats' && (
                    <PartyPopper className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {preview.afterEval.badgeText}
                </span>
              </div>
              {!preview.countsThisRun && (
                <p className="mt-1 text-[11px] opacity-85">
                  Lưu ý: Hoạt động này không được cộng vào km hợp lệ theo bộ lọc hiện tại.
                </p>
              )}
              {preview.beforeEval.tier !== 'congrats' && preview.afterEval.tier === 'congrats' && (
                <p className="mt-1 text-[11px] font-bold text-emerald-800">
                  Tuyệt vời! Lưu xong thành viên này sẽ chính thức vượt mốc {rules.goalKm} km &amp;
                  được chúc mừng!
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-4 py-2 rounded-xl bg-strava-500 hover:bg-strava-600 text-white text-sm font-bold cursor-pointer"
          >
            Lưu buổi chạy
          </button>
        </div>
      </div>
    </div>
  );
}
