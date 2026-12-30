import { Award, Copy, PartyPopper, Sparkles, X } from 'lucide-react';
import type { RunnerRow, ToastType } from '../types';
import { buildCongratulationMessage } from '../utils/penalty';

interface CongratsModalProps {
  runner: RunnerRow | null;
  weekLabel: string;
  goalKm: number;
  onClose: () => void;
  onToast: (message: string, type?: ToastType) => void;
}

export function CongratsModal({
  runner,
  weekLabel,
  goalKm,
  onClose,
  onToast,
}: CongratsModalProps) {
  if (!runner) return null;

  const extraKm = Number((runner.totalKm - goalKm).toFixed(2));
  const message = buildCongratulationMessage(runner.name, runner.totalKm, weekLabel, goalKm);

  const handleCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(message)
        .then(() => onToast(`Đã sao chép lời chúc mừng ${runner.name}!`, 'success'))
        .catch(() => onToast('Không thể sao chép tự động, vui lòng bôi đen để copy.', 'warning'));
    } else {
      onToast('Trình duyệt không hỗ trợ clipboard tự động.', 'warning');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="congratsModalTitle"
    >
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-emerald-200 overflow-hidden animate-pop-bounce">
        {/* Top Celebration Header */}
        <div className="relative bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 px-6 pt-8 pb-6 text-center text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur border border-white/30 shadow-lg mb-3">
            <PartyPopper className="w-8 h-8 text-yellow-200" aria-hidden="true" />
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>Hoàn thành xuất sắc</span>
          </div>
          <h3 id="congratsModalTitle" className="text-2xl font-extrabold tracking-tight">
            Chúc mừng {runner.name}!
          </h3>
          <p className="text-emerald-50 text-xs mt-1">{weekLabel}</p>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
              <p className="text-[10px] font-bold uppercase text-emerald-700">Tổng km</p>
              <p className="text-lg font-extrabold text-emerald-800 tabular-nums mt-0.5">
                {runner.totalKm.toFixed(1)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-[10px] font-bold uppercase text-slate-600">Số buổi</p>
              <p className="text-lg font-extrabold text-slate-800 tabular-nums mt-0.5">
                {runner.runCount}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-100 p-3">
              <p className="text-[10px] font-bold uppercase text-amber-700">Vượt mốc</p>
              <p className="text-lg font-extrabold text-amber-800 tabular-nums mt-0.5">
                +{Math.max(0, extraKm).toFixed(1)}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
            {message}
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50/70 border border-emerald-100 rounded-xl px-3 py-2 font-semibold">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Miễn phạt 100% trong tuần này (mục tiêu &ge; {goalKm} km).</span>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition cursor-pointer"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span>Sao chép lời chúc</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
