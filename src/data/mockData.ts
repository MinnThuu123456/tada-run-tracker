import type { AppState, Member, PenaltyRules, WeekOption } from '../types';
import { DEFAULT_PENALTY_RULES, getPaidKey } from '../utils/penalty';
import { getIsoWeeksVN } from '../utils/weeks';

export const STORAGE_KEY = 'strava_run_tracker_penalty_v1';

export function buildDefaultWeeks(): WeekOption[] {
  return getIsoWeeksVN(6);
}

export function createDefaultMockMembers(weeks: WeekOption[]): Member[] {
  const W0 = weeks[0]?.id ?? '2026-W52';
  const W1 = weeks[1]?.id ?? '2026-W51';
  const W2 = weeks[2]?.id ?? '2026-W50';
  const W3 = weeks[3]?.id ?? '2026-W49';

  return [
    {
      id: 'm1',
      name: 'Nguyễn Minh Anh',
      oauthConnected: true,
      activities: [
        { id: 'a1', week: W0, sport_type: 'Run', distance: 10200, manual: false, note: 'Sáng Hồ Tây' },
        { id: 'a2', week: W0, sport_type: 'TrailRun', distance: 15800, manual: false, note: 'Trail Ba Vì' },
        { id: 'a3', week: W0, sport_type: 'Run', distance: 5500, manual: false, note: 'Thả lỏng tối' },
        { id: 'a4', week: W1, sport_type: 'Run', distance: 21500, manual: false },
        { id: 'a5', week: W2, sport_type: 'Run', distance: 18400, manual: false },
        { id: 'a6', week: W3, sport_type: 'Run', distance: 22100, manual: false },
      ],
    },
    {
      id: 'm2',
      name: 'Trần Quốc Bảo',
      oauthConnected: true,
      activities: [
        { id: 'a7', week: W0, sport_type: 'Run', distance: 12000, manual: false, note: 'Tempo pace 5:15' },
        { id: 'a8', week: W0, sport_type: 'Run', distance: 9500, manual: false, note: 'Chạy công viên' },
        { id: 'a9', week: W0, sport_type: 'Ride', distance: 35000, manual: false, note: 'Đạp xe cuối tuần' },
        { id: 'a10', week: W1, sport_type: 'Run', distance: 24500, manual: false },
        { id: 'a11', week: W2, sport_type: 'Run', distance: 13200, manual: false },
      ],
    },
    {
      id: 'm3',
      name: 'Vũ Gia Huy',
      oauthConnected: true,
      activities: [
        { id: 'a12', week: W0, sport_type: 'Run', distance: 8200, manual: false, note: 'Sáng thứ 2' },
        { id: 'a13', week: W0, sport_type: 'Run', distance: 7800, manual: false, note: 'Tối thứ 4' },
        { id: 'a14', week: W1, sport_type: 'Run', distance: 19500, manual: false },
        { id: 'a15', week: W2, sport_type: 'TrailRun', distance: 16800, manual: false },
      ],
    },
    {
      id: 'm4',
      name: 'Lê Thu Hà',
      oauthConnected: true,
      activities: [
        { id: 'a16', week: W0, sport_type: 'Run', distance: 6500, manual: false, note: 'Easy run' },
        { id: 'a17', week: W0, sport_type: 'Run', distance: 4000, manual: false, note: 'Chạy nhẹ buổi tối' },
        { id: 'a18', week: W0, sport_type: 'Run', distance: 5000, manual: true, note: 'Máy chạy bộ (nhập tay)' },
        { id: 'a19', week: W1, sport_type: 'Run', distance: 12200, manual: false },
      ],
    },
    {
      id: 'm5',
      name: 'Phạm Hoàng Nam',
      oauthConnected: true,
      activities: [
        { id: 'a20', week: W0, sport_type: 'Run', distance: 7200, manual: false, note: 'Chạy quanh khu đô thị' },
        { id: 'a21', week: W0, sport_type: 'Run', distance: 5300, manual: false, note: 'Sáng thứ 5' },
        { id: 'a22', week: W1, sport_type: 'TrailRun', distance: 14000, manual: false },
      ],
    },
    {
      id: 'm6',
      name: 'Ngô Lan Phương',
      oauthConnected: true,
      activities: [
        { id: 'a23', week: W0, sport_type: 'Run', distance: 8500, manual: false, note: 'Chạy bờ sông' },
        { id: 'a24', week: W1, sport_type: 'Run', distance: 4200, manual: false },
      ],
    },
    {
      id: 'm7',
      name: 'Đỗ Thanh Tú',
      oauthConnected: false,
      activities: [
        { id: 'a25', week: W0, sport_type: 'Run', distance: 3200, manual: true, note: 'Đi/chạy nhẹ nhập tay' },
        { id: 'a26', week: W1, sport_type: 'Run', distance: 8000, manual: false },
      ],
    },
    {
      id: 'm8',
      name: 'Hoàng Đức Thịnh',
      oauthConnected: true,
      activities: [
        { id: 'a27', week: W1, sport_type: 'Run', distance: 3800, manual: false },
      ],
    },
  ];
}

