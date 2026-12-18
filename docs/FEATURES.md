# Antigravity Custom Theme (slim) — Tài liệu kỹ thuật

Bản rút gọn, Windows-first. Chỉ giữ: hình nền ảnh/video, dim/blur/glass, auto palette, 2 preset, panel tiếng Việt, daemon CDP, doctor, cài/gỡ trên Windows.

## Kiến trúc

| Thành phần | Vai trò |
| --- | --- |
| `themes/themes.json` | 2 preset (Midnight Obsidian, Porcelain Daylight), không asset nặng |
| `engine/palette.js` | Trích màu từ ảnh, dựng palette đạt tương phản WCAG |
| `engine/studio.js` | Panel tiếng Việt (`Ctrl+Alt+T`): preset, ảnh/video, slider, auto palette, khôi phục |
| `engine/core.js` | Áp theme CSS, video nền, nút sidebar/settings, lưu trạng thái, khôi phục |
| `scripts/build_payload.mjs` | Gộp themes + 3 module engine thành `dist/theme_payload.js` (Node >= 22, zero dependency) |
| `daemon/theme_daemon.js` | Inject payload qua CDP, lưu `theme_config.json`, media server loopback có token |
| `scripts/doctor.js` | Kiểm tra Node/payload, CDP, daemon, cấu hình, inject + hàm khôi phục |
| `scripts/install-win.ps1` | Build payload, vá shortcut Antigravity, tạo startup shortcut, chạy daemon |
| `scripts/uninstall.js` | Xóa startup, dừng daemon, gỡ theme khỏi cửa sổ đang mở |
| `agy-theme.bat` | Menu/lệnh: install, start, stop, build, doctor, uninstall |

Thứ tự module trong payload: `palette.js` → `studio.js` → `core.js`. Các module chia sẻ qua object `AGY` (`AGY.THEMES`, `AGY.mod.*`, helper do core gắn vào `AGY.*` trước khi boot).

## Panel

- Kích thước cố định (`min(720px, calc(100vw - 32px))` × `min(600px, calc(100vh - 48px))`), căn giữa màn hình, cuộn bên trong khi cửa sổ thấp, có hiệu ứng mở nhẹ 200ms giống modal Settings (tôn trọng `prefers-reduced-motion`).
- Công tắc tổng "Bật giao diện tùy chỉnh": khi tắt sẽ ẩn toàn bộ tùy chọn phía dưới (chỉ giữ tiêu đề, công tắc tổng và nút đóng); khi bật mới hiển thị các tùy chọn còn lại.
- Hàng "Chế độ theme" dạng segmented gồm 3 chế độ (`themeMode`): **Midnight Obsidian**, **Porcelain Daylight**, và **Ảnh/video tùy chỉnh** (`custom`). Chuyển chế độ áp theme ngay mà không xóa ảnh/video/palette tùy chỉnh đã lưu.
- Ở chế độ **Midnight Obsidian** / **Porcelain Daylight**: chỉ hiện slider độ đậm panel (glass) 20–100% và nút "Khôi phục mặc định".
- Ở chế độ **Ảnh/video tùy chỉnh**: có switch **Kiểu nền** (`bgType`: **Ảnh** | **Video**, mặc định **Ảnh**). Chọn **Ảnh** hiện hàng Ảnh nền (nén tối đa 2560px WebP; có preview + nút icon thùng rác đỏ) và mục "Tự lấy màu từ ảnh" + "Lấy màu ngay"; chọn **Video** hiện hàng Video nền (tải lên `user_media/`, tối đa 50 MB; có preview + nút icon thùng rác đỏ) và ẩn điều khiển tự lấy màu kèm ghi chú. Chuyển đổi Ảnh/Video không xóa file đã lưu. Các slider độ tối nền 15–92%, độ mờ kính (blur) 0–16px, độ đậm panel (glass) 20–100% và nút khôi phục mặc định hiển thị ở cả hai kiểu. Màu nhấn của nút segmented đang chọn, checkbox và slider tự động đồng bộ theo màu chủ đạo (`primary`) của preset hoặc palette trích từ ảnh nền.
- "Khôi phục mặc định": xóa cấu hình (kể cả khóa của bản cũ), xóa video đã tải, bật lại giao diện và đưa về chế độ preset tối.

