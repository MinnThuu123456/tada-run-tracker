import { getBaseUrl, htmlResponse } from '../_lib/store.js';
import { getStravaConfig, isStravaConfigured } from '../_lib/strava.js';

export async function GET(request: Request): Promise<Response> {
  const baseUrl = getBaseUrl(request);
  const callbackDomain = new URL(baseUrl).hostname;

  if (!isStravaConfigured()) {
    return htmlResponse(
      'Chưa cấu hình Strava API — TADA Run Club',
      'Chưa cấu hình Strava API',
      `<p>Admin vui lòng thực hiện 2 bước (mất ~1 phút) để bật tự động kết nối Strava cho nhóm <strong>TADA</strong>:</p>
       <div class="code">1. Tạo app tại: https://www.strava.com/settings/api<br/>2. Authorization Callback Domain: <strong>${callbackDomain}</strong><br/>3. Vào Vercel → Settings → Environment Variables, thêm:<br/>   • STRAVA_CLIENT_ID<br/>   • STRAVA_CLIENT_SECRET<br/>4. Redeploy dự án.</div>`,
      '#d97706',
      baseUrl,
      200
    );
  }

  const cfg = getStravaConfig();
  const redirectUri = `${baseUrl}/api/strava/callback`;
  const authUrl = new URL('https://www.strava.com/oauth/authorize');
  authUrl.searchParams.set('client_id', cfg.clientId);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('approval_prompt', 'auto');
  authUrl.searchParams.set('scope', cfg.scope);

  return Response.redirect(authUrl.toString(), 302);
}
