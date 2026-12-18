(() => {
  if (typeof AGY !== 'object' || !AGY.mod) return;

  // Slim Vietnamese panel: master toggle, 3-mode segmented selector
  // (Midnight Obsidian / Porcelain Daylight / Custom), mode-specific controls,
  // auto palette and restore. Opened with Ctrl+Alt+T or sidebar/settings buttons.
  const BACKDROP_ID = 'agy-custom-theme-modal-backdrop';
  const DIALOG_ID = 'agy-custom-theme-modal-dialog';
  const STYLE_ID = 'agy-studio-style';
  const TRASH_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>';
  let statusText = '';
  let statusIsError = false;

  const esc = (v) => (typeof AGY.escapeHtml === 'function' ? AGY.escapeHtml(v) : String(v ?? ''));
  const customModeKey = () => AGY.MODE_CUSTOM || 'custom';

  function ensureStyles() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      const root = document.head || document.documentElement;
      if (!root) return;
      style = document.createElement('style');
      style.id = STYLE_ID;
      root.appendChild(style);
    }
    style.textContent = `
      @keyframes agyModalScaleIn {
        from { opacity:0; transform:scale(0.96) translateY(6px); }
        to { opacity:1; transform:scale(1) translateY(0); }
      }
      @keyframes agyBackdropFadeIn {
        from { opacity:0; }
        to { opacity:1; }
      }
      #${BACKDROP_ID} { position:fixed; inset:0; z-index:6000; display:none;
        align-items:center; justify-content:center; padding:24px 16px; box-sizing:border-box;
        background:rgba(0,0,0,0.45); -webkit-app-region:no-drag; }
      #${BACKDROP_ID}.agy-open { display:flex; animation:agyBackdropFadeIn 200ms cubic-bezier(0.16, 1, 0.3, 1) both; }
      #${DIALOG_ID} { margin:0; -webkit-app-region:no-drag; border:1px solid rgba(255,255,255,0.16); border-radius:16px; padding:0;
        width:min(720px, calc(100vw - 32px)); height:min(600px, calc(100vh - 48px)); overflow:hidden; box-sizing:border-box; }
      #${BACKDROP_ID}.agy-open #${DIALOG_ID} { animation:agyModalScaleIn 200ms cubic-bezier(0.16, 1, 0.3, 1) both; }
      @media (prefers-reduced-motion: reduce) {
        #${BACKDROP_ID}.agy-open, #${BACKDROP_ID}.agy-open #${DIALOG_ID} { animation:none; }
      }
      #${DIALOG_ID} .agy-panel { padding:20px 24px 22px; font-size:13.5px; line-height:1.45;
        height:100%; overflow-y:auto; box-sizing:border-box; }
      #${DIALOG_ID} h2 { font-size:16px; margin:0; font-weight:600; }
      #${DIALOG_ID} .agy-row { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-top:14px; flex-wrap:wrap; }
      #${DIALOG_ID} .agy-row > label { flex:1 1 180px; }
      #${DIALOG_ID} .agy-slider-row > label { flex:0 0 210px; }
      #${DIALOG_ID} .agy-row-end { justify-content:flex-end; }
      #${DIALOG_ID} .agy-group { display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap; }
      #${DIALOG_ID} .agy-seg { display:inline-flex; align-items:center; gap:4px; padding:3px; border-radius:11px;
        border:1px solid rgba(127,127,127,0.32); background:rgba(127,127,127,0.08); flex-wrap:wrap; }
      #${DIALOG_ID} input[type="range"] { flex:1 1 220px; accent-color:var(--agy-accent, #38bdf8); cursor:pointer; }
      #${DIALOG_ID} input[type="checkbox"] { accent-color:var(--agy-accent, #38bdf8); width:16px; height:16px; cursor:pointer; }
      #${DIALOG_ID} .agy-val { min-width:48px; text-align:right; font-variant-numeric:tabular-nums; opacity:0.85; }
      #${DIALOG_ID} .agy-btn { cursor:pointer; border-radius:9px; padding:6px 12px; font-size:13px; white-space:nowrap; flex-shrink:0;
        border:1px solid rgba(127,127,127,0.35); background:rgba(127,127,127,0.12); color:inherit; }
      #${DIALOG_ID} .agy-btn:hover { background:rgba(127,127,127,0.22); }
      #${DIALOG_ID} .agy-btn[aria-pressed="true"] { outline:2px solid var(--agy-accent, #38bdf8); outline-offset:1px; }
      #${DIALOG_ID} .agy-seg .agy-btn { border-color:transparent; background:transparent; border-radius:8px; }
      #${DIALOG_ID} .agy-seg .agy-btn:hover { background:rgba(127,127,127,0.18); }
      #${DIALOG_ID} .agy-seg .agy-btn[aria-pressed="true"] {
        background:color-mix(in srgb, var(--agy-accent, #38bdf8) 22%, transparent);
        border-color:color-mix(in srgb, var(--agy-accent, #38bdf8) 78%, transparent); outline:none; font-weight:600; }
      #${DIALOG_ID} .agy-trash { display:inline-flex; align-items:center; justify-content:center;
        min-width:32px; min-height:32px; width:32px; height:32px; padding:0; margin:0;
        border:none; border-radius:0; background:transparent; box-shadow:none; outline:none;
        cursor:pointer; flex-shrink:0; color:#ef4444;
        transition:color 140ms ease, transform 140ms ease; }
      #${DIALOG_ID} .agy-trash:hover { background:transparent; border:none; box-shadow:none;
        color:#f87171; transform:scale(1.12); }
      #${DIALOG_ID} .agy-trash:focus-visible { outline:2px solid #ef4444; outline-offset:2px; border-radius:4px; }
      #${DIALOG_ID} .agy-preview { display:inline-flex; align-items:center; justify-content:center;
        width:88px; height:32px; padding:0; border-radius:9px; overflow:hidden; cursor:pointer; flex-shrink:0;
        border:1px solid rgba(127,127,127,0.45); background:rgba(0,0,0,0.25);
        transition:border-color 140ms ease, box-shadow 140ms ease; }
      #${DIALOG_ID} .agy-preview:hover { border-color:var(--agy-accent, #38bdf8);
        box-shadow:0 0 0 1px color-mix(in srgb, var(--agy-accent, #38bdf8) 55%, transparent); }
      #${DIALOG_ID} .agy-preview img, #${DIALOG_ID} .agy-preview video {
        width:100%; height:100%; object-fit:cover; display:block; pointer-events:none; }
      #${DIALOG_ID} .agy-file { display:none; }
      #${DIALOG_ID} .agy-muted { font-size:12.5px; opacity:0.72; }
      #${DIALOG_ID} .agy-note { margin-top:6px; font-size:12px; opacity:0.75; overflow:hidden;
        text-overflow:ellipsis; white-space:nowrap; }
      #${DIALOG_ID} .agy-status { margin-top:14px; font-size:12.5px; min-height:18px; }
      #${DIALOG_ID} .agy-status.agy-err { color:#f87171; }
      #${DIALOG_ID} .agy-sep { border:none; border-top:1px solid rgba(127,127,127,0.25); margin:16px 0 2px; }
    `;
  }

  function setStatus(text, isError) {
    statusText = text || '';
    statusIsError = Boolean(isError);
    const el = document.querySelector(`#${DIALOG_ID} .agy-status`);
    if (el) {
      el.textContent = statusText;
      el.classList.toggle('agy-err', statusIsError);
    }
  }

  function extractPalette() {
    const st = AGY.getState();
    const base = (AGY.THEMES || {})[st.themeName] || {};
    const src = st.customWp || base.wallpaper || '';
    if (!src) {
      setStatus('Chưa có ảnh nền để lấy màu. Hãy chọn ảnh trước.', true);
      return;
    }
    if (!AGY.mod.palette || typeof AGY.mod.palette.extractFromImage !== 'function') {
      setStatus('Module lấy màu chưa sẵn sàng.', true);
      return;
    }
    setStatus('Đang lấy màu từ ảnh…', false);
    AGY.mod.palette.extractFromImage(src, (pal, err) => {
      if (!pal || err) {
        setStatus('Lấy màu thất bại' + (err && err.message ? `: ${err.message}` : '.'), true);
        return;
      }
      statusText = `Đã áp màu tự động (${pal.isLight ? 'nền sáng' : 'nền tối'}).`;
      statusIsError = false;
      AGY.applyTheme({ customPalette: pal });
      render();
    });
  }

  function sliderRow(id, label, min, max, value, unit) {
    return `<div class="agy-row agy-slider-row">
      <label for="${id}">${label}</label>
      <input id="${id}" type="range" min="${min}" max="${max}" step="1" value="${value}">
      <span class="agy-val" id="${id}-val">${value}${unit}</span>
    </div>`;
  }

  function render() {
    const dialog = document.getElementById(DIALOG_ID);
    if (!dialog) return;
    const st = AGY.getState();
    const theme = (typeof AGY.getEffectiveTheme === 'function' ? AGY.getEffectiveTheme(st) : {}) || {};
    const keys = AGY.THEME_KEYS || Object.keys(AGY.THEMES || {});
    const modeCustom = customModeKey();
    const isCustom = st.themeMode === modeCustom;
    const isVideoBg = st.bgType === 'video';
    const accent = theme.primary || '#38bdf8';

    dialog.dataset.agyEnabled = String(Boolean(st.themeEnabled));
    dialog.dataset.agyMode = String(st.themeMode || '');
    dialog.dataset.agyBgType = isVideoBg ? 'video' : 'image';

    let bodyHtml = '';
    if (st.themeEnabled) {
      const modeItems = keys
        .map((name) => ({ mode: name, label: name }))
        .concat([{ mode: modeCustom, label: 'Ảnh/video tùy chỉnh' }]);
      const modeBtns = modeItems.map(({ mode, label }) =>
        `<button type="button" class="agy-btn agy-mode" data-mode="${esc(mode)}" aria-pressed="${mode === st.themeMode}">${esc(label)}</button>`
      ).join('');

      const bgTypeBtns = [
        { type: 'image', label: 'Ảnh' },
        { type: 'video', label: 'Video' }
      ].map(({ type, label }) =>
        `<button type="button" class="agy-btn agy-bgtype" data-bgtype="${type}" aria-pressed="${(isVideoBg ? 'video' : 'image') === type}">${label}</button>`
      ).join('');

      const videoUrl = (st.customVideo && typeof AGY.resolveMediaUrl === 'function') ? AGY.resolveMediaUrl(st.customVideo) : '';
      const wpControl = st.customWp
        ? `<button type="button" class="agy-trash" id="agy-wp-clear" aria-label="Xóa ảnh" title="Xóa ảnh">${TRASH_SVG}</button>
           <label class="agy-preview" for="agy-wp-upload" title="Đổi ảnh nền"><img src="${esc(st.customWp)}" alt="Ảnh nền đang dùng"></label>`
        : `<label class="agy-btn" for="agy-wp-upload">Chọn ảnh</label>`;
      const videoControl = (st.customVideo && videoUrl)
        ? `<button type="button" class="agy-trash" id="agy-video-clear" aria-label="Xóa video" title="Xóa video">${TRASH_SVG}</button>
           <label class="agy-preview" for="agy-video-upload" title="Đổi video nền"><video src="${esc(videoUrl)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video></label>`
        : `<label class="agy-btn" for="agy-video-upload">Chọn video</label>
           ${st.customVideo ? `<button type="button" class="agy-trash" id="agy-video-clear" aria-label="Xóa video" title="Xóa video">${TRASH_SVG}</button>` : ''}`;

      const mediaRow = isVideoBg ? `
        <div class="agy-row">
          <label>Video nền</label>
          <span class="agy-group">
            ${videoControl}
            <input class="agy-file" id="agy-video-upload" type="file" accept="video/mp4,video/webm">
          </span>
        </div>
        ${st.customVideo ? `<div class="agy-note" title="${esc(st.customVideo)}">Video đang dùng: ${esc(st.customVideo)}</div>` : ''}
      ` : `
        <div class="agy-row">
          <label>Ảnh nền</label>
          <span class="agy-group">
            ${wpControl}
            <input class="agy-file" id="agy-wp-upload" type="file" accept="image/*">
          </span>
        </div>
      `;

      const paletteSection = isVideoBg ? `
        <div class="agy-row">
          <span class="agy-muted">Tự lấy màu từ ảnh chỉ áp dụng khi chọn nền Ảnh.</span>
        </div>
        <div class="agy-row${st.customPalette ? '' : ' agy-row-end'}">
          ${st.customPalette ? '<span class="agy-group"><button type="button" class="agy-btn" id="agy-palette-clear">Bỏ màu tự động</button></span>' : ''}
          <button type="button" class="agy-btn" id="agy-reset">Khôi phục mặc định</button>
        </div>
      ` : `
        <div class="agy-row">
          <label for="agy-auto-palette">Tự lấy màu từ ảnh</label>
          <input id="agy-auto-palette" type="checkbox" ${st.autoPalette ? 'checked' : ''}>
        </div>
        <div class="agy-row">
          <span class="agy-group">
            <button type="button" class="agy-btn" id="agy-palette-now">Lấy màu ngay</button>
            ${st.customPalette ? '<button type="button" class="agy-btn" id="agy-palette-clear">Bỏ màu tự động</button>' : ''}
          </span>
          <button type="button" class="agy-btn" id="agy-reset">Khôi phục mặc định</button>
        </div>
      `;

      const modeSection = isCustom ? `
        <hr class="agy-sep">
        <div class="agy-row">
          <label>Kiểu nền</label>
          <span class="agy-seg" role="group" aria-label="Kiểu nền">${bgTypeBtns}</span>
        </div>
        ${mediaRow}

        <hr class="agy-sep">
        ${sliderRow('agy-dim-slider', 'Độ tối nền', 15, 92, st.dimming, '%')}
        ${sliderRow('agy-blur-slider', 'Độ mờ kính (blur)', 0, 16, st.glassBlur, 'px')}
        ${sliderRow('agy-glass-slider', 'Độ đậm panel (glass)', 20, 100, st.glassOpacity, '%')}

        <hr class="agy-sep">
        ${paletteSection}
      ` : `
        <hr class="agy-sep">
        ${sliderRow('agy-glass-slider', 'Độ đậm panel (glass)', 20, 100, st.glassOpacity, '%')}

        <hr class="agy-sep">
        <div class="agy-row agy-row-end">
          <button type="button" class="agy-btn" id="agy-reset">Khôi phục mặc định</button>
        </div>
      `;

      bodyHtml = `
        <hr class="agy-sep">
        <div class="agy-row">
          <label>Chế độ theme</label>
          <span class="agy-seg" role="group" aria-label="Chế độ theme">${modeBtns}</span>
        </div>
        ${modeSection}
        <div class="agy-status${statusIsError ? ' agy-err' : ''}">${esc(statusText)}</div>
      `;
    }

    dialog.innerHTML = `<div class="agy-panel" style="--agy-accent:${esc(accent)};background:${esc(theme.modalBg || '#111827')};color:${esc(theme.uiTextColor || theme.textColor || '#f8fafc')}">
      <div class="agy-row" style="margin-top:0">
        <h2>Giao diện</h2>
        <button type="button" class="agy-btn" id="agy-panel-close" aria-label="Đóng">✕</button>
      </div>

      <div class="agy-row">
        <label for="agy-theme-enabled">Bật giao diện tùy chỉnh</label>
        <input id="agy-theme-enabled" type="checkbox" ${st.themeEnabled ? 'checked' : ''}>
      </div>
      ${bodyHtml}
    </div>`;
    bind(dialog);
  }

  function bindSlider(dialog, id, unit, apply) {
    const input = dialog.querySelector('#' + id);
    const val = dialog.querySelector('#' + id + '-val');
    if (!input) return;
    input.addEventListener('input', () => {
      const v = parseInt(input.value, 10);
      if (val) val.textContent = v + unit;
      apply(v);
    });
  }

  function bind(dialog) {
    const on = (sel, ev, fn) => {
      const el = dialog.querySelector(sel);
      if (el) el.addEventListener(ev, fn);
    };
    const modeCustom = customModeKey();

    on('#agy-panel-close', 'click', close);
    on('#agy-theme-enabled', 'change', (e) => {
      AGY.applyTheme({ themeEnabled: e.target.checked });
      render();
    });
    dialog.querySelectorAll('.agy-mode').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        if (mode === modeCustom) {
          AGY.applyTheme({ themeMode: modeCustom });
        } else {
          AGY.applyTheme({ themeMode: mode, themeName: mode });
        }
        render();
      });
    });

    dialog.querySelectorAll('.agy-bgtype').forEach((btn) => {
      btn.addEventListener('click', () => {
        AGY.applyTheme({ bgType: btn.dataset.bgtype });
        render();
      });
    });

    on('#agy-wp-upload', 'change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      AGY.compressWallpaperFile(file, (dataUrl) => {
        statusText = 'Đã áp ảnh nền.';
        statusIsError = false;
        AGY.applyTheme({ customWp: dataUrl, themeMode: modeCustom, bgType: 'image', wpEnabled: true });
        render();
        if (AGY.getState().autoPalette) extractPalette();
      });
    });
    on('#agy-wp-clear', 'click', () => {
      statusText = 'Đã xóa ảnh nền.';
      statusIsError = false;
      AGY.applyTheme({ customWp: '' });
      render();
    });

    on('#agy-video-upload', 'change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        setStatus('Đang tải video lên máy local…', false);
        const prev = AGY.getState().customVideo;
        const res = await AGY.uploadMediaFile(file, 'bg');
        if (prev && prev !== res.filename) AGY.deleteMediaFile(prev).catch(() => {});
        statusText = 'Đã áp video nền.';
        statusIsError = false;
        AGY.applyTheme({ customVideo: res.filename, themeMode: modeCustom, bgType: 'video', wpEnabled: true });
        render();
      } catch (err) {
        setStatus(err && err.message ? err.message : 'Tải video thất bại.', true);
      }
    });
    on('#agy-video-clear', 'click', async () => {
      const prev = AGY.getState().customVideo;
      if (prev) await AGY.deleteMediaFile(prev);
      statusText = 'Đã xóa video nền.';
      statusIsError = false;
      AGY.applyTheme({ customVideo: '' });
      render();
    });

    bindSlider(dialog, 'agy-dim-slider', '%', (v) => AGY.applyTheme({ dimming: v }));
    bindSlider(dialog, 'agy-blur-slider', 'px', (v) => AGY.applyTheme({ glassBlur: v }));
    bindSlider(dialog, 'agy-glass-slider', '%', (v) => AGY.applyTheme({ glassOpacity: v }));

    on('#agy-auto-palette', 'change', (e) => {
      AGY.applyTheme({ autoPalette: e.target.checked });
      if (e.target.checked) extractPalette();
    });
    on('#agy-palette-now', 'click', extractPalette);
    on('#agy-palette-clear', 'click', () => {
      statusText = 'Đã bỏ màu tự động, quay về màu preset.';
      statusIsError = false;
      AGY.applyTheme({ customPalette: null });
      render();
    });
    on('#agy-reset', 'click', () => {
      statusText = 'Đã khôi phục giao diện mặc định.';
      statusIsError = false;
      AGY.resetConfig();
      render();
    });
  }

  // Use a fixed overlay instead of <dialog>.showModal(): showModal() marks the
  // rest of the document modal-inert, causing Chromium to collapse empty
  // contenteditable inputs (the chat composer) from 40px to 16px on any reflow.
  function ensureDialog() {
    ensureStyles();
    let backdrop = document.getElementById(BACKDROP_ID);
    let dialog = document.getElementById(DIALOG_ID);
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = BACKDROP_ID;
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) close();
      });
      document.body.appendChild(backdrop);
    }
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.id = DIALOG_ID;
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-label', 'Panel giao diện');
      backdrop.appendChild(dialog);
    } else if (dialog.parentNode !== backdrop) {
      backdrop.appendChild(dialog);
    }
    return dialog;
  }

  function isOpen() {
    const backdrop = document.getElementById(BACKDROP_ID);
    return Boolean(backdrop && backdrop.classList.contains('agy-open'));
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && isOpen()) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }

  function open() {
    ensureDialog();
    const backdrop = document.getElementById(BACKDROP_ID);
    render();
    if (backdrop && !backdrop.classList.contains('agy-open')) {
      backdrop.classList.add('agy-open');
      window.addEventListener('keydown', onKeyDown, true);
    }
  }

  function close() {
    const backdrop = document.getElementById(BACKDROP_ID);
    if (backdrop) backdrop.classList.remove('agy-open');
    window.removeEventListener('keydown', onKeyDown, true);
  }

  function toggle() {
    if (isOpen()) close();
    else open();
  }

  // Called by core after every applyTheme: update controls in place so an
  // in-progress slider drag is not interrupted by a full re-render.
  function sync(stOverride) {
    const dialog = document.getElementById(DIALOG_ID);
    if (!dialog || !isOpen()) return;
    const st = stOverride || AGY.getState();
    const enabledStr = String(Boolean(st.themeEnabled));
    const bgTypeStr = st.bgType === 'video' ? 'video' : 'image';
    if (
      dialog.dataset.agyEnabled !== enabledStr ||
      (st.themeEnabled && dialog.dataset.agyMode !== String(st.themeMode || '')) ||
      (st.themeEnabled && st.themeMode === customModeKey() && dialog.dataset.agyBgType !== bgTypeStr)
    ) {
      render();
      return;
    }
    const panel = dialog.querySelector('.agy-panel');
    if (panel) {
      const theme = (typeof AGY.getEffectiveTheme === 'function' ? AGY.getEffectiveTheme(st) : {}) || {};
      panel.style.setProperty('--agy-accent', theme.primary || '#38bdf8');
      panel.style.background = theme.modalBg || '#111827';
      panel.style.color = theme.uiTextColor || theme.textColor || '#f8fafc';
    }
    const setVal = (id, value, unit) => {
      const input = dialog.querySelector('#' + id);
      const val = dialog.querySelector('#' + id + '-val');
      if (input && document.activeElement !== input) input.value = value;
      if (val) val.textContent = value + unit;
    };
    setVal('agy-dim-slider', st.dimming, '%');
    setVal('agy-blur-slider', st.glassBlur, 'px');
    setVal('agy-glass-slider', st.glassOpacity, '%');
    const te = dialog.querySelector('#agy-theme-enabled');
    if (te) te.checked = Boolean(st.themeEnabled);
    const ap = dialog.querySelector('#agy-auto-palette');
    if (ap) ap.checked = Boolean(st.autoPalette);
    dialog.querySelectorAll('.agy-mode').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === st.themeMode));
    });
    dialog.querySelectorAll('.agy-bgtype').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.bgtype === bgTypeStr));
    });
  }

  function destroy() {
    close();
    const backdrop = document.getElementById(BACKDROP_ID);
    if (backdrop) backdrop.remove();
    const dialog = document.getElementById(DIALOG_ID);
    if (dialog) dialog.remove();
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  }

  AGY.mod.studio = { open, close, toggle, sync, destroy };
})();
