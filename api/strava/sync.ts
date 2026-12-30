import { getBaseUrl, jsonResponse, readDb, sanitizeDbForClient, writeDb } from '../_lib/store.js';
import { isStravaConfigured, syncAllMembers } from '../_lib/strava.js';

async function handleSync(request: Request): Promise<Response> {
  try {
    const db = await readDb();
    if (!isStravaConfigured()) {
      return jsonResponse({
        ...sanitizeDbForClient(db, getBaseUrl(request)),
        syncResult: {
          ok: true,
          syncedMembers: 0,
          activitiesFetched: 0,
          errors: [],
          message: 'Đã làm mới dữ liệu Cloud (chưa cấu hình STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET).',
        },
      });
    }

    const syncResult = await syncAllMembers(db);
    db.lastUpdated = new Date().toISOString();
    await writeDb(db);

    return jsonResponse({
      ...sanitizeDbForClient(db, getBaseUrl(request)),
      syncResult: {
        ok: syncResult.errors.length === 0,
        ...syncResult,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: msg }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  return handleSync(request);
}

export async function GET(request: Request): Promise<Response> {
  return handleSync(request);
}
