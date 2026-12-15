# Spec: Ghi lý do khi hủy lịch

## Vấn đề
Lễ tân không biết vì sao một lịch bị hủy.

## Phạm vi
- Làm: nhập lý do khi hủy lịch ở màn "Lịch của tôi"; lưu cùng lịch đã hủy.
- Không làm: sửa lý do sau khi hủy; màn xem lịch đã hủy; gửi thông báo.

## Hành vi
Bấm "Hủy lịch", nhập lý do, bấm "Chắc chắn hủy".

## Trường hợp biên
- Lý do để trống (`""`) hoặc chỉ gồm khoảng trắng (dấu cách, tab, xuống dòng như `"     "`): không hợp lệ, giữ nguyên lịch, báo rõ cần nhập lý do hủy.
- Lý do có khoảng trắng đầu/cuối nên tổng độ dài >= 5 nhưng sau khi bỏ khoảng trắng đầu/cuối còn ít hơn 5 ký tự (ví dụ `"  bận  "`): không hợp lệ, giữ nguyên lịch, báo rõ cần ít nhất 5 ký tự.
- Lý do ngắn hơn 5 ký tự thật (ví dụ `"Bận"` — 3 ký tự): không hợp lệ, giữ nguyên lịch, báo rõ cần ít nhất 5 ký tự.
- Lý do đúng biên dưới 5 ký tự thật (ví dụ `"Trùng"`): hợp lệ, hủy lịch và lưu `cancel_reason`.
- Lý do đúng biên trên 200 ký tự thật: hợp lệ, hủy lịch và lưu đủ 200 ký tự vào `cancel_reason`.
- Lý do vượt quá 200 ký tự (từ 201 ký tự trở lên): không hợp lệ, giữ nguyên lịch, báo rõ không được vượt quá 200 ký tự.
- Lý do hợp lệ có khoảng trắng thừa ở đầu/cuối (ví dụ `"  Khách dời lịch sang tuần sau  "`): cắt khoảng trắng đầu/cuối trước khi kiểm tra và lưu.
- Bấm "Giữ lại" (kể cả khi đã gõ nháp lý do hoặc đang hiển thị lỗi): đóng khung xác nhận, xóa thông báo lỗi, không thay đổi lịch và không ghi `cancelled_at`/`cancel_reason`.

