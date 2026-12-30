import {
  getBaseUrl,
  jsonResponse,
  readDb,
  sanitizeDbForClient,
  writeDb,
  type StoredMember,
  type StoredRules,
} from './_lib/store.js';

export async function GET(request: Request): Promise<Response> {
  try {
    const db = await readDb();
    return jsonResponse(sanitizeDbForClient(db, getBaseUrl(request)));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: msg }, 500);
  }
}

interface PutPayload {
  rules?: Partial<StoredRules>;
  excludeManual?: boolean;
  paidMap?: Record<string, boolean>;
  members?: Array<{
    id: string;
    name: string;
    oauthConnected?: boolean;
    activities?: StoredMember['activities'];
  }>;
}

export async function PUT(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as PutPayload;
    const db = await readDb();

    if (body.rules) {
      const lowKm = Number(body.rules.lowThresholdKm ?? db.rules.lowThresholdKm);
      const goalKm = Number(body.rules.goalKm ?? db.rules.goalKm);
      const lowFineVnd = Number(body.rules.lowFineVnd ?? db.rules.lowFineVnd);
      const midFineVnd = Number(body.rules.midFineVnd ?? db.rules.midFineVnd);
      if (lowKm > 0 && goalKm > lowKm && lowFineVnd >= 0 && midFineVnd >= 0) {
        db.rules = {
          lowThresholdKm: lowKm,
          goalKm,
          lowFineVnd: Math.round(lowFineVnd),
          midFineVnd: Math.round(midFineVnd),
        };
      }
    }

    if (typeof body.excludeManual === 'boolean') {
      db.excludeManual = body.excludeManual;
    }

    if (body.paidMap && typeof body.paidMap === 'object') {
      db.paidMap = body.paidMap;
    }

    if (Array.isArray(body.members)) {
      // Preserve server-only Strava tokens for existing members so frontend never clears them
      const existingById = new Map(db.members.map((m) => [m.id, m]));
      db.members = body.members.map((incoming) => {
        const existing = existingById.get(incoming.id);
        return {
          id: String(incoming.id),
          name: String(incoming.name || 'Runner').trim(),
          stravaAthleteId: existing?.stravaAthleteId,
          oauthConnected: Boolean(incoming.oauthConnected),
          accessToken: existing?.accessToken,
          refreshToken: existing?.refreshToken,
          expiresAt: existing?.expiresAt,
          lastSyncAt: existing?.lastSyncAt,
          activities: Array.isArray(incoming.activities)
            ? incoming.activities.map((a) => ({
                id: a.id,
                week: String(a.week),
                sport_type: String(a.sport_type || 'Run'),
                distance: Math.max(0, Math.round(Number(a.distance) || 0)),
                manual: Boolean(a.manual),
                date: a.date,
                note: a.note,
                source: a.source,
              }))
            : [],
        };
      });
    }

    db.lastUpdated = new Date().toISOString();
    await writeDb(db);
    return jsonResponse(sanitizeDbForClient(db, getBaseUrl(request)));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: msg }, 500);
  }
}
