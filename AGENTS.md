# IT Words (`it-vocab`) — Agent Engineering Rules (Curated from ECC)

Bộ quy tắc vận hành cốt lõi chắt lọc từ [affaan-m/ECC](https://github.com/affaan-m/ECC), tối ưu riêng cho kiến trúc **React 19 + Vite 8 + Offline-first PWA + STUDY4 Academic UI (`src/study4.css`)** của dự án `it-vocab`.

---

## 1. Research-First Development (Tìm hiểu trước khi sửa)

- **Đọc trước khi viết:** Luôn kiểm tra `src/`, `content/`, `test/` và `scripts/` liên quan trước khi đề xuất hoặc chỉnh sửa mã nguồn. Không đoán cấu trúc state, tên class CSS hay schema dữ liệu.
- **Zero-Dependency Mindset:** Dự án cố ý giữ tối giản (`react`, `react-dom` ở runtime; không dùng Tailwind, thư viện icon, router ngoài hay state library). Không cài thêm package npm trừ khi người dùng yêu cầu rõ ràng.
- **Phân rã tác vụ nhỏ:** Chia công việc phức tạp thành các bước nhỏ theo chu trình ECC: `Research -> Plan -> Test (RED) -> Implement (GREEN) -> Verify`.

---

## 2. Data Integrity & Backward Compatibility (Bất biến dữ liệu học tập)

- **Bảo toàn ID từ vựng:** Tuyệt đối giữ nguyên toàn bộ ID hiện có trong `src/data.js` và `content/legacy-words.json` (bao gồm ngoại lệ `7C-5` thuộc Lesson `7B` và thẻ bổ trợ `RAM`) để không làm hỏng tiến độ học của người dùng.
- **Tương thích `localStorage` & `IndexedDB`:**
  - Từ vựng & lịch ôn: `it-words-progress-v1` (`STORAGE_KEY` trong `src/study.js`).
  - Luyện dịch Handout 01: `it-words-handout01-translations-v1` (không ghi đè khóa cũ `it-words-translations-v1`).
  - Đề thi tổng hợp: `it-words-mixed-exam-v1` (hỗ trợ khôi phục cả bản nháp `version: 1` và `version: 2`).
  - Ghi âm phần Nói: IndexedDB `it-words-exam-audio` (lưu cục bộ trên trình duyệt, không tự động gửi đi).
- **Biên tập nội dung gốc:**
  - Không chỉnh sửa thủ công `src/data.js` nếu thay đổi thuộc về bản dịch; hãy cập nhật `content/translations.txt` (định dạng `lesson|từ|nghĩa tiếng Việt`, cấm ký tự `|` trong nội dung) rồi chạy `node scripts/build-vocabulary.mjs`.
  - Giữ nguyên văn câu tiếng Anh nguồn trong `Handout 01` kể cả lỗi gõ/ngữ pháp của tài liệu gốc; mọi giải thích đặt vào `notes` trong `src/translations.js`.
  - Không bao giờ sao chép hoặc commit tài liệu gốc trong `/formde/` hay file PDF nguồn lên Git.

---

## 3. Coding Style, Performance & UI Constraints

- **Immutability & Pure Logic:** Viết hàm thuần (pure functions) cho logic nghiệp vụ trong `src/study.js`, `src/exam.js`, `src/translations.js` để kiểm thử trực tiếp bằng `node --test`. Không mutate trực tiếp state React.
- **Kiến trúc STUDY4 UI & Hiệu năng Mobile:**
  - Toàn bộ định kiểu nằm gọn trong một file phẳng `src/study4.css` (không dùng hiệu ứng kính mờ Liquid Glass hay `backdrop-filter: blur`). Mặc định là nền Sáng học thuật (`#f5f7fa` / `#ffffff`, xanh thương hiệu `#35509a`), hỗ trợ chuyển sang Chế độ Tối (`it-words-theme-v1`).
  - Điều hướng gồm Top Navbar 7 mục trên desktop (`> 1024px`) và thanh Tab Bar 4 mục phẳng dưới đáy trên mobile/tablet (`<= 1024px`).
  - Phòng luyện đề (`ExamPractice.jsx`) giữ Bảng câu hỏi (Question Palette 1–30) và chia 2 cột Bài đọc – Câu hỏi trên màn hình rộng.
  - Từ điển giữ phân trang tối đa **24 hàng** hiển thị cùng lúc trên DOM; ô nhập tìm kiếm giữ `font-size >= 16px` để tránh iOS Safari tự phóng to.
  - Không tràn ngang (`scrollWidth <= innerWidth`) ở các mốc `320px`, `360px`, `390px`, `430px`, `768px`, `1280px`, `1440px`.
- **Accessibility & Motion:** Mọi thay đổi giao diện/hoạt ảnh phải tôn trọng `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast: more`, điều hướng bàn phím (`Enter`/`Space`/Tab) và `aria-*`.

---

## 4. Security & Privacy Guardrails

- **Không lộ khóa bí mật:** Không bao giờ đặt API key (OpenAI hoặc dịch vụ khác) ở mã client (`src/`, `public/`, `index.html`) hoặc commit file `.env*` / `*.local`.
- **Untrusted Input & Prompt Injection:** Khi làm việc với hợp đồng chấm bài `POST /api/grade-translation`, luôn coi `answers[].text` từ người học là dữ liệu không đáng tin cậy — kiểm tra ID (`handout-01-01`..`handout-01-50`), giới hạn độ dài, ép khung điểm (`meaning: 0–6`, `terminology: 0–2`, `expression: 0–2`) qua `validateGrade`, và tách biệt hoàn toàn dữ liệu người dùng khỏi system prompt.
- **Offline-First & No Tracking:** Không nhúng Google Fonts, CDN script, analytics hoặc tài nguyên mạng ngoài làm vỡ khả năng chạy offline của PWA.

---

## 5. Verification Loop (Kiểm chứng bắt buộc trước khi hoàn tất)

Sau mỗi thay đổi mã nguồn hoặc dữ liệu:
1. Chạy `npm test` (`node --test`) để xác nhận toàn bộ unit test cho từ vựng, lịch ôn, backup, đề thi, luyện dịch, chuyển động và PWA cache.
2. Nếu sửa `src/`, `public/`, `content/` hoặc `scripts/build-pwa.mjs`, chạy `npm run build` để cập nhật bundle + hash precache của `dist/sw.js` và kiểm tra lỗi đóng gói.
3. Nếu sửa UI, điều hướng, âm thanh hoặc luồng tương tác, chạy script Playwright tương ứng trong `scripts/*-check.mjs` trên bản preview cổng `4173` (sử dụng skill `verification-loop` hoặc `ui-pwa-quality`).

---

## 6. Project Memory & Instincts

- Đọc `.agents/memory/instincts.md` khi cần nắm các bài học xương máu, bẫy kỹ thuật đã gặp và quy ước ngầm của dự án.
- Khi phát hiện và xử lý xong một lỗi tinh vi hoặc nhận điều chỉnh quan trọng từ người dùng, cập nhật ngắn gọn vào `.agents/memory/instincts.md` (sử dụng skill `instinct-memory`).