Blur là blur "nướng sẵn" trên canvas cho vùng header/sidebar khi có ảnh nền ở chế độ Ảnh/video tùy chỉnh, không dùng `backdrop-filter` trực tiếp trên vùng cuộn để tránh giật.

## Daemon và bảo mật

- Media server chỉ bind `127.0.0.1` cổng ngẫu nhiên, yêu cầu token ngẫu nhiên 48 ký tự hex (so khớp timing-safe), CORS chỉ cho origin loopback.
- Tên file media phải khớp allowlist ký tự + đuôi file; chặn path traversal và symlink trỏ ra ngoài `user_media/`.
- Upload giới hạn 50 MB, ghi file tạm rồi rename.
- Cấu hình từ trang (`agySaveThemeConfig`) chỉ được ghi các khóa hợp lệ (`themeEnabled`, `themeMode`, `bgType`, `themeName`, `dimming`, `wpEnabled`, `customWp`, `glassBlur`, `glassOpacity`, `customPalette`, `customVideo`, `autoPalette`), tối đa 10 MB.
- Daemon kết nối CDP qua `DevToolsActivePort`, chỉ inject vào page target của Antigravity, tự inject lại khi điều hướng hoặc payload thay đổi. Khi Antigravity chưa mở, daemon theo dõi thư mục chứa `DevToolsActivePort` bằng `fs.watch` để inject ngay khi app mở, kèm quét dự phòng 30 giây; khi app đang mở, quét 2 giây để bắt cửa sổ mới.
- Không gọi mạng ra ngoài; mọi kết nối đều loopback.

Lưu ý: cờ `--remote-debugging-port=0` trên shortcut Antigravity mở CDP cho mọi tiến trình local của cùng user. Đây là cơ chế bắt buộc của cách inject này; gỡ cài đặt không tự xóa cờ đó.

## Cài đặt / gỡ (Windows)

`agy-theme.bat --install` chạy `scripts/install-win.ps1`: kiểm tra Node >= 22, build payload nếu thiếu, dừng daemon cũ (chỉ khi PID đúng là `theme_daemon.js`), tạo `silent-start.vbs`, vá mọi shortcut trỏ tới `Antigravity.exe` thêm `--remote-debugging-port=0`, tạo startup shortcut `AntigravityCustomTheme.lnk` (trừ khi `-NoStartup`), rồi chạy daemon ẩn.

`agy-theme.bat --uninstall` chạy `scripts/uninstall.js`: xóa startup shortcut + `silent-start.vbs`, dừng daemon (kiểm tra command line trước khi kill), gọi `window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__()` trên các cửa sổ đang mở. File `theme_config.json`, `dist/` và `user_media/` được giữ lại để cài lại không mất cấu hình; xóa thư mục repo nếu muốn sạch hoàn toàn.

macOS/Linux không còn script cài đặt trong bản slim; daemon/doctor/uninstall vẫn giữ đường dẫn port file và dọn auto-start cũ, nhưng không được hỗ trợ chính thức.

## Doctor

`node scripts/doctor.js [--json]` kiểm tra 5 bước: Node + payload, CDP, daemon, `theme_config.json`, và trạng thái inject/panel/khôi phục trong DOM. Mã thoát 1 nếu có FAIL.

## Cấu trúc repo

```text
agy-theme.bat
daemon/theme_daemon.js
docs/FEATURES.md
engine/{core,palette,studio}.js
references/theme-schema.md
scripts/{build_payload.mjs,doctor.js,install-win.ps1,uninstall.js}
themes/themes.json
README.md  SKILL.md  LICENSE
```
