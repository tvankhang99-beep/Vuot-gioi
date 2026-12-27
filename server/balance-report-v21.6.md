# V21.6 — kiểm thử cân bằng 27/12/2026

Dữ liệu: 1.440 trận V21.5 trước đó; 7 lượt mới × 1.440 trận (10.080). Mỗi lượt 40 trận/cặp, 20 mỗi bên, dt 1/60, giới hạn 180s. AI gốc được sửa theo tầm đánh/cách tiếp cận, chạy hai phía với thứ tự luân phiên. Đây là mô phỏng, không phải tỷ lệ PvP.

| Tướng | V21.5 | AI-only | R1 | R2 | R3 | R3 seed khác | Final A | Final B | Final gộp |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lý Chấn | 35.31% | 13.75% | 35.00% | 49.69% | 49.69% | 47.50% | 50.31% | 47.50% | 48.91% |
| Sang Hoàng | 65.94% | 69.06% | 64.06% | 45.94% | 50.62% | 42.81% | 50.62% | 45.62% | 48.12% |
| Cao Viêm | 76.88% | 47.19% | 40.00% | 53.75% | 49.69% | 57.50% | 47.50% | 55.62% | 51.56% |
| Khiên | 43.12% | 65.94% | 51.88% | 52.50% | 51.56% | 59.06% | 50.62% | 57.50% | 54.06% |
| Dryada Solari | 75.31% | 49.69% | 45.00% | 56.88% | 50.62% | 45.00% | 51.25% | 44.69% | 47.97% |
| Zuika Yasumi | 39.69% | 35.62% | 42.19% | 52.50% | 50.94% | 52.50% | 51.56% | 53.12% | 52.34% |
| Ngô Tử Thanh | 52.81% | 66.56% | 55.62% | 49.69% | 48.12% | 44.38% | 49.69% | 44.69% | 47.19% |
| Bogdan Morozov | 58.13% | 72.81% | 67.50% | 41.56% | 48.44% | 52.19% | 48.44% | 52.19% | 50.31% |
| Kazane Arashi | 0.31% | 10.00% | 48.44% | 47.50% | 49.69% | 48.44% | 49.38% | 48.75% | 49.06% |

Các lượt trước sửa kết thúc trận có 6 (baseline) và 62 (AI-only) trận kết thúc sớm với HP dương do hồi máu sau khi bị hạ. Giữ số đã báo cáo, không tự gán lại thắng/thua. Bản cuối: 3 hòa double KO, 0 timeout, 0 lỗi mô phỏng; 640 trận mỗi tướng.
Seed A: 20261227; seed B: 20270117.
Chạy lại: node server/tournament.mjs 40 (hoặc VG_SEED=20270117 node server/tournament.mjs 40). Các test: node server/test-kazane.mjs, node server/test-hoang.mjs.
Phản Kiếm giữ 1.5 giây, tầm 520, 75% sát thương đã đỡ, không cap. Kazane giữ hình học chém 125 ở đòn thường, cơ chế dấu ấn/bay/xuyên nhà.
Hệ số sát thương cuối: Lý Chấn 1.23, Sang Hoàng 0.79, Cao Viêm 1.50, Khiên 0.54, Solari 0.98, Zuika 1.92, Ngô Tử Thanh 0.95, Bogdan 0.73, Kazane 1.41. Kazane HP 1020, tốc chạy 265, chu kỳ đánh 0.40.
Giới hạn: AI cân bằng theo bot; một số cặp khắc chế vẫn chênh. Không sửa cấu trúc mạng hay tài nguyên hình ảnh.
