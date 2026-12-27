# Vuot-gioi

Game và máy chủ online V22 chạy cùng một Node.js web service trên Render Singapore. Cần Node 24 (hoặc từ 22.19).

- Chạy thử: `npm ci --prefix server` rồi `node server/index.mjs`, mở `http://localhost:10000`.
- Render: build `npm install --prefix server`, start `node server/index.mjs`, health check `/healthz`. Máy chủ lắng nghe `PORT` của Render.
- Sau khi tải mã nguồn, chạy `node server/build-engine.mjs` để tạo engine dùng chung.
- Kiểm tra: `node server/test-interactions.mjs`, `node server/test-kazane.mjs`, `node server/test-hoang.mjs`, `node server/test-arena.mjs`, `node server/test-nicolas.mjs`; khi máy chủ Node.js đang chạy thì thêm `node server/test-kazane-online.mjs`


## Đấu trường và sinh lực

Sân rộng 2.100 × 1.230 đơn vị. Hai tướng xuất phát cách nhau 680 đơn vị. Cấu hình sân trong `ARENA_LAYOUT` dùng chung cho trình vẽ nền và mô phỏng. Sau khi đổi bố cục, chạy `node tools/build-pixelfx.mjs <thư-mục-pixelfx> ground` và `node server/build-engine.mjs`.

Tất cả 10 tướng có HP khởi đầu và HP tối đa gấp 4. Hồi Quang tự bật một lần mỗi trận cho mỗi Sang Hoàng còn sống dưới 30% máu. Đổi Medal và nút hồi chiêu trong phòng tập không cấp lại lượt. Đấu lại sẽ cấp lượt mới.

## Cân bằng đấu tay đôi

- `node server/balance.mjs` chạy 45 cặp tướng, đổi bên và thử ba cách đánh, tổng cộng 270 trận. Thêm `--detail` để xem từng trận.
- Cột `tap` dùng chiêu bấm nhanh, `mixed` kết hợp bấm và giữ, `kite` cho tướng đánh xa lùi lại khi bị áp sát. Sang Hoàng lần lượt dùng Swordgun, Spiriparall và súng mặc định. Mô phỏng chưa đo riêng Bullmerang.
- Mỗi tướng chơi 54 trận. Thắng được 1 điểm, quá 90 giây mỗi bên được 0,5 điểm. `marginPct` là chênh lệch trung bình giữa phần trăm HP còn lại của hai bên, tính theo điểm phần trăm.
- Bot ra lệnh mỗi 0,2 giây và chọn hướng trực tiếp đến đối phương. Bot không mô phỏng thời gian người chơi thực sự giữ phím, né chiêu, chọn Medal theo tình huống hay độ trễ mạng. Dùng kết quả để so sánh các lần chỉnh, không dùng để dự đoán tỉ lệ thắng PvP.
- Hệ số sát thương nằm trong `DAMAGE_SCALE` ở `index.html`. Tính hệ số trước khi trừ giáp. Một điểm giáp hấp thụ một điểm sát thương sau điều chỉnh. Sau khi sửa luật, chạy `node server/build-engine.mjs` rồi `node server/test-room.mjs` để kiểm tra luồng đấu hai bên bằng mã Worker với kết nối giả lập. Dùng `test-kazane-online.mjs` để kiểm tra WebSocket khi có máy chủ chạy.

## V22
Nicolas Bioscian: Cảm Phong 550, Không Nhận 170/65 ST, Q Phong Trảm 420/105 (hold 600/170); E Phong Cường +30% tốc chạy/+40% ST đánh thường trong 4s; R Vô Hình Đoạn Giới 260, 5×55 trong 2,5s. Không có biến thể giữ E/R. HP 3840 theo hệ số HP ×4 của bản ZIP. Hệ số sát thương cân bằng riêng Nicolas: 1,33, áp dụng lên sát thương gốc trước giáp như các tướng khác. Trong 270 trận thử riêng ở 5 seed, Nicolas thắng 130/270 (48,15%). Không chỉnh hệ số của 9 tướng cũ.

Đích triển khai: https://vuot-gioi.onrender.com. Nhánh main là bản mới nhất; v17 đồng bộ với main để Render tự triển khai theo cấu hình hiện tại. Mã Cloudflare được giữ để so sánh và sao lưu, không được dùng khi chạy Node.js. Các phòng đấu lưu trong RAM của một instance, đóng khi máy chủ khởi động lại. Render free có thể cần thời gian khởi động khi không hoạt động.
