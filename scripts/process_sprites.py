#!/usr/bin/env python3
"""Reusable 2x2 Anime Chibi sprite sheet slicer, chroma-keyer, and WebP exporter.

Processes 1:1 2x2 expression sheets on a chroma-green (#00FF00) background into
individual 256x256 RGBA transparent WebP sprites for the Antigravity Companion
engine, plus renders a half-dark / half-light checkerboard contact sheet for
visual QA.

Pipeline per 2x2 sheet:
1. Sample dominant chroma-green background from image borders.
2. Edge-connected BFS flood-fill from image edges (never erasing interior
   artwork) to separate the chroma background from foreground sprites.
3. Smart 2x2 pose separation via connected-component assignment to the 4
   quadrant bodies (prevents clipping limbs, tails, books, or floating sparkles
   near centerlines), with a minimum-density valley fallback.
4. Boundary-only (distance <= 4px from background) VFX green-spill suppression
   and soft anti-aliased alpha feathering + unpremultiplication so anime
   lineart composites cleanly over both dark and light IDE themes.
5. Tight alpha auto-crop, premultiplied-alpha LANCZOS resize to fit 256x256
   with ~8% padding, and WebP export (quality=92, method=6, capped < 60 KB).

Usage:
    python scripts/process_sprites.py \\
        --sheet lumina_chibi=path/to/lumina_sheet.png \\
        --sheet kitsune_miko=path/to/kitsune_sheet.png \\
        --sheet astral_neko=path/to/neko_sheet.png \\
        --out-dir assets/companions \\
        --contact-sheet path/to/contact_sheet.png
"""

from __future__ import annotations

import argparse
from collections import deque
from dataclasses import dataclass
import math
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

from PIL import Image, ImageDraw, ImageFont

POSE_NAMES: Tuple[str, str, str, str] = ("idle", "working", "done", "sleeping")
CANVAS_SIZE = 256
PADDING_RATIO = 0.08
MAX_WEBP_BYTES = 60 * 1024


@dataclass
class SpriteReport:
    character: str
    pose: str
    path: Path
    width: int
    height: int
    size_bytes: int
    quality: int
    bbox: Tuple[int, int, int, int]


