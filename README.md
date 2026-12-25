# MathBoost 4

Trang học giải toán có lời văn lớp 4: kho 100 bài theo 3 dạng, đáp số điền khuyết, giao phiếu, chấm bài, báo cáo kết quả học tập và Trợ lý AI gợi ý.

React + Vite, Express, SQLite (một file, không cần Firebase hay tài khoản Google).

## Chạy bằng Docker Compose

1. Chép `.env.example` thành `.env` và đặt `TEACHER_PASSWORD`.
2. `data/initial.db` đã có sẵn trong repo; thay bằng file khác nếu cần.
3. `docker compose up -d --build`, rồi mở http://localhost:8080 (đổi cổng bằng `APP_PORT`).

`data/initial.db` chỉ được nạp ở **lần chạy đầu tiên**. Sau đó dữ liệu nằm trong volume `mathboost-data`, build lại không mất. Muốn nạp lại: Giao bài → Dữ liệu và đặt lại → Nạp lại initial.db.

Khi đưa lên Internet, đặt sau một proxy có HTTPS (Caddy, Nginx, Cloudflare Tunnel).

## Dữ liệu mẫu và nút đặt lại

`initial.db` có danh sách lớp (STT, họ tên, giới tính, tổ) và phiếu, bài nộp **sinh tự động** để xem thử báo cáo. Các dòng này có `is_demo = 1`, hiện nhãn “Dữ liệu mẫu” và lọc bỏ được trong báo cáo. Đây không phải kết quả học tập của học sinh, không dùng làm minh chứng.

| Nút | Xóa | Giữ |
| --- | --- | --- |
| Xóa dữ liệu mẫu | phiếu và bài nộp sinh tự động | danh sách lớp, bài học sinh đã nộp |
| Xóa toàn bộ kết quả | mọi phiếu và bài nộp | danh sách lớp |
| Nạp lại initial.db | mọi dữ liệu hiện có | thay bằng `data/initial.db` |

Mỗi lần đặt lại, máy chủ sao lưu trước vào `/data/backups`.

## Tạo lại initial.db

```bash
npm ci
npm run seed -- "../Danh_sach_hoc_sinh 44 có sđt.xlsx"           # có dữ liệu mẫu
npm run seed -- "../Danh_sach_hoc_sinh 44 có sđt.xlsx" --empty   # chỉ danh sách lớp
```

Số điện thoại, mã định danh, ngày sinh không được đưa vào cơ sở dữ liệu. File vẫn có tên học sinh, nên repo này phải để **riêng tư**. Trước khi mở công khai, xóa `data/initial.db` khỏi cả lịch sử git.

## Phát triển

```bash
TEACHER_PASSWORD=thu npm run dev   # http://localhost:3000
npm test
npm run lint
```
