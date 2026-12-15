---
name: antigravity-custom-theme
description: Use when the user wants to design, customize, install, update, or troubleshoot an Antigravity IDE or Manager visual theme from a wallpaper image, color palette, aesthetic mood, ambient motion effect, or interactive companion preset.
---

# Antigravity Custom Theme Skill (v2.0)

Creates and applies modular, zero-dependency glassmorphic themes (static or local video wallpapers, cohesive Dark/Light palettes, Auto-Match Colors, opt-in Ambient Motion FX, reactive Agent Companion, native `<dialog>` Studio, pre-baked glass panels, and split-browser-safe overlays) to Antigravity without modifying application binaries.

## Repository Layout

- `themes/themes.json` — 5 built-in Dark/Light presets (`WLOP Cosmic`, `Midnight Obsidian`, `Porcelain Daylight`, `Tokyo Neon`, `Matcha Zen`).
- `themes/assets/` — Raster wallpapers (`.webp`/`.png`/`.jpg`) and SVG stickers/corner flourishes.
- `assets/companions/` — Bundled 2D Anime Chibi illustrated companion packs (`lumina_chibi`, `kitsune_miko`, `astral_neko`, each with `idle.webp`, `working.webp`, `done.webp`, `sleeping.webp`) served read-only by `daemon/theme_daemon.js` at `/assets/companions/...` (not inlined into `dist/theme_payload.js`).
- `engine/` — 7 modular client runtime files bundled into a single leak-free IIFE:
  - `engine/i18n.js` — Bilingual EN/VI dictionary (`language: "en" | "vi"`), `AGY.t()` interpolation, and localized Companion poke/done quips.
  - `engine/palette.js` — Auto-Match Colors (`64x64` canvas quantizer + WCAG >= 4.5:1 contrast solver).
  - `engine/char_builder.js` — Cel-Shaded Chibi SVG Character Builder (`128x128` viewBox, `companionPreset: "builder"`, `companionChar` with `body`, `ears`, `eyes`, `mouth`, `accessory`, `bodyColor`, `accentColor`, `cheekColor`, `customQuips`, state-driven `.agy-expr-*` expressions, 4 starter templates, and Randomize).
  - `engine/fx_ambient.js` — Opt-in 30fps Ambient Motion (`stardust`, `sakura`, `snow`, `cyber_rain`, `aurora`), local `<video>` wallpaper layer, typing sparks, WCAG pause button (`Off` = 0% CPU/GPU).
  - `engine/companion.js` — Opt-in reactive Agent Companion supporting 3 Anime Chibi 2D packs (`lumina_chibi`, `kitsune_miko`, `astral_neko`), Cel-Shaded Chibi SVG presets (`astro_cat`, `cyber_fox`, `cosmic_wisp`), `builder`, or 3-slot custom sprites, with `44`–`128px` sizing (default `68px`), Disney Squash & Stretch animations, and live Antigravity `working`/`done`/`idle`/`sleeping`/`poke` DOM reactions (`Off` = 0 DOM nodes).
  - `engine/studio.js` — Native `<dialog closedby="any">` 3-tab Custom Theme Studio (`Appearance`, `Motion & FX`, `Companion & Packs`) with live `EN | VI` header switcher, Anime Chibi thumbnail picker, 120×120 live Character Builder preview (`idle`/`working`/`done`/`sleeping`/`poke`), and `.agytheme.json` export/import (including `language` and `companionChar`).
  - `engine/core.js` — Orchestrator, `AGY.resolveAssetUrl()` / `AGY.resolveMediaUrl()`, Zero-Live-Blur L-glass CSS builder, split-browser hole cutout, typography/day-night sync, resilient sidebar trigger (`[data-testid="settings-button"]`), and `Ctrl+Alt+T` / `Cmd+Option+T` shortcut.
- `scripts/build_payload.mjs` — **Primary zero-dependency Node.js >= 22 bundler** (`themes/themes.json` + 7 `engine/*.js` modules -> gitignored `dist/theme_payload.js`).
- `scripts/build_payload.py` — Optional Python multi-module bundler preserving Pillow `>2560px` / `256px` WebP downscaling.
- `daemon/theme_daemon.js` — Cross-platform Node.js >= 22 CDP injector + loopback-only (`127.0.0.1:0`) tokenized HTTP Range media server serving gitignored `user_media/` and read-only `/assets/companions/...` sprite packs.
- `scripts/doctor.js` — 5-layer cross-platform bilingual EN/VI diagnostic CLI (`node scripts/doctor.js [--lang vi]`).
- `scripts/verify_cdp.js`, `scripts/install-win.ps1`, `scripts/install-unix.sh`, `scripts/uninstall.js`, `agy-theme.bat` — Live CDP verification, bilingual EN/VI Windows launcher (`--lang vi`, `[5]`/`[L]` toggle), OS setup, and clean removal.
- `references/theme-schema.md` — Exact `themes.json` schema, v2 config keys, contrast rules, and Antigravity selector notes.

## Workflow

