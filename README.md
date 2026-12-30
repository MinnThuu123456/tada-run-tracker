# TADA Run Club — Theo Dõi KM Chạy Bộ & Quỹ Phạt Tuần

Ứng dụng web theo dõi số km chạy bộ hàng tuần cho các thành viên **TADA Run Club**, tự động tính mức phạt, chúc mừng khi đạt mục tiêu và hỗ trợ đồng bộ trực tiếp từ **Strava**.

- **Bản đang chạy (Production):** https://tada-run-tracker.vercel.app
- **Lưu trữ dữ liệu:** Vercel Blob (riêng tư, region `sin1`) — dự phòng `localStorage` khi chạy offline trên máy cá nhân.

## Quy định phạt & thưởng mặc định

| Tổng km/tuần (`Asia/Ho_Chi_Minh`) | Kết quả |
| --- | --- |
| Dưới **5 km** (`< 5 km`) | Nộp phạt **100.000đ** |
| Từ **5 km** đến dưới **15 km** (`5 – <15 km`) | Nộp phạt **50.000đ** |
| Đủ **15 km trở lên** (`≥ 15 km`) | **Miễn phạt & Được chúc mừng** (popup + pháo giấy) |

*(Mốc km và số tiền phạt đều chỉnh được trực tiếp trong nút **Tùy chỉnh luật**.)*

## Tính năng chính

- **Ghi nhận buổi chạy trực tiếp (`+ Ghi nhận km`)**: chọn thành viên, tuần, số km, loại hoạt động (`Run`, `TrailRun`, `Walk`, `Ride`), ngày chạy, ghi chú và cờ `manual` (mặc định **có tính** bài chạy nhập tay, có checkbox bật/tắt lọc).
- **Theo dõi nộp phạt**: đánh dấu **Chưa nộp / Đã nộp phạt** theo từng tuần; tự tổng hợp **Quỹ phạt tuần**, **Đã thu**, **Còn thiếu**.
- **Bộ lọc & tìm kiếm**: theo tuần (`Asia/Ho_Chi_Minh`), tên thành viên, và từng nhóm trạng thái (`Tất cả`, `Chúc mừng`, `Phạt 50k`, `Phạt 100k`, `Chưa nộp phạt`).
- **Xuất báo cáo**: **Sao chép báo cáo** (định dạng sẵn dán vào Zalo/Messenger) và **Xuất CSV** (UTF-8 BOM mở tiếng Việt chuẩn trong Excel).
- **Kết nối Strava OAuth 2.0**: mỗi thành viên chỉ cần bấm **Kết nối Strava** (`/api/strava/connect`) một lần để hệ thống tự kéo bài chạy mới mỗi khi bấm **Đồng bộ**.

## Cấu trúc thư mục

```text
├── api/
│   ├── state.ts              # GET / PUT trạng thái chung trên Vercel Blob
│   ├── _lib/
│   │   ├── store.ts          # Đọc/ghi Vercel Blob riêng tư & ẩn token khỏi trình duyệt
│   │   └── strava.ts         # Đổi/refresh token & kéo danh sách bài chạy Strava
│   └── strava/
│       ├── connect.ts        # Chuyển hướng thành viên tới trang cấp quyền Strava
│       ├── callback.ts       # Nhận mã code, lưu token & đồng bộ lần đầu
│       └── sync.ts           # POST / GET kéo bài chạy mới cho toàn bộ thành viên
├── src/
│   ├── App.tsx
│   ├── types.ts
│   ├── components/           # Header, KPI cards, PenaltyRuleStrip, LeaderboardTable, Modals...
│   ├── data/mockData.ts      # Khởi tạo trạng thái rỗng & hàm lưu localStorage
│   └── utils/                # Tính phạt, báo cáo, CSV, tuần ISO (Asia/Ho_Chi_Minh)
├── google-apps-script/       # Phương án dự phòng dùng Google Sheets + Apps Script
├── vercel.json               # Cấu hình region sin1 & header no-store cho /api/*
└── .env.example              # Mẫu biến môi trường (không chứa khóa thật)
```

## Chạy trên máy để code thêm

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

Kiểm tra lỗi kiểu & build trước khi commit:

```bash
npm run lint
npm run build
```

> **Lưu ý khi chạy `npm run dev` (Vite thuần):** các route `/api/*` của Vercel không chạy trực tiếp nên app tự chuyển sang lưu bằng `localStorage`. Muốn test cả `/api/*` trên máy, cài Vercel CLI rồi chạy `vercel dev` (kèm file `.env.local` sao chép từ `.env.example`).

## Biến môi trường trên Vercel

Xem file [`.env.example`](./.env.example). Trên Vercel (**Settings → Environment Variables**), cần khai báo:

1. `BLOB_READ_WRITE_TOKEN` *(tự tạo khi gắn Vercel Blob Store)*
2. `STRAVA_CLIENT_ID` *(lấy tại https://www.strava.com/settings/api)*
3. `STRAVA_CLIENT_SECRET` *(giữ bí mật, tuyệt đối không commit lên GitHub)*

**Authorization Callback Domain** trên Strava: `tada-run-tracker.vercel.app` (hoặc tên miền Vercel của bạn).
