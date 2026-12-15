# AI Log — Session 07 Ex03: Viết lại tiêu chí nghiệm thu & sửa lỗi ghi lý do khi hủy lịch

## 1. Thông tin chung
- **Bài tập:** Session 07 — Ex03 (Ghi lý do khi hủy lịch)
- **Ngày thực hiện:** 2026-12-15
- **Mục tiêu:** Chuyển các quy tắc nghiệp vụ từ `app/docs/team-messages.md` thành mục **Trường hợp biên** và **Tiêu chí nghiệm thu** cụ thể (Cho trước – Khi – Thì) trong `app/docs/specs/cancel-reason.md`, kiểm thử từng tiêu chí trên ứng dụng thực tế, giao AI sửa toàn bộ tiêu chí không đạt và kiểm thử lại toàn bộ.

## 2. Quá trình làm việc với AI

### Bước 1: Rà soát quy tắc nghiệp vụ & spec cũ
- Đọc `app/docs/team-messages.md` (tin nhắn chị Linh):
  1. Bắt buộc ghi lý do khi hủy; gõ dấu cách không tính.
  2. Độ dài từ 5 đến 200 ký tự thật.
  3. Nhập sai thì lịch giữ nguyên và báo rõ sai gì.
  4. Bấm "Giữ lại" thì không có gì thay đổi.
- Spec cũ (`app/docs/specs/cancel-reason.md`) ghi mơ hồ ("Hủy lịch hoạt động đúng", "Lý do được xử lý hợp lý") nên không bắt được các trường hợp biên.
- Đã viết lại mục **Trường hợp biên** và bảng **Tiêu chí nghiệm thu** gồm 10 tiêu chí (STT 1–10), đảm bảo mỗi quy tắc đều có ít nhất một trường hợp đúng và một trường hợp sai.

### Bước 2: Kiểm thử bản ứng dụng hiện tại (trước khi sửa)
- Khởi chạy backend (`node server/index.js`, cổng 5191), frontend (`npm run dev`, cổng 5190) và kiểm tra dữ liệu bằng `npm run show:bookings`.
- Kết quả phát hiện **6/10 tiêu chí không đạt**:
  - **TC2 (Để trống):** Báo lỗi chung `"Lý do hủy cần ít nhất 5 ký tự"`, chưa nêu rõ người dùng chưa nhập lý do.
  - **TC3 (5 dấu cách `"     "`):** Hệ thống vẫn hủy lịch và lưu `'     '` vào `cancel_reason`.
  - **TC5 (`"  bận  "` — 3 ký tự thật kèm khoảng trắng):** Hệ thống vẫn hủy lịch và lưu `'  bận  '` vào DB vì chỉ kiểm tra `reason.length < 5` mà không `trim()`.
  - **TC7 (201 ký tự):** Không có kiểm tra độ dài tối đa 200 ký tự nên vẫn hủy lịch và lưu toàn bộ 201 ký tự vào DB.
  - **TC9 (Lý do hợp lệ có khoảng trắng đầu/cuối):** Lưu nguyên khoảng trắng thừa vào DB thay vì cắt gọn.
  - **TC10 (Bấm "Giữ lại" khi đang hiện lỗi):** Không xóa state lỗi và nháp lý do nên thông báo lỗi vẫn treo trên màn hình.

### Bước 3: Giao AI sửa theo spec mới
- **Backend (`app/server/index.js`):**
  - Thêm hàm `validateCancelReason(rawReason)` kiểm tra kiểu chuỗi, cắt khoảng trắng đầu/cuối (`trim()`), báo lỗi tiếng Việt rõ ràng theo từng trường hợp: trống/chỉ khoảng trắng, `< 5` ký tự thật, `> 200` ký tự.
  - Lưu giá trị đã `trim()` vào cột `cancel_reason`.
- **Frontend (`app/src/MyBookings.jsx`, `app/src/styles.css`):**
  - Thêm kiểm tra đồng bộ bằng `validateCancelReason` trước khi gửi `PATCH /api/bookings/:id/cancel` và hiển thị lỗi trực tiếp trong thẻ lịch (`.booking-edit-error`).
  - Hiển thị bộ đếm số ký tự thật (`Đã nhập: X/200 ký tự`), không chặn cứng bằng `maxLength` để người dùng nhập quá 200 ký tự vẫn thấy rõ thông báo lỗi.
  - Khi bấm **Giữ lại**, xóa sạch `confirmingId`, `reason`, `cancelError`, `error`.
  - Định dạng `textarea` đồng bộ với các ô nhập khác theo quy ước `AGENTS.md`.

### Bước 4: Kiểm thử lại toàn bộ 10 tiêu chí sau khi sửa
- Xóa `app/server/data.db` để tạo lại dữ liệu mẫu sạch, khởi động lại server, kiểm tra build (`npm run build` thành công).
- Chạy kiểm thử end-to-end toàn bộ 10 tiêu chí trên giao diện web (`http://localhost:5190`), kiểm tra gọi trực tiếp API và kiểm tra DB bằng `npm run show:bookings`.
- **Kết quả:** 10/10 tiêu chí **Đạt**. Dữ liệu trong `bookings` sau kiểm thử:
  - `Họp nhóm tuần`: `cancel_reason = 'Trùng'` (đúng biên 5 ký tự)
  - `Demo cho khách`: `cancel_reason` dài đúng 200 ký tự
  - `Họp rà soát`: `cancel_reason = 'Khách dời lịch sang tuần sau'` (đã cắt khoảng trắng đầu/cuối)
  - `Phỏng vấn` (Hà): `cancelled_at = null`, `cancel_reason = null` (giữ nguyên dù gửi 4 request sai trực tiếp tới API).

## 3. Ảnh minh chứng (`evidence/`)
- `evidence/01-tc2-empty-reason-error.png`: Báo lỗi khi để trống lý do hủy (TC2).
- `evidence/02-tc3-whitespace-only-error.png`: Báo lỗi khi chỉ nhập 5 dấu cách (TC3).
- `evidence/03-tc5-too-short-padded-error.png`: Báo lỗi khi nhập `"  bận  "` chỉ có 3 ký tự thật (TC5).
- `evidence/04-tc7-over-200-chars-error.png`: Báo lỗi khi nhập 201 ký tự vượt giới hạn 200 (TC7).
- `evidence/05-tc9-valid-reason-before-confirm.png`: Nhập lý do hợp lệ có khoảng trắng thừa trước khi xác nhận hủy (TC9).
- `evidence/06-after-valid-cancel-empty-list.png`: Màn hình sau khi hủy lịch hợp lệ thành công.

## 4. Bài học rút ra
- Spec mơ hồ ("hoạt động đúng", "xử lý hợp lý") khiến việc kiểm thử dễ bỏ sót lỗi biên như chỉ nhập dấu cách hoặc vượt giới hạn ký tự.
- Viết tiêu chí nghiệm thu theo cấu trúc **Cho trước – Khi – Thì** bao phủ cả trường hợp đúng và sai giúp phát hiện lỗi ngay từ lần thử đầu tiên và giao cho AI sửa chính xác ngay trong một vòng lặp.
