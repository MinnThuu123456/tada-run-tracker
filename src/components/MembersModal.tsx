import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Member, ToastType } from '../types';

interface MembersModalProps {
  open: boolean;
  members: Member[];
  onClose: () => void;
  onAddMember: (name: string) => void;
  onToggleOauth: (id: string) => void;
  onRemoveMember: (id: string) => void;
  onToast: (message: string, type?: ToastType) => void;
}

export function MembersModal({
  open,
  members,
  onClose,
  onAddMember,
  onToggleOauth,
  onRemoveMember,
  onToast,
}: MembersModalProps) {
  const [newName, setNewName] = useState('');

  if (!open) return null;

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      onToast('Vui lòng nhập tên thành viên.', 'warning');
      return;
    }
    onAddMember(trimmed);
    setNewName('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="membersModalTitle"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 animate-modal-in">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 id="membersModalTitle" className="text-base font-bold text-slate-900">
            Quản lý thành viên nhóm ({members.length})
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

        <div className="p-6 space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd();
              }}
              placeholder="Nhập tên thành viên mới..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-strava-500/30 focus:border-strava-500"
            />
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-strava-500 hover:bg-strava-600 text-white text-sm font-semibold shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Thêm</span>
            </button>
          </div>

          <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {members.length === 0 ? (
              <li className="p-4 text-center text-xs text-slate-500">Chưa có thành viên nào.</li>
            ) : (
              members.map((m) => (
                <li
                  key={m.id}
                  className="px-4 py-3 flex items-center justify-between gap-2 text-sm bg-white hover:bg-slate-50 transition"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{m.name}</p>
                    <p className="text-xs text-slate-500">
                      {m.activities.length} buổi ghi nhận &bull;{' '}
                      {m.oauthConnected ? 'Đã kết nối OAuth' : 'Chưa kết nối OAuth'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleOauth(m.id)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer whitespace-nowrap"
                      title="Đổi trạng thái OAuth"
                    >
                      {m.oauthConnected ? 'Ngắt OAuth' : 'Bật OAuth'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveMember(m.id)}
                      className="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      title="Xóa thành viên"
                      aria-label={`Xóa ${m.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
