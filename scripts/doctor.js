#!/usr/bin/env node
'use strict';

/**
 * Antigravity Custom Theme (slim) — kiểm tra sức khỏe.
 * Usage: node scripts/doctor.js [--json]
 *
 * Kiểm tra: 1) Node >= 22 + payload, 2) CDP của Antigravity,
 * 3) daemon, 4) theme_config.json, 5) payload đã inject + hàm khôi phục.
 */

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PAYLOAD_PATH = path.join(ROOT_DIR, 'dist', 'theme_payload.js');
const PID_FILE = path.join(ROOT_DIR, 'daemon.pid');
const LOG_FILE = path.join(ROOT_DIR, 'daemon.log');
const CONFIG_FILE = process.env.AGY_CONFIG_PATH || path.join(ROOT_DIR, 'theme_config.json');
const CONFIG_KEYS = new Set([
    'themeEnabled', 'themeMode', 'bgType', 'themeName', 'dimming', 'wpEnabled', 'customWp', 'glassBlur',
    'glassOpacity', 'customPalette', 'customVideo', 'autoPalette',
]);

function resolvePortFile() {
    if (process.env.AGY_PORT_FILE) return process.env.AGY_PORT_FILE;
    const home = os.homedir();
    let candidates;
    if (process.platform === 'win32') {
        const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
        candidates = [
            path.join(appData, 'antigravity', 'DevToolsActivePort'),
            path.join(appData, 'Antigravity', 'DevToolsActivePort'),
        ];
    } else if (process.platform === 'darwin') {
        const appSupport = path.join(home, 'Library', 'Application Support');
        candidates = [
            path.join(appSupport, 'antigravity', 'DevToolsActivePort'),
            path.join(appSupport, 'Antigravity', 'DevToolsActivePort'),
        ];
    } else {
        const xdg = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
        candidates = [
            path.join(xdg, 'antigravity', 'DevToolsActivePort'),
            path.join(xdg, 'Antigravity', 'DevToolsActivePort'),
        ];
    }
    return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

function fetchJson(url) {
    return new Promise((resolve, reject) => {
        const req = http.get(url, { timeout: 2500 }, (res) => {
            let body = '';
            res.on('data', (c) => {
                body += c;
                if (body.length > 1024 * 1024) req.destroy(new Error('Response too large'));
            });
            res.on('end', () => {
                try {
                    resolve(JSON.parse(body));
                } catch (err) {
                    reject(err);
                }
            });
        });
        req.on('timeout', () => req.destroy(new Error('HTTP timeout')));
        req.on('error', reject);
    });
}

function evaluatePage(wsUrl, expression) {
    return new Promise((resolve, reject) => {
        if (typeof globalThis.WebSocket !== 'function') {
            reject(new Error('Không có WebSocket (yêu cầu Node >= 22)'));
            return;
        }
        const ws = new globalThis.WebSocket(wsUrl);
        const timer = setTimeout(() => {
            try { ws.close(); } catch (_) {}
            reject(new Error('Hết thời gian chờ thực thi CDP'));
        }, 4000);
        ws.addEventListener('open', () => {
            ws.send(JSON.stringify({
                id: 1,
                method: 'Runtime.evaluate',
                params: { expression, returnByValue: true, awaitPromise: true },
            }));
        });
        ws.addEventListener('message', (event) => {
            try {
                const parsed = JSON.parse(String(event.data));
                if (parsed.id !== 1) return;
                clearTimeout(timer);
                ws.close();
                if (parsed.error) reject(new Error(parsed.error.message));
                else if (parsed.result && parsed.result.exceptionDetails) {
                    reject(new Error(parsed.result.exceptionDetails.text || 'Runtime exception'));
                } else {
                    resolve(parsed.result && parsed.result.result ? parsed.result.result.value : null);
                }
            } catch (_) {}
        });
        ws.addEventListener('error', (err) => {
            clearTimeout(timer);
            reject(err);
        });
    });
}

function checkNodePayload() {
    const layer = '1. Node & Payload';
    const major = parseInt(process.versions.node.split('.')[0], 10);
    if (!Number.isFinite(major) || major < 22 || typeof globalThis.WebSocket !== 'function') {
        return { layer, status: 'FAIL',
            detail: `Node v${process.versions.node} (yêu cầu >= 22 có WebSocket tích hợp).`,
            fix: 'Cài Node.js 22+ và đảm bảo nằm đầu trong PATH.' };
    }
    if (!fs.existsSync(PAYLOAD_PATH)) {
        return { layer, status: 'FAIL',
            detail: `Node v${process.versions.node} OK, nhưng thiếu dist/theme_payload.js.`,
            fix: 'Chạy: node scripts/build_payload.mjs' };
    }
    const stat = fs.statSync(PAYLOAD_PATH);
    if (stat.size < 200) {
        return { layer, status: 'FAIL',
            detail: `dist/theme_payload.js có vẻ bị cắt cụt (${stat.size} bytes).`,
            fix: 'Build lại: node scripts/build_payload.mjs' };
    }
    return { layer, status: 'PASS',
        detail: `Node v${process.versions.node} + dist/theme_payload.js (${(stat.size / 1024).toFixed(1)} KB).`,
        fix: '' };
}

async function checkCdp() {
    const layer = '2. CDP Antigravity';
    const portFile = resolvePortFile();
    if (!fs.existsSync(portFile)) {
        return { result: { layer, status: 'FAIL',
            detail: `Không tìm thấy DevToolsActivePort tại ${portFile}.`,
            fix: 'Thoát hẳn Antigravity (khay hệ thống) rồi mở lại từ shortcut đã vá --remote-debugging-port=0, hoặc chạy agy-theme.bat --install.' },
            pages: [] };
    }
    const port = parseInt(fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/)[0], 10);
    if (!Number.isFinite(port) || port <= 0) {
        return { result: { layer, status: 'FAIL',
            detail: `Giá trị cổng không hợp lệ trong ${portFile}.`,
            fix: 'Khởi động lại Antigravity để tạo mới DevToolsActivePort.' }, pages: [] };
    }
    try {
        const targets = await fetchJson(`http://127.0.0.1:${port}/json`);
        const pages = (Array.isArray(targets) ? targets : []).filter((t) => {
            if (!t || t.type !== 'page' || !t.webSocketDebuggerUrl) return false;
            const url = String(t.url || '');
            if (url.startsWith('devtools://') || url.startsWith('chrome-extension://')) return false;
            return url.includes('127.0.0.1') || url.includes('workbench') || url.includes('launchpad');
        });
        if (pages.length === 0) {
            return { result: { layer, status: 'WARN',
                detail: `Kết nối được cổng CDP ${port}, nhưng không thấy cửa sổ Antigravity nào.`,
                fix: 'Mở một cửa sổ Antigravity rồi chạy lại doctor.' }, pages: [] };
        }
        return { result: { layer, status: 'PASS',
            detail: `Cổng ${port} OK với ${pages.length} cửa sổ Antigravity.`, fix: '' }, pages };
    } catch (err) {
        return { result: { layer, status: 'FAIL',
            detail: `DevToolsActivePort trỏ tới cổng ${port}, nhưng gọi /json thất bại (${err.message}).`,
            fix: 'File cổng đã cũ — thoát hẳn Antigravity và mở lại từ shortcut đã vá.' }, pages: [] };
    }
}

