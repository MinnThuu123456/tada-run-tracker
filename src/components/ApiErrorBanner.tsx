import { AlertTriangle, X } from 'lucide-react';

interface ApiErrorBannerProps {
  message: string | null;
  onRetry: () => void;
  onCheckUrl: () => void;
  onDismiss: () => void;
}

export function ApiErrorBanner({
  message,
  onRetry,
  onCheckUrl,
  onDismiss,
}: ApiErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="text-xs sm:text-sm text-rose-900">
          <p className="font-bold">Không thể đồng bộ dữ liệu từ Backend API</p>
          <p className="text-rose-700 mt-0.5">{message}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
        >
          Thử lại
        </button>
        <button
          type="button"
          onClick={onCheckUrl}
          className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
        >
          Kiểm tra URL
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="w-7 h-7 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
          title="Đóng"
          aria-label="Đóng thông báo lỗi"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
