---
name: verification-loop
description: >-
  Runs the full multi-stage ECC verification and TDD workflow (Red-Green-Refactor,
  node --test, PWA production build, and Playwright Edge headless E2E checks on
  port 4173). Activate this skill when adding features, fixing bugs, refactoring
  logic, or verifying changes before completion.
---

# Verification Loop & TDD Workflow (ECC Adapted)

Áp dụng quy trình kiểm chứng nhiều tầng từ ECC để loại bỏ "điểm mù" khi cùng một agent vừa viết code vừa tự kết luận hoàn thành.

## 1. TDD Cycle (Red -> Green -> Refactor)

Khi thêm logic nghiệp vụ mới hoặc sửa lỗi trong `src/study.js`, `src/exam.js`, `src/translations.js`, `src/motion.js`, hoặc `scripts/build-pwa.mjs`:

1. **RED:** Viết hoặc bổ sung test case thất bại trước trong `test/*.test.js` (dùng `node:test` và `node:assert/strict`).
2. **Chạy thử:** Thực thi `npm test` để xác nhận test mới thực sự bắt được lỗi/yêu cầu.
3. **GREEN:** Viết mã nguồn tối thiểu, thuần hàm (pure, immutable) để vượt qua test.
4. **REFACTOR:** Làm gọn mã mà vẫn giữ xanh toàn bộ test suite.

## 2. Multi-Stage Verification Pipeline

Thực hiện tuần tự các cổng kiểm tra tương ứng với phạm vi thay đổi:

### Gate 1 — Unit & Data Integrity Tests (Bắt buộc cho mọi thay đổi code/data)
```powershell
npm test
```
Đảm bảo toàn bộ `test/study.test.js`, `test/exam.test.js`, `test/translations.test.js`, `test/motion.test.js` và `test/pwa.test.js` đều pass `0` lỗi.

### Gate 2 — Production Bundle & PWA Service Worker (Bắt buộc khi sửa `src/`, `public/`, `content/`, `scripts/build-pwa.mjs`)
```powershell
npm run build
```
Kiểm tra Vite bundle thành công và `scripts/build-pwa.mjs` sinh lại `dist/sw.js` cùng bộ icon PNG với mã hash precache mới. Chạy lại `npm test` sau khi build nếu sửa logic liên quan đến PWA cache (`test/pwa.test.js` đọc từ `dist/`).

### Gate 3 — Real Browser E2E Checks (Khi sửa giao diện, CSS, điều hướng, âm thanh hoặc luồng làm bài)
Khởi chạy preview server ở cổng `4173` rồi chạy đúng script Playwright kiểm tra phần vừa sửa (sử dụng Microsoft Edge headless):

| Khu vực thay đổi | Script kiểm tra |
| :--- | :--- |
| Luồng chính, flashcard, quiz, từ điển 24 hàng, offline | `node scripts/browser-check.mjs` |
| Điều hướng Top Navbar (desktop) & Tab Bar + sheet (mobile) | `node scripts/compact-nav-check.mjs` |
| Vùng chạm 44×44px & chống tràn ngang mobile | `node scripts/mobile-controls-check.mjs` |
| Phát âm Web Speech API | `node scripts/speech-check.mjs` |
| Luyện dịch Handout 01 & giả lập chấm điểm | `node scripts/translation-check.mjs` |
| Đề thi tổng hợp, nối từ, ghi âm IndexedDB, Phiếu Tổng Ôn | `node scripts/exam-check.mjs` & `node scripts/master-review-check.mjs` |
| Hiệu năng tìm kiếm, cuộn, lật thẻ (CPU throttle 4x) | `node scripts/performance-check.mjs` |
| Giao diện STUDY4 Sáng/Tối & Bảng câu hỏi phòng thi (1–30) | `node scripts/theme-check.mjs` |

> **Điều hướng mobile/tablet:** Ở viewport ≤ 1024px thanh điều hướng hiển thị 3 tab chính + nút “Thêm”. Script kiểm tra ở màn hình nhỏ cần mở sheet “Thêm” trước khi chọn Từ điển / Luyện dịch / Đề thi / Cài đặt (xem helper `go()` trong `scripts/browser-check.mjs`).

> **Lưu ý trên WindowsSandbox:** Edge headless không khởi động được trong sandbox (`CoCreateInstance of Elevator failed`); chạy các script Playwright ngoài sandbox. Khởi động `npx vite preview --port 4173 --strictPort` và chạy script kiểm tra trong cùng một phiên lệnh (dọn dẹp tiến trình preview ở khối `finally`), hoặc dùng background server nếu chạy ngoài sandbox.

## 3. Completion Criteria

Chỉ báo cáo hoàn tất khi:
- Không còn test đỏ trong `npm test`.
- `dist/sw.js` đã đồng bộ với bản build mới nhất (nếu sửa tài nguyên ứng dụng).
- Không phát sinh `pageerror` hay tràn ngang (`scrollWidth > innerWidth`) trong các bài kiểm tra trình duyệt đã chạy.