function checkDaemon() {
    const layer = '3. Daemon';
    if (!fs.existsSync(PID_FILE)) {
        return { layer, status: 'FAIL',
            detail: 'Không thấy daemon.pid — daemon chưa chạy.',
            fix: 'Chạy agy-theme.bat --install (hoặc --start).' };
    }
    const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
    let alive = false;
    if (Number.isFinite(pid) && pid > 0) {
        try { process.kill(pid, 0); alive = true; } catch (_) { alive = false; }
    }
    if (!alive) {
        return { layer, status: 'FAIL',
            detail: `daemon.pid đã cũ (PID ${pid || '?'} không còn chạy).`,
            fix: 'Khởi động lại: agy-theme.bat --start' };
    }
    let recentErrors = [];
    if (fs.existsSync(LOG_FILE)) {
        const lines = fs.readFileSync(LOG_FILE, 'utf8').trim().split(/\r?\n/).slice(-40);
        recentErrors = lines.filter((l) => /\b(error|failed|not built|exception)\b/i.test(l));
    }
    if (recentErrors.length > 0) {
        return { layer, status: 'WARN',
            detail: `Daemon đang chạy (PID ${pid}), nhưng có ${recentErrors.length} dòng lỗi gần đây trong daemon.log.`,
            fix: 'Xem daemon.log; nếu payload thiếu thì chạy node scripts/build_payload.mjs rồi khởi động lại daemon.' };
    }
    return { layer, status: 'PASS', detail: `Daemon đang chạy (PID ${pid}), không có lỗi gần đây.`, fix: '' };
}

