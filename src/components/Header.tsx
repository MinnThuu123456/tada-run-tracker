import { Activity, Plus, RefreshCw, SlidersHorizontal, Link2 } from 'lucide-react';
import { isSafeHttpUrl } from '../utils/weeks';

interface HeaderProps {
  isSyncing: boolean;
  oauthInviteUrl: string;
  onSyncNow: () => void;
  onOpenSyncModal: () => void;
  onOpenLogRun: () => void;
  onOauthMissing: () => void;
}

export function Header({
  isSyncing,
  oauthInviteUrl,
  onSyncNow,
  onOpenSyncModal,
  onOpenLogRun,
  onOauthMissing,
}: HeaderProps) {
  const hasValidOauthUrl = isSafeHttpUrl(oauthInviteUrl);

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-strava-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-strava-500/20 shrink-0">
            <Activity className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate leading-tight">
                TADA Run Club
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-strava-50 text-strava-700 border border-strava-200 whitespace-nowrap shrink-0">
                Quỹ Phạt Tuần
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate hidden sm:block">
              Theo dõi km chạy bộ &bull; Tự động tính phạt &amp; chúc mừng thành viên
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLogRun}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-strava-500 hover:bg-strava-600 active:scale-95 text-white text-sm font-bold shadow-sm shadow-strava-500/25 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Ghi nhận km</span>
          </button>

          {hasValidOauthUrl ? (
            <a
              href={oauthInviteUrl}
              target={oauthInviteUrl.startsWith('/') ? '_self' : '_blank'}
              rel={oauthInviteUrl.startsWith('/') ? undefined : 'noopener noreferrer'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-strava-700 border border-strava-200 text-xs font-bold transition whitespace-nowrap shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kết nối Strava</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={onOauthMissing}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-strava-700 border border-strava-200 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kết nối Strava</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSyncNow}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            title="Đồng bộ dữ liệu"
            aria-label="Đồng bộ dữ liệu"
          >
            <RefreshCw
              className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden md:inline">
              {isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSyncModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            title="Cấu hình API / JSON / OAuth"
            aria-label="Cấu hình"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline">Cấu hình</span>
          </button>
        </div>
      </div>
    </header>
  );
}
