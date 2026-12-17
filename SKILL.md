---
name: antigravity-custom-theme
description: Use when the user wants to customize, install, update, or troubleshoot the slim Antigravity App (Agent Manager) wallpaper/glass theme on Windows — image/video background, dim/blur/glass sliders, auto palette from image, dark/light presets.
---

# Antigravity Custom Theme (slim)

Fork rút gọn của giakietdev/antigravity-custom-theme-skill (MIT), Windows-first. Phạm vi cố ý nhỏ: hình nền ảnh/video, dim/blur/glass, auto palette, 2 preset, panel tiếng Việt. Không thêm companion, FX hạt/aurora, avatar, font, theme pack hay preset mới nếu user không yêu cầu rõ.

## Repository Layout

- `engine/core.js` — áp theme CSS, video nền, nút sidebar/settings, trạng thái + khôi phục. Module cuối trong payload; gắn helper lên `AGY.*` trước `boot()`.
- `engine/studio.js` — panel tiếng Việt, đăng ký `AGY.mod.studio = { open, close, toggle, sync, destroy }`. `sync()` phải cập nhật control tại chỗ, không render lại toàn bộ (tránh đứt slider đang kéo).
- `engine/palette.js` — `AGY.mod.palette.extractFromImage(url, cb)` dựng palette từ ảnh.
- `themes/themes.json` — đúng 2 preset, không asset nặng. Preset đầu tiên là mặc định (tối).
- `scripts/build_payload.mjs` — gộp themes + `palette,studio,core` thành `dist/theme_payload.js`. Chỉ Node >= 22, zero dependency.
- `daemon/theme_daemon.js` — inject qua CDP, lưu cấu hình, media server loopback có token.
- `scripts/doctor.js`, `scripts/install-win.ps1`, `scripts/uninstall.js`, `agy-theme.bat` — kiểm tra / cài / gỡ trên Windows.

## Workflow

1. Sửa engine/themes/scripts, giữ nguyên thứ tự module và bề mặt `AGY.mod.*`.
2. Trước khi xóa/tạo file: grep toàn repo mọi tham chiếu tới file đó, sửa/xóa tham chiếu trong cùng thay đổi, đọc lại file đã sửa.
3. Build payload bằng `node scripts/build_payload.mjs` khi user cho phép chạy build; daemon tự hot-reload khi `dist/theme_payload.js` đổi.
4. Kiểm tra bằng `node scripts/doctor.js` khi user cho phép; panel mở bằng `Ctrl+Alt+T`.
5. Không commit/push/merge/cài đặt khi user chưa cho phép cụ thể.

## Non-Negotiable Rules

- Media server chỉ bind `127.0.0.1`, luôn yêu cầu token, chỉ phục vụ `user_media/`; chặn traversal và symlink ra ngoài.
- Daemon chỉ ghi khóa cấu hình hợp lệ (xem `references/theme-schema.md`), có giới hạn kích thước.
- Không `backdrop-filter: blur()` trực tiếp trên vùng cuộn/shell (giật khi cuộn); blur kính dùng canvas nướng sẵn trong core.
- Trạng thái cũ của bản v2 (preset đã xóa, khóa companion/avatar/font/FX) phải được bỏ qua an toàn và bị xóa khi khôi phục mặc định, không làm crash.
- Giữ `LICENSE` và ghi nguồn repo gốc; không đưa tên cá nhân vào file repo.
- Không gọi mạng ra ngoài; mọi kết nối loopback.

## Troubleshooting: Theme Disappeared After Antigravity Update

1. Chạy `agy-theme.bat --doctor`, đọc bước FAIL đầu tiên.
2. Thiếu payload: `agy-theme.bat --build`. Daemon chết: `agy-theme.bat --start`.
3. CDP không kết nối: thoát hẳn Antigravity ở khay hệ thống, chạy `agy-theme.bat --install` để vá lại shortcut, mở lại từ Start Menu (taskbar pin cũ có thể thiếu cờ — bỏ pin và pin lại).
4. Vẫn không inject: kiểm tra `daemon.log`, đảm bảo Antigravity đang chạy với `--remote-debugging-port=0`.
