import {
  formatYmdVN,
  getIsoWeekFromYmd,
  type StoredActivity,
  type StoredDb,
  type StoredMember,
} from './store.js';

export function getStravaConfig() {
  return {
    clientId: (process.env.STRAVA_CLIENT_ID || '').trim(),
    clientSecret: (process.env.STRAVA_CLIENT_SECRET || '').trim(),
    scope: (process.env.STRAVA_SCOPE || 'activity:read').trim(),
    lookbackWeeks: Math.max(1, Number(process.env.STRAVA_LOOKBACK_WEEKS || 6)),
  };
}

export function isStravaConfigured(): boolean {
  const cfg = getStravaConfig();
  return Boolean(cfg.clientId && cfg.clientSecret);
}

interface StravaTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  athlete?: {
    id: number;
    firstname?: string;
    lastname?: string;
    username?: string;
  };
  message?: string;
}

interface StravaActivityItem {
  id: number;
  name?: string;
  distance?: number;
  sport_type?: string;
  type?: string;
  manual?: boolean;
  start_date?: string;
}

export async function exchangeAuthCode(code: string): Promise<StravaTokenResponse> {
  const cfg = getStravaConfig();
  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    code,
    grant_type: 'authorization_code',
  });

  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = (await res.json()) as StravaTokenResponse;
  if (!res.ok || !data.access_token || !data.athlete) {
    throw new Error(
      `Không đổi được token với Strava (HTTP ${res.status}): ${data.message || 'Kiểm tra Client ID/Secret & Callback Domain.'}`
    );
  }
  return data;
}

async function refreshMemberToken(member: StoredMember): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  if (member.accessToken && member.expiresAt && member.expiresAt > nowSec + 300) {
    return member.accessToken;
  }
  if (!member.refreshToken) {
    throw new Error('Thiếu refresh_token — thành viên cần bấm Kết nối Strava lại.');
  }

  const cfg = getStravaConfig();
  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    grant_type: 'refresh_token',
    refresh_token: member.refreshToken,
  });

  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = (await res.json()) as StravaTokenResponse;
  if (!res.ok || !data.access_token) {
    throw new Error(`Refresh token thất bại (HTTP ${res.status}). Cần kết nối lại Strava.`);
  }

  member.accessToken = data.access_token;
  member.refreshToken = data.refresh_token || member.refreshToken;
  member.expiresAt = Number(data.expires_at || nowSec + 21600);
  return member.accessToken;
}

export async function syncMemberActivities(member: StoredMember): Promise<number> {
  const cfg = getStravaConfig();
  const accessToken = await refreshMemberToken(member);
  const afterSec = Math.floor(Date.now() / 1000) - cfg.lookbackWeeks * 7 * 86400;

  const fetched: StravaActivityItem[] = [];
  for (let page = 1; page <= 5; page++) {
    const url = `https://www.strava.com/api/v3/athlete/activities?after=${afterSec}&per_page=100&page=${page}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Strava API HTTP ${res.status}: ${errText.slice(0, 180)}`);
    }
    const batch = (await res.json()) as StravaActivityItem[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    fetched.push(...batch);
    if (batch.length < 100) break;
  }

  // Merge Strava activities without overwriting manually entered activities
  const mapById = new Map<string, StoredActivity>();
  for (const act of member.activities || []) {
    if (act.id) {
      mapById.set(act.id, act);
    }
  }

  const unkeyed = (member.activities || []).filter((a) => !a.id);

  for (const raw of fetched) {
    const actId = `strava_${raw.id}`;
    const startDate = raw.start_date ? new Date(raw.start_date) : new Date();
    const ymdVN = formatYmdVN(startDate);
    const week = getIsoWeekFromYmd(ymdVN);
    mapById.set(actId, {
      id: actId,
      week,
      sport_type: String(raw.sport_type || raw.type || 'Run'),
      distance: Math.round(Number(raw.distance || 0)),
      manual: Boolean(raw.manual),
      date: ymdVN,
      note: raw.name ? String(raw.name).slice(0, 140) : undefined,
      source: 'strava',
    });
  }

  member.activities = [...unkeyed, ...Array.from(mapById.values())];
  member.lastSyncAt = new Date().toISOString();
  return fetched.length;
}

export async function syncAllMembers(db: StoredDb): Promise<{
  syncedMembers: number;
  activitiesFetched: number;
  errors: string[];
}> {
  let syncedMembers = 0;
  let activitiesFetched = 0;
  const errors: string[] = [];

  for (const member of db.members) {
    if (!member.oauthConnected || !member.refreshToken) continue;
    try {
      const count = await syncMemberActivities(member);
      syncedMembers += 1;
      activitiesFetched += count;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${member.name}: ${msg}`);
    }
  }

  return { syncedMembers, activitiesFetched, errors };
}