def _median(values: List[int]) -> int:
    s = sorted(values)
    return s[len(s) // 2]


def sample_border_bg(rgb_bytes: bytes, w: int, h: int) -> Tuple[int, int, int]:
    """Estimate the actual chroma-green background RGB from the outer border."""
    rs: List[int] = []
    gs: List[int] = []
    bs: List[int] = []
    step_x = max(1, w // 64)
    step_y = max(1, h // 64)

    def add_px(x: int, y: int) -> None:
        idx = (y * w + x) * 3
        r, g, b = rgb_bytes[idx], rgb_bytes[idx + 1], rgb_bytes[idx + 2]
        # Prefer clearly green-dominant border pixels so stray marks don't skew.
        if g > max(r, b) + 20:
            rs.append(r)
            gs.append(g)
            bs.append(b)

    for x in range(0, w, step_x):
        add_px(x, 0)
        add_px(x, h - 1)
    for y in range(0, h, step_y):
        add_px(0, y)
        add_px(w - 1, y)

    if not gs:
        return (0, 255, 0)
    return (_median(rs), _median(gs), _median(bs))


def _is_core_bg(
    r: int,
    g: int,
    b: int,
    bg: Tuple[int, int, int],
    green_dom_thresh: int,
    bg_dist_thresh: int,
) -> bool:
    """Return True if pixel is clearly part of the chroma-green background."""
    mx = r if r >= b else b
    excess = g - mx
    if g >= 95 and excess >= green_dom_thresh:
        # Reject yellowish-green or teal-green outliers that diverge wildly from bg.
        if abs(r - b) <= 125:
            return True
    dr = abs(r - bg[0])
    dg = abs(g - bg[1])
    db = abs(b - bg[2])
    if max(dr, dg, db) <= bg_dist_thresh and excess >= 22:
        return True
    return False


def edge_bfs_background_mask(
    rgb_bytes: bytes,
    w: int,
    h: int,
    bg: Tuple[int, int, int],
    green_dom_thresh: int = 44,
    bg_dist_thresh: int = 62,
    extra_seeds: Optional[Iterable[Tuple[int, int]]] = None,
) -> bytearray:
    """Compute background mask (1=bg, 0=fg) strictly via edge-connected BFS.

    Only pixels reachable from image edges (and optional quadrant-border seeds)
    are marked as background, protecting interior artwork from accidental holes.
    """
    n = w * h
    mask = bytearray(n)
    q: deque[int] = deque()

    def try_seed(x: int, y: int) -> None:
        pos = y * w + x
        if mask[pos]:
            return
        idx = pos * 3
        if _is_core_bg(
            rgb_bytes[idx],
            rgb_bytes[idx + 1],
            rgb_bytes[idx + 2],
            bg,
            green_dom_thresh,
            bg_dist_thresh,
        ):
            mask[pos] = 1
            q.append(pos)

    for x in range(w):
        try_seed(x, 0)
        try_seed(x, h - 1)
    for y in range(h):
        try_seed(0, y)
        try_seed(w - 1, y)
    if extra_seeds:
        for sx, sy in extra_seeds:
            if 0 <= sx < w and 0 <= sy < h:
                try_seed(sx, sy)

    while q:
        pos = q.popleft()
        x = pos % w
        y = pos // w
        if x > 0:
            npos = pos - 1
            if not mask[npos]:
                idx = npos * 3
                if _is_core_bg(
                    rgb_bytes[idx],
                    rgb_bytes[idx + 1],
                    rgb_bytes[idx + 2],
                    bg,
                    green_dom_thresh,
                    bg_dist_thresh,
                ):
                    mask[npos] = 1
                    q.append(npos)
        if x + 1 < w:
            npos = pos + 1
            if not mask[npos]:
                idx = npos * 3
                if _is_core_bg(
                    rgb_bytes[idx],
                    rgb_bytes[idx + 1],
                    rgb_bytes[idx + 2],
                    bg,
                    green_dom_thresh,
                    bg_dist_thresh,
                ):
                    mask[npos] = 1
                    q.append(npos)
        if y > 0:
            npos = pos - w
            if not mask[npos]:
                idx = npos * 3
                if _is_core_bg(
                    rgb_bytes[idx],
                    rgb_bytes[idx + 1],
                    rgb_bytes[idx + 2],
                    bg,
                    green_dom_thresh,
                    bg_dist_thresh,
                ):
                    mask[npos] = 1
                    q.append(npos)
        if y + 1 < h:
            npos = pos + w
            if not mask[npos]:
                idx = npos * 3
                if _is_core_bg(
                    rgb_bytes[idx],
                    rgb_bytes[idx + 1],
                    rgb_bytes[idx + 2],
                    bg,
                    green_dom_thresh,
                    bg_dist_thresh,
                ):
                    mask[npos] = 1
                    q.append(npos)

    return mask


def remove_strict_chroma_holes(
    rgb_bytes: bytes,
    bg_mask: bytearray,
    w: int,
    h: int,
    bg: Tuple[int, int, int],
    min_hole_area: int = 6,
) -> int:
    """Punch out trapped pure-chroma-green pockets (e.g. twin-tail/arm/ribbon loops).

    Only removes interior connected regions seeded by unmistakable pure chroma
    green closely matching the sampled border background, so interior artwork
    (eyes, gold sparkles, cyan holograms, outfits) is never erased.
    """
    n = w * h
    visited = bytearray(n)
    removed_regions = 0

    for start in range(n):
        if bg_mask[start] or visited[start]:
            continue
        idx = start * 3
        r, g, b = rgb_bytes[idx], rgb_bytes[idx + 1], rgb_bytes[idx + 2]
        if not (
            g >= 180
            and (g - max(r, b)) >= 115
            and abs(r - bg[0]) <= 70
            and abs(b - bg[2]) <= 70
        ):
            continue

        comp: List[int] = []
        q: deque[int] = deque([start])
        visited[start] = 1
        while q:
            pos = q.popleft()
            comp.append(pos)
            x = pos % w
            y = pos // w
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    npos = ny * w + nx
                    if not bg_mask[npos] and not visited[npos]:
                        nidx = npos * 3
                        nr, ng, nb = rgb_bytes[nidx], rgb_bytes[nidx + 1], rgb_bytes[nidx + 2]
                        if ng >= 110 and (ng - max(nr, nb)) >= 52 and abs(nr - nb) <= 95:
                            visited[npos] = 1
                            q.append(npos)

        if len(comp) >= min_hole_area:
            for pos in comp:
                bg_mask[pos] = 1
            removed_regions += 1

    return removed_regions


def find_foreground_components(
    bg_mask: bytearray, w: int, h: int
) -> List[Tuple[int, Tuple[int, int, int, int], Tuple[float, float], List[int]]]:
    """Return 4-connected foreground components as (area, bbox, centroid, pixels)."""
    n = w * h
    visited = bytearray(n)
    comps: List[Tuple[int, Tuple[int, int, int, int], Tuple[float, float], List[int]]] = []

    for start in range(n):
        if bg_mask[start] or visited[start]:
            continue
        q: deque[int] = deque([start])
        visited[start] = 1
        pixels: List[int] = []
        min_x = w
        min_y = h
        max_x = 0
        max_y = 0
        sum_x = 0
        sum_y = 0

        while q:
            pos = q.popleft()
            pixels.append(pos)
            x = pos % w
            y = pos // w
            if x < min_x:
                min_x = x
            if x > max_x:
                max_x = x
            if y < min_y:
                min_y = y
            if y > max_y:
                max_y = y
            sum_x += x
            sum_y += y

            if x > 0:
                npos = pos - 1
                if not bg_mask[npos] and not visited[npos]:
                    visited[npos] = 1
                    q.append(npos)
            if x + 1 < w:
                npos = pos + 1
                if not bg_mask[npos] and not visited[npos]:
                    visited[npos] = 1
                    q.append(npos)
            if y > 0:
                npos = pos - w
                if not bg_mask[npos] and not visited[npos]:
                    visited[npos] = 1
                    q.append(npos)
            if y + 1 < h:
                npos = pos + w
                if not bg_mask[npos] and not visited[npos]:
                    visited[npos] = 1
                    q.append(npos)

        area = len(pixels)
        comps.append(
            (area, (min_x, min_y, max_x, max_y), (sum_x / area, sum_y / area), pixels)
        )

    comps.sort(key=lambda c: c[0], reverse=True)
    return comps


def _bbox_distance(a: Tuple[int, int, int, int], b: Tuple[int, int, int, int]) -> float:
    dx = max(0, max(a[0] - b[2], b[0] - a[2]))
    dy = max(0, max(a[1] - b[3], b[1] - a[3]))
    return math.hypot(dx, dy)


def _find_best_valley(counts: List[int], lo: int, hi: int) -> int:
    """Find the center of the widest zero-density valley, or minimum count index."""
    best_val = min(counts[lo:hi])
    best_start = lo
    best_len = 0
    cur_start = -1
    for i in range(lo, hi):
        if counts[i] == best_val:
            if cur_start < 0:
                cur_start = i
            cur_len = i - cur_start + 1
            if cur_len > best_len:
                best_len = cur_len
                best_start = cur_start
        else:
            cur_start = -1
    return best_start + best_len // 2


def segment_quadrants(
    bg_mask: bytearray, w: int, h: int
) -> Dict[str, Tuple[Tuple[int, int, int, int], bytearray]]:
    """Split foreground into 4 pose masks (idle, working, done, sleeping).

    Uses connected-component assignment to the 4 main chibi bodies so limbs,
    tails, floating books, or sparkles near centerlines are never clipped.
    Falls back to minimum-density valley quadrant split if two bodies touch.
    """
    comps = find_foreground_components(bg_mask, w, h)
    total_px = w * h

    # Identify candidate main bodies (at least 0.5% of image area).
    main_candidates = [c for c in comps if c[0] >= total_px * 0.005]

    if len(main_candidates) >= 4:
        # Take the 4 largest bodies and map them to TL, TR, BL, BR by centroid.
        top4 = main_candidates[:4]
        # Sort top-to-bottom into top pair and bottom pair, then left-to-right.
        by_y = sorted(top4, key=lambda c: c[2][1])
        top_pair = sorted(by_y[:2], key=lambda c: c[2][0])
        bot_pair = sorted(by_y[2:], key=lambda c: c[2][0])
        ordered_bodies = [top_pair[0], top_pair[1], bot_pair[0], bot_pair[1]]

        # Sanity check: ensure the 4 bodies actually occupy 4 distinct quadrants.
        tl, tr, bl, br = ordered_bodies
        distinct = (
            tl[2][0] < tr[2][0]
            and bl[2][0] < br[2][0]
            and max(tl[2][1], tr[2][1]) < min(bl[2][1], br[2][1])
        )
        if distinct:
            body_bboxes = [b[1] for b in ordered_bodies]
            pose_pixels: List[List[int]] = [list(b[3]) for b in ordered_bodies]
            max_attach_dist = max(w, h) * 0.14
            used_ids = {id(b) for b in ordered_bodies}

            # Attach floating details (sparkles, sakura petals, books, charms)
            # to their nearest main body; drop tiny isolated noise specks (< 5px).
            for comp in comps:
                if id(comp) in used_ids:
                    continue
                area, bbox, _, pixels = comp
                if area < 5:
                    continue
                dists = [_bbox_distance(bbox, bb) for bb in body_bboxes]
                nearest_idx = min(range(4), key=lambda i: dists[i])
                if dists[nearest_idx] <= max_attach_dist:
                    pose_pixels[nearest_idx].extend(pixels)
                    # Expand body bbox slightly only for large sub-parts (e.g. book)
                    if area >= total_px * 0.001:
                        bb = body_bboxes[nearest_idx]
                        body_bboxes[nearest_idx] = (
                            min(bb[0], bbox[0]),
                            min(bb[1], bbox[1]),
                            max(bb[2], bbox[2]),
                            max(bb[3], bbox[3]),
                        )

            result: Dict[str, Tuple[Tuple[int, int, int, int], bytearray]] = {}
            for pose_name, pixels in zip(POSE_NAMES, pose_pixels):
                min_x = min(p % w for p in pixels)
                max_x = max(p % w for p in pixels)
                min_y = min(p // w for p in pixels)
                max_y = max(p // w for p in pixels)
                # Pad crop region by 4px so boundary feathering has clean bg context.
                x0 = max(0, min_x - 4)
                y0 = max(0, min_y - 4)
                x1 = min(w - 1, max_x + 4)
                y1 = min(h - 1, max_y + 4)
                cw = x1 - x0 + 1
                ch = y1 - y0 + 1
                local_fg = bytearray(cw * ch)
                for p in pixels:
                    lx = (p % w) - x0
                    ly = (p // w) - y0
                    local_fg[ly * cw + lx] = 1
                result[pose_name] = ((x0, y0, x1, y1), local_fg)
            return result

    # Fallback: minimum-density valley split near center.
    col_counts = [0] * w
    row_counts = [0] * h
    for y in range(h):
        row_off = y * w
        rc = 0
        for x in range(w):
            if not bg_mask[row_off + x]:
                col_counts[x] += 1
                rc += 1
        row_counts[y] = rc

    x_split = _find_best_valley(col_counts, int(w * 0.35), int(w * 0.65))
    y_split = _find_best_valley(row_counts, int(h * 0.35), int(h * 0.65))
    boxes = [
        (0, 0, x_split - 1, y_split - 1),
        (x_split, 0, w - 1, y_split - 1),
        (0, y_split, x_split - 1, h - 1),
        (x_split, y_split, w - 1, h - 1),
    ]
    result = {}
    for pose_name, (x0, y0, x1, y1) in zip(POSE_NAMES, boxes):
        cw = x1 - x0 + 1
        ch = y1 - y0 + 1
        local_fg = bytearray(cw * ch)
        for ly in range(ch):
            src_row = (y0 + ly) * w + x0
            dst_row = ly * cw
            for lx in range(cw):
                if not bg_mask[src_row + lx]:
                    local_fg[dst_row + lx] = 1
        result[pose_name] = ((x0, y0, x1, y1), local_fg)
    return result


def compute_edge_distance(fg_mask: bytearray, w: int, h: int, max_dist: int = 5) -> bytearray:
    """Compute Manhattan distance (1..max_dist) of foreground pixels to background."""
    n = w * h
    dist = bytearray([255] * n)
    q: deque[int] = deque()

    for y in range(h):
        row = y * w
        for x in range(w):
            pos = row + x
            if not fg_mask[pos]:
                dist[pos] = 0
                q.append(pos)

    while q:
        pos = q.popleft()
        d = dist[pos]
        if d >= max_dist:
            continue
        nd = d + 1
        x = pos % w
        y = pos // w
        if x > 0 and dist[pos - 1] > nd:
            dist[pos - 1] = nd
            q.append(pos - 1)
        if x + 1 < w and dist[pos + 1] > nd:
            dist[pos + 1] = nd
            q.append(pos + 1)
        if y > 0 and dist[pos - w] > nd:
            dist[pos - w] = nd
            q.append(pos - w)
        if y + 1 < h and dist[pos + w] > nd:
            dist[pos + w] = nd
            q.append(pos + w)

    return dist


def build_despilled_rgba(
    sheet_rgb: bytes,
    sheet_w: int,
    crop_box: Tuple[int, int, int, int],
    local_fg: bytearray,
    bg: Tuple[int, int, int],
    spill_tolerance: int = 8,
) -> Image.Image:
    """Create a crisp RGBA image with edge-only green despill and soft feathering."""
    x0, y0, x1, y1 = crop_box
    cw = x1 - x0 + 1
    ch = y1 - y0 + 1
    edge_dist = compute_edge_distance(local_fg, cw, ch, max_dist=5)
    bg_g_eff = max(160.0, float(bg[1] - max(bg[0], bg[2])))

    rgba = bytearray(cw * ch * 4)

    for ly in range(ch):
        sy = y0 + ly
        src_row = sy * sheet_w + x0
        dst_row = ly * cw
        for lx in range(cw):
            lpos = dst_row + lx
            if not local_fg[lpos]:
                continue

            sidx = (src_row + lx) * 3
            r = sheet_rgb[sidx]
            g = sheet_rgb[sidx + 1]
            b = sheet_rgb[sidx + 2]
            d = edge_dist[lpos]

            mx = r if r >= b else b
            spill = g - mx
            alpha = 255

            if d <= 3 and spill > spill_tolerance:
                # Anti-aliased boundary pixel blended with chroma green:
                # estimate alpha from green excess and recover true foreground color.
                spill_frac = (spill - spill_tolerance * 0.5) / bg_g_eff
                # Stronger feathering on outermost 1-2px ring, gentler at 3px.
                weight = 1.0 if d == 1 else (0.78 if d == 2 else 0.45)
                a_f = max(0.0, min(1.0, 1.0 - spill_frac * weight))

                if a_f <= 0.04:
                    continue

                # Clamp green channel down to remove neon-green spill completely.
                new_g = mx
                if a_f < 0.96:
                    # Gentle unpremultiplication prevents dark/green rings on light & dark UIs.
                    inv = min(1.0 / a_f, 2.2)
                    blend = 0.62
                    r = min(255, int(r * (1.0 - blend + blend * inv)))
                    new_g = min(255, int(new_g * (1.0 - blend + blend * inv)))
                    b = min(255, int(b * (1.0 - blend + blend * inv)))

                g = new_g
                alpha = int(round(a_f * 255))
            elif d <= 5 and spill > spill_tolerance:
                # Near-edge color-only despill (keeps full alpha, eliminates green bounce light).
                factor = 0.85 if d == 4 else 0.55
                g = int(round(g - (spill - spill_tolerance) * factor))
            elif b >= 130 and g > b + 14 and g >= 175 and r < b - 20:
                # Semi-transparent cyan hologram composited over chroma green:
                # convert green bleed-through into genuine translucent pure cyan.
                holo_spill = g - b
                a_f = max(0.32, min(1.0, 1.0 - (holo_spill / bg_g_eff) * 0.9))
                inv = min(1.0 / a_f, 1.7)
                r = min(255, int(round(r * inv)))
                b_new = min(255, int(round(b * inv)))
                g = min(255, int(round((b + 4) * inv)))
                b = b_new
                alpha = int(round(a_f * 255))

            didx = lpos * 4
            rgba[didx] = r
            rgba[didx + 1] = g
            rgba[didx + 2] = b
            rgba[didx + 3] = alpha

    return Image.frombytes("RGBA", (cw, ch), bytes(rgba))


def premultiplied_resize(img: Image.Image, target_size: Tuple[int, int]) -> Image.Image:
    """Resize RGBA image using premultiplied alpha to avoid dark/colored halos."""
    w, h = img.size
    raw = img.tobytes()
    premul = bytearray(len(raw))
    for i in range(0, len(raw), 4):
        a = raw[i + 3]
        if a == 0:
            continue
        if a == 255:
            premul[i] = raw[i]
            premul[i + 1] = raw[i + 1]
            premul[i + 2] = raw[i + 2]
            premul[i + 3] = 255
        else:
            premul[i] = (raw[i] * a + 127) // 255
            premul[i + 1] = (raw[i + 1] * a + 127) // 255
            premul[i + 2] = (raw[i + 2] * a + 127) // 255
            premul[i + 3] = a

    resized = Image.frombytes("RGBA", (w, h), bytes(premul)).resize(
        target_size, Image.Resampling.LANCZOS
    )
    out_raw = resized.tobytes()
    unpremul = bytearray(len(out_raw))
    for i in range(0, len(out_raw), 4):
        a = out_raw[i + 3]
        if a == 0:
            continue
        if a == 255:
            unpremul[i] = out_raw[i]
            unpremul[i + 1] = out_raw[i + 1]
            unpremul[i + 2] = out_raw[i + 2]
            unpremul[i + 3] = 255
        else:
            unpremul[i] = min(255, (out_raw[i] * 255 + (a // 2)) // a)
            unpremul[i + 1] = min(255, (out_raw[i + 1] * 255 + (a // 2)) // a)
            unpremul[i + 2] = min(255, (out_raw[i + 2] * 255 + (a // 2)) // a)
            unpremul[i + 3] = a

    return Image.frombytes("RGBA", target_size, bytes(unpremul))


def fit_to_canvas(
    sprite: Image.Image, canvas_size: int = CANVAS_SIZE, padding_ratio: float = PADDING_RATIO
) -> Tuple[Image.Image, Tuple[int, int, int, int]]:
    """Auto-crop tight alpha bbox and center onto a padded square RGBA canvas."""
    alpha_band = sprite.getchannel("A")
    # Threshold faint alpha dust (<= 8) when computing tight visual bounding box.
    thresh_alpha = alpha_band.point(lambda a: 255 if a > 8 else 0)
    bbox = thresh_alpha.getbbox()
    if not bbox:
        raise ValueError("Sprite became completely transparent after chroma-keying.")

    cropped = sprite.crop(bbox)
    cw, ch = cropped.size
    pad = int(round(canvas_size * padding_ratio))
    max_inner = canvas_size - 2 * pad
    scale = min(max_inner / cw, max_inner / ch)
    new_w = max(1, int(round(cw * scale)))
    new_h = max(1, int(round(ch * scale)))

    resized = premultiplied_resize(cropped, (new_w, new_h))
    canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    offset_x = (canvas_size - new_w) // 2
    offset_y = (canvas_size - new_h) // 2
    canvas.paste(resized, (offset_x, offset_y))
    return canvas, bbox


def save_webp_under_budget(
    img: Image.Image, out_path: Path, initial_quality: int = 92, max_bytes: int = MAX_WEBP_BYTES
) -> Tuple[int, int]:
    """Save RGBA WebP with quality=92, method=6, stepping down only if > max_bytes."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    for quality in (initial_quality, 88, 84, 80, 75):
        img.save(out_path, format="WEBP", quality=quality, method=6)
        size = out_path.stat().st_size
        if size <= max_bytes:
            return size, quality
    return out_path.stat().st_size, 75


def process_sheet(
    character: str,
    sheet_path: Path,
    out_dir: Path,
    green_dom_thresh: int = 44,
    bg_dist_thresh: int = 62,
    spill_tolerance: int = 8,
    interior_chroma_holes: bool = True,
) -> List[SpriteReport]:
    """Process one 2x2 character sheet into 4 transparent 256x256 WebP sprites."""
    sheet = Image.open(sheet_path).convert("RGB")
    w, h = sheet.size
    rgb_bytes = sheet.tobytes()

    bg = sample_border_bg(rgb_bytes, w, h)
    bg_mask = edge_bfs_background_mask(
        rgb_bytes,
        w,
        h,
        bg,
        green_dom_thresh=green_dom_thresh,
        bg_dist_thresh=bg_dist_thresh,
    )
    if interior_chroma_holes:
        remove_strict_chroma_holes(rgb_bytes, bg_mask, w, h, bg)

    quadrants = segment_quadrants(bg_mask, w, h)
    reports: List[SpriteReport] = []

    for pose in POSE_NAMES:
        crop_box, local_fg = quadrants[pose]
        sprite = build_despilled_rgba(
            rgb_bytes,
            w,
            crop_box,
            local_fg,
            bg,
            spill_tolerance=spill_tolerance,
        )
        canvas, bbox = fit_to_canvas(sprite, CANVAS_SIZE, PADDING_RATIO)
        out_path = out_dir / character / f"{pose}.webp"
        size_bytes, quality = save_webp_under_budget(canvas, out_path)
        reports.append(
            SpriteReport(
                character=character,
                pose=pose,
                path=out_path,
                width=canvas.width,
                height=canvas.height,
                size_bytes=size_bytes,
                quality=quality,
                bbox=bbox,
            )
        )

    return reports


def _make_split_checkerboard(size: int, tile: int = 16) -> Image.Image:
    """Create a half-dark / half-light checkerboard tile to expose any fringe."""
    img = Image.new("RGB", (size, size))
    draw = ImageDraw.Draw(img)
    half = size // 2
    for y in range(0, size, tile):
        for x in range(0, size, tile):
            is_alt = ((x // tile) + (y // tile)) % 2 == 1
            if x < half:
                color = (26, 29, 41) if is_alt else (38, 42, 58)
            else:
                color = (226, 229, 238) if is_alt else (248, 249, 252)
            draw.rectangle([x, y, x + tile - 1, y + tile - 1], fill=color)
    # Subtle divider line between dark and light halves.
    draw.line([(half, 0), (half, size - 1)], fill=(120, 125, 145), width=1)
    return img


def render_contact_sheet(
    reports: Sequence[SpriteReport],
    out_path: Path,
    characters: Sequence[str],
) -> None:
    """Render a 3x4 verification contact sheet onto a half-dark/half-light checkerboard."""
    cell = CANVAS_SIZE
    label_h = 28
    gap = 14
    margin = 18
    cols = len(POSE_NAMES)
    rows = len(characters)

    total_w = margin * 2 + cols * cell + (cols - 1) * gap
    total_h = margin * 2 + rows * (cell + label_h) + (rows - 1) * gap

    sheet = Image.new("RGB", (total_w, total_h), (18, 20, 28))
    draw = ImageDraw.Draw(sheet)
    checker = _make_split_checkerboard(cell)
    font = ImageFont.load_default()

    report_map = {(r.character, r.pose): r for r in reports}

    for row_idx, char_name in enumerate(characters):
        for col_idx, pose_name in enumerate(POSE_NAMES):
            x = margin + col_idx * (cell + gap)
            y = margin + row_idx * (cell + label_h + gap)
            rep = report_map.get((char_name, pose_name))

            label = f"{char_name} / {pose_name}"
            if rep is not None:
                label += f" ({rep.size_bytes / 1024:.1f} KB, q{rep.quality})"
            draw.text((x + 4, y + 6), label, fill=(232, 236, 248), font=font)

            tile_bg = checker.copy().convert("RGBA")
            if rep is not None and rep.path.exists():
                spr = Image.open(rep.path).convert("RGBA")
                tile_bg.alpha_composite(spr)
            sheet.paste(tile_bg.convert("RGB"), (x, y + label_h))
            draw.rectangle(
                [x, y + label_h, x + cell - 1, y + label_h + cell - 1],
                outline=(80, 86, 110),
                width=1,
            )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, format="PNG")


def parse_sheet_arg(spec: str) -> Tuple[str, Path]:
    if "=" not in spec:
        raise argparse.ArgumentTypeError(
            f"Invalid --sheet '{spec}'. Expected format: <character_id>=<path>"
        )
    name, raw_path = spec.split("=", 1)
    name = name.strip()
    path = Path(raw_path.strip())
    if not name or not path.exists():
        raise argparse.ArgumentTypeError(f"Sheet not found for '{name}': {path}")
    return name, path


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Slice 2x2 chroma-green anime chibi sheets into 256x256 transparent WebPs."
    )
    parser.add_argument(
        "--sheet",
        action="append",
        required=True,
        help="Character sheet mapping as <character_id>=<path> (repeatable).",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path("assets/companions"),
        help="Output base directory (default: assets/companions).",
    )
    parser.add_argument(
        "--contact-sheet",
        type=Path,
        default=None,
        help="Optional PNG output path for half-dark/half-light verification contact sheet.",
    )
    parser.add_argument(
        "--green-dom-thresh",
        type=int,
        default=44,
        help="Minimum (G - max(R, B)) threshold for edge-connected background BFS.",
    )
    parser.add_argument(
        "--bg-dist-thresh",
        type=int,
        default=62,
        help="Max channel distance to sampled border green for background BFS.",
    )
    parser.add_argument(
        "--spill-tolerance",
        type=int,
        default=8,
        help="Green excess tolerance before edge despill & alpha feathering.",
    )
    parser.add_argument(
        "--no-interior-chroma-holes",
        action="store_true",
        help="Disable punching out trapped interior pure-chroma-green pockets (e.g. hair/arm loops).",
    )

    args = parser.parse_args(argv)
    sheets = [parse_sheet_arg(s) for s in args.sheet]

    all_reports: List[SpriteReport] = []
    characters: List[str] = []
    for char_name, sheet_path in sheets:
        characters.append(char_name)
        reps = process_sheet(
            character=char_name,
            sheet_path=sheet_path,
            out_dir=args.out_dir,
            green_dom_thresh=args.green_dom_thresh,
            bg_dist_thresh=args.bg_dist_thresh,
            spill_tolerance=args.spill_tolerance,
            interior_chroma_holes=not args.no_interior_chroma_holes,
        )
        all_reports.extend(reps)

    print("Exported sprites:")
    for rep in all_reports:
        print(
            f"  {rep.path}: {rep.width}x{rep.height} RGBA WebP, "
            f"{rep.size_bytes / 1024:.1f} KB (q={rep.quality})"
        )

    if args.contact_sheet is not None:
        render_contact_sheet(all_reports, args.contact_sheet, characters)
        print(f"Verification contact sheet written to: {args.contact_sheet}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
