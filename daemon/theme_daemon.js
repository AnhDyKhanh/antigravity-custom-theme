#!/usr/bin/env node
'use strict';

/**
 * Antigravity Custom Theme Daemon (slim, Windows-first)
 * - Connects to Antigravity CDP (DevToolsActivePort), injects dist/theme_payload.js,
 *   persists user theme preferences in theme_config.json, and hot-reloads on rebuild.
 * - Serves local user-uploaded media (mp4/webm/webp/gif/png/jpg) from <repo>/user_media/
 *   over a loopback-only (127.0.0.1:0) tokenized HTTP Range server.
 */

const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PID_FILE = path.join(ROOT_DIR, 'daemon.pid');
const CONFIG_FILE = process.env.AGY_CONFIG_PATH || path.join(ROOT_DIR, 'theme_config.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PAYLOAD_PATH = path.join(DIST_DIR, 'theme_payload.js');
const MEDIA_DIR = path.join(ROOT_DIR, 'user_media');
const LOG_FILE = path.join(ROOT_DIR, 'daemon.log');
const DEFAULT_CONFIG = {};

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB hard cap
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]{1,120}$/;
// Only these keys may be persisted from the page binding; anything else a
// page script sends is dropped instead of being merged into theme_config.json.
const CONFIG_STRING_KEYS = new Set(['themeMode', 'bgType', 'themeName', 'customWp', 'customVideo']);
const CONFIG_NUMBER_KEYS = new Set(['dimming', 'glassBlur', 'glassOpacity']);
const CONFIG_BOOL_KEYS = new Set(['themeEnabled', 'wpEnabled', 'autoPalette']);
const MAX_CONFIG_BYTES = 10 * 1024 * 1024;
const LOOPBACK_ORIGIN_RE = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i;

const MEDIA_MIME_MAP = {
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
};

function isValidMediaFilename(name) {
    if (typeof name !== 'string' || !name) return false;
    if (name.startsWith('.') || name.includes('..') || name.includes('/') || name.includes('\\')) {
        return false;
    }
    return SAFE_FILENAME_RE.test(name);
}

function isAllowedMediaExt(name) {
    const ext = path.extname(String(name || '')).toLowerCase();
    return Boolean(ext && Object.prototype.hasOwnProperty.call(MEDIA_MIME_MAP, ext));
}

function tokenMatches(provided, expected) {
    if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) {
        return false;
    }
    const a = Buffer.from(provided, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

function applyCorsHeaders(req, res) {
    const origin = req.headers.origin;
    if (!origin) return true;
    if (LOOPBACK_ORIGIN_RE.test(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Agy-Token');
        res.setHeader('Access-Control-Max-Age', '600');
        return true;
    }
    return false;
}

function sendJson(res, statusCode, payload) {
    if (res.headersSent) return;
    const body = JSON.stringify(payload);
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
    });
    res.end(body);
}

function hasRawTraversal(rawUrlPath) {
    if (typeof rawUrlPath !== 'string') return true;
    const lower = rawUrlPath.toLowerCase();
    return (
        lower.includes('..') ||
        lower.includes('%2e') ||
        lower.includes('%2f') ||
        lower.includes('%5c') ||
        lower.includes('\\') ||
        lower.includes('\0') ||
        lower.includes('%00')
    );
}

function parseByteRange(rangeHeader, totalSize) {
    if (typeof rangeHeader !== 'string' || !rangeHeader.startsWith('bytes=')) return null;
    const spec = rangeHeader.slice(6).split(',')[0].trim();
    const match = /^(\d*)-(\d*)$/.exec(spec);
    if (!match) return { invalid: true };
    const [, startStr, endStr] = match;
    if (startStr === '' && endStr === '') return { invalid: true };

    let start;
    let end;
    if (startStr === '') {
        // Suffix byte range: bytes=-N
        const suffix = parseInt(endStr, 10);
        if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
        start = Math.max(0, totalSize - suffix);
        end = totalSize - 1;
    } else {
        start = parseInt(startStr, 10);
        end = endStr === '' ? totalSize - 1 : parseInt(endStr, 10);
    }

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end < start ||
        start >= totalSize
    ) {
        return { invalid: true };
    }
    return { start, end: Math.min(end, totalSize - 1) };
}

