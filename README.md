<div align="center">

# Antigravity Custom Theme Skill

### Live 60fps Glassmorphic Theme Engine & AI Agent Skill for Antigravity

Turn any wallpaper, aesthetic mood, or color palette into a live, 60fps custom theme inside **Antigravity** — packaged as both a standalone cross-platform CDP theme engine and a drop-in **AI Agent Skill** (`SKILL.md`).

[![GitHub Stars](https://img.shields.io/github/stars/giakiet22102006/antigravity-custom-theme-skill?style=for-the-badge&logo=github&color=fbbf24)](https://github.com/giakiet22102006/antigravity-custom-theme-skill/stargazers)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522_(Zero_Deps)-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](#prerequisites)
[![Platform](https://img.shields.io/badge/OS-Win_%7C_macOS_%7C_Linux-6366f1?style=for-the-badge)](#2-install--run-the-daemon)

[**Preset Showcase**](#preset-showcase) &nbsp;|&nbsp; [**Architecture**](#architecture) &nbsp;|&nbsp; [**Features**](#features) &nbsp;|&nbsp; [**Quick Start**](#quick-start) &nbsp;|&nbsp; [**Troubleshooting**](#troubleshooting-theme-disappeared-after-an-antigravity-update) &nbsp;|&nbsp; [**Agent Skill**](#use-as-an-antigravity-skill-skillmd)

</div>

---

> Give your AI agent an image + vibe (*"cosmic violin gold on deep midnight"*, *"cozy Kyoto matcha"*, *"cyberpunk neon cyan"*), and let it extract the palette, stage assets, compile the payload, and hot-reload your Antigravity UI cleanly without touching Electron app binaries.

## Preset Showcase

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

## Architecture

```mermaid
flowchart LR
    Input["Wallpaper / Mood Prompt<br/>(SKILL.md + themes/themes.json)"] --> Build["scripts/build_payload.py<br/>Compile Palette + Assets"]
    Build --> Payload["dist/theme_payload.js<br/>Self-Contained Runtime"]
    Payload --> Daemon["daemon/theme_daemon.js<br/>Node 22 Native WebSocket CDP"]
    Daemon --> Engine["engine/core.js (Injected)<br/>Pre-baked Canvas Glass · Split-Browser Hole · Settings Modal"]
```

## Features

- **Zero Live Blur Architecture (60fps Scroll):** Uses pre-baked offscreen canvas glass (`syncPrebakedGlass`) and gradient scrims instead of CSS `backdrop-filter: blur()`, preventing Electron/GPU scroll lag.
- **Unified L-Glass + Split-Browser Safe:** Automatically detects Antigravity's split embedded Chromium view (`data-has-browser-hole`) and cuts an `evenodd` `clip-path` window so embedded pages never get tinted or blurred.
- **Live Settings Modal:** Switch presets, upload custom wallpapers or **User / AI Agent circular avatars** (auto-compressed WebP), adjust scrim darkness, and persist choices to `theme_config.json`.
- **Light & Dark Glass Modes:** Supports both deep dark themes and daytime bright palettes (`isLight: true`) with adaptive ink, frosted pills, and titlebar controls.
- **Two Lightweight Sample Presets Included:**
  - `WLOP Cosmic` — 2K starlight wallpaper + custom SVG flourishes (`themes/assets/wlop_cosmic_2k.webp`)
  - `Midnight Obsidian` — Ultra-light zero-image pure-CSS gradient preset
- **Data/Engine Separation:** Add your own themes solely inside `themes/themes.json` + `themes/assets/` and compile via `scripts/build_payload.py`.
- **Cross-Platform Daemon (`daemon/theme_daemon.js`):** Windows, macOS, and Linux support using Node >= 22 built-in `WebSocket`.

## Prerequisites

- **Antigravity** running with CDP debugging port active (`DevToolsActivePort`)
- **Node.js >= 22** (uses native `globalThis.WebSocket`, zero `npm install` needed)
- **Python 3.9+** (optional `Pillow` package recommended for auto-compressing large >2K wallpapers into WebP)

## Quick Start

### 1. Build the Runtime Payload

```bash
python scripts/build_payload.py
```

This resolves `themes/themes.json` + `themes/assets/*` and compiles them with `engine/core.js` into gitignored `dist/theme_payload.js`.

### 2. Install & Run the Daemon

**Windows (1-Click or PowerShell):**

Double-click **`agy-theme.bat`** (automatically builds `dist/theme_payload.js` if missing, patches Antigravity shortcuts, registers Windows Startup, and launches the background daemon), or run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/install-win.ps1
```

Creates a hidden launcher in your Windows Startup folder (`AntigravityCustomTheme.lnk`) without hardcoding paths and attaches silently. Pass `-NoStartup` if you only want to run it for the current session.

**macOS / Linux (Bash):**

```bash
bash scripts/install-unix.sh
```

- On **macOS**, installs a `~/Library/LaunchAgents/io.antigravity.custom-theme.plist` LaunchAgent.
- On **Linux**, installs a `systemd --user` service (or falls back to `nohup`).
- Use `bash scripts/install-unix.sh --foreground` to run interactively in your terminal, or `stop` / `status`.

> **Platform Testing Note:** Windows (`install-win.ps1`, CDP hot-reload, uninstall) has been verified live against Antigravity on Windows 11. macOS (`launchd`) and Linux (`systemd --user`) scripts are implemented and shell-syntax verified, and welcome community runtime feedback across macOS/Linux setups (you can override `DevToolsActivePort` location anytime via `AGY_PORT_FILE=/path/to/DevToolsActivePort`).

### 3. Verify Live via CDP

```bash
node scripts/verify_cdp.js
```

### 4. Uninstall Cleanly

```bash
node scripts/uninstall.js
```

Removes auto-start shortcuts/services, stops the background daemon, and immediately restores Antigravity's default styling on open windows.

## Troubleshooting: Theme Disappeared After an Antigravity Update

Starting with **Antigravity v2.33.0+**, Antigravity no longer creates `DevToolsActivePort` by default unless launched with `--remote-debugging-port=0`, and the built-in auto-updater restarts `Antigravity.exe --updated` without shortcut flags.

- **Windows:**
  1. Re-run `powershell -ExecutionPolicy Bypass -File scripts/install-win.ps1` (it automatically patches `--remote-debugging-port=0` onto your `Antigravity.lnk` shortcuts in Start Menu, Desktop, Startup, and Taskbar).
  2. **Quit Antigravity completely** (right-click the System Tray icon -> **Quit**) and reopen it from the **Start Menu**.
  3. If you use a **Taskbar pin**, **Unpin** the old icon and re-pin it from the Start Menu `Antigravity` shortcut so the `--remote-debugging-port=0` flag is preserved.
- **macOS / Linux:**
  - Start Antigravity with `--remote-debugging-port=0` (`open -a Antigravity --args --remote-debugging-port=0` on macOS, or append `--remote-debugging-port=0` to the `Exec=` command in your `.desktop` entry on Linux).

## Use as an Antigravity Skill (`SKILL.md`)

Copy or clone this repository into either:

- **Global skill directory:** `~/.gemini/config/skills/antigravity-custom-theme/`
- **Workspace skill directory:** `.agents/skills/antigravity-custom-theme/`

Once installed, simply prompt your Antigravity agent with an image and aesthetic preference (e.g., *"Use `antigravity-custom-theme` to build me a dark emerald studio Ghibli theme from this image"*). The agent reads `SKILL.md` + `references/theme-schema.md`, creates your preset in `themes/`, builds `dist/theme_payload.js`, and verifies it via `verify_cdp.js`.

## Repository Structure

```text
antigravity-custom-theme-skill/
├── SKILL.md                    # Agent skill definition & workflow
├── README.md
├── LICENSE                     # MIT
├── docs/
│   └── screenshots/            # Preset preview images
├── references/
│   └── theme-schema.md         # themes.json schema & DOM notes
├── themes/
│   ├── themes.json             # Sample theme presets
│   └── assets/                 # Wallpapers & SVG stickers/corners
├── engine/
│   └── core.js                 # Core injection engine (Zero Live Blur + UI)
├── daemon/
│   └── theme_daemon.js         # Cross-platform CDP injector & config persistence
├── scripts/
│   ├── build_payload.py        # Compiles themes.json + core.js -> dist/theme_payload.js
│   ├── install-win.ps1         # Windows Startup launcher setup
│   ├── install-unix.sh         # macOS LaunchAgent / Linux systemd user setup
│   ├── uninstall.js            # Clean cross-platform removal
│   └── verify_cdp.js           # Live CDP diagnostic & assertion check
└── dist/                       # Gitignored compiled runtime output
```

## License

MIT
