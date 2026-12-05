# Project Instincts & Learned Patterns (`it-vocab`)

Bộ nhớ tích lũy các quy ước đặc thù và bẫy kỹ thuật thực tế của dự án (theo mô hình Instincts của ECC).

---

### [Baseline] Giữ nguyên ID lịch sử và ngoại lệ bài học
- **Trigger:** Khi chỉnh sửa từ vựng, trích xuất PDF hoặc viết test dữ liệu trong `content/` và `src/data.js`.
- **Instinct:** Không bao giờ đổi ID của 160 từ gốc hay xóa thẻ bổ trợ `RAM` (tổng 350 thẻ); giữ nguyên `wordById['7C-5'].lessonId === '7B'` cho từ `calculate`.
- **Lý do:** Đảm bảo người học cập nhật phiên bản mới không bị mất lịch sử ôn tập trong `localStorage`.

### [Baseline] Service Worker khớp tài nguyên với `ignoreVary: true`
- **Trigger:** Khi chỉnh sửa `scripts/build-pwa.mjs` hoặc kiểm tra cache offline.
- **Instinct:** Luôn giữ `{ ignoreVary: true }` trong `cache.match(request, { ignoreVary: true })` và dùng URL tương đối theo `self.registration.scope`.
- **Lý do:** Vite hoặc static host có thể trả header `Vary: Origin`, khiến request ES module khi chạy khác với request lúc `install` precache và làm hỏng chế độ offline.

### [Baseline] Tách biệt kho lưu trữ tiến độ và các thế hệ bản nháp
- **Trigger:** Khi sửa tính năng lưu nháp Luyện dịch hoặc Đề thi tổng hợp.
- **Instinct:** Giữ khóa riêng `it-words-handout01-translations-v1` (không đè `it-words-translations-v1`) và hỗ trợ đọc ngược bản nháp đề thi `version: 1` (chưa có thẻ Hội thoại) lẫn `version: 2`.
- **Lý do:** Người học có thể mở lại ứng dụng với dữ liệu cũ lưu lâu ngày trong trình duyệt.

### [Baseline] PowerShell 5.1 & Microsoft Edge ngoài Sandbox trên Windows
- **Trigger:** Khi chạy lệnh terminal hoặc thực thi `scripts/*-check.mjs` trên máy Windows này.
- **Instinct:** Tránh toán tử `&&` trên Windows PowerShell 5.1; chạy Playwright Edge headless (`channel: 'msedge'`) với `BypassSandbox: true` vì Edge bị lỗi COM Elevator bên trong sandbox.
- **Lý do:** Đảm bảo script E2E khởi chạy ổn định không bị treo tiến trình trình duyệt.

### [2026-12-05] Giao diện chuẩn STUDY4 phẳng, không dùng Liquid Glass
- **Trigger:** Khi chỉnh sửa giao diện, thêm component trong `src/` hoặc sửa CSS.
- **Instinct:** Sử dụng thiết kế học thuật phẳng trong `src/study4.css` (mặc định nền Sáng `#f5f7fa`, thẻ trắng viền `#e2e8f0`, xanh thương hiệu `#35509a`, không dùng hiệu ứng kính mờ/phản quang). Giữ Top Navbar thu gọn padding ở khoảng `1025px–1320px` để không bị tràn ngang `1280px` khi có thanh cuộn dọc.
- **Lý do:** Theo yêu cầu trực tiếp của người dùng chuyển hoàn toàn từ Liquid Glass sang phong cách STUDY4 gọn gàng, tập trung làm đề và học từ.

### [2026-12-05] Điểm ngắt điều hướng responsive ở mốc `1024px`
- **Trigger:** Khi viết/sửa `scripts/*-check.mjs` chuyển trang tự động.
- **Instinct:** Ở viewport `<= 1024px`, thanh điều hướng gồm 4 nút (`Tổng quan`, `Các unit`, `Ôn tập`, `Thêm`); luôn chờ số nút điều hướng ổn định và bấm `Thêm` khi cần mở `Từ điển`, `Luyện dịch`, `Đề thi`, hoặc `Cài đặt`.
- **Lý do:** Tránh lỗi race condition hoặc timeout khi chuyển đổi giữa viewport mobile/tablet và desktop.
