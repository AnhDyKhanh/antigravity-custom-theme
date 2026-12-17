# Antigravity Custom Theme (slim)

Đổi ảnh/video nền và màu giao diện cho **Antigravity App (Agent Manager)** trên Windows — bản rút gọn của [giakietdev/antigravity-custom-theme-skill](https://github.com/giakietdev/antigravity-custom-theme-skill) (MIT).

Giữ lại đúng phần cần dùng:

- Ảnh hoặc video (`.mp4`/`.webm`) làm hình nền.
- Slider độ tối nền, độ mờ kính (blur) và độ đậm panel (glass).
- Tự lấy màu chủ đạo từ ảnh nền (auto palette).
- 2 preset dự phòng: **Midnight Obsidian** (tối) và **Porcelain Daylight** (sáng), không kèm ảnh nặng.
- Panel tiếng Việt mở bằng `Ctrl+Alt+T`, nút "Đổi giao diện" ở sidebar, hoặc trong Settings → Appearance.
- Bật/tắt hình nền và khôi phục mặc định ngay trong panel.

Đã cắt bỏ so với bản gốc: companion/nhân vật, hiệu ứng hạt/aurora, avatar, font chữ, theme pack, hầu hết preset và Studio 3 tab.

## Cách hoạt động

```text
themes/themes.json + engine/{palette,studio,core}.js
        │  scripts/build_payload.mjs (Node.js >= 22, không cần npm install)
        ▼
dist/theme_payload.js
        │  daemon/theme_daemon.js inject qua CDP (DevToolsActivePort)
        ▼
Antigravity App  +  media server loopback 127.0.0.1 (có token) cho video nền
```

Daemon chỉ nghe trên `127.0.0.1`, media server yêu cầu token ngẫu nhiên và chỉ phục vụ file trong `user_media/`. Cấu hình lưu ở `theme_config.json` (daemon chỉ ghi các khóa hợp lệ).

## Cài đặt (Windows)

Yêu cầu: Node.js >= 22 và Antigravity.

```bat
agy-theme.bat --install
```

Lệnh này build payload (nếu chưa có), vá shortcut Antigravity thêm cờ `--remote-debugging-port=0` (bắt buộc để daemon kết nối CDP), tạo shortcut khởi động cùng Windows và chạy daemon nền. Sau đó thoát hẳn Antigravity ở khay hệ thống rồi mở lại từ Start Menu.

Chạy `agy-theme.bat` không kèm tham số để mở menu: cài đặt / bật daemon / tắt daemon / doctor / gỡ cài đặt.

```bat
agy-theme.bat --start      :: bật daemon
agy-theme.bat --stop       :: tắt daemon
agy-theme.bat --doctor     :: kiểm tra sức khỏe
agy-theme.bat --build      :: build lại payload
agy-theme.bat --uninstall  :: gỡ cài đặt
```

## Sử dụng

Mở panel bằng `Ctrl+Alt+T` (hoặc nút "Đổi giao diện"), chọn ảnh/video, kéo slider, bật "Tự lấy màu từ ảnh" nếu muốn giao diện đổi màu theo ảnh. "Khôi phục mặc định" đưa mọi thứ về preset tối ban đầu và xóa video đã tải.

## Khi Antigravity cập nhật mà theme biến mất

Chạy `agy-theme.bat --doctor` để xem bước nào hỏng (Node/payload, CDP, daemon, cấu hình, inject). Thường chỉ cần cài lại bằng `agy-theme.bat --install` rồi mở lại Antigravity từ shortcut đã vá.

## Gỡ cài đặt

```bat
agy-theme.bat --uninstall
```

Lệnh này xóa shortcut khởi động, dừng daemon và gỡ theme khỏi các cửa sổ đang mở. Cờ `--remote-debugging-port=0` trên shortcut Antigravity được giữ nguyên (có thể đã có từ trước); nếu không muốn nữa, xóa thủ công trong Properties → Target của shortcut.

## Tài liệu thêm

- `docs/FEATURES.md` — mô tả kỹ thuật.
- `references/theme-schema.md` — schema preset và cấu hình.
- `SKILL.md` — hướng dẫn cho AI agent khi sửa repo này.

## License

MIT. Dựa trên [giakietdev/antigravity-custom-theme-skill](https://github.com/giakietdev/antigravity-custom-theme-skill); xem `LICENSE`.
