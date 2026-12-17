(() => {
  if (typeof AGY !== 'object' || !AGY.mod) return;

  // Slim Vietnamese panel: wallpaper image/video, dim/blur/glass sliders,
  // auto palette, enable/disable and restore. Opened with Ctrl+Alt+T or the
  // sidebar/settings buttons injected by core.js.
  const DIALOG_ID = 'agy-custom-theme-modal-dialog';
  const STYLE_ID = 'agy-studio-style';
  let statusText = '';
  let statusIsError = false;

  const esc = (v) => (typeof AGY.escapeHtml === 'function' ? AGY.escapeHtml(v) : String(v ?? ''));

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
      #${DIALOG_ID} { margin:auto; -webkit-app-region:no-drag; border:1px solid rgba(255,255,255,0.16); border-radius:16px; padding:0;
        width:min(420px, calc(100vw - 32px)); max-height:calc(100vh - 48px); overflow:auto; }
      #${DIALOG_ID}::backdrop { background:rgba(0,0,0,0.45); }
      #${DIALOG_ID} .agy-panel { padding:18px 20px 20px; font-size:13.5px; line-height:1.45; }
      #${DIALOG_ID} h2 { font-size:16px; margin:0; font-weight:600; }
      #${DIALOG_ID} .agy-row { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:14px; }
      #${DIALOG_ID} .agy-row label { flex:1; }
      #${DIALOG_ID} input[type="range"] { flex:1.4; accent-color:#38bdf8; }
      #${DIALOG_ID} .agy-val { min-width:42px; text-align:right; font-variant-numeric:tabular-nums; opacity:0.85; }
      #${DIALOG_ID} .agy-btn { cursor:pointer; border-radius:9px; padding:6px 12px; font-size:13px;
        border:1px solid rgba(127,127,127,0.35); background:rgba(127,127,127,0.12); color:inherit; }
      #${DIALOG_ID} .agy-btn:hover { background:rgba(127,127,127,0.22); }
      #${DIALOG_ID} .agy-btn[aria-pressed="true"] { outline:2px solid #38bdf8; outline-offset:1px; }
      #${DIALOG_ID} .agy-file { display:none; }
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
      AGY.applyTheme({ customPalette: pal });
      setStatus(`Đã áp màu tự động (${pal.isLight ? 'nền sáng' : 'nền tối'}).`, false);
    });
  }

  function sliderRow(id, label, min, max, value, unit) {
    return `<div class="agy-row">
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
    const presetBtns = keys.map((name) =>
      `<button type="button" class="agy-btn agy-preset" data-name="${esc(name)}" aria-pressed="${name === st.themeName}">${esc(name)}</button>`
    ).join(' ');

    dialog.innerHTML = `<div class="agy-panel" style="background:${esc(theme.modalBg || '#111827')};color:${esc(theme.uiTextColor || theme.textColor || '#f8fafc')}">
      <div class="agy-row" style="margin-top:0">
        <h2>Giao diện</h2>
        <button type="button" class="agy-btn" id="agy-panel-close" aria-label="Đóng">✕</button>
      </div>

      <div class="agy-row">
        <label for="agy-theme-enabled">Bật giao diện tùy chỉnh</label>
        <input id="agy-theme-enabled" type="checkbox" ${st.themeEnabled ? 'checked' : ''}>
      </div>
      <div class="agy-row"><label>Preset</label><span>${presetBtns}</span></div>
      <div class="agy-row">
        <label for="agy-wp-toggle">Bật hình nền</label>
        <input id="agy-wp-toggle" type="checkbox" ${st.wpEnabled ? 'checked' : ''}>
      </div>

      <hr class="agy-sep">
      <div class="agy-row">
        <label>Ảnh nền</label>
        <span>
          <label class="agy-btn" for="agy-wp-upload">Chọn ảnh</label>
          <input class="agy-file" id="agy-wp-upload" type="file" accept="image/*">
          ${st.customWp ? '<button type="button" class="agy-btn" id="agy-wp-clear">Xóa ảnh</button>' : ''}
        </span>
      </div>
      <div class="agy-row">
        <label>Video nền</label>
        <span>
          <label class="agy-btn" for="agy-video-upload">Chọn video</label>
          <input class="agy-file" id="agy-video-upload" type="file" accept="video/mp4,video/webm">
          ${st.customVideo ? '<button type="button" class="agy-btn" id="agy-video-clear">Xóa video</button>' : ''}
        </span>
      </div>
      ${st.customVideo ? `<div class="agy-note" title="${esc(st.customVideo)}">Video đang dùng: ${esc(st.customVideo)}</div>` : ''}

      <hr class="agy-sep">
      ${sliderRow('agy-dim-slider', 'Độ tối nền', 15, 92, st.dimming, '%')}
      ${sliderRow('agy-blur-slider', 'Độ mờ kính (blur)', 0, 16, st.glassBlur, 'px')}
      ${sliderRow('agy-glass-slider', 'Độ đậm panel (glass)', 20, 100, st.glassOpacity, '%')}

      <hr class="agy-sep">
      <div class="agy-row">
        <label for="agy-auto-palette">Tự lấy màu từ ảnh</label>
        <input id="agy-auto-palette" type="checkbox" ${st.autoPalette ? 'checked' : ''}>
      </div>
      <div class="agy-row">
        <span>
          <button type="button" class="agy-btn" id="agy-palette-now">Lấy màu ngay</button>
          ${st.customPalette ? '<button type="button" class="agy-btn" id="agy-palette-clear">Bỏ màu tự động</button>' : ''}
        </span>
        <button type="button" class="agy-btn" id="agy-reset">Khôi phục mặc định</button>
      </div>

      <div class="agy-status${statusIsError ? ' agy-err' : ''}">${esc(statusText)}</div>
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

    on('#agy-panel-close', 'click', close);
    on('#agy-theme-enabled', 'change', (e) => AGY.applyTheme({ themeEnabled: e.target.checked }));
    dialog.querySelectorAll('.agy-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        AGY.applyTheme({ themeName: btn.dataset.name });
        render();
      });
    });
    on('#agy-wp-toggle', 'change', (e) => AGY.applyTheme({ wpEnabled: e.target.checked }));

    on('#agy-wp-upload', 'change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      AGY.compressWallpaperFile(file, (dataUrl) => {
        AGY.applyTheme({ customWp: dataUrl, wpEnabled: true });
        render();
        setStatus('Đã áp ảnh nền.', false);
        if (AGY.getState().autoPalette) extractPalette();
      });
    });
    on('#agy-wp-clear', 'click', () => {
      AGY.applyTheme({ customWp: '' });
      render();
      setStatus('Đã xóa ảnh nền.', false);
    });

    on('#agy-video-upload', 'change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        setStatus('Đang tải video lên máy local…', false);
        const prev = AGY.getState().customVideo;
        const res = await AGY.uploadMediaFile(file, 'bg');
        if (prev && prev !== res.filename) AGY.deleteMediaFile(prev).catch(() => {});
        AGY.applyTheme({ customVideo: res.filename, wpEnabled: true });
        render();
        setStatus('Đã áp video nền.', false);
      } catch (err) {
        setStatus(err && err.message ? err.message : 'Tải video thất bại.', true);
      }
    });
    on('#agy-video-clear', 'click', async () => {
      const prev = AGY.getState().customVideo;
      if (prev) await AGY.deleteMediaFile(prev);
      AGY.applyTheme({ customVideo: '' });
      render();
      setStatus('Đã xóa video nền.', false);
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
      AGY.applyTheme({ customPalette: null });
      render();
      setStatus('Đã bỏ màu tự động, quay về màu preset.', false);
    });
    on('#agy-reset', 'click', () => {
      AGY.resetConfig();
      render();
      setStatus('Đã khôi phục giao diện mặc định.', false);
    });
  }

  function ensureDialog() {
    ensureStyles();
    let dialog = document.getElementById(DIALOG_ID);
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = DIALOG_ID;
      dialog.setAttribute('aria-label', 'Panel giao diện');
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) close();
      });
      document.body.appendChild(dialog);
    }
    return dialog;
  }

  function open() {
    const dialog = ensureDialog();
    render();
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
  }

  function close() {
    const dialog = document.getElementById(DIALOG_ID);
    if (dialog && dialog.open) dialog.close();
  }

  function toggle() {
    const dialog = document.getElementById(DIALOG_ID);
    if (dialog && dialog.open) close();
    else open();
  }

  // Called by core after every applyTheme: update controls in place so an
  // in-progress slider drag is not interrupted by a full re-render.
  function sync(stOverride) {
    const dialog = document.getElementById(DIALOG_ID);
    if (!dialog || !dialog.open) return;
    const st = stOverride || AGY.getState();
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
    const wp = dialog.querySelector('#agy-wp-toggle');
    if (wp) wp.checked = Boolean(st.wpEnabled);
    const ap = dialog.querySelector('#agy-auto-palette');
    if (ap) ap.checked = Boolean(st.autoPalette);
    dialog.querySelectorAll('.agy-preset').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.name === st.themeName));
    });
  }

  function destroy() {
    close();
    const dialog = document.getElementById(DIALOG_ID);
    if (dialog) dialog.remove();
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  }

  AGY.mod.studio = { open, close, toggle, sync, destroy };
})();
