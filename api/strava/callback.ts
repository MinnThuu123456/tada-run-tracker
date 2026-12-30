import { getBaseUrl, htmlResponse, readDb, writeDb, type StoredMember } from '../_lib/store.js';
import { exchangeAuthCode, isStravaConfigured, syncMemberActivities } from '../_lib/strava.js';

export async function GET(request: Request): Promise<Response> {
  const baseUrl = getBaseUrl(request);
  const url = new URL(request.url);
  const error = url.searchParams.get('error');
  const code = url.searchParams.get('code');

  if (error) {
    return htmlResponse(
      'Đã hủy kết nối Strava',
      'Bạn đã hủy kết nối Strava',
      '<p>Khi nào sẵn sàng đồng bộ km chạy bộ cùng nhóm <strong>TADA</strong>, bạn chỉ cần mở lại nút Kết nối Strava.</p>',
      '#64748b',
      baseUrl
    );
  }

  if (!isStravaConfigured()) {
    return htmlResponse(
      'Thiếu cấu hình Strava',
      'Chưa cấu hình Strava API',
      '<p>Admin vui lòng thêm <code>STRAVA_CLIENT_ID</code> và <code>STRAVA_CLIENT_SECRET</code> trong Vercel Environment Variables rồi redeploy.</p>',
      '#d97706',
      baseUrl,
      500
    );
  }

  if (!code) {
    return htmlResponse(
      'Thiếu mã xác thực',
      'Không nhận được mã code từ Strava',
      '<p>Vui lòng quay lại và bấm <strong>Kết nối Strava</strong> một lần nữa.</p>',
      '#d97706',
      baseUrl,
      400
    );
  }

  try {
    const tokenData = await exchangeAuthCode(code);
    const athlete = tokenData.athlete!;
    const athleteId = String(athlete.id);
    const fullName =
      [athlete.firstname || '', athlete.lastname || ''].join(' ').trim() ||
      athlete.username ||
      `Runner ${athleteId}`;

    const db = await readDb();
    let member = db.members.find((m) => m.stravaAthleteId === athleteId);
    if (!member) {
      // Also match if admin pre-added member by exact name (case-insensitive) and not linked yet
      member = db.members.find(
        (m) => !m.stravaAthleteId && m.name.trim().toLowerCase() === fullName.toLowerCase()
      );
    }

    if (member) {
      member.name = fullName;
      member.stravaAthleteId = athleteId;
      member.oauthConnected = true;
      member.accessToken = tokenData.access_token;
      member.refreshToken = tokenData.refresh_token;
      member.expiresAt = Number(tokenData.expires_at || 0);
    } else {
      const created: StoredMember = {
        id: `strava_${athleteId}`,
        name: fullName,
        stravaAthleteId: athleteId,
        oauthConnected: true,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt: Number(tokenData.expires_at || 0),
        activities: [],
      };
      db.members.push(created);
      member = created;
    }

    let syncedCount = 0;
    try {
      syncedCount = await syncMemberActivities(member);
    } catch {
      // Still persist connected tokens even if initial activity fetch fails
    }

    db.lastUpdated = new Date().toISOString();
    await writeDb(db);

    const safeName = fullName
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    return htmlResponse(
      'Kết nối thành công — TADA Run Club',
      '🎉 Kết nối Strava thành công!',
      `<p>Chào <strong>${safeName}</strong>! Hệ thống nhóm <strong>TADA</strong> đã đồng bộ <strong>${syncedCount} hoạt động</strong> gần đây của bạn. Từ giờ bạn không cần nhập tay nữa.</p>`,
      '#059669',
      baseUrl
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const safeMsg = msg.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return htmlResponse(
      'Lỗi kết nối Strava',
      '❌ Kết nối Strava thất bại',
      `<p>${safeMsg}</p>`,
      '#dc2626',
      baseUrl,
      500
    );
  }
}
