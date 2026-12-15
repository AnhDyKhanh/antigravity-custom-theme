<div align="center">

# Antigravity Custom Theme Skill v2.0

### Zero-Dependency 60fps Glassmorphic Theme Engine, Motion FX, Companion & AI Agent Skill for Antigravity

Turn any wallpaper, video loop, aesthetic mood, or color palette into a live, 60fps custom theme inside **Antigravity** — packaged as a pure **Node.js >= 22** cross-platform CDP theme suite and a drop-in **AI Agent Skill** (`SKILL.md`).

[![GitHub Stars](https://img.shields.io/github/stars/giakiet22102006/antigravity-custom-theme-skill?style=for-the-badge&logo=github&color=fbbf24)](https://github.com/giakiet22102006/antigravity-custom-theme-skill/stargazers)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522_(Zero_Deps)-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](#prerequisites)
[![Platform](https://img.shields.io/badge/OS-Win_%7C_macOS_%7C_Linux-6366f1?style=for-the-badge)](#2-install--run-the-daemon)

[**Preset Showcase**](#preset-showcase) &nbsp;|&nbsp; [**Architecture**](#architecture) &nbsp;|&nbsp; [**What's New in v2.0**](#features) &nbsp;|&nbsp; [**Quick Start**](#quick-start) &nbsp;|&nbsp; [**Doctor CLI**](#troubleshooting-doctor-cli--antigravity-updates) &nbsp;|&nbsp; [**Agent Skill**](#use-as-an-antigravity-skill-skillmd)

</div>

---

> Give your AI agent an image + vibe (*"cosmic violin gold on deep midnight"*, *"cozy Kyoto matcha"*, *"cyberpunk neon cyan"*), or open the built-in **Custom Theme Studio** (`Ctrl+Alt+T` / `Cmd+Option+T`) to auto-match colors, drop in a local `.mp4`/`.webm` background, toggle opt-in Ambient Motion FX, or dock a reactive Agent Companion — all with **Zero Live Blur** and **0% idle overhead**.

## Preset Showcase

5 built-in Dark & Light presets ready out of the box (2 Dark artwork/gradient + 1 Cyberpunk Dark + 2 Light Glass):

| Preset | Mode | Style |
| :--- | :---: | :--- |
| **WLOP Cosmic** | Dark | 2K Starlight Wallpaper + Custom SVG Ornaments (`themes/assets/wlop_cosmic_2k.webp`) |
| **Midnight Obsidian** | Dark | Zero-Image Pure CSS Deep Slate/Violet Gradient |
| **Porcelain Daylight** | Light | Crisp Alabaster & Sky Frosted Glass (`isLight: true`, `#0f172a` ink) |
| **Tokyo Neon** | Dark | Cyberpunk Deep Indigo (`#0b1026`) with Cyan `#22d3ee` & Magenta `#f472b6` Filigree |
| **Matcha Zen** | Light | Warm Paper & Kyoto Sage Low-Glare Reading Glass (`isLight: true`) |

<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/preset-wlop-cosmic.png" alt="WLOP Cosmic Preset Preview" /></td>
    <td width="50%"><img src="./docs/screenshots/preset-midnight-obsidian.png" alt="Midnight Obsidian Preset Preview" /></td>
  </tr>
  <tr>
    <td align="center"><b>WLOP Cosmic</b> — 2K Starlight Wallpaper + SVG Ornaments</td>
    <td align="center"><b>Midnight Obsidian</b> — Zero-Image Pure CSS Gradient</td>
  </tr>
</table>

<sub>Rendered directly from built-in <code>themes/themes.json</code> tokens &amp; <code>themes/assets/*</code>.</sub>

### Anime Chibi Companion Packs *(Opt-In)*

3 original Genshin / HSR-inspired 2D illustrated companions (4 transparent poses each: `idle`, `working`, `done`, `sleeping`), plus an upgraded Cel-Shaded Chibi SVG Builder:

<table>
  <tr>
    <td width="33%" align="center"><img src="./assets/companions/lumina_chibi/idle.webp" width="140" alt="Lumina — Starlight Mage Chibi" /></td>
    <td width="33%" align="center"><img src="./assets/companions/kitsune_miko/idle.webp" width="140" alt="Sakura Kitsune — Shrine Fox Chibi" /></td>
    <td width="33%" align="center"><img src="./assets/companions/astral_neko/idle.webp" width="140" alt="Kuro-Neko — Cyber Cat Chibi" /></td>
  </tr>
  <tr>
    <td align="center"><b>Lumina</b> (<code>lumina_chibi</code>)<br/><sub>Starlight Mage · Golden Hairpin &amp; Wand</sub></td>
    <td align="center"><b>Sakura Kitsune</b> (<code>kitsune_miko</code>)<br/><sub>Shrine Fox · Petals &amp; Red-White Haori</sub></td>
    <td align="center"><b>Kuro-Neko</b> (<code>astral_neko</code>)<br/><sub>Cyber Cat · Holo Glasses &amp; Mini Laptop</sub></td>
  </tr>
</table>

## Architecture

```mermaid
flowchart LR
    Input["themes/themes.json (5 Dark/Light)<br/>+ engine/{i18n,palette,char_builder,fx_ambient,companion,studio,core}.js"] --> Build["scripts/build_payload.mjs<br/>Pure Node 22 Zero-Dep Bundler"]
    Build --> Payload["dist/theme_payload.js<br/>Single-IIFE Self-Contained Runtime"]
    Payload --> Daemon["daemon/theme_daemon.js<br/>CDP Watcher + 127.0.0.1:0 Media Server"]
    Daemon --> Engine["Antigravity Renderer (Zero Live Blur)<br/>L-Glass · Split Hole · Native Dialog Studio · Opt-In FX & Companion"]
```

## Features

- **Zero Live Blur Architecture (60fps Scroll):** Uses pre-baked offscreen canvas glass (`syncPrebakedGlass`) and gradient scrims instead of CSS `backdrop-filter: blur()`, preventing Electron/GPU scroll jank.
- **Zero-Python Build Pipeline:** `scripts/build_payload.mjs` bundles all 7 modular `engine/*.js` modules + inline SVG/raster assets using pure **Node.js >= 22** (no `npm install`, no Python required; `scripts/build_payload.py` remains available for optional Pillow `>2560px` auto-WebP downscaling).
- **Bilingual English & Vietnamese (`EN | VI`):** Instant live `EN | VI` switcher in the Studio header (`language: "en" | "vi"`) translating all Studio tabs, sidebar trigger, FX labels, and Companion quips, plus bilingual CLI support in `agy-theme.bat` (`[5]`/`[L]` toggle or `--lang vi`) and `scripts/doctor.js` (`--lang vi` / `AGY_LANG=vi`).
- **Native `<dialog>` 3-Tab Custom Theme Studio (`Ctrl+Alt+T` / `Cmd+Option+T`):**
  - **Appearance:** 5 Dark/Light presets, wallpaper dimming & pre-baked blur, custom image or **local `.mp4`/`.webm`/animated `.webp` video** wallpaper, **Auto-Match Colors** (64x64 canvas quantizer enforcing WCAG >= 4.5:1 contrast), custom user/agent avatars, typography controls, and **Auto Day/Night** (`prefers-color-scheme`) pairing.
  - **Motion & FX (Opt-In, OFF by default = 0% CPU/GPU):** 30fps-capped `Stardust`, `Sakura`, `Snowfall`, `Cyber Rain`, and GPU `Aurora Drift`, plus Composer Living Aura and Typing Sparks — auto-pauses when hidden or under `prefers-reduced-motion: reduce`, with a WCAG 2.2.2 Pause toggle.
  - **Companion & Packs (Opt-In, OFF by default = 0 DOM nodes):** Reactive Agent Companion with **3 Anime Chibi 2D Illustrated Packs** (`Lumina` `lumina_chibi`, `Sakura Kitsune` `kitsune_miko`, `Kuro-Neko` `astral_neko` — 4-pose transparent WebP packs served read-only via `/assets/companions/...`), **Cel-Shaded Chibi SVG presets** (`Astro Cat`, `Cyber Fox`, `Cosmic Wisp`), an upgraded **Cel-Shaded Chibi SVG Character Builder** (`companionPreset: "builder"`), and 3-slot Custom Sprites — all supporting `44`–`128px` sizing (default `68px`), Disney Squash & Stretch animations, and live `working -> done -> idle -> sleeping -> poke` reactions. The interactive **Character Builder** lets you mix & match `body` (6), `ears` (6), `eyes` (6), `mouth` (5), `accessory` (7), custom body/accent/cheek colors, 4 starter templates (`Mochi`, `Kitsune`, `Bit-Bot`, `Wisp`), Randomize, 5 live expression previews (`Idle`, `Thinking`, `Done`, `Sleep`, `Poke`), and custom quips — all exportable inside `.agytheme.json` Theme Packs.
- **Loopback Tokenized Media & Asset Server (`daemon/theme_daemon.js`):** Serves uploaded local video/animated sprites from gitignored `user_media/` (HTTP `206 Partial Content` Range streaming, 50 MB cap) and read-only Anime Chibi companion packs from `assets/companions/` (`GET`/`HEAD /assets/...`, strict subpath allowlist, `Cache-Control: private, max-age=86400`, `405` on mutating methods) on `127.0.0.1:0` with a per-session 192-bit token — keeping `localStorage` and `dist/theme_payload.js` lean.
- **Unified L-Glass + Split-Browser Safe:** Automatically detects Antigravity's split embedded Chromium view (`data-has-browser-hole`) and cuts an `evenodd` `clip-path` window across the shell, FX canvas, and video wallpaper so embedded pages stay crystal sharp.
- **5-Layer Health Diagnostic CLI (`scripts/doctor.js`):** Verifies Node/payload, process/shortcut CDP flags, `DevToolsActivePort`, daemon liveness/logs, and live DOM selectors in one command.

## Prerequisites

- **Antigravity** running with CDP debugging port active (`DevToolsActivePort`)
- **Node.js >= 22** (uses native `globalThis.WebSocket`, zero `npm install` needed)
- *(Optional)* **Python 3.9+ with Pillow** if you author raw >2560px wallpapers and want CLI auto-compression via `scripts/build_payload.py`

## Quick Start

### 1. Build the Runtime Payload

```bash
node scripts/build_payload.mjs
```

Compiles `themes/themes.json` + `themes/assets/*` + `engine/{i18n,palette,char_builder,fx_ambient,companion,studio,core}.js` into gitignored `dist/theme_payload.js`.

### 2. Install & Run the Daemon

**Windows (Interactive Menu, CLI Flags, or PowerShell):**

Double-click **`agy-theme.bat`** to open the bilingual EN/VI interactive menu (`Install/Repair`, `Rebuild Payload`, `Doctor Check`, `Uninstall`, `[5]`/`[L]` Language Toggle), or run non-interactively:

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

Creates a hidden launcher in your Windows Startup folder (`AntigravityCustomTheme.lnk`), patches `--remote-debugging-port=0` on Antigravity shortcuts, builds `dist/theme_payload.js` automatically via Node.js if missing, and attaches silently. Pass `-NoStartup` for current-session only.

**macOS / Linux (Bash):**

```bash
bash scripts/install-unix.sh
```

- On **macOS**, installs a `~/Library/LaunchAgents/io.antigravity.custom-theme.plist` LaunchAgent.
- On **Linux**, installs a `systemd --user` service (or falls back to `nohup`).
- Use `bash scripts/install-unix.sh --foreground` to run interactively in your terminal, or `stop` / `status`.

> **Platform Testing Note:** Windows (`install-win.ps1`, CDP hot-reload, doctor, uninstall) is verified live against Antigravity on Windows 11. macOS (`launchd`) and Linux (`systemd --user`) scripts are implemented and syntax-verified (override `DevToolsActivePort` anytime via `AGY_PORT_FILE=/path/to/DevToolsActivePort`).

### 3. Verify Live via Doctor & CDP

```bash
node scripts/doctor.js            # or: node scripts/doctor.js --lang vi
node scripts/verify_cdp.js
```

### 4. Open Custom Theme Studio

Click **Custom theme** right above **Settings** in the Antigravity sidebar, or press **`Ctrl + Alt + T`** (Windows/Linux) / **`Cmd + Option + T`** (macOS) from anywhere inside Antigravity.

### 5. Uninstall Cleanly

```bash
node scripts/uninstall.js
```

Removes auto-start shortcuts/services, stops the background daemon, and immediately restores Antigravity's default styling on open windows.

## Troubleshooting: Doctor CLI & Antigravity Updates

Run **`node scripts/doctor.js`** anytime to diagnose all 5 layers (Node & payload, Antigravity launch flags/shortcuts, `DevToolsActivePort`, daemon PID/log health, and live DOM selectors).

Starting with **Antigravity v2.33.0+**, Antigravity no longer creates `DevToolsActivePort` by default unless launched with `--remote-debugging-port=0`, and the built-in auto-updater restarts `Antigravity.exe --updated` without shortcut flags.

- **Windows:**
  1. Re-run `agy-theme.bat --install` (or `powershell -ExecutionPolicy Bypass -File scripts/install-win.ps1`) to re-patch `--remote-debugging-port=0` onto your `Antigravity.lnk` shortcuts.
  2. **Quit Antigravity completely** (right-click the System Tray icon -> **Quit**) and reopen it from the **Start Menu**.
  3. If you use a **Taskbar pin**, **Unpin** the old icon and re-pin it from the Start Menu `Antigravity` shortcut so the `--remote-debugging-port=0` flag is preserved.
- **macOS / Linux:**
  - Start Antigravity with `--remote-debugging-port=0` (`open -a Antigravity --args --remote-debugging-port=0` on macOS, or append `--remote-debugging-port=0` to the `Exec=` command in your `.desktop` entry on Linux).

## Use as an Antigravity Skill (`SKILL.md`)

Copy or clone this repository into either:

- **Global skill directory:** `~/.gemini/config/skills/antigravity-custom-theme/`
- **Workspace skill directory:** `.agents/skills/antigravity-custom-theme/`

Once installed, simply prompt your Antigravity agent with an image and aesthetic preference (e.g., *"Use `antigravity-custom-theme` to build me a dark emerald studio Ghibli theme from this image"*). The agent reads `SKILL.md` + `references/theme-schema.md`, creates your preset in `themes/`, builds `dist/theme_payload.js` via Node.js, and verifies it via `verify_cdp.js` & `doctor.js`.

## Repository Structure

```text
antigravity-custom-theme-skill/
├── SKILL.md                    # Agent skill definition & workflow
├── README.md
├── LICENSE                     # MIT
├── agy-theme.bat               # Interactive Windows menu & CLI launcher
├── docs/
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
│   ├── char_builder.js         # Cel-Shaded Chibi SVG Character Builder (parts, expressions, swatches, templates)
│   ├── fx_ambient.js           # Opt-in 30fps Ambient Motion, Video & Typing Sparks
│   ├── companion.js            # Opt-in Reactive Agent Companion (Anime 2D packs, Chibi SVGs, Builder & custom sprites)
│   ├── studio.js               # Native <dialog> 3-tab Studio + EN/VI switcher + live previews + .agytheme.json I/O
│   └── core.js                 # Core Zero-Live-Blur CSS builder, asset/media URL helpers & orchestrator
├── daemon/
│   └── theme_daemon.js         # Cross-platform CDP injector, loopback media server & read-only /assets/ server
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

## License

MIT
