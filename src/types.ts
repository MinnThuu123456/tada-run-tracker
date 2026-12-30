export type DataSource = 'mock' | 'cloud' | 'api' | 'json';

export type SyncTab = 'api' | 'json' | 'guide';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export type PenaltyTier = 'congrats' | 'fine_mid' | 'fine_high';

export type TierFilter = 'all' | 'congrats' | 'fine_mid' | 'fine_high' | 'unpaid';

export interface Activity {
  id?: string;
  week: string;
  sport_type: string;
  distance: number; // meters
  manual: boolean;
  date?: string; // ISO date YYYY-MM-DD
  note?: string;
}

export interface Member {
  id: string;
  name: string;
  oauthConnected: boolean;
  activities: Activity[];
}

export interface WeekOption {
  id: string;
  label: string;
}

export interface PenaltyRules {
  lowThresholdKm: number; // < lowThresholdKm => lowFineVnd (default 5 km)
  lowFineVnd: number; // default 100000
  goalKm: number; // >= goalKm => congrats / 0đ (default 15 km)
  midFineVnd: number; // lowThresholdKm <= km < goalKm => midFineVnd (default 50000)
}

/** Map key format: `${weekId}__${memberId}` -> true if paid */
export type PaidStatusMap = Record<string, boolean>;

export interface AppState {
  rules: PenaltyRules;
  excludeManual: boolean;
  backendUrl: string;
  oauthInviteUrl: string;
  dataSource: DataSource;
  lastUpdated: string | null;
  members: Member[];
  paidMap: PaidStatusMap;
}

export interface PenaltyEvaluation {
  tier: PenaltyTier;
  fineVnd: number;
  label: string;
  badgeText: string;
  kmToGoal: number;
  kmToMidTier: number;
}

export interface RunnerRow {
  id: string;
  name: string;
  oauthConnected: boolean;
  totalKm: number;
  runCount: number;
  progressPct: number;
  achieved: boolean;
  penalty: PenaltyEvaluation;
  isPaid: boolean;
  rank: number;
  weekActivities: Activity[];
}

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}
