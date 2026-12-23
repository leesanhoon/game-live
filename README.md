# Game Live

Website chung cho các game tương tác TikTok LIVE: https://gamelive.tanninh.id.vn (GitHub Pages, tách riêng khỏi Game Hub).

- `site/index.html` + `site/games.js`: trang chủ, danh sách game
- `site/shared/live.js`: nối TikFinity (`ws://127.0.0.1:21213`), chuẩn hoá sự kiện, lọc từ, người xem giả
- `site/tet/`: game Gói Bánh Chưng Đón Tết. `index.html` cài đặt, `play.html` màn phát 1080x1920, `logic.js` luật, `play.js` hình và tiếng

## Thêm game mới
1. Tạo `site/<id>/` gồm `index.html` và `play.html`, dùng lại `shared/live.js` và `shared/site.css`.
2. Thêm ảnh `site/img/<id>.webp` (1280x800) và một mục trong `site/games.js`.

## Kiểm tra
- `node tools/sim-test.js`: luật game, combo quà, lọc từ
- `node tools/ws-test.js`: TikFinity giả nối vào màn phát (cần playwright-core, ws, biến CHS)
- `node tools/shots.js`: chụp màn hình

Ảnh vẽ bằng AI (`tools/draw-art.sh`, `tools/cut_art.py`). Nhạc và tiếng tạo bằng code. Phông Be Vietnam Pro (OFL).
