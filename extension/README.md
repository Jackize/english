# eng-growth extension (MVP)

Nhắc học mỗi 15 phút ngay trên trang đang xem, dùng dữ liệu thật từ english.sanbong.cloud.

## Cài (Chrome / Edge / Brave)

1. Deploy app có các route `/api/ext/*` (summary, lessons/[id], review).
2. Mở `chrome://extensions`, bật **Developer mode**.
3. **Load unpacked** → chọn thư mục `extension/`.
4. Đăng nhập english.sanbong.cloud trên cùng trình duyệt. Tiện ích dùng cookie đăng nhập đó.

## Cách hoạt động

- Popup: tiến độ hôm nay, số mục cần ôn, bài tiếp theo, bật/tắt nhắc, chọn chu kỳ.
- Mỗi chu kỳ (mặc định 15 phút): nếu mục tiêu hôm nay chưa xong thì mở bài tiếp theo, xong rồi thì mở lượt ôn (tối đa 10 mục). Hết việc thì không làm phiền.
- Ngữ pháp: đọc bài theo cột dọc ở giữa (nền trắng, chữ đen), hai bên làm mờ trang. Sau đó làm trắc nghiệm, chấm từng câu.
- Từ vựng: flashcard + bài tập nhỏ như trên trang, rồi bài kiểm tra (trắc nghiệm + tự luận Việt↔Anh).
- Tab hiện tại là trang hệ thống (chrome://...) hoặc mở trước khi cài: hiện thông báo, bấm vào mở `study.html`.

## Phát triển

- Đổi máy chủ sang `http://localhost:3000` trong popup → "Máy chủ".
- Xem giao diện với dữ liệu mẫu (không cần cài extension): chạy `python3 -m http.server 5178 --directory extension` rồi mở
  `http://localhost:5178/dev/preview.html?focus=lesson&track=grammar` (hoặc `track=vocabulary`, `focus=review`) và `dev/popup-preview.html`.
