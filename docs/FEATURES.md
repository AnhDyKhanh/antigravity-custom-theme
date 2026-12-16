# Antigravity Custom Theme Skill v2.0 — Technical Reference

Complete specification of v2.0 architecture, Studio tabs, loopback media server, platform installation, troubleshooting, and repository layout. See [`../references/theme-schema.md`](../references/theme-schema.md) for the exact `themes.json` token schema and v2 config keys.

---

## v2.0 Architecture & Core Capabilities

- **Zero Live Blur Architecture (60fps Scroll):** Uses pre-baked offscreen canvas glass (`syncPrebakedGlass`) and gradient scrims instead of CSS `backdrop-filter: blur()`, preventing Electron/GPU scroll jank.
- **Zero-Python Build Pipeline:** `scripts/build_payload.mjs` bundles all 7 modular `engine/*.js` modules plus inline SVG/raster assets using pure **Node.js >= 22** (no `npm install`, no Python required). `scripts/build_payload.py` remains available for optional Pillow `>2560px` auto-WebP downscaling.
- **Bilingual English & Vietnamese (`EN | VI`):** Instant live `EN | VI` switcher in the Studio header (`language: "en" | "vi"`) translating all Studio tabs, sidebar trigger, FX labels, and Companion quips, plus bilingual CLI support in `agy-theme.bat` (`[5]`/`[L]` toggle or `--lang vi`) and `scripts/doctor.js` (`--lang vi` / `AGY_LANG=vi`).
- **Unified L-Glass + Split-Browser Safe:** Automatically detects Antigravity's split embedded Chromium view (`data-has-browser-hole`) and cuts an `evenodd` `clip-path` window across the shell, FX canvas, and video wallpaper so embedded pages stay crystal sharp.

---

## Native `<dialog>` 3-Tab Custom Theme Studio

Open via the **Custom theme** sidebar button (above **Settings**) or **`Ctrl + Alt + T`** (Windows/Linux) / **`Cmd + Option + T`** (macOS).

### 1. Appearance Tab

- **5 Built-In Dark & Light Presets:** `WLOP Cosmic`, `Midnight Obsidian`, `Porcelain Daylight`, `Tokyo Neon`, and `Matcha Zen`.
- **Wallpapers & Video:** Wallpaper dimming, pre-baked blur slider, custom image upload, or **local `.mp4` / `.webm` / animated `.webp` video** wallpaper.
- **Auto-Match Colors:** `64x64` canvas color quantizer automatically deriving cohesive theme accents while enforcing **WCAG >= 4.5:1** text contrast.
- **Personalization:** Custom user/agent avatars, typography controls, and **Auto Day/Night** (`prefers-color-scheme`) preset pairing.

### 2. Motion & FX Tab *(Opt-In, OFF by default = 0% CPU/GPU)*

- **Ambient Particles (30fps-capped):** `Stardust`, `Sakura`, `Snowfall`, `Cyber Rain`, and GPU `Aurora Drift`.
- **Composer FX:** Composer Living Aura and Typing Sparks.
- **Power & Accessibility:** Auto-pauses when the window is hidden or under `prefers-reduced-motion: reduce`, plus a dedicated **WCAG 2.2.2 Pause** toggle.

### 3. Companion & Packs Tab *(Opt-In, OFF by default = 0 DOM nodes)*

- **3 Anime Chibi 2D Illustrated Packs:** `Lumina` (`lumina_chibi`), `Sakura Kitsune` (`kitsune_miko`), and `Kuro-Neko` (`astral_neko`) — 4 transparent poses each (`idle`, `working`, `done`, `sleeping`), served read-only via `/assets/companions/...`.
- **Cel-Shaded Chibi SVG Presets:** `Astro Cat`, `Cyber Fox`, and `Cosmic Wisp`.
- **Cel-Shaded Chibi SVG Character Builder (`companionPreset: "builder"`):**
  - Mix & match `body` (6), `ears` (6), `eyes` (6), `mouth` (5), and `accessory` (7) with custom body/accent/cheek colors.
  - 4 starter templates (`Mochi`, `Kitsune`, `Bit-Bot`, `Wisp`), Randomize, 5 live expression previews (`Idle`, `Thinking`, `Done`, `Sleep`, `Poke`), and custom quips.
- **Custom Sprites & Motion:** 3-slot Custom Sprites, `44`–`128px` sizing (default `68px`), Disney Squash & Stretch animations, and live `working -> done -> idle -> sleeping -> poke` reactions.
- **Theme Pack I/O:** Full `.agytheme.json` export/import preserving `language`, `companionChar`, palette overrides, and FX settings.

---

## Loopback Tokenized Media & Asset Server

`daemon/theme_daemon.js` binds an internal loopback HTTP server on `127.0.0.1:0` guarded by a per-session 192-bit token:

- **User Media (`user_media/`, gitignored):** Streams uploaded local `.mp4`/`.webm`/animated sprites with HTTP **`206 Partial Content`** Range support (50 MB cap), keeping `localStorage` and `dist/theme_payload.js` lean.
- **Bundled Companion Packs (`assets/companions/`):** Read-only `GET`/`HEAD /assets/...` with strict subpath allowlist, `Cache-Control: private, max-age=86400`, and `405` on mutating methods.

---

## Platform Installation & Removal

### Prerequisites

- **Antigravity** running with CDP debugging port active (`DevToolsActivePort`).
- **Node.js >= 22** (uses native `globalThis.WebSocket`, zero `npm install` needed).
- *(Optional)* **Python 3.9+ with Pillow** if authoring raw `>2560px` wallpapers via `scripts/build_payload.py`.