/**
 * Create the loopback-only tokenized HTTP media server (not yet listening).
 * Supports GET/HEAD with HTTP 206 Range, POST /upload (<=50 MB), DELETE /media/<name>.
 */
// Resolve symlinks so a link planted inside user_media cannot read/delete outside it.
function realPathInside(dir, filePath) {
    try {
        const realDir = fs.realpathSync(dir);
        const realFile = fs.realpathSync(filePath);
        return realFile.startsWith(realDir + path.sep) ? realFile : null;
    } catch (_) {
        return null;
    }
}

function createMediaServer(mediaDir = MEDIA_DIR, options = {}) {
    const resolvedMediaDir = path.resolve(mediaDir);
    const token = options.token || crypto.randomBytes(24).toString('hex');
    const maxUploadBytes = Number.isFinite(options.maxUploadBytes) ? options.maxUploadBytes : MAX_UPLOAD_BYTES;
    const logger = typeof options.log === 'function' ? options.log : () => {};

    const server = http.createServer((req, res) => {
        const rawUrl = String(req.url || '/');
        const qIdx = rawUrl.indexOf('?');
        const rawPath = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
        const rawQuery = qIdx === -1 ? '' : rawUrl.slice(qIdx + 1);
        const corsAllowed = applyCorsHeaders(req, res);

        if (req.method === 'OPTIONS') {
            res.writeHead(corsAllowed ? 204 : 403);
            res.end();
            return;
        }

        if (!corsAllowed) {
            sendJson(res, 403, { ok: false, error: 'Origin not allowed' });
            return;
        }

        if (hasRawTraversal(rawPath)) {
            sendJson(res, 400, { ok: false, error: 'Invalid path' });
            return;
        }

        const params = new URLSearchParams(rawQuery);
        const providedToken = params.get('t') || String(req.headers['x-agy-token'] || '');
        if (!providedToken) {
            sendJson(res, 401, { ok: false, error: 'Missing authentication token' });
            return;
        }
        if (!tokenMatches(providedToken, token)) {
            sendJson(res, 403, { ok: false, error: 'Invalid authentication token' });
            return;
        }

        // POST /upload?t=<token>&name=<safeName>
        if (req.method === 'POST' && rawPath === '/upload') {
            const rawName = params.get('name') || '';
            if (hasRawTraversal(rawName) || !isValidMediaFilename(rawName)) {
                sendJson(res, 400, { ok: false, error: 'Invalid filename' });
                return;
            }
            if (!isAllowedMediaExt(rawName)) {
                sendJson(res, 415, { ok: false, error: 'Unsupported media extension' });
                return;
            }

            const targetPath = path.resolve(resolvedMediaDir, rawName);
            if (!targetPath.startsWith(resolvedMediaDir + path.sep)) {
                sendJson(res, 403, { ok: false, error: 'Forbidden path' });
                return;
            }

            const declaredLen = parseInt(String(req.headers['content-length'] || ''), 10);
            if (Number.isFinite(declaredLen) && declaredLen > maxUploadBytes) {
                sendJson(res, 413, { ok: false, error: 'Payload too large' });
                req.resume();
                return;
            }

            try {
                fs.mkdirSync(resolvedMediaDir, { recursive: true });
            } catch (err) {
                logger(`Failed creating user_media directory: ${err.message}`);
                sendJson(res, 500, { ok: false, error: 'Storage initialization failed' });
                return;
            }

            const tmpPath = path.join(
                resolvedMediaDir,
                `.upload_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.tmp`
            );
            const writeStream = fs.createWriteStream(tmpPath);
            let totalBytes = 0;
            let aborted = false;

            const cleanupTmp = () => {
                try {
                    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
                } catch (_) {}
            };

            const failUpload = (status, error) => {
                if (aborted) return;
                aborted = true;
                writeStream.destroy();
                cleanupTmp();
                sendJson(res, status, { ok: false, error });
            };

            req.on('data', (chunk) => {
                if (aborted) return;
                totalBytes += chunk.length;
                if (totalBytes > maxUploadBytes) {
                    failUpload(413, 'Payload too large');
                    req.pause();
                    return;
                }
                if (!writeStream.write(chunk)) {
                    req.pause();
                    writeStream.once('drain', () => {
                        if (!aborted) req.resume();
                    });
                }
            });

            req.on('aborted', () => {
                aborted = true;
                writeStream.destroy();
                cleanupTmp();
            });

            req.on('error', () => {
                failUpload(400, 'Upload stream error');
            });

            req.on('end', () => {
                if (aborted) return;
                writeStream.end();
            });

            writeStream.on('error', (err) => {
                logger(`Media write error: ${err.message}`);
                failUpload(500, 'Failed to write media file');
            });

            writeStream.on('finish', () => {
                if (aborted) {
                    cleanupTmp();
                    return;
                }
                if (totalBytes === 0) {
                    cleanupTmp();
                    sendJson(res, 400, { ok: false, error: 'Empty upload body' });
                    return;
                }
                try {
                    if (fs.existsSync(targetPath) && fs.lstatSync(targetPath).isSymbolicLink()) {
                        fs.unlinkSync(targetPath);
                    }
                    fs.renameSync(tmpPath, targetPath);
                    sendJson(res, 200, {
                        ok: true,
                        filename: rawName,
                        size: totalBytes,
                        url: `/media/${encodeURIComponent(rawName)}`,
                    });
                } catch (err) {
                    cleanupTmp();
                    logger(`Media rename error: ${err.message}`);
                    sendJson(res, 500, { ok: false, error: 'Failed to finalize upload' });
                }
            });
            return;
        }

        // GET / HEAD / DELETE /media/<filename>
        if (rawPath.startsWith('/media/')) {
            const rawSegment = rawPath.slice('/media/'.length);
            if (!rawSegment || rawSegment.includes('/')) {
                sendJson(res, 400, { ok: false, error: 'Invalid media filename' });
                return;
            }
            let filename;
            try {
                filename = decodeURIComponent(rawSegment);
            } catch (_) {
                sendJson(res, 400, { ok: false, error: 'Malformed media filename' });
                return;
            }
            if (!isValidMediaFilename(filename)) {
                sendJson(res, 400, { ok: false, error: 'Invalid media filename' });
                return;
            }
            if (!isAllowedMediaExt(filename)) {
                sendJson(res, 415, { ok: false, error: 'Unsupported media extension' });
                return;
            }

            const filePath = path.resolve(resolvedMediaDir, filename);
            if (!filePath.startsWith(resolvedMediaDir + path.sep)) {
                sendJson(res, 403, { ok: false, error: 'Forbidden path' });
                return;
            }
            if (fs.existsSync(filePath) && !realPathInside(resolvedMediaDir, filePath)) {
                sendJson(res, 403, { ok: false, error: 'Forbidden path' });
                return;
            }

            if (req.method === 'DELETE') {
                fs.unlink(filePath, (err) => {
                    if (err) {
                        if (err.code === 'ENOENT') {
                            sendJson(res, 404, { ok: false, error: 'Media not found' });
                        } else {
                            sendJson(res, 500, { ok: false, error: 'Failed to delete media' });
                        }
                        return;
                    }
                    sendJson(res, 200, { ok: true, deleted: filename });
                });
                return;
            }

            if (req.method === 'GET' || req.method === 'HEAD') {
                fs.stat(filePath, (err, stat) => {
                    if (err || !stat.isFile()) {
                        sendJson(res, 404, { ok: false, error: 'Media not found' });
                        return;
                    }

                    const ext = path.extname(filename).toLowerCase();
                    const contentType = MEDIA_MIME_MAP[ext] || 'application/octet-stream';
                    const totalSize = stat.size;
                    const rangeHeader = req.headers.range;

                    if (rangeHeader) {
                        const range = parseByteRange(rangeHeader, totalSize);
                        if (range && range.invalid) {
                            res.writeHead(416, {
                                'Content-Range': `bytes */${totalSize}`,
                                'Accept-Ranges': 'bytes',
                                'X-Content-Type-Options': 'nosniff',
                            });
                            res.end();
                            return;
                        }
                        if (range) {
                            const chunkSize = range.end - range.start + 1;
                            res.writeHead(206, {
                                'Content-Type': contentType,
                                'Content-Length': chunkSize,
                                'Content-Range': `bytes ${range.start}-${range.end}/${totalSize}`,
                                'Accept-Ranges': 'bytes',
                                'Cache-Control': 'private, max-age=3600',
                                'X-Content-Type-Options': 'nosniff',
                            });
                            if (req.method === 'HEAD') {
                                res.end();
                                return;
                            }
                            const stream = fs.createReadStream(filePath, {
                                start: range.start,
                                end: range.end,
                            });
                            stream.on('error', () => {
                                if (!res.headersSent) res.writeHead(500);
                                res.end();
                            });
                            stream.pipe(res);
                            return;
                        }
                    }

                    res.writeHead(200, {
                        'Content-Type': contentType,
                        'Content-Length': totalSize,
                        'Accept-Ranges': 'bytes',
                        'Cache-Control': 'private, max-age=3600',
                        'X-Content-Type-Options': 'nosniff',
                    });
                    if (req.method === 'HEAD') {
                        res.end();
                        return;
                    }
                    const stream = fs.createReadStream(filePath);
                    stream.on('error', () => {
                        if (!res.headersSent) res.writeHead(500);
                        res.end();
                    });
                    stream.pipe(res);
                });
                return;
            }
        }

        sendJson(res, 404, { ok: false, error: 'Not found' });
    });

    return { server, token, mediaDir: resolvedMediaDir };
}

