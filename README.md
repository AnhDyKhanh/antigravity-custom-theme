<div align="center">

# Antigravity Custom Theme Skill v2.0

**Zero-dependency 60fps glassmorphic theme engine, opt-in Motion FX, Anime Chibi companions & AI Agent Skill for Antigravity.**

[![GitHub Stars](https://img.shields.io/github/stars/giakietdev/antigravity-custom-theme-skill?style=for-the-badge&logo=github&color=fbbf24)](https://github.com/giakietdev/antigravity-custom-theme-skill/stargazers)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522_(Zero_Deps)-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](#quick-start)
[![Platform](https://img.shields.io/badge/OS-Win_%7C_macOS_%7C_Linux-6366f1?style=for-the-badge)](#quick-start)

[**Showcase**](#preset-showcase) · [**Architecture**](#architecture) · [**Highlights**](#key-highlights) · [**Quick Start**](#quick-start) · [**Doctor & Skill**](#doctor-cli--agent-skill) · [**Full Docs**](./docs/FEATURES.md)

</div>

---

## Preset Showcase

5 built-in Dark & Light presets ready out of the box (`themes/themes.json`):

| Preset | Mode | Style |
| :--- | :---: | :--- |
| **WLOP Cosmic** | Dark | 2K Starlight Wallpaper + Custom SVG Ornaments |
| **Midnight Obsidian** | Dark | Zero-Image Pure CSS Deep Slate/Violet Gradient |
| **Porcelain Daylight** | Light | Crisp Alabaster & Sky Frosted Glass (`isLight: true`) |
| **Tokyo Neon** | Dark | Cyberpunk Deep Indigo with Cyan & Magenta Filigree |
| **Matcha Zen** | Light | Warm Paper & Kyoto Sage Low-Glare Reading Glass (`isLight: true`) |

<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/preset-wlop-cosmic.png" alt="WLOP Cosmic Preset Preview" /></td>
    <td width="50%"><img src="./docs/screenshots/preset-midnight-obsidian.png" alt="Midnight Obsidian Preset Preview" /></td>
  </tr>
  <tr>
    <td align="center"><b>WLOP Cosmic</b> — 2K Wallpaper + SVG Ornaments</td>
    <td align="center"><b>Midnight Obsidian</b> — Zero-Image CSS Gradient</td>
  </tr>
</table>

### Anime Chibi Companions *(Opt-In)*

3 illustrated 4-pose companions (`idle`, `working`, `done`, `sleeping`) plus a Cel-Shaded SVG Character Builder:

<table>
  <tr>
    <td width="33%" align="center"><img src="./assets/companions/lumina_chibi/idle.webp" width="120" alt="Lumina — Starlight Mage Chibi" /></td>
    <td width="33%" align="center"><img src="./assets/companions/kitsune_miko/idle.webp" width="120" alt="Sakura Kitsune — Shrine Fox Chibi" /></td>
    <td width="33%" align="center"><img src="./assets/companions/astral_neko/idle.webp" width="120" alt="Kuro-Neko — Cyber Cat Chibi" /></td>
  </tr>
  <tr>
    <td align="center"><b>Lumina</b> (<code>lumina_chibi</code>)</td>
    <td align="center"><b>Sakura Kitsune</b> (<code>kitsune_miko</code>)</td>
    <td align="center"><b>Kuro-Neko</b> (<code>astral_neko</code>)</td>
  </tr>
</table>

---

## Architecture

```mermaid
flowchart LR
    Input["themes.json + 7 engine/*.js"] --> Build["scripts/build_payload.mjs (Pure Node 22)"]
    Build --> Payload["dist/theme_payload.js (Single IIFE)"]
    Payload --> Daemon["daemon/theme_daemon.js (CDP + 127.0.0.1 Media)"]
    Daemon --> Engine["Antigravity Renderer (Zero Live Blur · Studio · Opt-In FX)"]
```

---

## Key Highlights

- **Zero Live Blur (60fps):** Pre-baked offscreen canvas glass eliminates Electron scroll jank from CSS `backdrop-filter`.
- **Pure Node.js ≥ 22 Pipeline:** Zero `npm install`, zero Python required — bundles 7 modular `engine/*.js` files cleanly.
- **3-Tab Native `<dialog>` Studio (`Ctrl+Alt+T`):** Live EN/VI UI for presets, WCAG ≥ 4.5:1 Auto-Match Colors, video wallpapers, and `.agytheme.json` packs.
- **Opt-In Motion FX & Companions (0% Idle):** 30fps Ambient FX and 3 Anime Chibi packs plus SVG Character Builder — off by default.
- **Loopback Tokenized Media Server:** Streams local `.mp4`/`.webm` via HTTP 206 Range and serves read-only companion packs on `127.0.0.1`.
- **Split-Browser Safe & 5-Layer Doctor:** `evenodd` `clip-path` keeps embedded pages sharp; `doctor.js` diagnoses all 5 runtime layers.

---

## Quick Start

Requires **Node.js ≥ 22** and **Antigravity** running with `--remote-debugging-port=0`.

```bash
# 1. Build the zero-dependency runtime payload
node scripts/build_payload.mjs

# 2. Install & start the background daemon
agy-theme.bat --install          # Windows (or double-click agy-theme.bat for EN/VI menu)
bash scripts/install-unix.sh     # macOS (LaunchAgent) / Linux (systemd --user)

# 3. Verify live & open Studio with Ctrl+Alt+T (Cmd+Option+T on macOS)
node scripts/doctor.js
node scripts/verify_cdp.js
```

To remove cleanly and restore Antigravity's default styling: `node scripts/uninstall.js`.

---

## Doctor CLI & Agent Skill

- **5-Layer Diagnostics & Update Recovery:** Run `node scripts/doctor.js` (add `--lang vi` for Vietnamese) anytime a theme disappears after an Antigravity v2.33.0+ auto-update.
- **Install as an Antigravity Skill:** Clone into `~/.gemini/config/skills/antigravity-custom-theme/` (global) or `.agents/skills/antigravity-custom-theme/` (workspace), then prompt your agent with any image + aesthetic mood.
- **Deep Documentation:** Read [**`docs/FEATURES.md`**](./docs/FEATURES.md) for full Studio tab specs, Character Builder options, update troubleshooting, and repo tree, plus [**`references/theme-schema.md`**](./references/theme-schema.md) and [**`SKILL.md`**](./SKILL.md).

## License

MIT
