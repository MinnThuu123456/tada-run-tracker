import { get, put } from '@vercel/blob';

export const DB_PATHNAME = 'tada-run-club/state.json';
export const TIMEZONE = 'Asia/Ho_Chi_Minh';

export interface StoredActivity {
  id?: string;
  week: string;
  sport_type: string;
  distance: number; // meters
  manual: boolean;
  date?: string;
  note?: string;
  source?: 'strava' | 'manual';
}

export interface StoredMember {
  id: string;
  name: string;
  stravaAthleteId?: string;
  oauthConnected: boolean;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  lastSyncAt?: string;
  activities: StoredActivity[];
}

export interface StoredRules {
  lowThresholdKm: number;
  lowFineVnd: number;
  goalKm: number;
  midFineVnd: number;
}

export interface StoredDb {
  version: number;
  clubName: string;
  rules: StoredRules;
  excludeManual: boolean;
  members: StoredMember[];
  paidMap: Record<string, boolean>;
  lastUpdated: string;
}

export const DEFAULT_RULES: StoredRules = {
  lowThresholdKm: 5,
  lowFineVnd: 100_000,
  goalKm: 15,
  midFineVnd: 50_000,
};

export function getIsoWeekFromYmd(ymd: string): string {
  const parts = ymd.split('-').map(Number);
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1, 12, 0, 0));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function formatYmdVN(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function getRecentWeekIdsVN(count = 4): string[] {
  const nowStr = new Date().toLocaleString('en-US', { timeZone: TIMEZONE });
  const vnNow = new Date(nowStr);
  const day = vnNow.getDay() || 7;
  const monday = new Date(vnNow);
  monday.setDate(vnNow.getDate() - day + 1);
  monday.setHours(12, 0, 0, 0);

  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const start = new Date(monday);
    start.setDate(monday.getDate() - i * 7);
    const ymd = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    ids.push(getIsoWeekFromYmd(ymd));
  }
  return ids;
}

export function createSeedDb(): StoredDb {
  return {
    version: 1,
    clubName: 'TADA',
    rules: { ...DEFAULT_RULES },
    excludeManual: false, // Người dùng chọn: có tính bài chạy nhập tay
    lastUpdated: new Date().toISOString(),
    paidMap: {},
    members: [],
  };
}

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export async function readDb(): Promise<StoredDb> {
  if (!isBlobConfigured()) {
    return createSeedDb();
  }
  const result = await get(DB_PATHNAME, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) {
    const seed = createSeedDb();
    await writeDb(seed);
    return seed;
  }
  const text = await new Response(result.stream).text();
  const parsed = JSON.parse(text) as Partial<StoredDb>;
  return {
    version: 1,
    clubName: parsed.clubName || 'TADA',
    rules: {
      lowThresholdKm:
        typeof parsed.rules?.lowThresholdKm === 'number' && parsed.rules.lowThresholdKm > 0
          ? parsed.rules.lowThresholdKm
          : DEFAULT_RULES.lowThresholdKm,
      lowFineVnd:
        typeof parsed.rules?.lowFineVnd === 'number' && parsed.rules.lowFineVnd >= 0
          ? parsed.rules.lowFineVnd
          : DEFAULT_RULES.lowFineVnd,
      goalKm:
        typeof parsed.rules?.goalKm === 'number' && parsed.rules.goalKm > 0
          ? parsed.rules.goalKm
          : DEFAULT_RULES.goalKm,
      midFineVnd:
        typeof parsed.rules?.midFineVnd === 'number' && parsed.rules.midFineVnd >= 0
          ? parsed.rules.midFineVnd
          : DEFAULT_RULES.midFineVnd,
    },
    excludeManual: Boolean(parsed.excludeManual),
    members: Array.isArray(parsed.members) ? parsed.members : [],
    paidMap: parsed.paidMap && typeof parsed.paidMap === 'object' ? parsed.paidMap : {},
    lastUpdated: parsed.lastUpdated || new Date().toISOString(),
  };
}

export async function writeDb(db: StoredDb): Promise<void> {
  if (!isBlobConfigured()) return;
  const payload = JSON.stringify({ ...db, lastUpdated: new Date().toISOString() }, null, 2);
  await put(DB_PATHNAME, payload, {
    access: 'private',
    contentType: 'application/json; charset=utf-8',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

/**
 * Strip Strava OAuth tokens before ever returning data to the browser.
 */
export function sanitizeDbForClient(db: StoredDb, baseUrl: string) {
  const stravaConfigured = Boolean(
    process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET
  );
  return {
    clubName: db.clubName || 'TADA',
    timezone: TIMEZONE,
    rules: db.rules,
    excludeManual: db.excludeManual,
    paidMap: db.paidMap,
    lastUpdated: db.lastUpdated,
    storageMode: isBlobConfigured() ? 'cloud' : 'memory',
    stravaConfigured,
    stravaScope: (process.env.STRAVA_SCOPE || 'activity:read').trim(),
    oauthConnectUrl: `${baseUrl}/api/strava/connect`,
    callbackDomain: new URL(baseUrl).hostname,
    members: db.members.map((m) => ({
      id: m.id,
      name: m.name,
      oauthConnected: Boolean(m.oauthConnected),
      lastSyncAt: m.lastSyncAt,
      activities: (m.activities || []).map((a) => ({
        id: a.id,
        week: a.week,
        sport_type: a.sport_type,
        distance: Number(a.distance) || 0,
        manual: Boolean(a.manual),
        date: a.date,
        note: a.note,
      })),
    })),
  };
}

export function getBaseUrl(request: Request): string {
  const configured = (process.env.APP_BASE_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  const host =
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    new URL(request.url).host;
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  return `${proto}://${host}`;
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function htmlResponse(title: string, heading: string, bodyHtml: string, accentHex: string, backUrl: string, status = 200): Response {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(title)}</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:20px;color:#0f172a}
    .card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;max-width:460px;width:100%;padding:32px;text-align:center;box-shadow:0 12px 30px rgba(15,23,42,.08)}
    .badge{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:16px;background:#fff5f2;font-size:28px;margin-bottom:14px}
    h1{font-size:22px;margin:0 0 12px;color:${accentHex}}
    p{font-size:14px;line-height:1.65;color:#475569;margin:0 0 22px}
    .code{display:block;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;font-family:ui-monospace,monospace;font-size:12px;color:#0f172a;text-align:left;margin:12px 0;word-break:break-all}
    a.btn{display:inline-block;background:#fc4c02;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:12px}
    a.btn:hover{background:#e04200}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">🏃</div>
    <h1>${esc(heading)}</h1>
    <div>${bodyHtml}</div>
    <p style="margin:20px 0 0"><a class="btn" href="${esc(backUrl)}">Quay về bảng xếp hạng TADA</a></p>
  </div>
</body>
</html>`;

  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