function startMediaServer(mediaDir = MEDIA_DIR, options = {}) {
    return new Promise((resolve, reject) => {
        const { server, token, mediaDir: resolvedDir } = createMediaServer(mediaDir, options);
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            server.removeListener('error', reject);
            const addr = server.address();
            const port = addr && typeof addr === 'object' ? addr.port : 0;
            const baseUrl = `http://127.0.0.1:${port}`;
            resolve({ server, port, baseUrl, token, mediaDir: resolvedDir });
        });
    });
}

function resolvePortFileCandidates() {
    if (process.env.AGY_PORT_FILE) {
        return [process.env.AGY_PORT_FILE];
    }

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
        const xdgConfig = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
        candidates = [
            path.join(xdgConfig, 'antigravity', 'DevToolsActivePort'),
            path.join(xdgConfig, 'Antigravity', 'DevToolsActivePort'),
        ];
    }

    return candidates;
}

function resolvePortFile() {
    const candidates = resolvePortFileCandidates();
    return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

function log(msg) {
    const line = `[${new Date().toISOString()}] ${msg}\n`;
    try {
        if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 512 * 1024) {
            fs.writeFileSync(LOG_FILE, '');
        }
        fs.appendFileSync(LOG_FILE, line);
    } catch (_) {}
    if (process.stdout.isTTY || process.env.AGY_DAEMON_STDOUT === '1') {
        process.stdout.write(line);
    }
}

