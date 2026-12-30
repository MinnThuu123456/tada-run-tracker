import { ShieldCheck } from 'lucide-react';

interface ArchitectureBannerProps {
  cloudActive: boolean;
  stravaConfigured: boolean;
  callbackDomain: string | null;
  onOpenGuide: () => void;
}

export function ArchitectureBanner({
  cloudActive,
  stravaConfigured,
  callbackDomain,
  onOpenGuide,
}: ArchitectureBannerProps) {
  return (
    <section
      className={`border rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-start justify-between ${
        cloudActive && !stravaConfigured
          ? 'bg-amber-50/90 border-amber-200'
          : 'bg-blue-50/80 border-blue-200'
      }`}
    >
      <div className="flex gap-3 items-start">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            cloudActive && !stravaConfigured
              ? 'bg-amber-100 text-amber-700'
              : 'bg-blue-100 text-blue-700'
          }`}
        >
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div
          className={`text-xs space-y-1 ${
            cloudActive && !stravaConfigured ? 'text-amber-950' : 'text-blue-950'
          }`}
        >
          {cloudActive && stravaConfigured ? (
            <>
              <p className="font-bold text-sm">
                TADA Run Club đã kết nối Strava OAuth 2.0 &amp; Vercel Blob Cloud
              </p>
              <p className="leading-relaxed">
                Thành viên chỉ cần bấm <strong>Kết nối Strava</strong> một lần để cấp quyền{' '}
                <code className="font-semibold font-mono">activity:read</code>. Mỗi khi bấm{' '}
                <strong>Đồng bộ</strong>, hệ thống tự kéo bài chạy mới từ Strava theo múi giờ{' '}
                <code className="font-semibold font-mono">Asia/Ho_Chi_Minh</code> và chia sẻ trực
                tiếp cho cả nhóm.
              </p>
            </>
          ) : cloudActive && !stravaConfigured ? (
            <>
              <p className="font-bold text-sm">
                Hoàn tất kết nối Strava tự động cho nhóm TADA (2 bước cuối)
              </p>
              <p className="leading-relaxed">
                Dữ liệu nhóm hiện đã lưu chung trên <strong>Vercel Blob (riêng tư)</strong>. Để
                tự kéo km từ Strava: (1) tạo app tại{' '}
                <code className="font-semibold font-mono">strava.com/settings/api</code> với{' '}
                <strong>Authorization Callback Domain</strong> là{' '}
                <code className="px-1.5 py-0.5 rounded bg-white border border-amber-300 font-semibold font-mono">
                  {callbackDomain || window.location.hostname}
                </code>
                , (2) dán <code className="font-semibold font-mono">STRAVA_CLIENT_ID</code> và{' '}
                <code className="font-semibold font-mono">STRAVA_CLIENT_SECRET</code> vào Vercel
                Environment Variables rồi redeploy.
              </p>
            </>
          ) : (
            <>
              <p className="font-bold text-sm">
                TADA Run Club — Đồng bộ tự động qua Strava OAuth 2.0
              </p>
              <p className="leading-relaxed">
                Bạn có thể ghi nhận km chạy bộ trực tiếp bằng nút <strong>+ Ghi nhận km</strong>{' '}
                hoặc kết nối Backend <strong>Strava OAuth 2.0</strong> (
                <code className="font-semibold font-mono">activity:read</code>) để tự động tổng
                hợp mỗi tuần theo múi giờ{' '}
                <code className="font-semibold font-mono">Asia/Ho_Chi_Minh</code>.
              </p>
            </>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenGuide}
        className={`shrink-0 px-3 py-1.5 rounded-xl bg-white border text-xs font-semibold transition cursor-pointer self-end sm:self-center whitespace-nowrap ${
          cloudActive && !stravaConfigured
            ? 'border-amber-300 hover:bg-amber-100 text-amber-900'
            : 'border-blue-200 hover:bg-blue-100 text-blue-800'
        }`}
      >
        Xem hướng dẫn
      </button>
    </section>
  );
}
