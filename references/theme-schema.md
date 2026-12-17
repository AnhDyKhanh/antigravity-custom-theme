# Schema: `themes/themes.json` và cấu hình runtime (slim)

## Preset (`themes/themes.json`)

Object keyed theo tên preset; preset đầu tiên là mặc định. Bản slim chỉ có 2 preset không kèm asset: `Midnight Obsidian` (tối) và `Porcelain Daylight` (sáng, `isLight: true`).

Trường màu được core dùng (mọi trường đều tùy chọn, core có fallback):

| Trường | Ý nghĩa |
| --- | --- |
| `concept` | Mô tả ngắn |
| `isLight` | Preset sáng (đổi màu chữ/pill mặc định) |
| `primary`, `secondary` | Màu nhấn |
| `glow`, `secondaryGlow` | Quầng sáng nền |
| `bg`, `frameBg` | Gradient khung bubble/composer |
| `textColor`, `uiTextColor`, `uiMutedColor` | Màu chữ |
| `borderColor`, `innerBorder` | Viền |
| `clearBackdrop`, `overlayRgb`, `bgPosition`, `pureBg` | Lớp phủ và nền khi không có ảnh |
| `sidebarBg`, `sidebarHoverBg`, `sidebarEnhanceText` | Sidebar |
| `aiCardBg`, `aiCardBorder` | Thẻ trả lời của agent + side panel |
| `headerBg`, `headerBorder`, `unifiedGlass` | Titlebar và kính hợp nhất header/sidebar |
| `btnBg`, `inputGlassBg`, `inputCardBg` | Nút và ô nhập |
| `modalBg`, `modalHeaderBg`, `cardBg`, `cardSelectedBg` | Modal/panel |
| `pillBg`, `pillHoverBg`, `pillTextColor`, `pillBorder` | Pill trong composer |
| `wallpaper` | Đường dẫn tương đối trong `themes/` hoặc URL/data URI; build sẽ nhúng file local thành data URI. Bản slim để trống |

Giá trị màu đưa vào CSS phải là màu/gradient hợp lệ; palette tự động được core lọc qua `sanitizePalette` (chặn `;{}<>`, `url(`, `expression(`, `@import`).

## Cấu hình runtime (`theme_config.json` + localStorage)

Daemon chỉ persist các khóa sau; khóa lạ (kể cả của bản v2) bị bỏ qua khi đọc/ghi:

| Khóa | Kiểu | Mặc định | Ghi chú |
| --- | --- | --- | --- |
| `themeName` | string | preset đầu tiên | Tên không tồn tại → fallback preset tối |
| `dimming` | number 15–92 | 69 | Độ tối nền (%) |
| `wpEnabled` | boolean | true | Bật/tắt hình nền |
| `customWp` | string | `""` | Data URI ảnh nền đã nén |
| `glassBlur` | number 0–16 | 3 | Blur kính (px) |
| `glassOpacity` | number 20–100 | 100 | Độ đậm panel (%), áp bằng `color-mix` |
| `customPalette` | object/null | null | Palette trích từ ảnh, cùng trường màu như preset |
| `customVideo` | string | `""` | Tên file video trong `user_media/` |
| `autoPalette` | boolean | false | Tự trích màu khi đổi ảnh |

localStorage dùng cùng khóa logic với tiền tố `agy_*_v3/v4/v5` trong `engine/core.js`. "Khôi phục mặc định" xóa cả khóa hiện tại lẫn khóa legacy của bản v2.

## Build

`node scripts/build_payload.mjs [--themes <path>] [--out <path>] [--engine-dir <dir>] [--no-minify]`

- Đọc `themes/themes.json`, nhúng `wallpaper` local thành data URI nếu có.
- Gộp `engine/palette.js`, `engine/studio.js`, `engine/core.js` theo thứ tự vào một IIFE với `const THEMES = {...}` và `const AGY = { THEMES, mod: {} }`.
- Minify an toàn: bỏ comment/dòng trống ngoài string/template literal.

## Media server (daemon)

Loopback `127.0.0.1`, token qua query `?t=` hoặc header `X-Agy-Token`:

- `POST /upload?name=<file>` — tải media (mp4/webm/webp/gif/png/jpg/jpeg, tối đa 50 MB) vào `user_media/`.
- `GET|HEAD /media/<file>` — phục vụ file, hỗ trợ HTTP Range cho video.
- `DELETE /media/<file>` — xóa file.

Tên file phải khớp `^[a-zA-Z0-9._-]{1,120}$`, không traversal, symlink trỏ ra ngoài `user_media/` bị chặn.

## DOM targets chính

`.agy-shell`, `.bg-sidebar`, `[data-testid="settings-button"]`, `[data-testid="agent-response"]`, `.agy-user-bubble-frame`, `.surface-composer`, `[data-side-panel-body="true"]`, `[class*="@container/titlebar"]`, `.settings-modal-container`. Hàm global: `window.__ANTIGRAVITY_OPEN_THEME_MODAL__`, `window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__`, `window.__ANTIGRAVITY_GET_THEME_STATE__`, `window.__ANTIGRAVITY_APPLY_CUSTOM_THEME__`.
