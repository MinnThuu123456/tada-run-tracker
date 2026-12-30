import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { PenaltyRules, ToastType } from '../types';
import { DEFAULT_PENALTY_RULES, formatVnd } from '../utils/penalty';

interface RulesModalProps {
  open: boolean;
  rules: PenaltyRules;
  onClose: () => void;
  onSave: (rules: PenaltyRules) => void;
  onToast: (message: string, type?: ToastType) => void;
}

export function RulesModal({ open, rules, onClose, onSave, onToast }: RulesModalProps) {
  const [lowThresholdKm, setLowThresholdKm] = useState(String(rules.lowThresholdKm));
  const [lowFineVnd, setLowFineVnd] = useState(String(rules.lowFineVnd));
  const [goalKm, setGoalKm] = useState(String(rules.goalKm));
  const [midFineVnd, setMidFineVnd] = useState(String(rules.midFineVnd));

  useEffect(() => {
    if (open) {
      setLowThresholdKm(String(rules.lowThresholdKm));
      setLowFineVnd(String(rules.lowFineVnd));
      setGoalKm(String(rules.goalKm));
      setMidFineVnd(String(rules.midFineVnd));
    }
  }, [open, rules]);

  if (!open) return null;

  const handleReset = () => {
    setLowThresholdKm(String(DEFAULT_PENALTY_RULES.lowThresholdKm));
    setLowFineVnd(String(DEFAULT_PENALTY_RULES.lowFineVnd));
    setGoalKm(String(DEFAULT_PENALTY_RULES.goalKm));
    setMidFineVnd(String(DEFAULT_PENALTY_RULES.midFineVnd));
  };

  const handleSubmit = () => {
    const lowKm = Number(lowThresholdKm);
    const highKm = Number(goalKm);
    const fineHigh = Number(lowFineVnd);
    const fineMid = Number(midFineVnd);

    if (!lowKm || lowKm <= 0) {
      onToast('Mốc dưới (km) phải lớn hơn 0.', 'warning');
      return;
    }
    if (!highKm || highKm <= lowKm) {
      onToast('Mốc chúc mừng (km) phải lớn hơn mốc dưới.', 'warning');
      return;
    }
    if (Number.isNaN(fineHigh) || fineHigh < 0 || Number.isNaN(fineMid) || fineMid < 0) {
      onToast('Mức tiền phạt phải >= 0đ.', 'warning');
      return;
    }

    onSave({
      lowThresholdKm: lowKm,
      lowFineVnd: Math.round(fineHigh),
      goalKm: highKm,
      midFineVnd: Math.round(fineMid),
    });
    onClose();
  };

  const previewLow = Number(lowThresholdKm) || 0;
  const previewGoal = Number(goalKm) || 0;
  const previewHighFine = Number(lowFineVnd) || 0;
  const previewMidFine = Number(midFineVnd) || 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rulesModalTitle"
    >
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4 animate-modal-in">
        <div className="flex items-center justify-between">
          <h3 id="rulesModalTitle" className="text-base font-bold text-slate-900">
            Cấu hình mốc km &amp; mức phạt tuần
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="lowKmInput" className="block text-xs font-semibold text-slate-600 mb-1">
              Mốc dưới (km)
            </label>
            <input
              type="number"
              id="lowKmInput"
              min="0.5"
              step="0.5"
              value={lowThresholdKm}
              onChange={(e) => setLowThresholdKm(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
            />
          </div>
          <div>
            <label htmlFor="lowFineInput" className="block text-xs font-semibold text-slate-600 mb-1">
              Phạt dưới {previewLow}km (VNĐ)
            </label>
            <input
              type="number"
              id="lowFineInput"
              min="0"
              step="10000"
              value={lowFineVnd}
              onChange={(e) => setLowFineVnd(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-rose-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
            />
          </div>

          <div>
            <label htmlFor="goalKmInput" className="block text-xs font-semibold text-slate-600 mb-1">
              Mốc đạt chuẩn (km)
            </label>
            <input
              type="number"
              id="goalKmInput"
              min="1"
              step="0.5"
              value={goalKm}
              onChange={(e) => setGoalKm(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
            />
          </div>
          <div>
            <label htmlFor="midFineInput" className="block text-xs font-semibold text-slate-600 mb-1">
              Phạt {previewLow}–&lt;{previewGoal}km (VNĐ)
            </label>
            <input
              type="number"
              id="midFineInput"
              min="0"
              step="10000"
              value={midFineVnd}
              onChange={(e) => setMidFineVnd(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-amber-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
            />
          </div>
        </div>

        {/* Live preview */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1 text-slate-700">
          <p className="font-bold text-slate-800 mb-1">Xem trước quy định:</p>
          <p>
            • Dưới <strong>{previewLow} km</strong>:{' '}
            <span className="text-rose-700 font-bold">Phạt {formatVnd(previewHighFine)}</span>
          </p>
          <p>
            • Từ <strong>{previewLow} km</strong> đến dưới <strong>{previewGoal} km</strong>:{' '}
            <span className="text-amber-700 font-bold">Phạt {formatVnd(previewMidFine)}</span>
          </p>
          <p>
            • Từ <strong>{previewGoal} km</strong> trở lên:{' '}
            <span className="text-emerald-700 font-bold">🎉 Chúc mừng (Miễn phạt)</span>
          </p>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mặc định (5/15km)</span>
          </button>

          <div className="flex gap-2">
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
              className="px-4 py-2 rounded-xl bg-strava-500 hover:bg-strava-600 text-white text-sm font-semibold cursor-pointer"
            >
              Lưu quy định
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
