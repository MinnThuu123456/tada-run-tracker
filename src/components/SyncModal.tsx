import { useEffect, useState } from 'react';
import { CloudDownload, X } from 'lucide-react';
import type { Member, SyncTab, ToastType } from '../types';

interface SyncModalProps {
  open: boolean;
  activeTab: SyncTab;
  backendUrl: string;
  oauthInviteUrl: string;
  sampleMembers: Member[];
  currentMembers: Member[];
  onTabChange: (tab: SyncTab) => void;
  onClose: () => void;
  onSaveBackendConfig: (backendUrl: string, oauthInviteUrl: string) => void;
  onResetToMock: () => void;
  onImportJson: (members: Member[]) => void;
  onToast: (message: string, type?: ToastType) => void;
}

export function SyncModal({
  open,
  activeTab,
  backendUrl,
  oauthInviteUrl,
  sampleMembers,
  currentMembers,
  onTabChange,
  onClose,
  onSaveBackendConfig,
  onResetToMock,
  onImportJson,
  onToast,
}: SyncModalProps) {
  const [urlInput, setUrlInput] = useState(backendUrl);
  const [oauthInput, setOauthInput] = useState(oauthInviteUrl);
  const [jsonText, setJsonText] = useState('');

  useEffect(() => {
    if (open) {
      setUrlInput(backendUrl);
      setOauthInput(oauthInviteUrl);
    }
  }, [open, backendUrl, oauthInviteUrl]);

  if (!open) return null;

  const handleImport = () => {
    const raw = jsonText.trim();
    if (!raw) {
      onToast('Vui lòng dán nội dung JSON trước khi nạp.', 'warning');
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      const membersList = Array.isArray(parsed) ? parsed : parsed?.members;
      if (!Array.isArray(membersList)) {
        throw new Error('JSON phải là mảng thành viên hoặc object có khóa "members".');
      }
      onImportJson(membersList as Member[]);
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi không xác định.';
      onToast(`Lỗi định dạng JSON: ${message}`, 'error');
    }
  };

  const handleCopySample = () => {
    const sample = JSON.stringify(sampleMembers.slice(0, 2), null, 2);
    setJsonText(sample);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(sample)
        .then(() => onToast('Đã điền và sao chép JSON mẫu!', 'success'))
        .catch(() => onToast('Đã điền JSON mẫu vào ô nhập.', 'info'));
    } else {
      onToast('Đã điền JSON mẫu vào ô nhập.', 'info');
    }
  };

  const handleExportCurrent = () => {
    const current = JSON.stringify(currentMembers, null, 2);
    setJsonText(current);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(current)
        .then(() => onToast('Đã xuất và sao chép JSON nhóm hiện tại!', 'success'))
        .catch(() => onToast('Đã xuất JSON hiện tại vào ô nhập.', 'info'));
    } else {
      onToast('Đã xuất JSON hiện tại vào ô nhập.', 'info');
    }
  };

  const tabs: { id: SyncTab; label: string }[] = [
    { id: 'api', label: '1. URL Backend / Apps Script' },
    { id: 'json', label: '2. Dán / Xuất JSON' },
    { id: 'guide', label: '3. Hướng dẫn OAuth 2.0' },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="syncModalTitle"
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 animate-modal-in">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 id="syncModalTitle" className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CloudDownload className="w-5 h-5 text-strava-500" aria-hidden="true" />
            <span>Cấu hình Tự động hóa &amp; Dữ liệu</span>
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

        <div className="p-6 space-y-5">
          <div className="flex border-b border-slate-200 gap-4 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`pb-2.5 text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer transition ${
                  activeTab === tab.id
                    ? 'border-strava-500 text-strava-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'api' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="backendUrlInput"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  URL Endpoint (Backend / Google Apps Script) trả JSON tổng hợp
                </label>
                <input
                  type="url"
                  id="backendUrlInput"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/..../exec"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  Để trống nếu muốn nhập dữ liệu trực tiếp trên app hoặc chạy thử với dữ liệu mẫu.
                  Server cần trả về JSON và bật CORS (
                  <code className="text-slate-700 font-mono">Access-Control-Allow-Origin: *</code>).
                </p>
              </div>
              <div>
                <label
                  htmlFor="oauthInviteUrlInput"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Link mời thành viên &ldquo;Kết nối Strava (OAuth)&rdquo; (tùy chọn)
                </label>
                <input
                  type="url"
                  id="oauthInviteUrlInput"
                  value={oauthInput}
                  onChange={(e) => setOauthInput(e.target.value)}
                  placeholder="https://your-backend.com/auth/strava"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onSaveBackendConfig(urlInput.trim(), oauthInput.trim())}
                  className="px-4 py-2 rounded-xl bg-strava-500 hover:bg-strava-600 text-white text-sm font-semibold transition cursor-pointer"
                >
                  Lưu &amp; Đồng bộ ngay
                </button>
                <button
                  type="button"
                  onClick={onResetToMock}
                  className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-semibold transition cursor-pointer"
                >
                  Xóa trắng dữ liệu
                </button>
              </div>
            </div>
          )}

          {activeTab === 'json' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Sao lưu hoặc nạp danh sách thành viên &amp; hoạt động bằng JSON bất kỳ lúc nào:
              </p>
              <textarea
                id="jsonImportTextarea"
                rows={8}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
                placeholder={`[\n  {\n    "id": "m1",\n    "name": "Nguyễn Minh Anh",\n    "oauthConnected": true,\n    "activities": [\n      { "week": "2026-W52", "sport_type": "Run", "distance": 15200, "manual": false }\n    ]\n  }\n]`}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleImport}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition cursor-pointer"
                >
                  Nạp dữ liệu JSON
                </button>
                <button
                  type="button"
                  onClick={handleCopySample}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition cursor-pointer"
                >
                  Điền &amp; chép JSON mẫu
                </button>
                <button
                  type="button"
                  onClick={handleExportCurrent}
                  className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-semibold transition cursor-pointer"
                >
                  Xuất JSON hiện tại
                </button>
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="space-y-3 text-sm text-slate-700">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                <p className="font-bold text-slate-900">
                  Quy trình kết nối Strava OAuth 2.0 tự động cho nhóm TADA (trên Vercel):
                </p>
                <ol className="list-decimal list-inside space-y-2 text-xs leading-relaxed text-slate-600">
                  <li>
                    <strong>Tạo Strava API App:</strong> Vào{' '}
                    <code className="text-slate-800 font-semibold font-mono">
                      strava.com/settings/api
                    </code>
                    , đặt <strong>Authorization Callback Domain</strong> là tên miền Vercel của ứng
                    dụng (vd <code className="font-semibold font-mono">{window.location.hostname}</code>
                    ) để lấy <code className="font-semibold font-mono">Client ID</code> và{' '}
                    <code className="font-semibold font-mono">Client Secret</code>.
                  </li>
                  <li>
                    <strong>Điền biến môi trường trên Vercel:</strong> Vào project{' '}
                    <code className="font-semibold font-mono">tada-run-tracker</code> →{' '}
                    <strong>Settings → Environment Variables</strong>, thêm{' '}
                    <code className="font-semibold font-mono">STRAVA_CLIENT_ID</code> và{' '}
                    <code className="font-semibold font-mono">STRAVA_CLIENT_SECRET</code>, sau đó{' '}
                    <strong>Redeploy</strong>.
                  </li>
                  <li>
                    <strong>Gửi link cho thành viên bấm 1 lần:</strong> Thành viên bấm nút{' '}
                    <strong>Kết nối Strava</strong> (<code className="font-semibold font-mono">/api/strava/connect</code>)
                    để cấp quyền <code className="font-semibold font-mono">activity:read</code>.
                  </li>
                  <li>
                    <strong>Đồng bộ &amp; chốt tuần tự động:</strong> Mỗi khi bấm{' '}
                    <strong>Đồng bộ</strong>, server tự refresh token, kéo bài chạy mới theo múi
                    giờ <code className="font-semibold font-mono">Asia/Ho_Chi_Minh</code> và lưu
                    vào <strong>Vercel Blob (riêng tư)</strong>.
                  </li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
