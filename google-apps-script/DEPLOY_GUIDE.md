# Hướng dẫn kết nối Strava + Google Sheets (Apps Script)

File code sẵn dùng nằm ngay trong thư mục này:
- [Code.gs](./Code.gs) — xử lý OAuth 2.0, tự refresh token, đồng bộ hoạt động Strava hàng giờ theo múi giờ `Asia/Ho_Chi_Minh`, và xuất JSON cho RunClub Tracker.
- [appsscript.json](./appsscript.json) — cấu hình múi giờ & quyền Web App.

## 5 bước triển khai nhanh (khoảng 5 phút)

### 1. Tạo Strava API App
1. Mở `https://www.strava.com/settings/api`
2. Điền:
   - **Application Name:** `RunClub Tracker`
   - **Category:** `Social`
   - **Website:** `https://example.com` (hoặc URL Vercel sau khi deploy)
   - **Authorization Callback Domain:** `script.google.com`
3. Lưu lại **`Client ID`** và **`Client Secret`**.

### 2. Dán code vào Google Sheets
1. Tạo 1 Google Sheet mới (vd: `RunClub Strava Data`).
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Xóa code mặc định, dán toàn bộ nội dung file `Code.gs` vào rồi **Lưu (Ctrl+S)**.

### 3. Deploy Web App để lấy `WEB_APP_URL`
1. Bấm **Deploy → New deployment → Web app**.
2. Chọn:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
3. Bấm **Deploy** → cấp quyền Google → copy URL kết thúc bằng `/exec`.

### 4. Điền `Script Properties` & chạy `setupProject`
1. Trong Apps Script → **Project Settings (⚙️) → Script properties → Add script property**:
   - `STRAVA_CLIENT_ID` = Client ID từ bước 1
   - `STRAVA_CLIENT_SECRET` = Client Secret từ bước 1
   - `WEB_APP_URL` = URL `/exec` từ bước 3
   - *(Tùy chọn)* `STRAVA_SCOPE` = `activity:read` (hoặc `activity:read_all` nếu muốn tính cả bài chạy riêng tư)
2. Quay lại Editor, chọn hàm **`setupProject`** → bấm **Run** (tự tạo 3 tab `Members`, `Activities`, `Logs` và lịch đồng bộ tự động mỗi giờ).

### 5. Gắn vào app RunClub Tracker & gửi link cho nhóm
Mở app RunClub Tracker → **Cấu hình → 1. URL Backend / Apps Script**:
- **URL Endpoint:** `<WEB_APP_URL>` (vd `https://script.google.com/macros/s/.../exec`)
- **Link mời thành viên "Kết nối Strava (OAuth)":** `<WEB_APP_URL>?action=connect`
- Bấm **Lưu & Đồng bộ ngay**!

Từ giờ:
- Mỗi thành viên chỉ cần bấm link `<WEB_APP_URL>?action=connect` **1 lần**.
- Hệ thống tự kéo bài chạy mới mỗi giờ (hoặc gọi `<WEB_APP_URL>?action=sync` để kéo ngay).
- Trên app, bấm **Đồng bộ** để cập nhật bảng xếp hạng, tiền phạt (`<5km`: 100k, `5–<15km`: 50k) và chúc mừng (`≥15km`).
