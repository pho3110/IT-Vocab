---
name: ui-pwa-quality
description: >-
  Guides STUDY4-inspired frontend UI, clean card/navbar layout, split-pane exam
  and Question Palette UX, mobile responsiveness, accessibility, and offline PWA
  caching in it-vocab. Activate this skill when editing JSX components, src/study4.css,
  navigation interactions, or service worker behavior.
---

# STUDY4 Academic UI, Mobile Performance & PWA Quality

Bộ tiêu chuẩn thiết kế và hiệu năng giao diện cho `it-vocab` theo phong cách học thuật phẳng, tập trung cao độ của **STUDY4** (không dùng Liquid Glass hay `backdrop-filter`).

## 1. Cấu trúc Component & CSS (`src/`)

- **Mô-đun hóa rõ ràng:**
  - `src/App.jsx`: Điều phối trang, tiến độ học, sao lưu JSON và trạng thái PWA.
  - `src/components/Navbar.jsx`: Top Navbar trắng viền mảnh trên desktop (`> 1024px`, 7 mục có gạch chân active `#35509a`) và Tab Bar 4 mục phẳng dưới đáy trên tablet/mobile (`<= 1024px`, 3 tab chính + sheet `Thêm`).
  - `src/components/StudySession.jsx`: Trình học Flashcard lật 3D và Quiz 4 đáp án.
  - `src/components/WordLibrary.jsx`: Sổ từ vựng 350 mục, phân trang tối đa **24 hàng DOM** cùng lúc.
  - `src/ExamPractice.jsx` & `src/ExamMatching.jsx`: Phòng thi thử có **Bảng câu hỏi (Question Palette 1–30)** bên cột phải và chế độ **chia 2 cột Bài đọc – Câu hỏi** trên desktop.
- **Một stylesheet duy nhất (`src/study4.css`):**
  - Mọi màu sắc đi qua CSS variables (`--bg`, `--surface`, `--primary`, `--line`, `--success`, `--warning`, `--danger`).
  - Mặc định là **Chế độ Sáng** (`light`), kèm `html[data-theme="dark"]` và `@media (prefers-color-scheme: dark)` đồng bộ cho chế độ `auto`.

## 2. Responsive & Touch Ergonomics

- Kiểm tra không tràn ngang (`document.documentElement.scrollWidth <= window.innerWidth`) tại mọi độ rộng: `320px`, `360px`, `390px`, `430px`, `768px`, `1280px`, `1440px` (chú ý thu gọn padding/gap của Top Navbar ở khoảng `1025px–1320px`).
- Mọi nút bấm/điều khiển hiển thị trên mobile giữ vùng chạm tối thiểu `44×44px`; các ô `input`, `textarea`, `select` có `font-size >= 16px` để ngăn iOS Safari tự phóng to.

## 3. Accessibility & Offline PWA

- Tôn trọng `@media (prefers-reduced-motion: reduce)` (tắt lật 3D/rung tức thời), điều hướng bàn phím (`Tab`, `Enter`, `Space`, `Escape` đóng sheet), và quản lý focus tiêu đề khi đổi trang.
- Sau mọi thay đổi trong `src/` hoặc `public/`, chạy `npm run build` để `scripts/build-pwa.mjs` cập nhật danh sách precache và mã băm của `dist/sw.js`.