export function createDefaultPaidMap(weeks: WeekOption[]): Record<string, boolean> {
  const W0 = weeks[0]?.id ?? '2026-W52';
  const W1 = weeks[1]?.id ?? '2026-W51';
  return {
    [getPaidKey(W0, 'm5')]: true,
    [getPaidKey(W1, 'm4')]: true,
    [getPaidKey(W1, 'm6')]: true,
  };
}

function sanitizeRules(input: Partial<PenaltyRules> | undefined): PenaltyRules {
  const lowThresholdKm =
    typeof input?.lowThresholdKm === 'number' && input.lowThresholdKm > 0
      ? input.lowThresholdKm
      : DEFAULT_PENALTY_RULES.lowThresholdKm;
  const goalKm =
    typeof input?.goalKm === 'number' && input.goalKm > lowThresholdKm
      ? input.goalKm
      : Math.max(DEFAULT_PENALTY_RULES.goalKm, lowThresholdKm + 1);
  const lowFineVnd =
    typeof input?.lowFineVnd === 'number' && input.lowFineVnd >= 0
      ? input.lowFineVnd
      : DEFAULT_PENALTY_RULES.lowFineVnd;
  const midFineVnd =
    typeof input?.midFineVnd === 'number' && input.midFineVnd >= 0
      ? input.midFineVnd
      : DEFAULT_PENALTY_RULES.midFineVnd;

  return { lowThresholdKm, lowFineVnd, goalKm, midFineVnd };
}

export function loadInitialState(_weeks: WeekOption[]): AppState {
  const fallback: AppState = {
    rules: { ...DEFAULT_PENALTY_RULES },
    excludeManual: false,
    backendUrl: '',
    oauthInviteUrl: '',
    dataSource: 'mock',
    lastUpdated: null,
    members: [],
    paidMap: {},
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...fallback,
      ...parsed,
      rules: sanitizeRules(parsed.rules),
      excludeManual: Boolean(parsed.excludeManual),
      backendUrl: typeof parsed.backendUrl === 'string' ? parsed.backendUrl : '',
      oauthInviteUrl: typeof parsed.oauthInviteUrl === 'string' ? parsed.oauthInviteUrl : '',
      dataSource:
        parsed.dataSource === 'cloud' ||
        parsed.dataSource === 'api' ||
        parsed.dataSource === 'json' ||
        parsed.dataSource === 'mock'
          ? parsed.dataSource
          : 'mock',
      lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : null,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      paidMap:
        parsed.paidMap && typeof parsed.paidMap === 'object' ? parsed.paidMap : {},
    };
  } catch {
    return fallback;
  }
}

export function persistState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