function checkConfig() {
    const layer = '4. Cấu hình';
    if (!fs.existsSync(CONFIG_FILE)) {
        return { layer, status: 'WARN',
            detail: 'Chưa có theme_config.json (chưa đổi giao diện lần nào, hoặc daemon chưa lưu).',
            fix: 'Mở panel bằng Ctrl+Alt+T và đổi một tùy chọn để tạo file cấu hình.' };
    }
    try {
        const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
        if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
            return { layer, status: 'FAIL', detail: 'theme_config.json không phải JSON object.',
                fix: 'Xóa theme_config.json rồi mở lại panel để tạo mới.' };
        }
        const unknown = Object.keys(cfg).filter((k) => !CONFIG_KEYS.has(k));
        if (unknown.length > 0) {
            return { layer, status: 'WARN',
                detail: `theme_config.json còn khóa cũ/không dùng: ${unknown.join(', ')} (daemon sẽ bỏ qua khi lưu lần tới).`,
                fix: '' };
        }
        return { layer, status: 'PASS',
            detail: `theme_config.json hợp lệ (${Object.keys(cfg).length} khóa, preset: ${cfg.themeName || 'mặc định'}).`,
            fix: '' };
    } catch (err) {
        return { layer, status: 'FAIL', detail: `Không đọc được theme_config.json (${err.message}).`,
            fix: 'Xóa theme_config.json rồi mở lại panel để tạo mới.' };
    }
}

const DOM_EXPR = `(() => {
    const shell = document.querySelector('.agy-shell');
    const styleEl = document.getElementById('antigravity-custom-theme-active');
    const scrollers = Array.from(document.querySelectorAll('.overflow-y-auto, [data-main-content-body], [data-side-panel-body]'));
    const liveBlur = scrollers.some((el) => /blur\\(/i.test(getComputedStyle(el).backdropFilter || ''));
    const lsEnabled = localStorage.getItem('agy_theme_enabled_v1');
    const stateEnabled = typeof window.__ANTIGRAVITY_GET_THEME_STATE__ === 'function'
        ? window.__ANTIGRAVITY_GET_THEME_STATE__().themeEnabled
        : null;
    return {
        themeActive: Boolean(styleEl),
        themeDisabled: lsEnabled === 'false' || stateEnabled === false,
        activeTheme: localStorage.getItem('agy_theme_v3') || null,
        shellFound: Boolean(shell),
        sidebarTriggerFound: Boolean(document.getElementById('agy-custom-theme-sidebar-btn')),
        mediaApiReady: Boolean(window.__AGY_MEDIA_API__ && window.__AGY_MEDIA_API__.baseUrl),
        panelReady: typeof window.__ANTIGRAVITY_OPEN_THEME_MODAL__ === 'function',
        restoreReady: typeof window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__ === 'function',
        hasLiveBlurRule: liveBlur,
    };
})()`;

