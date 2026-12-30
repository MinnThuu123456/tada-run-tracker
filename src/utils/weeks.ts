import type { WeekOption } from '../types';

/**
 * Compute current ISO week in Asia/Ho_Chi_Minh timezone and the preceding weeks.
 */
export function getIsoWeeksVN(count = 6): WeekOption[] {
  const nowStr = new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' });
  const vnNow = new Date(nowStr);
  const day = vnNow.getDay() || 7; // 1 (Mon) .. 7 (Sun)
  const monday = new Date(vnNow);
  monday.setDate(vnNow.getDate() - day + 1);
  monday.setHours(0, 0, 0, 0);

  const weeks: WeekOption[] = [];
  for (let i = 0; i < count; i++) {
    const start = new Date(monday);
    start.setDate(monday.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const target = new Date(start.valueOf());
    target.setDate(target.getDate() + 3);
    const firstThursday = new Date(target.getFullYear(), 0, 4);
    const weekNo =
      1 +
      Math.round(
        ((target.getTime() - firstThursday.getTime()) / 86400000 -
          3 +
          ((firstThursday.getDay() + 6) % 7)) /
          7
      );
    const weekId = `${target.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;

    const fmt = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const prefix = i === 0 ? 'Tuần hiện tại' : i === 1 ? 'Tuần trước' : `${i} tuần trước`;
    weeks.push({
      id: weekId,
      label: `${prefix} (${fmt(start)} - ${fmt(end)}/${end.getFullYear()})`,
    });
  }
  return weeks;
}

export function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function formatLastUpdated(isoString: string | null): string {
  if (!isoString) return 'Chưa đồng bộ';
  try {
    return new Date(isoString).toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
    });
  } catch {
    return 'Chưa đồng bộ';
  }
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getTodayIsoVN(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}