### Windows

Double-click **`agy-theme.bat`** for the bilingual EN/VI interactive menu (`Install/Repair`, `Rebuild Payload`, `Doctor Check`, `Uninstall`, `[5]`/`[L]` Language Toggle), or run non-interactively:

```bat
agy-theme.bat --install
agy-theme.bat --doctor --lang vi
agy-theme.bat --build
agy-theme.bat --uninstall
```

Or run PowerShell directly:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/install-win.ps1
```

This creates a hidden Startup launcher (`AntigravityCustomTheme.lnk`), patches `--remote-debugging-port=0` on Antigravity shortcuts, builds `dist/theme_payload.js` if missing, and attaches silently. Pass `-NoStartup` for current-session only.

### macOS & Linux

```bash
bash scripts/install-unix.sh
```

- **macOS:** Installs `~/Library/LaunchAgents/io.antigravity.custom-theme.plist`.
- **Linux:** Installs a `systemd --user` service (or falls back to `nohup`).
- Supports `--foreground`, `stop`, and `status` subcommands. Override `DevToolsActivePort` anytime with `AGY_PORT_FILE=/path/to/DevToolsActivePort`.

> **Platform Testing Note:** Windows (`install-win.ps1`, CDP hot-reload, doctor, uninstall) is verified live against Antigravity on Windows 11. macOS (`launchd`) and Linux (`systemd --user`) scripts are implemented and syntax-verified.

### Clean Uninstall

```bash
node scripts/uninstall.js
```

Removes auto-start shortcuts/services, stops the background daemon, and immediately restores Antigravity's default styling on open windows.

---

## Troubleshooting: 5-Layer Doctor CLI & Antigravity Updates

Run **`node scripts/doctor.js`** (or `node scripts/doctor.js --lang vi`) to diagnose all 5 layers:

1. Node.js version & compiled `dist/theme_payload.js` integrity
2. Antigravity process & shortcut `--remote-debugging-port=0` flags
3. `DevToolsActivePort` discovery
4. Background daemon PID & log health
5. Live CDP connection & DOM selector assertions

### Theme Disappeared After Antigravity v2.33.0+ Update

Starting with **Antigravity v2.33.0+**, Antigravity no longer creates `DevToolsActivePort` unless launched with `--remote-debugging-port=0`, and its auto-updater restarts `Antigravity.exe --updated` without shortcut flags.

- **Windows:**
  1. Re-run `agy-theme.bat --install` (or `powershell -ExecutionPolicy Bypass -File scripts/install-win.ps1`) to re-patch `--remote-debugging-port=0` onto `Antigravity.lnk` shortcuts.
  2. **Quit Antigravity completely** (right-click the System Tray icon -> **Quit**) and reopen from the **Start Menu**.
  3. If using a **Taskbar pin**, **Unpin** the old icon and re-pin it from the Start Menu `Antigravity` shortcut so the flag is preserved.
- **macOS / Linux:**
  - Start Antigravity with `--remote-debugging-port=0` (`open -a Antigravity --args --remote-debugging-port=0` on macOS, or append `--remote-debugging-port=0` to `Exec=` in your Linux `.desktop` entry).

---

## Repository Structure

```text
antigravity-custom-theme-skill/
├── SKILL.md                    # Agent skill definition & workflow
├── README.md                   # Quick overview & showcase
├── LICENSE                     # MIT
├── agy-theme.bat               # Interactive Windows menu & CLI launcher
├── docs/
│   ├── FEATURES.md             # Deep v2.0 specs, troubleshooting & layout (this file)
│   └── screenshots/            # Preset preview images
├── references/
│   └── theme-schema.md         # themes.json schema, v2 config keys & DOM notes
├── assets/
│   └── companions/             # Bundled 2D Anime Chibi sprite packs (lumina_chibi, kitsune_miko, astral_neko)
├── themes/
│   ├── themes.json             # 5 built-in Dark/Light presets
│   └── assets/                 # Wallpapers & SVG stickers/corners
├── engine/
│   ├── i18n.js                 # Bilingual EN/VI dictionary & localized companion quips
│   ├── palette.js              # Auto-Match Colors quantizer + WCAG >= 4.5 solver
│   ├── char_builder.js         # Cel-Shaded Chibi SVG Character Builder
│   ├── fx_ambient.js           # Opt-in 30fps Ambient Motion, Video & Typing Sparks
│   ├── companion.js            # Opt-in Reactive Agent Companion
│   ├── studio.js               # Native <dialog> 3-tab Studio + EN/VI switcher + .agytheme.json I/O
│   └── core.js                 # Zero-Live-Blur CSS builder, media URL helpers & orchestrator
├── daemon/
│   └── theme_daemon.js         # Cross-platform CDP injector, loopback media & /assets/ server
├── scripts/
│   ├── build_payload.mjs       # Primary pure Node.js (>=22) multi-module bundler
│   ├── build_payload.py        # Optional Python + Pillow >2K WebP bundler
│   ├── process_sprites.py      # Pillow 2x2 chroma-key slicer & transparent WebP exporter
│   ├── doctor.js               # 5-layer cross-platform health diagnostic CLI
│   ├── verify_cdp.js           # Live CDP diagnostic & assertion check
│   ├── install-win.ps1         # Windows Startup launcher & shortcut patcher
│   ├── install-unix.sh         # macOS LaunchAgent / Linux systemd user setup
│   └── uninstall.js            # Clean cross-platform removal
├── user_media/                 # Gitignored local uploaded videos/sprites
└── dist/                       # Gitignored compiled runtime output
```