async function checkDom(pages) {
    const layer = '5. Inject & khôi phục';
    if (!pages || pages.length === 0) {
        return { layer, status: 'FAIL',
            detail: 'Bỏ qua vì không kết nối được cửa sổ CDP ở bước 2.',
            fix: 'Xử lý bước 2 trước.' };
    }
    const reports = [];
    for (const page of pages) {
        try {
            const r = await evaluatePage(page.webSocketDebuggerUrl, DOM_EXPR);
            if (r) reports.push(r);
        } catch (_) {}
    }
    if (reports.length === 0) {
        return { layer, status: 'FAIL',
            detail: 'Không kiểm tra được DOM qua CDP WebSocket.',
            fix: 'Đảm bảo Antigravity đang phản hồi rồi chạy lại doctor.' };
    }
    const themed = reports.filter((r) => r.themeActive);
    if (themed.length === 0) {
        let configDisabled = false;
        try {
            if (fs.existsSync(CONFIG_FILE)) {
                const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
                if (cfg && cfg.themeEnabled === false) configDisabled = true;
            }
        } catch (_) {}
        const isDisabled = reports.some((r) => r.themeDisabled) || configDisabled;
        const injected = reports.filter((r) => r.panelReady || r.restoreReady);
        if (isDisabled && injected.length > 0) {
            const primary = injected.find((r) => r.shellFound) || injected[0];
            const issues = [];
            if (!primary.shellFound) issues.push('thiếu .agy-shell');
            if (!primary.sidebarTriggerFound) issues.push('thiếu nút "Đổi giao diện" ở sidebar');
            if (!primary.mediaApiReady) issues.push('chưa inject media API (khởi động lại daemon)');
            if (!primary.panelReady) issues.push('thiếu hàm mở panel');
            if (!primary.restoreReady) issues.push('thiếu hàm khôi phục giao diện gốc');
            if (issues.length > 0) {
                return { layer, status: 'WARN',
                    detail: `Theme đang tắt theo cấu hình, nhưng: ${issues.join('; ')}.`,
                    fix: 'Build lại payload và khởi động lại daemon để nạp bản mới.' };
            }
            return { layer, status: 'PASS',
                detail: `Theme đang tắt theo cấu hình trên ${injected.length}/${reports.length} cửa sổ; panel và khôi phục sẵn sàng.`,
                fix: '' };
        }
        return { layer, status: 'FAIL',
            detail: `0/${reports.length} cửa sổ đã được inject theme.`,
            fix: 'Đảm bảo daemon đang chạy và đã build payload (node scripts/build_payload.mjs), rồi tải lại cửa sổ Antigravity.' };
    }
    if (themed.some((r) => r.hasLiveBlurRule)) {
        return { layer, status: 'FAIL',
            detail: 'Phát hiện backdrop-filter blur trực tiếp trên vùng cuộn (gây giật khi cuộn).',
            fix: 'Build lại payload sạch từ engine/ và khởi động lại daemon.' };
    }
    const primary = themed.find((r) => r.shellFound) || themed[0];
    const issues = [];
    if (!primary.shellFound) issues.push('thiếu .agy-shell');
    if (!primary.sidebarTriggerFound) issues.push('thiếu nút "Đổi giao diện" ở sidebar');
    if (!primary.mediaApiReady) issues.push('chưa inject media API (khởi động lại daemon)');
    if (!primary.panelReady) issues.push('thiếu hàm mở panel');
    if (!primary.restoreReady) issues.push('thiếu hàm khôi phục giao diện gốc');
    if (issues.length > 0) {
        return { layer, status: 'WARN',
            detail: `Theme "${primary.activeTheme || 'mặc định'}" đang bật, nhưng: ${issues.join('; ')}.`,
            fix: 'Build lại payload và khởi động lại daemon để nạp bản mới.' };
    }
    return { layer, status: 'PASS',
        detail: `Theme "${primary.activeTheme || 'mặc định'}" đang bật trên ${themed.length}/${reports.length} cửa sổ; panel và khôi phục sẵn sàng.`,
        fix: '' };
}

function printTable(results) {
    console.log('');
    console.log('Antigravity Custom Theme (slim) — Doctor');
    console.log('='.repeat(78));
    for (const r of results) {
        console.log(`[${r.status}]`.padEnd(7) + r.layer.padEnd(22) + r.detail);
        if (r.fix) console.log('        -> Khắc phục: ' + r.fix);
    }
    console.log('='.repeat(78));
    const fails = results.filter((r) => r.status === 'FAIL').length;
    const warns = results.filter((r) => r.status === 'WARN').length;
    const passes = results.filter((r) => r.status === 'PASS').length;
    console.log(`Tổng kết: ${passes} PASS, ${warns} WARN, ${fails} FAIL`);
    console.log('');
}

async function main() {
    const results = [];
    results.push(checkNodePayload());
    const cdp = await checkCdp();
    results.push(cdp.result);
    results.push(checkDaemon());
    results.push(checkConfig());
    results.push(await checkDom(cdp.pages));
    if (process.argv.includes('--json')) {
        console.log(JSON.stringify(results, null, 2));
    } else {
        printTable(results);
    }
    process.exit(results.some((r) => r.status === 'FAIL') ? 1 : 0);
}

main().catch((err) => {
    console.error(`[doctor] Lỗi không mong muốn: ${err.message}`);
    process.exit(1);
});
