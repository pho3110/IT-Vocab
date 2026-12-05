---
name: content-data-pipeline
description: >-
  Safely updates IT vocabulary translations, workbook extraction data, Handout 01
  translation bank, or mixed exam questions while preserving legacy IDs and user
  study progress. Activate this skill whenever editing files in content/, src/data.js,
  src/exam*.js, src/translations.js, or scripts/build-vocabulary.mjs.
---

# Content & Data Pipeline Guardrails

Quy trình chuẩn để cập nhật từ vựng, bản dịch và ngân hàng đề thi mà không làm mất tiến độ học hoặc bản nháp của người dùng.

## 1. Cập nhật từ vựng & nghĩa tiếng Việt

1. **Không sửa tay `src/data.js`:** `src/data.js` được sinh tự động từ `scripts/build-vocabulary.mjs`.
2. **Sửa nghĩa tiếng Việt:**
   - Mở `content/translations.txt`.
   - Mỗi dòng tuân thủ định dạng: `lesson|từ|nghĩa tiếng Việt` (ví dụ: `1A|software|phần mềm`).
   - **Cấm dùng ký tự `|`** bên trong từ hoặc nghĩa tiếng Việt.
   - Để ghi đè nghĩa của 160 từ cũ trong `content/legacy-words.json`, thêm dòng override tương ứng vào `content/translations.txt`.
3. **Tái tạo bộ từ:**
   ```powershell
   node scripts/build-vocabulary.mjs
   npm test
   npm run build
   ```
4. **Bất biến bắt buộc (kiểm tra bởi `test/study.test.js`):**
   - Tổng số: **8 unit · 32 lesson · 349 mục từ workbook + 1 thẻ bổ trợ (`RAM`) = 350 thẻ**.
   - Giữ nguyên toàn bộ 160 ID gốc; mục `calculate` thuộc Lesson `7B` nhưng giữ ID lịch sử `7C-5`.
   - Giữ các sửa lỗi cột PDF đã xác minh: `supply cloud computing`, `virtual reality goggles`, `Ethernet connector`, tách riêng `remotely` và `jam`, phân biệt `crash (n)`/`crash (v)` và `plus (n)`/`plus (prep)`.

## 2. Cập nhật Luyện dịch Handout 01

- Giữ nguyên 50 câu tiếng Anh gốc theo đúng thứ tự `1–50` (`handout-01-01` đến `handout-01-50`), bao gồm cả lỗi chính tả/ngữ pháp trong tài liệu gốc (ví dụ câu 19, 25, 30–31, 47, 48).
- Chỉnh sửa bản dịch tham khảo trong `content/handout01-vietnamese.json` và ghi chú giải thích trong đối tượng `notes` của `src/translations.js`.
- Chạy `npm test` để xác nhận `test/translations.test.js` hợp lệ.

## 3. Cập nhật Ngân hàng Đề thi Tổng hợp

- **Nguồn dữ liệu:** Không bao giờ đưa file ảnh/tài liệu gốc trong `/formde/` vào Git hoặc `public/`. Chỉ biên tập dữ liệu văn bản sạch vào các mô-đun đề thi và ghi rõ nguồn/câu bị loại (do mơ hồ hoặc thiếu ngữ cảnh) vào `content/exam-source-notes.md`.
- **Tương thích bản nháp (`EXAM_STORAGE_KEY`):**
  - Mọi thay đổi cấu trúc đề hoặc bổ sung ngân hàng câu hỏi phải đảm bảo bản nháp cũ (`version: 1`, `version: 2`) trong `localStorage` khôi phục an toàn mà không đổi câu giữa chừng hoặc làm crash UI.
  - Bài đọc luôn đi kèm đúng cụm câu hỏi gốc; bảng nối từ giữ 5 từ (1–5) ghép với 6 định nghĩa (A–F, 1 định nghĩa nhiễu).
- Chạy `npm test` và `node scripts/master-review-check.mjs` (kèm preview cổng `4173`) sau khi chỉnh sửa.