function isPidAlive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    } catch (_) {
        return false;
    }
}

function acquirePidLock() {
    if (fs.existsSync(PID_FILE)) {
        const existingPid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
        if (existingPid && existingPid !== process.pid && isPidAlive(existingPid)) {
            log(`Another daemon instance is already running (PID ${existingPid}). Exiting.`);
            process.exit(0);
        }
    }
    fs.writeFileSync(PID_FILE, String(process.pid), 'utf8');
}

function removePidLock() {
    try {
        if (fs.existsSync(PID_FILE)) {
            const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
            if (pid === process.pid) {
                fs.unlinkSync(PID_FILE);
            }
        }
    } catch (_) {}
}

function sanitizeConfig(input) {
    const out = {};
    if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
    for (const [key, value] of Object.entries(input)) {
        if (CONFIG_STRING_KEYS.has(key) && typeof value === 'string') {
            out[key] = value;
        } else if (CONFIG_NUMBER_KEYS.has(key) && Number.isFinite(Number(value))) {
            out[key] = Number(value);
        } else if (CONFIG_BOOL_KEYS.has(key) && typeof value === 'boolean') {
            out[key] = value;
        } else if (key === 'customPalette' && (value === null ||
            (typeof value === 'object' && !Array.isArray(value)))) {
            out[key] = value;
        }
    }
    return out;
}

