---
name: instinct-memory
description: >-
  Captures, reviews, and applies project-specific instincts, lessons learned,
  subtle edge cases, and user corrections in .agents/memory/instincts.md. Activate
  this skill after resolving a non-obvious bug, receiving a workflow correction
  from the user, or when asked to remember a project convention.
---

# Continuous Learning & Instincts Memory (ECC Adapted)

Cơ chế ghi nhớ tích lũy ("Instincts") từ ECC giúp agent không lặp lại sai lầm cũ qua nhiều phiên làm việc trên `it-vocab`.

## Khi nào cần ghi nhận một Instinct mới?

Chỉ ghi vào `.agents/memory/instincts.md` khi bài học mang tính **đặc thù, dễ vấp lại và có thể kiểm chứng**, ví dụ:
- Người dùng chỉnh sửa cách trình bày giao diện, thuật ngữ tiếng Việt IT, hoặc quy tắc chấm bài.
- Một lỗi tinh vi về trình duyệt (iOS Safari, Microsoft Edge headless, Service Worker `Vary: Origin`, IndexedDB audio MIME, CSS `backdrop-filter`).
- Một ngoại lệ dữ liệu nguồn trong workbook hoặc đề thi dễ bị hiểu nhầm là bug.

## Cấu trúc một mục Instinct

Giữ mỗi mục thật ngắn gọn (3–5 dòng) theo mẫu:

```markdown
### [YYYY-MM-DD] Tên ngắn gọn của quy ước / bẫy kỹ thuật
- **Trigger:** Khi làm việc với <file / tính năng>.
- **Instinct:** Luôn <hành động đúng> thay vì <hành động sai>.
- **Lý do:** <nguyên nhân gốc / yêu cầu người dùng>.
```

## Quy tắc bảo trì

1. Đọc `.agents/memory/instincts.md` trước khi thêm để tránh trùng lặp với `AGENTS.md` hoặc các mục đã có.
2. Nếu quy ước cũ thay đổi, cập nhật trực tiếp mục cũ thay vì nối thêm mục mâu thuẫn.
3. Giữ tổng dung lượng file dưới `8 KB` để đọc nhanh và tiết kiệm ngữ cảnh.
