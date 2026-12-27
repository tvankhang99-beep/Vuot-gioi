# Vuot-gioi

Game và máy chủ online V22.2 chạy cùng một Node.js web service trên Render Singapore. Cần Node 24 (hoặc từ 22.19).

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

## V22.1 — Cân bằng

Kazane: tốc chạy 250 → 270, đánh thường 56 → 61,6, Q 5,5 → 4,675s, E 7/10 → 5,95/8,5s; không đổi góc chém. Zuika: HP 3800 → 3876, đánh thường gốc 48 → 49, ST tái kích hoạt E/R +3% trước hệ số, CD R sau lũ 26 → 25,5s; hệ số sát thương 1,39 → 1,375 để hạn chế quá mạnh. Nicolas: đánh 65 → 67, Q 105/170 → 110/175, E +35% tốc chạy/+42% ST đánh thường trong 4,25s, CD 11,5s, R 5×57 = 285 ST. Hệ số Nicolas giữ 1,33. Phản Kiếm Sang Hoàng vẫn 1,5s, 75% sát thương đã đỡ, không giới hạn, tầm 520. Các tướng khác giữ nguyên.

Kết quả 10 seed (301–310), 2700 trận mỗi phiên bản, cùng thuật toán bot. Tỉ lệ điểm thắng; mỗi tướng 540 trận.

| Hero | V22 | V22.1 |
|---|---:|---:|
| ly_chan | 48.15% | 46.30% |
| sang_hoang | 53.15% | 47.59% |
| cao_viem | 58.52% | 52.96% |
| khien | 46.30% | 42.59% |
| dryada_solari | 52.41% | 54.63% |
| zuika_yasumi | 38.15% | 53.33% |
| ngo_tu_thanh | 55.56% | 41.67% |
| bogdan | 62.59% | 59.26% |
| kazane_arashi | 37.04% | 50.00% |
| nicolas_bioscian | 48.15% | 51.67% |

Chi tiết: [điểm theo seed](reports/v22.1-scores.csv), [5400 trận](reports/v22.1-duels.csv). HP margin mỗi trận được làm tròn 2 chữ số; dùng bảng điểm để tính tỷ lệ thắng. Mô phỏng không dự báo chính xác PvP.


## V22.2 — Ngoại hình pixel
- Đầu và tóc riêng biệt cho cả 10 tướng (8 hướng × 30 khung / tướng). Đầu, hàm, mắt, mái, lọn tóc và phụ kiện được vẽ trong cùng z-buffer; giữ nguyên rig, thân, trang phục, vũ khí, hoạt ảnh và gameplay V22.1.
- Lý Chấn: tóc đen chải lệch; Sang Hoàng: mái tím bất đối xứng; Cao Viêm: mái đỏ vuốt nhọn; Khiên: đầu vuông tóc ngắn; Solari: tóc cam bím và hoa; Zuika: tóc bạc, đuôi xanh; Ngô Tử Thanh: mái đen xéo với vệt bạc; Bogdan: mặt rộng, mũ len, râu; Kazane: tóc bob xanh tím, mũ và halo; Nicolas: tóc xám xanh gọn, kính đồng trên trán.
- Tạo lại sprite 10 tướng bằng `node tools/build-hero-sheets.mjs` (không cần tải thư viện ngoài). Rig PixelFX (MIT) và rig Nicolas V22.1 giữ nguyên. URL sprite có cache key riêng để tải hình mới. Giao thức mạng 221 giữ nguyên vì chỉ thay ngoại hình.
