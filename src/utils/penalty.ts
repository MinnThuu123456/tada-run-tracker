import type { PenaltyEvaluation, PenaltyRules, RunnerRow } from '../types';

export const DEFAULT_PENALTY_RULES: PenaltyRules = {
  lowThresholdKm: 5,
  lowFineVnd: 100_000,
  goalKm: 15,
  midFineVnd: 50_000,
};

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

export function formatShortVnd(amount: number): string {
  if (amount <= 0) return '0đ';
  if (amount >= 1000 && amount % 1000 === 0) {
    return `${amount / 1000}k`;
  }
  return formatVnd(amount);
}

export function evaluatePenalty(totalKm: number, rules: PenaltyRules): PenaltyEvaluation {
  const km = Number(totalKm) || 0;
  const kmToGoal = Math.max(0, Number((rules.goalKm - km).toFixed(2)));
  const kmToMidTier = Math.max(0, Number((rules.lowThresholdKm - km).toFixed(2)));

  if (km >= rules.goalKm) {
    return {
      tier: 'congrats',
      fineVnd: 0,
      label: 'Chúc mừng hoàn thành!',
      badgeText: 'Chúc mừng!',
      kmToGoal: 0,
      kmToMidTier: 0,
    };
  }

  if (km >= rules.lowThresholdKm) {
    return {
      tier: 'fine_mid',
      fineVnd: rules.midFineVnd,
      label: `Nộp phạt ${formatVnd(rules.midFineVnd)}`,
      badgeText: `Phạt ${formatShortVnd(rules.midFineVnd)}`,
      kmToGoal,
      kmToMidTier: 0,
    };
  }

  return {
    tier: 'fine_high',
    fineVnd: rules.lowFineVnd,
    label: `Nộp phạt ${formatVnd(rules.lowFineVnd)}`,
    badgeText: `Phạt ${formatShortVnd(rules.lowFineVnd)}`,
    kmToGoal,
    kmToMidTier,
  };
}

export function getPaidKey(weekId: string, memberId: string): string {
  return `${weekId}__${memberId}`;
}

export function buildCongratulationMessage(
  name: string,
  totalKm: number,
  weekLabel: string,
  goalKm: number
): string {
  const extra = Number((totalKm - goalKm).toFixed(2));
  const extraText = extra > 0 ? ` (vượt mục tiêu +${extra} km)` : ' (đạt chuẩn mục tiêu)';
  return `🎉 CHÚC MỪNG ${name.toUpperCase()}!\nBạn đã hoàn thành xuất sắc ${totalKm.toFixed(2)} km${extraText} cùng TADA Run Club trong ${weekLabel}.\nMiễn phạt 100% — giữ vững phong độ nhé! 🏃‍♂️🔥`;
}

export function buildWeeklyReportText(
  rows: RunnerRow[],
  weekLabel: string,
  rules: PenaltyRules
): string {
  const congrats = rows.filter((r) => r.penalty.tier === 'congrats');
  const midFine = rows.filter((r) => r.penalty.tier === 'fine_mid');
  const highFine = rows.filter((r) => r.penalty.tier === 'fine_high');

  const totalKm = rows.reduce((s, r) => s + r.totalKm, 0);
  const totalFine = rows.reduce((s, r) => s + r.penalty.fineVnd, 0);
  const collectedFine = rows.reduce((s, r) => s + (r.isPaid ? r.penalty.fineVnd : 0), 0);
  const unpaidFine = Math.max(0, totalFine - collectedFine);

  const lines: string[] = [
    `🏃‍♂️ TỔNG KẾT CHẠY BỘ TADA — ${weekLabel.toUpperCase()}`,
    `Tổng km cả nhóm: ${totalKm.toFixed(2)} km (${rows.length} thành viên)`,
    `Luật: <${rules.lowThresholdKm}km phạt ${formatShortVnd(rules.lowFineVnd)} | ${rules.lowThresholdKm}–<${rules.goalKm}km phạt ${formatShortVnd(rules.midFineVnd)} | ≥${rules.goalKm}km Chúc mừng!`,
    '',
    `🎉 CHÚC MỪNG ĐẠT MỤC TIÊU (≥ ${rules.goalKm} km) — ${congrats.length} người:`,
  ];

  if (congrats.length === 0) {
    lines.push('  • Chưa có thành viên nào đạt mốc.');
  } else {
    congrats.forEach((r, i) => {
      lines.push(`  ${i + 1}. ${r.name}: ${r.totalKm.toFixed(2)} km (${r.runCount} buổi) — Miễn phạt`);
    });
  }

  lines.push('');
  lines.push(
    `⚠️ NỘP PHẠT ${formatVnd(rules.midFineVnd)} (${rules.lowThresholdKm}–<${rules.goalKm} km) — ${midFine.length} người:`
  );
  if (midFine.length === 0) {
    lines.push('  • Không có.');
  } else {
    midFine.forEach((r) => {
      const status = r.isPaid ? '[Đã nộp]' : '[Chưa nộp]';
      lines.push(`  • ${r.name}: ${r.totalKm.toFixed(2)} km (thiếu ${r.penalty.kmToGoal.toFixed(2)} km) ${status}`);
    });
  }

  lines.push('');
  lines.push(
    `🚨 NỘP PHẠT ${formatVnd(rules.lowFineVnd)} (< ${rules.lowThresholdKm} km) — ${highFine.length} người:`
  );
  if (highFine.length === 0) {
    lines.push('  • Không có.');
  } else {
    highFine.forEach((r) => {
      const status = r.isPaid ? '[Đã nộp]' : '[Chưa nộp]';
      lines.push(`  • ${r.name}: ${r.totalKm.toFixed(2)} km (thiếu ${r.penalty.kmToGoal.toFixed(2)} km tới mốc 15km) ${status}`);
    });
  }

  lines.push('');
  lines.push(`💰 TỔNG QUỸ PHẠT TUẦN: ${formatVnd(totalFine)}`);
  lines.push(`   • Đã thu: ${formatVnd(collectedFine)}`);
  lines.push(`   • Còn thiếu: ${formatVnd(unpaidFine)}`);

  return lines.join('\n');
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportWeeklyCsv(rows: RunnerRow[], weekId: string, weekLabel: string): void {
  const headers = [
    'Hạng',
    'Thành viên',
    'Tuần',
    'Tổng km',
    'Số buổi hợp lệ',
    'Đánh giá',
    'Mức phạt (VNĐ)',
    'Trạng thái nộp phạt',
    'Còn thiếu tới mục tiêu (km)',
    'Trạng thái OAuth',
  ];

  const dataLines = rows.map((r) => {
    const payStatus =
      r.penalty.fineVnd === 0 ? 'Miễn phạt' : r.isPaid ? 'Đã nộp' : 'Chưa nộp';
    return [
      r.rank,
      r.name,
      weekLabel,
      r.totalKm.toFixed(2),
      r.runCount,
      r.penalty.label,
      r.penalty.fineVnd,
      payStatus,
      r.penalty.kmToGoal.toFixed(2),
      r.oauthConnected ? 'Đã kết nối' : 'Chưa kết nối',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  // Prepend UTF-8 BOM so Microsoft Excel displays Vietnamese diacritics properly
  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `run-tracker-${weekId}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
