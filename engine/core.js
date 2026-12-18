(() => {
  const _AGY = (typeof AGY === 'object' && AGY) ? AGY : { THEMES: {}, mod: {} };
  const THEMES = _AGY.THEMES || {};
  const THEME_KEYS = Object.keys(THEMES);
  const DEFAULT_THEME_KEY = THEME_KEYS[0] || 'Default';
  const MODE_CUSTOM = 'custom';
  const BG_TYPE_IMAGE = 'image';
  const BG_TYPE_VIDEO = 'video';

  const STORAGE_THEME_ENABLED = 'agy_theme_enabled_v1';
  const STORAGE_THEME_MODE = 'agy_theme_mode_v1';
  const STORAGE_BG_TYPE = 'agy_bg_type_v1';
  const STORAGE_THEME = 'agy_theme_v3';
  const STORAGE_DIMMING = 'agy_dimming_v3';
  const STORAGE_WP_ENABLED = 'agy_wp_enabled_v3';
  const STORAGE_CUSTOM_WP = 'agy_custom_wp_v3';
  const STORAGE_GLASS_BLUR = 'agy_glass_blur_v3';
  const STORAGE_GLASS_OPACITY = 'agy_glass_opacity_v5';
  const STORAGE_CUSTOM_PALETTE = 'agy_custom_palette_v4';
  const STORAGE_CUSTOM_VIDEO = 'agy_custom_video_v4';
  const STORAGE_AUTO_PALETTE = 'agy_auto_palette_v5';

  const ALL_STORAGE_KEYS = [
    STORAGE_THEME_ENABLED, STORAGE_THEME_MODE, STORAGE_BG_TYPE, STORAGE_THEME,
    STORAGE_DIMMING, STORAGE_WP_ENABLED, STORAGE_CUSTOM_WP, STORAGE_GLASS_BLUR,
    STORAGE_GLASS_OPACITY, STORAGE_CUSTOM_PALETTE, STORAGE_CUSTOM_VIDEO,
    STORAGE_AUTO_PALETTE
  ];

  // Keys written by the pre-slim (v2) build; removed on reset so restore is complete.
  const LEGACY_STORAGE_KEYS = [
    'agy_bubble_v3', 'agy_input_v3', 'agy_user_avatar_v3', 'agy_agent_avatar_v3',
    'agy_avatar_size_v3', 'agy_avatar_radius_v3', 'agy_ambient_fx_v4',
    'agy_ambient_density_v4', 'agy_composer_aura_v4', 'agy_typing_sparks_v4',
    'agy_companion_enabled_v4', 'agy_companion_preset_v4', 'agy_companion_dock_v4',
    'agy_companion_size_v4', 'agy_companion_quips_v4', 'agy_companion_custom_v4',
    'agy_companion_char_v4', 'agy_chat_font_v4', 'agy_chat_font_size_v4',
    'agy_bubble_radius_v4', 'agy_auto_color_scheme_v4', 'agy_day_theme_v4',
    'agy_night_theme_v4', 'agy_language_v4'
  ];

  const VALID_MEDIA_EXTS = new Set(['.mp4', '.webm', '.webp', '.gif', '.png', '.jpg', '.jpeg']);

  const PALETTE_STRING_KEYS = [
    'primary', 'secondary', 'glow', 'secondaryGlow', 'overlayRgb', 'bg', 'frameBg',
    'textColor', 'borderColor', 'innerBorder', 'sidebarBg', 'sidebarHoverBg',
    'aiCardBg', 'aiCardBorder', 'headerBg', 'headerBorder', 'btnBg',
    'inputGlassBg', 'inputCardBg', 'modalBg', 'modalHeaderBg', 'cardBg',
    'cardSelectedBg', 'uiTextColor', 'uiMutedColor', 'pillBg', 'pillHoverBg',
    'pillTextColor', 'pillBorder'
  ];

  const CONFIG_KEYS = [
    'themeEnabled', 'themeMode', 'bgType', 'themeName', 'dimming', 'wpEnabled',
    'customWp', 'glassBlur', 'glassOpacity', 'customPalette', 'customVideo',
    'autoPalette'
  ];

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeCssUrl(url) {
    return String(url || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/'/g, '%27').replace(/[\r\n]/g, '');
  }

  function safeCssToken(val) {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (!trimmed || trimmed.length > 260) return '';
    if (/[;{}<>]|url\s*\(|expression\s*\(|@import/i.test(trimmed)) return '';
    return trimmed;
  }

  function sanitizePalette(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const out = {};
    let count = 0;
    for (let i = 0; i < PALETTE_STRING_KEYS.length; i++) {
      const k = PALETTE_STRING_KEYS[i];
      const safe = safeCssToken(raw[k]);
      if (safe) {
        out[k] = safe;
        count++;
      }
    }
    if (typeof raw.isLight === 'boolean') {
      out.isLight = raw.isLight;
      count++;
    }
    return count > 0 ? out : null;
  }

  function parseFiniteInt(val, fallback) {
    if (val === undefined || val === null || val === '') return fallback;
    const n = parseInt(val, 10);
    return Number.isFinite(n) ? n : fallback;
  }

  function clampInt(val, min, max, fallback) {
    const n = parseFiniteInt(val, fallback);
    return Math.min(max, Math.max(min, n));
  }

  function readBool(storageKey, initVal, fallback) {
    const raw = localStorage.getItem(storageKey);
    if (raw !== null) return raw === 'true';
    if (typeof initVal === 'boolean') return initVal;
    return fallback;
  }

  function readJson(storageKey, initVal) {
    const raw = localStorage.getItem(storageKey);
    if (raw !== null) {
      if (raw === '' || raw === 'null') return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    }
    return initVal !== undefined ? initVal : null;
  }

  function resolveThemeKey(name, fallback) {
    if (name && THEMES[name]) return name;
    if (fallback && THEMES[fallback]) return fallback;
    return DEFAULT_THEME_KEY;
  }

  function resolveThemeMode(mode, themeName, customWp, customVideo) {
    if (mode === MODE_CUSTOM) return MODE_CUSTOM;
    if (mode && THEMES[mode]) return mode;
    if (customWp || customVideo) return MODE_CUSTOM;
    return resolveThemeKey(themeName, DEFAULT_THEME_KEY);
  }

  function resolveBgType(bgType, customWp, customVideo) {
    if (bgType === BG_TYPE_IMAGE || bgType === BG_TYPE_VIDEO) return bgType;
    if (customVideo && !customWp) return BG_TYPE_VIDEO;
    return BG_TYPE_IMAGE;
  }

  function getState() {
    const init = window.__AGY_INITIAL_CONFIG__ || {};
    return normalizeState({
      themeEnabled: readBool(STORAGE_THEME_ENABLED, init.themeEnabled, true),
      themeMode: localStorage.getItem(STORAGE_THEME_MODE) || init.themeMode,
      bgType: localStorage.getItem(STORAGE_BG_TYPE) || init.bgType,
      themeName: localStorage.getItem(STORAGE_THEME) || init.themeName,
      dimming: localStorage.getItem(STORAGE_DIMMING) ?? init.dimming,
      wpEnabled: readBool(STORAGE_WP_ENABLED, init.wpEnabled, true),
      customWp: localStorage.getItem(STORAGE_CUSTOM_WP) ?? init.customWp ?? '',
      glassBlur: localStorage.getItem(STORAGE_GLASS_BLUR) ?? init.glassBlur,
      glassOpacity: localStorage.getItem(STORAGE_GLASS_OPACITY) ?? init.glassOpacity,
      customPalette: readJson(STORAGE_CUSTOM_PALETTE, init.customPalette),
      customVideo: localStorage.getItem(STORAGE_CUSTOM_VIDEO) ?? init.customVideo ?? '',
      autoPalette: readBool(STORAGE_AUTO_PALETTE, init.autoPalette, false)
    });
  }

  function normalizeState(raw) {
    const r = (raw && typeof raw === 'object') ? raw : {};
    // Unknown/removed preset names (e.g. from the v2 build) fall back to the dark preset.
    const themeName = resolveThemeKey(r.themeName, DEFAULT_THEME_KEY);
    const customWp = typeof r.customWp === 'string' ? r.customWp : '';
    const customVideo = typeof r.customVideo === 'string' ? r.customVideo.trim() : '';
    const themeMode = resolveThemeMode(r.themeMode, themeName, customWp, customVideo);
    const bgType = resolveBgType(r.bgType, customWp, customVideo);
    return {
      themeEnabled: r.themeEnabled !== undefined ? Boolean(r.themeEnabled) : true,
      themeMode,
      bgType,
      themeName,
      dimming: clampInt(r.dimming, 15, 92, 69),
      wpEnabled: r.wpEnabled !== undefined ? Boolean(r.wpEnabled) : true,
      customWp,
      glassBlur: clampInt(r.glassBlur, 0, 16, 3),
      glassOpacity: clampInt(r.glassOpacity, 20, 100, 100),
      customPalette: sanitizePalette(r.customPalette),
      customVideo,
      autoPalette: Boolean(r.autoPalette)
    };
  }

  function getEffectiveTheme(stOverride) {
    const st = stOverride || getState();
    const isCustom = st.themeMode === MODE_CUSTOM;
    const presetKey = (!isCustom && THEMES[st.themeMode]) ? st.themeMode : st.themeName;
    const base = THEMES[presetKey] || THEMES[DEFAULT_THEME_KEY] || {};
    if (isCustom && st.customPalette) {
      return { ...base, ...st.customPalette };
    }
    return base;
  }

  function resolveMediaUrl(filename) {
    if (!filename || typeof filename !== 'string') return '';
    const trimmed = filename.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    const api = window.__AGY_MEDIA_API__;
    if (api && api.baseUrl && api.token) {
      return `${api.baseUrl}/media/${encodeURIComponent(trimmed)}?t=${encodeURIComponent(api.token)}`;
    }
    return '';
  }

  async function uploadMediaFile(file, prefix) {
    const api = window.__AGY_MEDIA_API__;
    if (!api || !api.baseUrl || !api.token) {
      throw new Error('Loopback media server unavailable (ensure theme_daemon.js is running).');
    }
    if (!file || typeof file.name !== 'string') {
      throw new Error('Invalid file.');
    }
    const dotIdx = file.name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';
    if (!VALID_MEDIA_EXTS.has(ext)) {
      throw new Error('Unsupported file type: ' + (ext || 'unknown'));
    }
    const rawBase = (dotIdx >= 0 ? file.name.slice(0, dotIdx) : file.name)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 40) || 'asset';
    const safePrefix = String(prefix || 'media').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'media';
    const safeName = `${safePrefix}_${Date.now()}_${rawBase}${ext}`;
    const url = `${api.baseUrl}/upload?t=${encodeURIComponent(api.token)}&name=${encodeURIComponent(safeName)}`;
    const res = await fetch(url, { method: 'POST', body: file });
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      throw new Error((data && data.error) || ('Upload failed (HTTP ' + res.status + ')'));
    }
    return {
      ok: true,
      filename: (data && data.filename) || safeName,
      size: (data && data.size) || file.size || 0
    };
  }

  async function deleteMediaFile(filename) {
    const api = window.__AGY_MEDIA_API__;
    if (!filename || !api || !api.baseUrl || !api.token) return false;
    try {
      const url = `${api.baseUrl}/media/${encodeURIComponent(filename)}?t=${encodeURIComponent(api.token)}`;
      const res = await fetch(url, { method: 'DELETE' });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  // Downscale custom wallpaper uploads to max 2560px WebP so localStorage (5MB limit) & theme_config.json stay fast
  function compressWallpaperFile(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 2560;
          const natW = img.naturalWidth || 1920;
          const natH = img.naturalHeight || 1080;
          const longest = Math.max(natW, natH);
          const scale = longest > maxDim ? maxDim / longest : 1;
          const w = Math.max(1, Math.round(natW * scale));
          const h = Math.max(1, Math.round(natH * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            callback(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const out = canvas.toDataURL('image/webp', 0.86);
          if (out && out.startsWith('data:image/webp') && (scale < 1 || out.length < rawUrl.length)) {
            callback(out);
          } else {
            callback(rawUrl);
          }
        } catch (e) {
          callback(rawUrl);
        }
      };
      img.onerror = () => callback(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  // Pre-bake L-shaped header/sidebar glass blur once per theme/dimming change to avoid per-frame GPU backdrop readback
  function syncPrebakedGlass(wpUrl, overlayRgb, overlayAlpha, tintBg, blurStr) {
    const shell = document.querySelector('.agy-shell');
    if (!wpUrl) {
      window.__AGY_LAST_GLASS__ = null;
      if (shell) shell.style.removeProperty('--agy-l-glass-bg');
      return;
    }
    const key = `${wpUrl.slice(0, 64)}|${wpUrl.length}|${overlayRgb}|${overlayAlpha.toFixed(3)}|${tintBg}|${blurStr}`;
    window.__AGY_BLUR_CACHE__ = window.__AGY_BLUR_CACHE__ || {};
    const cached = window.__AGY_BLUR_CACHE__[key];
    if (cached) {
      window.__AGY_LAST_GLASS__ = { key, url: cached };
      if (shell) shell.style.setProperty('--agy-l-glass-bg', 'url("' + cached + '")');
      return;
    }
    window.__AGY_LAST_GLASS__ = { key, url: null };
    const img = new Image();
    img.onload = () => {
      try {
        const w = 640;
        const h = Math.max(180, Math.round((img.naturalHeight || 1440) * (w / (img.naturalWidth || 2560))));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const pxMatch = String(blurStr !== undefined ? blurStr : '3px').match(/(\d+(?:\.\d+)?)/);
        const scaledBlur = Math.max(0, Math.min(16, Math.round((pxMatch ? parseFloat(pxMatch[1]) : 3) * 0.75)));
        ctx.filter = scaledBlur > 0 ? `blur(${scaledBlur}px)` : 'none';
        ctx.drawImage(img, -12, -12, w + 24, h + 24);
        ctx.filter = 'none';
        ctx.fillStyle = `rgba(${overlayRgb}, ${overlayAlpha})`;
        ctx.fillRect(0, 0, w, h);
        if (tintBg) {
          ctx.fillStyle = tintBg;
          ctx.fillRect(0, 0, w, h);
        }
        const baked = canvas.toDataURL('image/webp', 0.85);
        window.__AGY_BLUR_CACHE__[key] = baked;
        if (window.__AGY_LAST_GLASS__ && window.__AGY_LAST_GLASS__.key === key) {
          window.__AGY_LAST_GLASS__.url = baked;
          const curShell = document.querySelector('.agy-shell');
          if (curShell) curShell.style.setProperty('--agy-l-glass-bg', 'url("' + baked + '")');
        }
      } catch (e) {}
    };
    img.src = wpUrl;
  }

  function persistState(st, overrides) {
    window.__AGY_INITIAL_CONFIG__ = { ...st };
    try {
      localStorage.setItem(STORAGE_THEME_ENABLED, String(st.themeEnabled));
      localStorage.setItem(STORAGE_THEME_MODE, st.themeMode);
      localStorage.setItem(STORAGE_BG_TYPE, st.bgType);
      localStorage.setItem(STORAGE_THEME, st.themeName);
      localStorage.setItem(STORAGE_DIMMING, String(st.dimming));
      localStorage.setItem(STORAGE_WP_ENABLED, String(st.wpEnabled));
      if (overrides.customWp !== undefined) localStorage.setItem(STORAGE_CUSTOM_WP, st.customWp);
      if (overrides.glassBlur !== undefined) localStorage.setItem(STORAGE_GLASS_BLUR, String(st.glassBlur));
      if (overrides.glassOpacity !== undefined) localStorage.setItem(STORAGE_GLASS_OPACITY, String(st.glassOpacity));
      if (overrides.customPalette !== undefined) {
        localStorage.setItem(STORAGE_CUSTOM_PALETTE, st.customPalette ? JSON.stringify(st.customPalette) : 'null');
      }
      if (overrides.customVideo !== undefined) localStorage.setItem(STORAGE_CUSTOM_VIDEO, st.customVideo);
      if (overrides.autoPalette !== undefined) localStorage.setItem(STORAGE_AUTO_PALETTE, String(st.autoPalette));
    } catch (e) {}

    if (window.agySaveThemeConfig) {
      try {
        window.agySaveThemeConfig(JSON.stringify(st));
      } catch (e) {}
    }
  }

  function resetConfig() {
    const prev = getState();
    if (prev.customVideo) {
      deleteMediaFile(prev.customVideo).catch(() => {});
    }
    try {
      ALL_STORAGE_KEYS.concat(LEGACY_STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
    return applyTheme({
      themeEnabled: true,
      themeMode: DEFAULT_THEME_KEY,
      bgType: BG_TYPE_IMAGE,
      themeName: DEFAULT_THEME_KEY,
      dimming: 69,
      wpEnabled: true,
      customWp: '',
      glassBlur: 3,
      glassOpacity: 100,
      customPalette: null,
      customVideo: '',
      autoPalette: false
    });
  }

  function clearThemeLayers() {
    clearTitleBarTimers();
    if (window.__AGY_SHELL_RAF__) {
      cancelAnimationFrame(window.__AGY_SHELL_RAF__);
      window.__AGY_SHELL_RAF__ = 0;
    }
    if (window.__AGY_SIDE_SETTLE_TIMER__) {
      clearTimeout(window.__AGY_SIDE_SETTLE_TIMER__);
      window.__AGY_SIDE_SETTLE_TIMER__ = 0;
    }
    if (window.__AGY_SHELL_RO__) {
      try { window.__AGY_SHELL_RO__.disconnect(); } catch (e) {}
      window.__AGY_SHELL_RO__ = null;
    }
    window.__AGY_LAST_GLASS__ = null;
    window.__AGY_HOLE_EL__ = null;
    window.__AGY_SIDE_EL__ = null;
    window.__AGY_SIDE_WRAP_EL__ = null;
    window.__AGY_SIDEBAR_PANE_EL__ = null;
    activeVideoUrl = '';
    ['antigravity-ho-ly-chibi-theme', 'antigravity-custom-theme-active', 'agy-bg-video'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    const shell = document.querySelector('.agy-shell');
    if (shell) {
      delete shell.dataset.agyHoleActive;
      delete shell.dataset.agySideGlass;
      delete shell.dataset.agyTboMounted;
      [
        '--agy-hole-clip', '--agy-l-glass-bg', '--agy-sidebar-w', '--agy-hdr-h',
        '--agy-side-l', '--agy-side-t', '--agy-side-r', '--agy-side-b'
      ].forEach((prop) => {
        shell.style.removeProperty(prop);
      });
    }
    if (window.electronNative && typeof window.electronNative.setTitleBarOverlay === 'function') {
      try {
        window.electronNative.setTitleBarOverlay({ color: '#111114', symbolColor: '#f8fafc' });
      } catch (e) {}
    }
  }

  function applyTheme(overrides = {}) {
    const st = normalizeState({ ...getState(), ...overrides });
    persistState(st, overrides);

    if (!st.themeEnabled) {
      clearThemeLayers();
      syncTriggerButtonLabels();
      if (_AGY.mod.studio && typeof _AGY.mod.studio.sync === 'function') {
        try { _AGY.mod.studio.sync(st); } catch (e) {}
      }
      return st;
    }

    const isCustomMode = st.themeMode === MODE_CUSTOM;
    const isImageBg = isCustomMode && st.bgType !== BG_TYPE_VIDEO;
    const mainTheme = getEffectiveTheme(st);
    // Panel "glass" slider: scale surface alpha without touching preset colors.
    const glass = (color) => {
      if (!color || st.glassOpacity >= 100 || /gradient|url\(/i.test(color)) return color;
      return `color-mix(in srgb, ${color} ${st.glassOpacity}%, transparent)`;
    };
    const wpUrl = isImageBg ? (st.customWp || mainTheme.wallpaper || '') : '';

    const oldLegacy = document.getElementById('antigravity-ho-ly-chibi-theme');
    if (oldLegacy) oldLegacy.remove();

    const styleRoot = document.head || document.documentElement;
    if (!styleRoot) return st;
    let styleEl = document.getElementById('antigravity-custom-theme-active');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'antigravity-custom-theme-active';
      styleRoot.appendChild(styleEl);
    }

    const overlayAlpha = mainTheme.clearBackdrop
      ? Math.min(0.92, Math.max(0.0, ((st.dimming - 10) / 82) * 0.85))
      : Math.min(0.92, Math.max(0.12, (st.dimming / 100) * 0.78));
    const overlayRgb = mainTheme.overlayRgb || '10, 7, 6';
    const bgPosition = mainTheme.bgPosition || 'center center';
    const secondaryGlowStop = mainTheme.secondaryGlow
      ? `, radial-gradient(circle at 22% 72%, ${mainTheme.secondaryGlow} 0%, transparent 55%)`
      : '';
    const safeWpUrl = wpUrl ? safeCssUrl(wpUrl) : '';

    let bgLayers = '';
    if (safeWpUrl) {
      bgLayers = mainTheme.clearBackdrop
        ? `linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), url("${safeWpUrl}")`
        : `radial-gradient(circle at 75% 40%, ${mainTheme.glow} 0%, transparent 65%)${secondaryGlowStop}, linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha * 0.85}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), url("${safeWpUrl}")`;
    } else {
      bgLayers = mainTheme.pureBg || `radial-gradient(circle at 75% 30%, ${mainTheme.glow || 'rgba(56,189,248,0.2)'} 0%, transparent 60%), linear-gradient(160deg, rgba(${overlayRgb}, 0.96) 0%, #070910 100%)`;
    }

    const wpCss = `
      .agy-shell {
        background-image: ${bgLayers} !important;
        background-size: cover !important;
        background-position: ${bgPosition} !important;
        background-repeat: no-repeat !important;
        image-rendering: auto !important;
      }
      .agy-shell .overflow-y-auto {
        will-change: scroll-position;
      }
      .agy-sheet,
      .agy-inset-shell,
      .browser-hole-opaque,
      [data-main-content-body="true"],
      [data-side-panel-body="true"],
      [class*="agy-inset-shell"],
      [class*="--shell-canvas"],
      .agy-shell div.absolute.bottom-0.pointer-events-none,
      .agy-shell [class*="z-50"] .pointer-events-none.right-full,
      .agy-shell .bg-background:not(.settings-modal-container):not(.settings-modal-container *):not(#agy-custom-theme-modal-dialog):not(#agy-custom-theme-modal-dialog *) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"]::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-image: ${bgLayers};
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        clip-path: var(--agy-hole-clip, none);
        will-change: transform;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] > :not([data-has-browser-hole="true"]):not([data-browser-hole]:not([data-browser-hole="false"])):not(.settings-modal-container),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] .browser-hole-opaque:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-pane-id]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-tiling-pane]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-main-content-header]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-side-panel-strip]:not([data-has-browser-hole="true"]) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] :is([data-main-content-body], [data-side-panel-body]):not([data-has-browser-hole="true"]) {
        box-shadow: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-split-sash] {
        background: ${mainTheme.borderColor || 'rgba(56, 189, 248, 0.14)'} !important;
        background-image: none !important;
      }
    `;

    const sidebarBg = glass(mainTheme.sidebarBg || 'rgba(14, 10, 8, 0.68)');
    const sidebarHoverBg = mainTheme.sidebarHoverBg || 'rgba(255, 255, 255, 0.08)';
    const btnBg = glass(mainTheme.btnBg || 'rgba(48, 30, 22, 0.62)');
    const modalBg = glass(mainTheme.modalBg || 'rgba(14, 12, 12, 0.96)');
    const inputCardBg = glass(mainTheme.inputGlassBg || 'rgba(20, 15, 13, 0.52)');
    const innerBubbleBorder = mainTheme.innerBorder || '1px solid rgba(255, 255, 255, 0.06)';
    const cardInnerBorderColor = String(mainTheme.innerBorder || '').replace(/^\s*\S+\s+\S+\s+/, '') || 'rgba(255, 255, 255, 0.07)';

    const isLight = Boolean(mainTheme.isLight);
    const uiInk = mainTheme.uiTextColor || (isLight ? '#0f172a' : 'rgba(248, 250, 252, 0.96)');
    const uiMutedInk = mainTheme.uiMutedColor || (isLight ? '#334155' : 'rgba(241, 245, 249, 0.92)');
    const uiShadow = isLight ? 'none' : '0 1px 4px rgba(0, 0, 0, 0.92), 0 0 8px rgba(0, 0, 0, 0.68)';
    const pillBg = glass(mainTheme.pillBg || (isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(6, 11, 24, 0.78)'));
    const pillHoverBg = glass(mainTheme.pillHoverBg || (isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(10, 18, 38, 0.92)'));
    const pillText = mainTheme.pillTextColor || (isLight ? '#0f172a' : '#f8fafc');
    const pillBorder = mainTheme.pillBorder || (isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.16)');
    const preCodeBg = isLight ? `rgba(${overlayRgb}, 0.72)` : `rgba(${overlayRgb}, 0.56)`;

    const sidebarEnhanceCss = (mainTheme.sidebarEnhanceText || isLight) ? `
      .agy-shell .bg-sidebar a,
      .agy-shell .bg-sidebar span,
      .agy-shell .bg-sidebar button {
        color: ${isLight ? uiInk : 'inherit'};
        text-shadow: ${isLight ? 'none' : '0 1px 3px rgba(0, 0, 0, 0.88)'};
      }
      .agy-shell .bg-sidebar .text-muted-foreground,
      .agy-shell .bg-sidebar .text-secondary-foreground {
        color: ${uiMutedInk} !important;
      }
    ` : '';

    const aiCardCss = mainTheme.aiCardBg ? `
      .agy-shell [data-testid="agent-response"] {
        background: ${glass(mainTheme.aiCardBg)} !important;
        ${isLight ? `color: ${uiInk} !important;` : ''}
        backdrop-filter: none !important;
        border: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.1)')} !important;
        border-radius: 14px !important;
        padding: 12px 16px !important;
        box-shadow: ${isLight ? '0 4px 14px rgba(15, 23, 42, 0.08)' : '0 4px 14px rgba(0, 0, 0, 0.28)'} !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-bleed,
      .agy-shell [data-testid="agent-response"] .md-table-host {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
        margin-inline: 0 !important;
        left: auto !important;
        right: auto !important;
        transform: none !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame) {
        display: block !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        padding-bottom: 2px !important;
        box-sizing: border-box !important;
        scrollbar-width: auto !important;
        scrollbar-color: auto !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-frame {
        width: fit-content !important;
        min-width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        transform: none !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] :is(.md-math-display, .katex-display) {
        display: block !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
        padding-bottom: 4px !important;
        box-sizing: border-box !important;
        scrollbar-width: auto !important;
        scrollbar-color: auto !important;
      }
      .agy-shell [data-testid="agent-response"] :not(.md-math-display):not(.katex-display) > .katex {
        display: inline-block !important;
        max-width: 100% !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
        vertical-align: middle !important;
        box-sizing: border-box !important;
        scrollbar-width: auto !important;
        scrollbar-color: auto !important;
      }
      .agy-shell [data-testid="agent-response"] :is(.md-table-scroll, :has(> table):not(.md-table-frame), .md-math-display, .katex-display, :not(.md-math-display):not(.katex-display) > .katex)::-webkit-scrollbar {
        height: 8px !important;
        display: block !important;
      }
      .agy-shell [data-testid="agent-response"] :is(.md-table-scroll, :has(> table):not(.md-table-frame), .md-math-display, .katex-display, :not(.md-math-display):not(.katex-display) > .katex)::-webkit-scrollbar-track {
        background: ${isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)'} !important;
        border-radius: 9999px !important;
      }
      .agy-shell [data-testid="agent-response"] :is(.md-table-scroll, :has(> table):not(.md-table-frame), .md-math-display, .katex-display, :not(.md-math-display):not(.katex-display) > .katex)::-webkit-scrollbar-thumb {
        background: ${isLight ? 'rgba(15, 23, 42, 0.34)' : 'rgba(148, 163, 184, 0.48)'} !important;
        border-radius: 9999px !important;
      }
      .agy-shell [data-testid="agent-response"] :is(.md-table-scroll, :has(> table):not(.md-table-frame), .md-math-display, .katex-display, :not(.md-math-display):not(.katex-display) > .katex)::-webkit-scrollbar-thumb:hover {
        background: ${isLight ? 'rgba(15, 23, 42, 0.54)' : 'rgba(148, 163, 184, 0.72)'} !important;
      }
      .agy-shell [data-testid="agent-response"] table {
        width: 100% !important;
        min-width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        table-layout: auto !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] :is(th, td) {
        max-width: none !important;
        white-space: normal !important;
        word-break: normal !important;
        overflow-wrap: break-word !important;
        padding: 8px 12px !important;
      }
      .agy-shell [data-testid="agent-response"] :is(td, th) .inline-pill-wrap {
        min-width: 0 !important;
      }
      ${isLight ? `
      .agy-shell [data-main-content-body="true"],
      .agy-shell [data-testid="agent-response"] :is(p, li, span, code, h1, h2, h3, h4, strong, td, th) {
        color: ${uiInk};
      }
      ` : ''}
      .agy-shell [data-main-content-body="true"] h1,
      .agy-shell [data-main-content-body="true"] h2 {
        text-shadow: ${isLight ? 'none' : '0 2px 10px rgba(0, 0, 0, 0.85)'};
      }
    ` : '';

    const useUnifiedGlass = Boolean(wpUrl && (isCustomMode || mainTheme.unifiedGlass));
    if (useUnifiedGlass && typeof syncShellMetrics === 'function') {
      syncShellMetrics();
    }
    if (useUnifiedGlass) {
      const effectiveBlur = Number.isFinite(st.glassBlur) ? `${st.glassBlur}px` : (mainTheme.headerBlur || '3px');
      syncPrebakedGlass(wpUrl, overlayRgb, overlayAlpha, mainTheme.headerBg || '', effectiveBlur);
    } else {
      syncPrebakedGlass(null);
    }

    const sidePanelCss = `
      ${useUnifiedGlass ? `
      .agy-shell[data-agy-side-glass="1"]::before {
        clip-path: polygon(
          evenodd,
          0 0,
          100% 0,
          100% var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) 100%,
          0 100%,
          0 0,
          var(--agy-side-l, 100%) var(--agy-side-t, 75px),
          var(--agy-side-r, 100%) var(--agy-side-t, 75px),
          var(--agy-side-r, 100%) var(--agy-side-b, 100%),
          var(--agy-side-l, 100%) var(--agy-side-b, 100%),
          var(--agy-side-l, 100%) var(--agy-side-t, 75px)
        ) !important;
      }
      ` : ''}
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) {
        background: ${glass(mainTheme.aiCardBg || `rgba(${overlayRgb}, 0.72)`)} !important;
        ${isLight ? `color: ${uiInk} !important;` : ''}
        backdrop-filter: none !important;
        border-left: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)')} !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04) !important;
      }
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) pre {
        background: ${preCodeBg} !important;
        border: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)')} !important;
        border-radius: 10px !important;
      }
      .agy-shell [data-side-panel-body="true"] :is(h1, h2, h3, h4) {
        ${isLight ? `color: ${uiInk} !important;` : ''}
        text-shadow: ${isLight ? 'none' : '0 1px 6px rgba(0, 0, 0, 0.85)'};
      }
    `;

    const headerCss = mainTheme.headerBg ? `
      ${useUnifiedGlass ? `
      .agy-shell {
        position: relative !important;
      }
      .agy-shell > div:first-of-type {
        position: relative !important;
        z-index: 3 !important;
      }
      .agy-shell > div:not(:first-of-type) {
        position: relative !important;
        z-index: 2 !important;
      }
      .agy-shell::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background-color: ${glass(mainTheme.headerBg)};
        background-image: var(--agy-l-glass-bg, none);
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        backdrop-filter: none !important;
        will-change: transform;
        clip-path: polygon(
          0 0,
          100% 0,
          100% var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) 100%,
          0 100%
        );
      }
      .agy-shell [class*="@container/titlebar"] {
        background: transparent !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || 'rgba(56, 189, 248, 0.10)'} !important;
      }
      ` : `
      .agy-shell [class*="@container/titlebar"] {
        background: ${glass(mainTheme.headerBg)} !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || 'rgba(56, 189, 248, 0.15)'} !important;
      }
      `}
      .agy-shell [class*="@container/titlebar"] [data-testid="breadcrumb-segment"],
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button,
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] span {
        color: ${uiInk} !important;
        text-shadow: ${uiShadow};
      }
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button.border {
        background: ${isLight ? 'rgba(255, 255, 255, 0.56)' : 'rgba(6, 11, 24, 0.36)'} !important;
        border-color: ${pillBorder} !important;
      }
    ` : '';

    const sidebarOuterCss = useUnifiedGlass ? `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar:not(.surface-opaque) {
        background: transparent !important;
        backdrop-filter: none !important;
      }
    ` : `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar:not(.surface-opaque) {
        background: ${sidebarBg} !important;
        backdrop-filter: none !important;
      }
    `;

    styleEl.textContent = `
      ${wpCss}
      ${sidebarOuterCss}
      .agy-shell .bg-sidebar:not(.surface-opaque) .bg-sidebar:not(.surface-opaque),
      .agy-shell [data-sidebar="true"] .bg-sidebar:not(.surface-opaque),
      .agy-shell .bg-sidebar:not(.surface-opaque) [class*="group/headerbtn"],
      .agy-shell .bg-sidebar:not(.surface-opaque) [class*="group/section-header"] {
        background: transparent !important;
        backdrop-filter: none !important;
      }
      .agy-shell .surface-opaque.bg-sidebar,
      .agy-shell .surface-opaque.border-menu-border {
        background: ${modalBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 12px 32px rgba(0, 0, 0, ${isLight ? '0.18' : '0.65'}) !important;
        backdrop-filter: none !important;
      }
      .agy-shell .bg-sidebar .agy-scrolled > .w-full.relative > .bg-sidebar[style*="position: sticky"] {
        opacity: 0 !important;
        pointer-events: none !important;
        transition: opacity 0.14s ease !important;
      }
      .agy-shell .bg-sidebar [class*="group/headerbtn"]:hover,
      .agy-shell .bg-sidebar a:hover {
        background: ${sidebarHoverBg} !important;
      }
      ${sidebarEnhanceCss}
      ${aiCardCss}
      ${sidePanelCss}
      ${headerCss}

      .agy-button-custom.border.border-border {
        background: ${btnBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3) !important;
      }

      .agy-user-bubble-frame {
        background: ${mainTheme.frameBg} !important;
        border-radius: 14px !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45), 0 0 12px ${mainTheme.glow} !important;
        position: relative !important;
        overflow: visible !important;
        padding: 1.2px !important;
      }

      .agy-user-bubble {
        background: ${mainTheme.bg} !important;
        border-radius: 13px !important;
        padding: 8px 16px !important;
        color: ${mainTheme.textColor} !important;
        border: ${innerBubbleBorder} !important;
        overflow: visible !important;
        font-weight: 450 !important;
      }

      .agy-user-bubble * {
        color: ${mainTheme.textColor} !important;
      }

      .surface-composer {
        background: ${mainTheme.frameBg} !important;
        border-radius: 16px !important;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5), 0 0 14px ${mainTheme.glow} !important;
      }

      .surface-composer-card {
        background: ${inputCardBg} !important;
        backdrop-filter: none !important;
        border-radius: 15px !important;
        box-shadow: inset 0 0 0 1px ${cardInnerBorderColor} !important;
      }

      .surface-composer [data-testid="project-selector-trigger"],
      .surface-composer [data-testid="branch-pill-trigger"],
      .surface-composer [aria-label="Select Environment"],
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] {
        background: ${pillBg} !important;
        color: ${pillText} !important;
        border-radius: 9999px !important;
        box-shadow: inset 0 0 0 1px ${pillBorder}, 0 1px 6px rgba(0, 0, 0, 0.25) !important;
        transition: background-color 0.15s ease, box-shadow 0.15s ease !important;
      }
      .surface-composer [data-testid="project-selector-trigger"]:hover,
      .surface-composer [data-testid="branch-pill-trigger"]:hover,
      .surface-composer [aria-label="Select Environment"]:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"]:hover {
        background: ${pillHoverBg} !important;
        box-shadow: inset 0 0 0 1px ${mainTheme.borderColor}, 0 1px 6px rgba(0, 0, 0, 0.25) !important;
        color: ${pillText} !important;
      }
      .surface-composer [data-testid="project-selector-trigger"] *,
      .surface-composer [data-testid="branch-pill-trigger"] *,
      .surface-composer [aria-label="Select Environment"] *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] * {
        color: ${pillText} !important;
      }
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] .ml-auto > * {
        background: ${pillBg} !important;
        color: ${pillText} !important;
        border-radius: 9999px !important;
      }

      .settings-modal-container {
        background: ${modalBg} !important;
        border: 1px solid ${mainTheme.borderColor} !important;
        box-shadow: 0 12px 48px rgba(0, 0, 0, 0.75), 0 0 24px ${mainTheme.glow} !important;
        backdrop-filter: none !important;
      }

      #agy-custom-theme-modal-dialog {
        background: ${modalBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 24px 64px rgba(0, 0, 0, ${isLight ? '0.28' : '0.88'}), 0 0 32px ${mainTheme.glow} !important;
      }
      #agy-custom-theme-modal-header {
        background: ${glass(mainTheme.modalHeaderBg || (isLight ? 'rgba(241, 245, 249, 0.94)' : 'rgba(22, 16, 14, 0.88)'))} !important;
      }
      #agy-custom-theme-badge {
        color: ${mainTheme.primary} !important;
        border-color: ${mainTheme.borderColor} !important;
        background: ${mainTheme.glow} !important;
      }
      #agy-custom-theme-sidebar-btn svg {
        color: ${mainTheme.primary} !important;
      }
    `.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();

    syncVideoWallpaper(st);
    hookShellMetrics(true);
    syncTriggerButtonLabels();
    if (_AGY.mod.studio && typeof _AGY.mod.studio.sync === 'function') {
      try { _AGY.mod.studio.sync(st); } catch (e) {}
    }
    syncTitleBarOverlay(st);
    scheduleTitleBarSync(st);
    return st;
  }

  // Video wallpaper (moved from the removed ambient-FX module): a muted looping
  // <video> behind the shell, dimmed with the same slider as image wallpapers.
  let activeVideoUrl = '';
  function syncVideoWallpaper(stOverride) {
    const st = stOverride || getState();
    const shell = document.querySelector('.agy-shell');
    const url = (st.themeEnabled && st.themeMode === MODE_CUSTOM && st.bgType === BG_TYPE_VIDEO && st.customVideo)
      ? resolveMediaUrl(st.customVideo)
      : '';
    let video = document.getElementById('agy-bg-video');
    if (!url || !shell) {
      if (video) video.remove();
      activeVideoUrl = '';
      return;
    }
    if (!video) {
      video = document.createElement('video');
      video.id = 'agy-bg-video';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;';
      video.addEventListener('error', () => {
        activeVideoUrl = '';
        if (video.parentNode) video.remove();
      });
    }
    if (video.parentNode !== shell) shell.insertBefore(video, shell.firstChild);
    video.style.clipPath = shell.style.getPropertyValue('--agy-hole-clip') || 'none';
    const dim = Number.isFinite(Number(st.dimming)) ? Number(st.dimming) : 65;
    video.style.filter = `brightness(${Math.max(0.24, Math.min(1, 1 - dim / 120)).toFixed(2)})`;
    if (activeVideoUrl !== url) {
      activeVideoUrl = url;
      video.src = url;
      video.load();
    }
    if (document.hidden) {
      try { video.pause(); } catch (e) {}
    } else if (video.paused) {
      video.play().catch(() => {});
    }
  }

  function syncTitleBarOverlay(stOverride) {
    const st = stOverride || getState();
    if (!st.themeEnabled) return;
    const activeTh = getEffectiveTheme(st);
    if (window.electronNative && typeof window.electronNative.setTitleBarOverlay === 'function') {
      try {
        window.electronNative.setTitleBarOverlay({
          color: '#00000000',
          symbolColor: activeTh.isLight ? '#0f172a' : '#f8fafc'
        });
      } catch (e) {}
    }
  }

  function clearTitleBarTimers() {
    if (Array.isArray(window.__AGY_TBO_TIMERS__)) {
      window.__AGY_TBO_TIMERS__.forEach((id) => clearTimeout(id));
    }
    window.__AGY_TBO_TIMERS__ = [];
  }

  function scheduleTitleBarSync(stOverride) {
    clearTitleBarTimers();
    const st = stOverride || getState();
    if (!st.themeEnabled) return;
    syncTitleBarOverlay(st);
    [300, 900, 2000, 4000, 7000].forEach((ms) => {
      window.__AGY_TBO_TIMERS__.push(setTimeout(() => syncTitleBarOverlay(), ms));
    });
  }

  function openStudio() {
    if (_AGY.mod.studio && typeof _AGY.mod.studio.open === 'function') {
      _AGY.mod.studio.open();
    }
  }

  function removeCustomTheme() {
    clearTitleBarTimers();
    if (window.__AGY_TICK_TIMER__) {
      clearTimeout(window.__AGY_TICK_TIMER__);
      window.__AGY_TICK_TIMER__ = 0;
    }
    if (window.__AGY_TICK_RAF__) {
      cancelAnimationFrame(window.__AGY_TICK_RAF__);
      window.__AGY_TICK_RAF__ = 0;
    }
    if (window.__AGY_SHELL_RAF__) {
      cancelAnimationFrame(window.__AGY_SHELL_RAF__);
      window.__AGY_SHELL_RAF__ = 0;
    }
    if (window.__AGY_SIDE_SETTLE_TIMER__) {
      clearTimeout(window.__AGY_SIDE_SETTLE_TIMER__);
      window.__AGY_SIDE_SETTLE_TIMER__ = 0;
    }
    if (window.__AGY_MODAL_OBSERVER__) {
      try { window.__AGY_MODAL_OBSERVER__.disconnect(); } catch (e) {}
      window.__AGY_MODAL_OBSERVER__ = null;
    }
    if (window.__AGY_SHELL_RO__) {
      try { window.__AGY_SHELL_RO__.disconnect(); } catch (e) {}
      window.__AGY_SHELL_RO__ = null;
    }
    if (window.__AGY_SCROLL_AC__) {
      try { window.__AGY_SCROLL_AC__.abort(); } catch (e) {}
      window.__AGY_SCROLL_AC__ = null;
    }
    activeVideoUrl = '';
    if (_AGY.mod.studio && typeof _AGY.mod.studio.destroy === 'function') {
      try { _AGY.mod.studio.destroy(); } catch (e) {}
    }
    window.__AGY_LAST_GLASS__ = null;
    window.__AGY_HOLE_EL__ = null;
    window.__AGY_SIDE_EL__ = null;
    window.__AGY_SIDE_WRAP_EL__ = null;
    window.__AGY_SIDEBAR_PANE_EL__ = null;
    [
      'antigravity-custom-theme-active',
      'agy-custom-theme-sidebar-btn',
      'agy-custom-theme-settings-btn',
      'agy-custom-theme-modal-backdrop',
      'agy-custom-theme-modal-dialog',
      'agy-studio-style',
      'agy-bg-video',
      // DOM left behind by the pre-slim (v2) build, if still mounted.
      'agy-fx-canvas', 'agy-fx-aurora', 'agy-fx-style', 'agy-fx-pause-btn',
      'agy-companion-root', 'agy-companion-style'
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    document.querySelectorAll('[data-agy-scroll-bound]').forEach((el) => {
      delete el.dataset.agyScrollBound;
      el.classList.remove('agy-scrolled');
    });
    const shell = document.querySelector('.agy-shell');
    if (shell) {
      delete shell.dataset.agyHoleActive;
      delete shell.dataset.agySideGlass;
      delete shell.dataset.agyTboMounted;
      [
        '--agy-hole-clip', '--agy-l-glass-bg', '--agy-sidebar-w', '--agy-hdr-h',
        '--agy-side-l', '--agy-side-t', '--agy-side-r', '--agy-side-b'
      ].forEach((prop) => {
        shell.style.removeProperty(prop);
      });
    }
    if (window.electronNative && typeof window.electronNative.setTitleBarOverlay === 'function') {
      try {
        window.electronNative.setTitleBarOverlay({ color: '#111114', symbolColor: '#f8fafc' });
      } catch (e) {}
    }
  }

  function syncTriggerButtonLabels() {
    const sidebarBtn = document.getElementById('agy-custom-theme-sidebar-btn');
    if (sidebarBtn) {
      const label = 'Đổi giao diện';
      sidebarBtn.title = `${label} (Ctrl+Alt+T)`;
      const span = sidebarBtn.querySelector('span');
      if (span) span.textContent = label;
    }
    const settingsBtn = document.getElementById('agy-custom-theme-settings-btn');
    if (settingsBtn) {
      const span = settingsBtn.querySelector('span');
      if (span) span.textContent = 'Mở panel giao diện';
    }
  }

  function createSidebarTriggerButton() {
    const label = 'Đổi giao diện';
    const btn = document.createElement('button');
    btn.id = 'agy-custom-theme-sidebar-btn';
    btn.type = 'button';
    btn.title = `${label} (Ctrl+Alt+T)`;
    btn.className = 'w-full flex items-center gap-2.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg transition-colors cursor-pointer select-none';
    btn.style.cssText = 'text-align: left;';
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg><span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(label)}</span>`;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openStudio();
    });
    return btn;
  }

  function injectMainSidebarButton() {
    if (document.getElementById('agy-custom-theme-sidebar-btn')) return;

    const sidebar = document.querySelector('.bg-sidebar');
    const searchRoot = sidebar || document;

    // 1. Primary anchor: [data-testid="settings-button"] (insert cleanly right BEFORE it)
    const settingsBtn = searchRoot.querySelector('[data-testid="settings-button"]') || document.querySelector('[data-testid="settings-button"]');
    if (settingsBtn && settingsBtn.parentNode) {
      const btn = createSidebarTriggerButton();
      settingsBtn.parentNode.insertBefore(btn, settingsBtn);
      return;
    }

    // 2. Secondary anchor: [data-testid="sidebar-navigation-items"] (after plugins/automations button)
    const navItems = document.querySelector('[data-testid="sidebar-navigation-items"]');
    if (navItems) {
      const btn = createSidebarTriggerButton();
      const afterEl = navItems.querySelector('[data-testid="plugins-button"]') || navItems.querySelector('[data-testid="automations-button"]');
      if (afterEl && afterEl.parentNode) {
        afterEl.parentNode.insertBefore(btn, afterEl.nextSibling);
      } else {
        navItems.appendChild(btn);
      }
      return;
    }

    // 3. Legacy fallback: span text 'Customizations' or 'Settings' inside .bg-sidebar
    if (!sidebar) return;
    const spans = Array.from(sidebar.querySelectorAll('span'));
    const targetSpan = spans.find((s) => {
      const txt = s.textContent?.trim();
      return txt === 'Customizations' || txt === 'Settings';
    });
    if (!targetSpan) return;
    const row = targetSpan.closest('a, button, div[role="button"], .group\\/headerbtn') || targetSpan.parentElement;
    if (!row || !row.parentNode) return;
    const btn = createSidebarTriggerButton();
    if (targetSpan.textContent?.trim() === 'Settings') {
      row.parentNode.insertBefore(btn, row);
    } else {
      row.parentNode.insertBefore(btn, row.nextSibling);
    }
  }

  function injectSettingsModalButton() {
    const modal = document.querySelector('.settings-modal-container');
    if (!modal || document.getElementById('agy-custom-theme-settings-btn')) return;

    const headers = Array.from(modal.querySelectorAll('h2, h3'));
    const appearanceHeader = headers.find((h) => h.textContent?.trim() === 'Appearance');
    if (!appearanceHeader) return;

    let targetContainer = appearanceHeader.parentElement;
    while (targetContainer && !targetContainer.className.includes('justify-between') && targetContainer !== modal) {
      targetContainer = targetContainer.parentElement;
    }

    if (!targetContainer || !targetContainer.parentNode) return;

    Array.from(targetContainer.parentNode.children).forEach((child) => {
      if (child.id === 'agy-custom-theme-settings-btn') child.remove();
    });

    const activeTh = getEffectiveTheme();
    const btn = document.createElement('button');
    btn.id = 'agy-custom-theme-settings-btn';
    btn.type = 'button';
    btn.className = 'select-none rounded px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer';
    btn.style.cssText = `background: ${activeTh.btnBg || 'rgba(15, 30, 58, 0.72)'}; color: ${activeTh.isLight ? '#0f172a' : '#f8fafc'}; border: 1px solid ${activeTh.borderColor || 'rgba(255, 255, 255, 0.25)'}; box-shadow: 0 2px 10px ${activeTh.glow || 'rgba(0, 0, 0, 0.25)'}; margin-top: 8px; margin-bottom: 8px; display: inline-flex; align-items: center; gap: 6px;`;
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg><span>${escapeHtml('Mở panel giao diện')}</span>`;

    targetContainer.parentNode.insertBefore(btn, targetContainer.nextSibling);

    btn.addEventListener('click', () => {
      openStudio();
    });
  }

  function hookSidebarScroll() {
    if (!window.__AGY_SCROLL_AC__) return;
    const scrollers = document.querySelectorAll('.agy-shell .bg-sidebar .overflow-y-auto');
    scrollers.forEach((sc) => {
      if (sc.dataset.agyScrollBound) return;
      sc.dataset.agyScrollBound = '1';
      const sync = () => sc.classList.toggle('agy-scrolled', sc.scrollTop > 2);
      sync();
      sc.addEventListener('scroll', sync, { passive: true, signal: window.__AGY_SCROLL_AC__.signal });
    });
  }

  // Resolve the overflow:hidden slide wrapper inside aux-pane-split whose width animates 0px <-> openWidth.
  // Observing [data-side-panel-body] alone misses panel close because its inner width stays constant while clipped off-screen.
  function getSideClipWrap(sideBody) {
    if (!sideBody) return null;
    const splitRoot = sideBody.closest('[data-testid="aux-pane-split"], [data-split-root="true"]');
    if (!splitRoot) return null;
    let cur = sideBody;
    while (cur && cur.parentElement && cur.parentElement !== splitRoot) {
      cur = cur.parentElement;
    }
    return cur && cur.parentElement === splitRoot ? cur : null;
  }

  function clearSideGlass(shell) {
    delete shell.dataset.agySideGlass;
    shell.style.removeProperty('--agy-side-l');
    shell.style.removeProperty('--agy-side-t');
    shell.style.removeProperty('--agy-side-r');
    shell.style.removeProperty('--agy-side-b');
  }

  function syncShellMetrics() {
    if (!getState().themeEnabled) return;
    const shell = document.querySelector('.agy-shell');
    if (!shell) return;
    const split = shell.querySelector('[data-testid="sidebar-split"]');
    const sidebarPane = split ? split.firstElementChild : null;
    const titleBar = shell.querySelector('[class*="@container/titlebar"]');
    const sw = sidebarPane ? Math.round(sidebarPane.getBoundingClientRect().width) : 0;
    const shellRect = shell.getBoundingClientRect();
    const hdrBottom = titleBar ? Math.round(titleBar.getBoundingClientRect().bottom - shellRect.top) : 35;
    shell.style.setProperty('--agy-sidebar-w', sw + 'px');
    shell.style.setProperty('--agy-hdr-h', hdrBottom + 'px');

    const hasHoleAttr = document.body.getAttribute('data-has-browser-hole') === 'true';
    const holeEl = hasHoleAttr ? shell.querySelector('[data-browser-hole]:not([data-browser-hole="false"])') : null;
    if (holeEl) {
      if (window.__AGY_SHELL_RO__ && window.__AGY_HOLE_EL__ !== holeEl) {
        try { window.__AGY_SHELL_RO__.observe(holeEl); } catch (e) {}
        window.__AGY_HOLE_EL__ = holeEl;
      }
      const hRect = holeEl.getBoundingClientRect();
      if (hRect.width > 1 && hRect.height > 1) {
        const l = Math.max(0, Math.round(hRect.left - shellRect.left));
        const t = Math.max(0, Math.round(hRect.top - shellRect.top));
        const r = Math.max(l, Math.round(hRect.right - shellRect.left));
        const b = Math.max(t, Math.round(hRect.bottom - shellRect.top));
        const clipVal = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`;
        shell.style.setProperty('--agy-hole-clip', clipVal);
        shell.dataset.agyHoleActive = '1';
        clearSideGlass(shell);
        const holeVideo = document.getElementById('agy-bg-video');
        if (holeVideo) holeVideo.style.clipPath = clipVal;
        return;
      }
    }
    window.__AGY_HOLE_EL__ = null;
    delete shell.dataset.agyHoleActive;
    shell.style.removeProperty('--agy-hole-clip');
    const bgVideo = document.getElementById('agy-bg-video');
    if (bgVideo) bgVideo.style.clipPath = 'none';

    const sideBody = shell.querySelector('[data-side-panel-body="true"]');
    if (sideBody) {
      const sideClipWrap = getSideClipWrap(sideBody);
      if (window.__AGY_SHELL_RO__ && window.__AGY_SIDE_EL__ !== sideBody) {
        try { window.__AGY_SHELL_RO__.observe(sideBody); } catch (e) {}
        window.__AGY_SIDE_EL__ = sideBody;
      }
      if (sideClipWrap && window.__AGY_SIDE_WRAP_EL__ !== sideClipWrap) {
        if (window.__AGY_SHELL_RO__) {
          try { window.__AGY_SHELL_RO__.observe(sideClipWrap); } catch (e) {}
        }
        if (window.__AGY_SCROLL_AC__) {
          sideClipWrap.addEventListener('transitionend', (ev) => {
            if (ev.target === sideClipWrap && (ev.propertyName === 'width' || ev.propertyName === 'visibility')) {
              scheduleShellSync();
            }
          }, { signal: window.__AGY_SCROLL_AC__.signal });
        }
        window.__AGY_SIDE_WRAP_EL__ = sideClipWrap;
      }
      const sideOpenHost = sideBody.closest('[data-side-panel-open], [data-aux-pane-open]');
      const sideHiddenByAttr = Boolean(
        sideOpenHost &&
        sideOpenHost.getAttribute('data-side-panel-open') === 'false' &&
        sideOpenHost.getAttribute('data-aux-pane-open') === 'false'
      );
      const sideVisible = getComputedStyle(sideBody).visibility !== 'hidden';
      const wrapRect = sideClipWrap ? sideClipWrap.getBoundingClientRect() : null;
      const sRect = sideBody.getBoundingClientRect();
      const hasContent = sideBody.children.length > 0;
      const wrapOpen = wrapRect ? wrapRect.width > 24 : !sideHiddenByAttr;

      if (hasContent && sideVisible && wrapOpen && sRect.width > 24 && sRect.height > 24) {
        const visLeft = wrapRect ? Math.max(sRect.left, wrapRect.left) : sRect.left;
        const visRight = wrapRect ? Math.min(sRect.right, wrapRect.right) : sRect.right;
        const visTop = wrapRect ? Math.max(sRect.top, wrapRect.top) : sRect.top;
        const visBottom = wrapRect ? Math.min(sRect.bottom, wrapRect.bottom) : sRect.bottom;
        if (visLeft < shellRect.right - 8 && visRight > shellRect.left + 8) {
          const sl = Math.max(sw, Math.round(visLeft - shellRect.left));
          const stTop = Math.max(hdrBottom, Math.round(visTop - shellRect.top));
          const sr = Math.min(Math.round(shellRect.width), Math.max(sl, Math.round(visRight - shellRect.left)));
          const sb = Math.min(Math.round(shellRect.height), Math.max(stTop, Math.round(visBottom - shellRect.top)));
          if (sr - sl > 20 && sb - stTop > 20) {
            shell.style.setProperty('--agy-side-l', sl + 'px');
            shell.style.setProperty('--agy-side-t', stTop + 'px');
            shell.style.setProperty('--agy-side-r', sr + 'px');
            shell.style.setProperty('--agy-side-b', sb + 'px');
            shell.dataset.agySideGlass = '1';
            return;
          }
        }
      }
    }
    clearSideGlass(shell);
  }

  function hookShellMetrics(forceSync = false) {
    if (!getState().themeEnabled) return;
    const shell = document.querySelector('.agy-shell');
    if (!shell) return;
    let needsSync = forceSync;
    if (!shell.dataset.agyTboMounted) {
      shell.dataset.agyTboMounted = '1';
      scheduleTitleBarSync();
      syncVideoWallpaper();
      needsSync = true;
    }
    if (window.__AGY_LAST_GLASS__ && window.__AGY_LAST_GLASS__.url && !shell.style.getPropertyValue('--agy-l-glass-bg')) {
      shell.style.setProperty('--agy-l-glass-bg', 'url("' + window.__AGY_LAST_GLASS__.url + '")');
    }
    if (!window.__AGY_SHELL_RO__ && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncShellMetrics);
      ro.observe(shell);
      window.__AGY_SHELL_RO__ = ro;
      needsSync = true;
    }
    if (window.__AGY_SHELL_RO__) {
      const sidebarPane = shell.querySelector('[data-testid="sidebar-split"]')?.firstElementChild;
      if (sidebarPane && window.__AGY_SIDEBAR_PANE_EL__ !== sidebarPane) {
        try { window.__AGY_SHELL_RO__.observe(sidebarPane); } catch (e) {}
        window.__AGY_SIDEBAR_PANE_EL__ = sidebarPane;
        needsSync = true;
      }
    }
    const holeEl = document.body.getAttribute('data-has-browser-hole') === 'true'
      ? shell.querySelector('[data-browser-hole]:not([data-browser-hole="false"])')
      : null;
    const sideBody = shell.querySelector('[data-side-panel-body="true"]');
    const sideClipWrap = getSideClipWrap(sideBody);
    if (holeEl !== window.__AGY_HOLE_EL__ || sideBody !== window.__AGY_SIDE_EL__ || sideClipWrap !== window.__AGY_SIDE_WRAP_EL__) {
      needsSync = true;
    }
    if (needsSync) syncShellMetrics();
  }

  function tick(forceShell = false) {
    injectMainSidebarButton();
    injectSettingsModalButton();
    if (!getState().themeEnabled) return;
    hookSidebarScroll();
    hookShellMetrics(forceShell);
  }

  function scheduleShellSync() {
    if (window.__AGY_SHELL_RAF__) return;
    window.__AGY_SHELL_RAF__ = requestAnimationFrame(() => {
      window.__AGY_SHELL_RAF__ = 0;
      hookShellMetrics(true);
    });
  }

  // Coalesce rapid React DOM updates (e.g., AI token streaming) to ~5Hz so layout/reflow stays near 0% CPU
  function scheduleTick() {
    if (window.__AGY_TICK_TIMER__ || window.__AGY_TICK_RAF__) return;
    window.__AGY_TICK_TIMER__ = setTimeout(() => {
      window.__AGY_TICK_TIMER__ = 0;
      window.__AGY_TICK_RAF__ = requestAnimationFrame(() => {
        window.__AGY_TICK_RAF__ = 0;
        tick(false);
      });
    }, 200);
  }

  function onDomMutation(mutations) {
    let attrChanged = false;
    let sideToggleChanged = false;
    let relevantChildChange = false;
    const sidebarBtnExists = Boolean(document.getElementById('agy-custom-theme-sidebar-btn'));
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'attributes') {
        attrChanged = true;
        if (m.attributeName === 'data-side-panel-open' || m.attributeName === 'data-aux-pane-open') {
          sideToggleChanged = true;
          break;
        }
        continue;
      }
      if (m.type === 'childList') {
        const t = m.target;
        if (sidebarBtnExists && t && t.nodeType === 1 && t.closest && t.closest('[data-testid="agent-response"]')) {
          continue;
        }
        relevantChildChange = true;
      }
    }
    if (attrChanged) {
      scheduleShellSync();
      if (sideToggleChanged) {
        if (window.__AGY_SIDE_SETTLE_TIMER__) clearTimeout(window.__AGY_SIDE_SETTLE_TIMER__);
        window.__AGY_SIDE_SETTLE_TIMER__ = setTimeout(() => {
          window.__AGY_SIDE_SETTLE_TIMER__ = 0;
          scheduleShellSync();
        }, 560);
      }
    } else if (relevantChildChange || !sidebarBtnExists) {
      scheduleTick();
    }
  }

  // Expose shared helpers on AGY before boot() so the panel module can use them
  _AGY.THEME_KEYS = THEME_KEYS;
  _AGY.DEFAULT_THEME_KEY = DEFAULT_THEME_KEY;
  _AGY.MODE_CUSTOM = MODE_CUSTOM;
  _AGY.CONFIG_KEYS = CONFIG_KEYS;
  _AGY.escapeHtml = escapeHtml;
  _AGY.safeCssUrl = safeCssUrl;
  _AGY.getState = getState;
  _AGY.getEffectiveTheme = getEffectiveTheme;
  _AGY.applyTheme = applyTheme;
  _AGY.resetConfig = resetConfig;
  _AGY.compressWallpaperFile = compressWallpaperFile;
  _AGY.openStudio = openStudio;
  _AGY.uploadMediaFile = uploadMediaFile;
  _AGY.deleteMediaFile = deleteMediaFile;
  _AGY.resolveMediaUrl = resolveMediaUrl;
  _AGY.removeCustomTheme = removeCustomTheme;

  window.__ANTIGRAVITY_APPLY_CUSTOM_THEME__ = applyTheme;
  window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__ = removeCustomTheme;
  window.__ANTIGRAVITY_OPEN_THEME_MODAL__ = openStudio;
  window.__ANTIGRAVITY_GET_THEME_STATE__ = getState;

  function boot() {
    clearTitleBarTimers();
    if (window.__AGY_TICK_TIMER__) {
      clearTimeout(window.__AGY_TICK_TIMER__);
      window.__AGY_TICK_TIMER__ = 0;
    }
    if (window.__AGY_TICK_RAF__) {
      cancelAnimationFrame(window.__AGY_TICK_RAF__);
      window.__AGY_TICK_RAF__ = 0;
    }
    if (window.__AGY_SHELL_RAF__) {
      cancelAnimationFrame(window.__AGY_SHELL_RAF__);
      window.__AGY_SHELL_RAF__ = 0;
    }
    if (window.__AGY_SIDE_SETTLE_TIMER__) {
      clearTimeout(window.__AGY_SIDE_SETTLE_TIMER__);
      window.__AGY_SIDE_SETTLE_TIMER__ = 0;
    }
    if (window.__AGY_SHELL_RO__) {
      try { window.__AGY_SHELL_RO__.disconnect(); } catch (e) {}
      window.__AGY_SHELL_RO__ = null;
    }
    if (window.__AGY_SCROLL_AC__) {
      try { window.__AGY_SCROLL_AC__.abort(); } catch (e) {}
    }
    window.__AGY_SCROLL_AC__ = new AbortController();
    const sig = window.__AGY_SCROLL_AC__.signal;

    window.addEventListener('load', () => scheduleTitleBarSync(), { signal: sig });
    window.addEventListener('focus', () => syncTitleBarOverlay(), { signal: sig });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncTitleBarOverlay();
    }, { signal: sig });

    // Global shortcut: Ctrl+Alt+T (Win/Linux) or Cmd+Option+T (macOS)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && (e.code === 'KeyT' || String(e.key || '').toLowerCase() === 't')) {
        e.preventDefault();
        e.stopPropagation();
        if (_AGY.mod.studio && typeof _AGY.mod.studio.toggle === 'function') {
          _AGY.mod.studio.toggle();
        } else {
          openStudio();
        }
      }
    }, { signal: sig });

    document.querySelectorAll('[data-agy-scroll-bound]').forEach((el) => delete el.dataset.agyScrollBound);
    document.querySelectorAll('[data-agy-tbo-mounted]').forEach((el) => delete el.dataset.agyTboMounted);
    ['agy-custom-theme-modal-backdrop', 'agy-custom-theme-modal-dialog', 'agy-custom-theme-sidebar-btn', 'agy-custom-theme-settings-btn'].forEach((id) => {
      const stale = document.getElementById(id);
      if (stale) stale.remove();
    });

    window.__AGY_HOLE_EL__ = null;
    window.__AGY_SIDE_EL__ = null;
    window.__AGY_SIDE_WRAP_EL__ = null;
    window.__AGY_SIDEBAR_PANE_EL__ = null;
    applyTheme();
    if (window.__AGY_MODAL_OBSERVER__) {
      window.__AGY_MODAL_OBSERVER__.disconnect();
    }
    if (document.body) {
      window.__AGY_MODAL_OBSERVER__ = new MutationObserver(onDomMutation);
      window.__AGY_MODAL_OBSERVER__.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-has-browser-hole', 'data-browser-hole', 'data-side-panel-open', 'data-aux-pane-open']
      });
    }
    tick(true);
  }

  if (document.body && (document.head || document.documentElement)) {
    boot();
  } else {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  }
})();