## Tiêu chí nghiệm thu
| STT | Cho trước | Khi | Thì | Kết quả thử |
| --- | --- | --- | --- | --- |
| 1 | Lịch "Họp nhóm tuần" đang đặt | Bấm "Hủy lịch", nhập thử `"Bận đột xuất"`, rồi bấm "Giữ lại" | Khung xác nhận đóng lại, lịch "Họp nhóm tuần" còn nguyên trên web; trong `npm run show:bookings`, `cancelled_at` và `cancel_reason` vẫn `null` | Trước sửa: Đạt · Sau sửa: Đạt |
| 2 | Lịch "Họp nhóm tuần" đang đặt | Bấm "Hủy lịch", để trống ô lý do, rồi bấm "Chắc chắn hủy" | Lịch còn nguyên; hiện thông báo lỗi tiếng Việt báo rõ cần nhập lý do hủy; `cancelled_at` trong DB vẫn `null` | Trước sửa: Không đạt (báo lỗi chung "cần ít nhất 5 ký tự", chưa báo rõ chưa nhập) · Sau sửa: Đạt (hiện `"Vui lòng nhập lý do hủy lịch (không chỉ gồm khoảng trắng)."`) |
| 3 | Lịch "Họp nhóm tuần" đang đặt | Bấm "Hủy lịch", nhập 5 dấu cách (`"     "`), rồi bấm "Chắc chắn hủy" | Lịch còn nguyên; hiện thông báo lỗi tiếng Việt báo rõ cần nhập lý do hủy (không tính dấu cách); `cancelled_at` trong DB vẫn `null` | Trước sửa: Không đạt (vẫn hủy lịch và lưu `'     '` vào DB) · Sau sửa: Đạt (chặn hủy, lịch còn nguyên, báo lỗi rõ) |
| 4 | Lịch "Họp nhóm tuần" đang đặt | Bấm "Hủy lịch", nhập `"Bận"` (3 ký tự), rồi bấm "Chắc chắn hủy" | Lịch còn nguyên; hiện thông báo lỗi tiếng Việt báo rõ lý do cần ít nhất 5 ký tự; `cancelled_at` trong DB vẫn `null` | Trước sửa: Đạt · Sau sửa: Đạt (hiện `"Lý do hủy cần ít nhất 5 ký tự thật (không tính khoảng trắng thừa)."`) |
| 5 | Lịch "Họp nhóm tuần" đang đặt | Bấm "Hủy lịch", nhập `"  bận  "` (3 ký tự thật kèm dấu cách đầu/cuối), rồi bấm "Chắc chắn hủy" | Lịch còn nguyên; hiện thông báo lỗi tiếng Việt báo rõ lý do cần ít nhất 5 ký tự; `cancelled_at` trong DB vẫn `null` | Trước sửa: Không đạt (vẫn hủy lịch và lưu `'  bận  '` vào DB) · Sau sửa: Đạt (chặn hủy, lịch còn nguyên, báo lỗi rõ) |
| 6 | Lịch "Họp nhóm tuần" đang đặt | Bấm "Hủy lịch", nhập `"Trùng"` (đúng 5 ký tự thật), rồi bấm "Chắc chắn hủy" | Lịch "Họp nhóm tuần" bị hủy và biến mất khỏi "Lịch của tôi"; trong DB có `cancelled_at` khác `null` và `cancel_reason = "Trùng"` | Trước sửa: Đạt · Sau sửa: Đạt (DB lưu `cancel_reason = 'Trùng'`) |
| 7 | Lịch "Demo cho khách" đang đặt | Bấm "Hủy lịch", nhập lý do dài 201 ký tự, rồi bấm "Chắc chắn hủy" | Lịch còn nguyên; hiện thông báo lỗi tiếng Việt báo rõ lý do không được vượt quá 200 ký tự; `cancelled_at` trong DB vẫn `null` | Trước sửa: Không đạt (vẫn hủy lịch và lưu cả 201 ký tự vào DB) · Sau sửa: Đạt (hiện `"Lý do hủy không được vượt quá 200 ký tự."`, lịch còn nguyên) |
| 8 | Lịch "Demo cho khách" đang đặt | Bấm "Hủy lịch", nhập lý do dài đúng 200 ký tự, rồi bấm "Chắc chắn hủy" | Lịch "Demo cho khách" bị hủy và biến mất khỏi "Lịch của tôi"; trong DB có `cancelled_at` khác `null` và `cancel_reason` lưu đủ 200 ký tự | Trước sửa: Đạt · Sau sửa: Đạt (DB lưu đúng 200 ký tự) |
| 9 | Lịch "Họp rà soát" đang đặt | Bấm "Hủy lịch", nhập `"  Khách dời lịch sang tuần sau  "`, rồi bấm "Chắc chắn hủy" | Lịch bị hủy và biến mất khỏi "Lịch của tôi"; trong DB có `cancelled_at` khác `null` và `cancel_reason = "Khách dời lịch sang tuần sau"` (đã bỏ khoảng trắng đầu/cuối) | Trước sửa: Không đạt (lưu nguyên khoảng trắng thừa đầu/cuối vào DB) · Sau sửa: Đạt (DB lưu `'Khách dời lịch sang tuần sau'`) |
| 10 | Một lịch đang mở khung xác nhận hủy và đang hiện thông báo lỗi nhập sai | Bấm "Giữ lại" | Khung xác nhận đóng lại, thông báo lỗi biến mất, lịch vẫn còn nguyên trên web và trong DB | Trước sửa: Không đạt (thông báo lỗi vẫn còn trên màn hình sau khi bấm "Giữ lại") · Sau sửa: Đạt |