1. **Gather aesthetic & inspect image**
   - Ask briefly for any missing intent only if ambiguous (mood: cozy warm, cyberpunk neon, anime cel, cosmic gold, minimalist pure-CSS gradient, light daylight glass, etc.).
   - If the user provides an image with an unwanted corner watermark/signature, clean/crop it cleanly before staging.
2. **Design cohesive tokens (Dark or Light Glass)**
   - Read `references/theme-schema.md` for every `themes.json` key.
   - Extract dominant & accent colors from the image to populate `primary`, `secondary`, `overlayRgb`, `bg`, `frameBg`, `sidebarBg`, `aiCardBg`, `headerBg`, `inputCardBg`, and `modalBg` with crisp readable contrast (>= 4.5:1 for text/pills).
   - For bright/daytime/pastel wallpapers, set `"isLight": true` with high-contrast dark ink (`uiTextColor`, `pillTextColor`) and light frosted `aiCardBg`/`overlayRgb`.
   - When the user wants matching chat avatars (or provides character/themed artwork), also craft or crop square `userAvatar` & `agentAvatar` assets and custom `sticker`/`cornerSvg` flourishes.
3. **Stage assets & edit `themes/themes.json`**
   - Save wallpaper under `themes/assets/<slug>.webp` (or `.png`), optional SVG stickers/corners, and optional `userAvatar` / `agentAvatar` files under `themes/assets/`.
   - Add a new entry in `themes/themes.json` referencing `"assets/<filename>"` (keep existing sample presets unless asked to remove them).
   - Never hardcode personal OS paths in JSON, JS, or scripts.
4. **Compile & syntax-check payload**
   - Run `node scripts/build_payload.mjs` (zero Python needed; use `python scripts/build_payload.py` only when you want Pillow `>2560px` auto-downscaling).
   - Run `node --check dist/theme_payload.js` to ensure zero syntax issues.
5. **Run / hot-reload daemon**
   - **Windows:** `powershell -ExecutionPolicy Bypass -File scripts/install-win.ps1` (or `agy-theme.bat --install`)
   - **macOS / Linux:** `bash scripts/install-unix.sh` (or `--foreground` for interactive testing)
   - If the daemon is already running, rebuilding `dist/theme_payload.js` triggers automatic hot-reload via `fs.watch`.
6. **Verify live via CDP & Doctor**
   - Run `node scripts/verify_cdp.js` and `node scripts/doctor.js` while Antigravity is open.
   - Confirm `themeActive: true`, `hasLiveBlurRule: false`, `settingsTriggerPresent: true`, `studioDialogReady: true`, and `mediaApiReady: true` before reporting success.

## Non-Negotiable Architecture Rules

- **Zero Live Blur:** Never add CSS `backdrop-filter: blur(...)` to `.agy-shell`, `.agy-chat-frame`, or scrollable panes — Electron scrolling drops frames badly under live blur. `engine/core.js` pre-bakes blurred canvas textures (`syncPrebakedGlass`) instead.
- **0% Idle Overhead (Opt-In FX & Companion):** Ambient Motion (`ambientFx: "off"`) and Agent Companion (`companionEnabled: false`) default to OFF so fresh installs add zero canvas/animation cost until toggled on in Studio (`Ctrl+Alt+T`).
- **Data-Only Theme Authoring:** Add themes in `themes/themes.json` + `themes/assets/`. Leave `engine/*.js` untouched unless Antigravity changes its upstream DOM selectors.
- **Split Browser Cutout:** Never paint opaque overlays over the right-side browser pane; keep `data-has-browser-hole` + `evenodd` `clip-path` behavior intact across shell, FX canvas, and video layers.
- **No Personal Data Leakage:** Check modified files for absolute user paths or personal `theme_config.json` / `user_media/` state before committing.

## Troubleshooting: Theme Disappeared After Antigravity Update

Run `node scripts/doctor.js` first — it pinpoints which of the 5 layers failed and prints a 1-line fix.

Antigravity v2.33.0+ no longer opens `DevToolsActivePort` by default when launched without `--remote-debugging-port=0`, and its auto-updater relaunches `Antigravity.exe --updated` directly (which can also reset shortcuts).

- **Windows:**
  1. Re-run `agy-theme.bat --install` (or `powershell -ExecutionPolicy Bypass -File scripts/install-win.ps1`) — it patches `--remote-debugging-port=0` onto `Antigravity.lnk` shortcuts (Desktop, Start Menu, Startup, Taskbar).
  2. **Quit Antigravity completely** (System Tray -> Quit, not just closing the window) and reopen from **Start Menu**.
  3. If you launch from a **Taskbar pin**, unpin the old icon and re-pin it from the Start Menu `Antigravity` shortcut (direct `.exe` pins drop shortcut arguments).
- **macOS / Linux:**
  - Launch Antigravity with `--remote-debugging-port=0` (e.g., `open -a Antigravity --args --remote-debugging-port=0` on macOS, or add `--remote-debugging-port=0` to the `Exec=` line in your `.desktop` launcher on Linux).