function readConfig() {
    try {
        if (fs.existsSync(CONFIG_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
            if (parsed && typeof parsed === 'object') {
                return { ...DEFAULT_CONFIG, ...sanitizeConfig(parsed) };
            }
        }
    } catch (err) {
        log(`Failed reading theme_config.json: ${err.message}`);
    }
    return { ...DEFAULT_CONFIG };
}

function saveConfig(next) {
    try {
        const merged = { ...readConfig(), ...sanitizeConfig(next) };
        const serialized = JSON.stringify(merged, null, 2);
        if (Buffer.byteLength(serialized, 'utf8') > MAX_CONFIG_BYTES) {
            log('Refusing to save theme_config.json: config exceeds size cap.');
            return null;
        }
        fs.writeFileSync(CONFIG_FILE, serialized, 'utf8');
        return merged;
    } catch (err) {
        log(`Failed saving theme_config.json: ${err.message}`);
        return null;
    }
}

let mediaServer = null;
let mediaApiInfo = null;
let missingPayloadLogged = false;

function buildInjectedSource() {
    if (!fs.existsSync(PAYLOAD_PATH)) {
        if (!missingPayloadLogged) {
            log(`Payload not built yet (${PAYLOAD_PATH}). Run: node scripts/build_payload.mjs`);
            missingPayloadLogged = true;
        }
        return null;
    }
    missingPayloadLogged = false;

    const cfgJson = JSON.stringify(readConfig());
    const mediaApiJson = JSON.stringify(
        mediaApiInfo ? { baseUrl: mediaApiInfo.baseUrl, token: mediaApiInfo.token } : null
    );
    const payloadCode = fs.readFileSync(PAYLOAD_PATH, 'utf8');
    return `window.__AGY_INITIAL_CONFIG__ = ${cfgJson};\nwindow.__AGY_MEDIA_API__ = ${mediaApiJson};\n${payloadCode}`;
}

function getPortInfo() {
    const portFile = resolvePortFile();
    if (!fs.existsSync(portFile)) return null;
    const lines = fs
        .readFileSync(portFile, 'utf8')
        .trim()
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
    const port = parseInt(lines[0], 10);
    if (!Number.isFinite(port) || port <= 0) return null;
    return { port, token: lines[1] || '' };
}

function fetchJson(url) {
    return new Promise((resolve, reject) => {
        const req = http.get(url, { timeout: 2000 }, (res) => {
            let body = '';
            res.on('data', (chunk) => {
                body += chunk;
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

const sessions = new Map();
let lastPort = null;
let reloadTimer = null;

function createSession(target) {
    const ws = new globalThis.WebSocket(target.webSocketDebuggerUrl);
    let nextId = 1;
    const pending = new Map();
    const session = { id: target.id, ws, target };
    sessions.set(target.id, session);

    function send(method, params = {}) {
        return new Promise((resolve, reject) => {
            if (ws.readyState !== 1) {
                reject(new Error('WebSocket is not open'));
                return;
            }
            const id = nextId++;
            pending.set(id, { resolve, reject });
            ws.send(JSON.stringify({ id, method, params }));
        });
    }

    session.preloadScriptId = null;

    async function syncPreloadScript(src) {
        try {
            if (session.preloadScriptId) {
                await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: session.preloadScriptId }).catch(() => {});
                session.preloadScriptId = null;
            }
            const res = await send('Page.addScriptToEvaluateOnNewDocument', { source: src });
            if (res && res.identifier) {
                session.preloadScriptId = res.identifier;
            }
        } catch (_) {}
    }

    session.reinject = async () => {
        const src = buildInjectedSource();
        if (!src) return;
        await syncPreloadScript(src);
        try {
            await send('Runtime.evaluate', { expression: src, awaitPromise: false });
        } catch (_) {}
    };

    ws.addEventListener('message', async (event) => {
        let msg;
        try {
            msg = JSON.parse(String(event.data));
        } catch (_) {
            return;
        }

        if (msg.id && pending.has(msg.id)) {
            const p = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) p.reject(new Error(msg.error.message || 'CDP error'));
            else p.resolve(msg.result);
            return;
        }

        if (msg.method === 'Runtime.bindingCalled' && msg.params && msg.params.name === 'agySaveThemeConfig') {
            try {
                const payload = JSON.parse(msg.params.payload || '{}');
                saveConfig(payload);
                for (const other of sessions.values()) {
                    if (other.id !== target.id) {
                        other.reinject();
                    }
                }
            } catch (err) {
                log(`Config binding error: ${err.message}`);
            }
            return;
        }

        if (msg.method === 'Page.frameNavigated' && msg.params && msg.params.frame && !msg.params.frame.parentId) {
            await session.reinject();
        }
    });

    ws.addEventListener('open', async () => {
        try {
            await send('Page.enable');
            await send('Runtime.enable');
            try {
                await send('Runtime.addBinding', { name: 'agySaveThemeConfig' });
            } catch (_) {}

            const src = buildInjectedSource();
            if (src) {
                await syncPreloadScript(src);
                await send('Runtime.evaluate', { expression: src, awaitPromise: false });
            }
            log(`Attached target ${target.id} (${target.url})`);
        } catch (err) {
            log(`Attach error for ${target.id}: ${err.message}`);
        }
    });

    const cleanup = () => {
        for (const p of pending.values()) {
            p.reject(new Error('WebSocket closed'));
        }
        pending.clear();
        sessions.delete(target.id);
    };
    ws.addEventListener('close', cleanup);
    ws.addEventListener('error', cleanup);
}

let isScanning = false;
let scanTimer = null;
let pendingScan = false;
let portWatchTimer = null;
const portWatchers = [];
const SCAN_ACTIVE_MS = 2000;
// Idle fallback only: fs.watch on the DevToolsActivePort directory wakes the
// daemon as soon as antig opens, so the periodic scan can stay slow.
const SCAN_IDLE_MS = 30000;

function scheduleNextScan(delayMs) {
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(scanPages, delayMs);
}

function triggerScan() {
    if (isScanning) {
        pendingScan = true;
        return;
    }
    if (scanTimer) clearTimeout(scanTimer);
    scanPages();
}

async function scanPages() {
    if (isScanning) {
        pendingScan = true;
        return;
    }
    isScanning = true;
    let nextDelay = SCAN_IDLE_MS;
    try {
        const info = getPortInfo();
        if (!info) return;
        nextDelay = SCAN_ACTIVE_MS;

        if (lastPort !== null && lastPort !== info.port) {
            for (const s of sessions.values()) {
                try {
                    s.ws.close();
                } catch (_) {}
            }
            sessions.clear();
        }
        lastPort = info.port;

        let targets;
        try {
            targets = await fetchJson(`http://127.0.0.1:${info.port}/json`);
        } catch (_) {
            return;
        }
        if (!Array.isArray(targets)) return;

        const pages = targets.filter((t) => {
            if (!t || t.type !== 'page' || !t.webSocketDebuggerUrl) return false;
            const url = String(t.url || '');
            if (url.startsWith('devtools://') || url.startsWith('chrome-extension://')) return false;
            return url.includes('127.0.0.1') || url.includes('workbench') || url.includes('launchpad');
        });

        const liveIds = new Set(pages.map((p) => p.id));
        for (const [id, session] of sessions.entries()) {
            if (!liveIds.has(id)) {
                try {
                    session.ws.close();
                } catch (_) {}
                sessions.delete(id);
            }
        }

        for (const page of pages) {
            if (!sessions.has(page.id)) {
                createSession(page);
            }
        }
    } finally {
        isScanning = false;
        if (pendingScan) {
            pendingScan = false;
            scanPages();
        } else {
            scheduleNextScan(nextDelay);
        }
    }
}

function watchPortFiles() {
    const watchedDirs = new Set();
    for (const portFile of resolvePortFileCandidates()) {
        // Watch the port file's directory, plus its parent so a directory
        // created on antig's first launch is picked up too.
        for (const dir of [path.dirname(portFile), path.dirname(path.dirname(portFile))]) {
            if (watchedDirs.has(dir) || !fs.existsSync(dir)) continue;
            watchedDirs.add(dir);
            try {
                const watcher = fs.watch(dir, (_eventType, filename) => {
                    const name = filename ? String(filename) : '';
                    if (name && name !== 'DevToolsActivePort' && !/antigravity/i.test(name)) return;
                    clearTimeout(portWatchTimer);
                    portWatchTimer = setTimeout(() => {
                        watchPortFilesRefresh();
                        triggerScan();
                    }, 250);
                });
                watcher.on('error', (err) => log(`fs.watch port dir skipped (${dir}): ${err.message}`));
                portWatchers.push(watcher);
            } catch (err) {
                log(`fs.watch port dir skipped (${dir}): ${err.message}`);
            }
        }
    }
}

function watchPortFilesRefresh() {
    for (const watcher of portWatchers.splice(0)) {
        try { watcher.close(); } catch (_) {}
    }
    watchPortFiles();
}

function watchPayload() {
    try {
        if (!fs.existsSync(DIST_DIR)) {
            fs.mkdirSync(DIST_DIR, { recursive: true });
        }
        fs.watch(DIST_DIR, (_eventType, filename) => {
            if (filename && filename !== 'theme_payload.js') return;
            clearTimeout(reloadTimer);
            reloadTimer = setTimeout(() => {
                log('Detected dist/theme_payload.js update; hot-reloading attached pages.');
                for (const s of sessions.values()) {
                    s.reinject();
                }
            }, 250);
        });
    } catch (err) {
        log(`fs.watch skipped: ${err.message}`);
    }
}

function shutdown(signal) {
    log(`Shutting down on ${signal}.`);
    if (scanTimer) clearTimeout(scanTimer);
    if (reloadTimer) clearTimeout(reloadTimer);
    if (portWatchTimer) clearTimeout(portWatchTimer);
    for (const watcher of portWatchers.splice(0)) {
        try { watcher.close(); } catch (_) {}
    }
    for (const s of sessions.values()) {
        try {
            s.ws.close();
        } catch (_) {}
    }
    sessions.clear();
    if (mediaServer) {
        try {
            mediaServer.close();
        } catch (_) {}
        mediaServer = null;
    }
    removePidLock();
    process.exit(0);
}

async function startDaemon() {
    if (typeof globalThis.WebSocket !== 'function') {
        console.error('[theme-daemon] Node.js >= 22 with built-in WebSocket is required.');
        process.exit(1);
    }

    acquirePidLock();
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('exit', removePidLock);

    try {
        const started = await startMediaServer(MEDIA_DIR, { log });
        mediaServer = started.server;
        mediaApiInfo = { baseUrl: started.baseUrl, token: started.token };
        log(`Loopback media server listening on ${started.baseUrl} (dir=${started.mediaDir}).`);
    } catch (err) {
        log(`Loopback media server failed to start (continuing without local video server): ${err.message}`);
    }

    log(`Theme daemon started (PID ${process.pid}, platform=${process.platform}, portFile=${resolvePortFile()}).`);
    watchPayload();
    watchPortFiles();
    scanPages();
}

module.exports = {
    createMediaServer,
    startMediaServer,
    isValidMediaFilename,
    isAllowedMediaExt,
    MEDIA_MIME_MAP,
    MAX_UPLOAD_BYTES,
};

if (require.main === module) {
    startDaemon();
}
