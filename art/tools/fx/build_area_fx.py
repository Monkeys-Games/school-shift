import json
import math
import os
import random
import sys
import tempfile

FX_TOOLS = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(FX_TOOLS)
ROOT = os.path.dirname(os.path.dirname(TOOLS))
sys.path.insert(0, TOOLS)
sys.path.insert(0, FX_TOOLS)

from grid_kit import build_aseprite, canvas, export_atlas, outline, put, rows
from fx_shapes import dashed, disc, line, rays, ring, wedge

SOURCE_DIR = os.path.join(ROOT, 'art', 'source', 'fx')
ATLAS_DIR = os.path.join(ROOT, 'public', 'assets', 'atlases')
WORK_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_area_fx')
ATLAS_NAME = 'fx_areas'
RADII_PATH = os.path.join(ROOT, 'src', 'core', 'areaFxRadii.json')
SOLID_FRAME_SHARE = 0.25
CONE_OPENINGS = (90, 120, 144)

ERA_STYLE = {
    'passado': {'hot': 'W', 'mid': 'w', 'low': 'v', 'accent': 'Y', 'deep': 'y', 'ink': 'O', 'glow': 'D'},
    'futuro': {'hot': '+', 'mid': '8', 'low': '5', 'accent': '9', 'deep': '!', 'ink': '0', 'glow': 'A'},
}


def center(size):
    return size / 2, size / 2


def enemy_swing_frames(opening_deg):
    size = 64
    cx, cy = center(size)
    half = math.radians(opening_deg) / 2
    frames = []
    for growth, width, broken in ((0.55, 3, False), (1.0, 6, False), (1.0, 3, True)):
        g = canvas(size)
        span = half * growth
        wedge(g, cx, cy, 30 - width, 30, span, 'R')
        wedge(g, cx, cy, 30 - width + 2, 30 - 1, span * 0.9, '=')
        if broken:
            for y in range(size):
                for x in range(size):
                    if g[y][x] and int((math.atan2(y - cy, x - cx) + 4) * 9) % 3 == 0:
                        g[y][x] = None
            frames.append(g)
            continue
        for k in (-1, 1):
            put(g, round(cx + math.cos(span * k) * 30), round(cy + math.sin(span * k) * 30), 'Y')
        frames.append(outline(g, 'r'))
    return frames


def cone_warning_frames(opening_deg):
    size, steps = 64, 6
    half = math.radians(opening_deg) / 2
    cx, cy = center(size)
    frames = []
    for k in range(steps):
        g = canvas(size)
        reach = 31 * (k + 1) / steps
        wedge(g, cx, cy, 0, reach, half, 'A')
        wedge(g, cx, cy, 29, 31, half, 'W', dash=lambda d, a: int((a + 2) * 12) % 2 == 0)
        wedge(g, cx, cy, reach - 1.5, reach, half, 'D')
        for side in (-1, 1):
            a = half * side
            line(g, cx, cy, cx + math.cos(a) * 31, cy + math.sin(a) * 31, 'W')
        frames.append(g)
    return frames


def circle_ring_frames():
    size = 128
    cx, cy = center(size)
    frames = []
    for phase in (0, 1):
        g = canvas(size)
        ring(g, cx, cy, 62, 2, 'W', keep=lambda a, p=phase: int(((a + math.pi) / (2 * math.pi)) * 24 + p) % 2 == 0)
        for k in range(4):
            a = k * math.pi / 2
            line(g, cx + math.cos(a) * 55, cy + math.sin(a) * 55, cx + math.cos(a) * 63, cy + math.sin(a) * 63, 'W')
        frames.append(g)
    return frames


def circle_fill_frames():
    size, steps = 128, 6
    cx, cy = center(size)
    frames = []
    for k in range(steps):
        g = canvas(size)
        r = 62 * (k + 1) / steps
        disc(g, cx, cy, r, 'A')
        ring(g, cx, cy, r, 2, 'D')
        frames.append(g)
    return frames


def line_warning_frames():
    frames = []
    for phase in range(3):
        g = canvas(16, 4)
        for x in range(16):
            if (x + phase * 2) % 6 < 3:
                put(g, x, 1, 'W')
                put(g, x, 2, 'D')
        frames.append(g)
    return frames


def arrow_head_frames():
    frames = []
    for push in range(3):
        g = canvas(16)
        for i in range(6):
            put(g, 6 + i + push, 2 + i, 'W')
            put(g, 6 + i + push, 13 - i, 'W')
            put(g, 5 + i + push, 2 + i, 'D')
            put(g, 5 + i + push, 13 - i, 'D')
        frames.append(g)
    return frames


def summon_frames(era):
    st = ERA_STYLE[era]
    size = 32
    cx, cy = center(size)
    frames = []
    for k in range(5):
        g = canvas(size)
        r = 4 + k * 2.6
        disc(g, cx, cy, r, 'A')
        ring(g, cx, cy, r, 1, st['hot'])
        if era == 'passado' and k >= 2:
            rows(g, 13, 12, ['.WWW.', 'W3W3W', 'WWWWW', '.W.W.'])
        if era == 'futuro':
            for i in range(k * 3):
                put(g, int(cx + math.cos(i * 1.3) * r * 0.7), int(cy + math.sin(i * 1.3) * r * 0.7), st['accent'])
        frames.append(g)
    return frames


def shockwave_frames(era):
    st = ERA_STYLE[era]
    size = 96
    cx, cy = center(size)
    rng = random.Random(15)
    frames = []
    for k, (r, width) in enumerate(((10, 6), (24, 5), (38, 4), (46, 3), (47, 2))):
        g = canvas(size)
        if k == 0:
            disc(g, cx, cy, 8, st['glow'])
        ring(g, cx, cy, r, width, st['mid'])
        ring(g, cx, cy, r - width + 1, 1, st['hot'])
        for _ in range(10 + k * 4):
            a = rng.random() * 2 * math.pi
            d = r + rng.uniform(-3, 4)
            put(g, int(cx + math.cos(a) * d), int(cy + math.sin(a) * d), st['low'] if k > 2 else st['hot'])
        frames.append(g)
    return frames


def front_shield_frames(era, reflect=False):
    st = ERA_STYLE[era]
    size = 32
    cx, cy = center(size)
    frames = []
    for k in range(3):
        g = canvas(size)
        wedge(g, cx, cy, 10, 13, 0.95, st['glow'])
        wedge(g, cx, cy, 12, 13, 0.95, st['accent'])
        if era == 'futuro':
            for i in range(-2, 3):
                a = i * 0.35
                put(g, round(cx + math.cos(a) * 11), round(cy + math.sin(a) * 11), st['hot'])
        shine = -0.7 + k * 0.7
        put(g, round(cx + math.cos(shine) * 12), round(cy + math.sin(shine) * 12), st['hot'])
        if reflect:
            rays(g, cx + 12, cy, 2, 4 + k * 2, 6, st['hot'], offset=k * 0.3)
        frames.append(g)
    return frames


def charge_frames():
    size = 32
    cx, cy = center(size)
    frames = []
    for k in range(6):
        g = canvas(size)
        r = 14 - k * 1.4
        ring(g, cx, cy, r, 1, 'Y', keep=dashed(12, 1, k))
        for i in range(4):
            a = i * math.pi / 2 + k * 0.5
            put(g, round(cx + math.cos(a) * (r + 2)), round(cy + math.sin(a) * (r + 2)), 'X')
        frames.append(g)
    return frames


def shield_bubble_frames():
    size = 32
    cx, cy = center(size)
    frames = []
    for k in range(4):
        g = canvas(size)
        ring(g, cx, cy, 11, 1, '<')
        ring(g, cx, cy, 10, 1, '7')
        for offset in (0, math.pi):
            a = k * math.pi / 2 + offset
            put(g, round(cx + math.cos(a) * 10), round(cy + math.sin(a) * 10), '+')
        frames.append(g)
    return frames


def rune_circle(era, intro):
    st = ERA_STYLE[era]
    size = 128
    cx, cy = center(size)
    fill = 'V'
    frames = []
    count = 4
    for k in range(count):
        g = canvas(size)
        progress = (k + 1) / count if intro else 1
        r = 62 * (0.4 + 0.6 * progress)
        disc(g, cx, cy, r, fill)
        ring(g, cx, cy, r, 2, 'G' if era == 'passado' else '%')
        ring(g, cx, cy, r * 0.62, 1, 'G' if era == 'passado' else '%')
        marks = 8
        spin = 0 if intro else k * math.pi / 16
        for i in range(marks):
            a = spin + i * 2 * math.pi / marks
            mx, my = cx + math.cos(a) * r * 0.8, cy + math.sin(a) * r * 0.8
            if era == 'passado':
                rows(g, int(mx) - 1, int(my) - 1, ['J.J', '.J.', 'J.J'] if i % 2 else ['JJJ', '.J.', '.J.'])
            else:
                rows(g, int(mx) - 1, int(my) - 1, ['%%', '%%'] if (i + k) % 2 else ['%.', '.%'])
        if not intro and era == 'futuro':
            for y in range(int(cy - r), int(cy + r), 6):
                for x in range(int(cx - r), int(cx + r)):
                    if (x - cx) ** 2 + (y + k - cy) ** 2 < (r - 3) ** 2 and x % 3 == 0:
                        put(g, x, y + k, 'K')
        frames.append(g)
    return frames


def freeze_frames(era):
    st = ERA_STYLE[era]
    size = 96
    cx, cy = center(size)
    rng = random.Random(20)
    frames = []
    for k in range(5):
        g = canvas(size)
        r = 12 + k * 8.5
        disc(g, cx, cy, r, '<')
        for i in range(10 + k * 3):
            a = rng.random() * 2 * math.pi
            d = r * rng.uniform(0.5, 1)
            x, y = int(cx + math.cos(a) * d), int(cy + math.sin(a) * d)
            shard = ['.+.', '+8+', '.8.', '.5.'] if era == 'passado' else ['88', '+8']
            if k < 4:
                rows(g, x, y, shard)
        if k >= 3:
            ring(g, cx, cy, r, 1, '+')
        frames.append(g)
    return frames


def sanctuary(era, intro):
    size = 128
    cx, cy = center(size)
    rng = random.Random(21)
    frames = []
    count = 3 if intro else 4
    fill, edge, spark = ('t', 'X', 'C') if era == 'passado' else ('<', 'H', '+')
    for k in range(count):
        g = canvas(size)
        r = 56 * ((k + 1) / count if intro else 1)
        disc(g, cx, cy, r, fill)
        ring(g, cx, cy, r, 2, edge)
        ring(g, cx, cy, r * 0.55, 1, edge, keep=dashed(16, 1, k))
        arm = int(r * 0.28)
        for t in range(-arm, arm + 1):
            for w in (0, 1):
                put(g, int(cx + t), int(cy + w), edge)
                put(g, int(cx + w), int(cy + t), edge)
        if not intro:
            for _ in range(12):
                a, d = rng.random() * 2 * math.pi, rng.random() * r * 0.9
                y = int(cy + math.sin(a) * d - k * 3)
                put(g, int(cx + math.cos(a) * d), y, spark)
                put(g, int(cx + math.cos(a) * d), y + 1, spark)
        frames.append(g)
    return frames


def toxic_puddle(era, phase):
    size = 32
    cx, cy = center(size)
    rng = random.Random(22)
    deep, liquid, shine, bubble = ('q', 'g', 'G', 'J') if era == 'passado' else ('Z', 'K', 'J', '%')
    lobes = [(rng.uniform(-5, 5), rng.uniform(-3, 3), rng.uniform(4, 6)) for _ in range(5)]
    frames = []
    count = 3
    for k in range(count):
        g = canvas(size)
        grow = (k + 1) / count if phase == 'intro' else 1
        disc(g, cx, cy, 13 * grow, 'o')
        for lx, ly, lr in lobes:
            disc(g, cx + lx * grow, cy + ly * grow, lr * grow, liquid)
        disc(g, cx + 1, cy + 2, 5 * grow, deep)
        ring(g, cx, cy, 10 * grow, 1, deep, keep=lambda a: a > 0.3)
        put(g, int(cx - 4 * grow), int(cy - 3 * grow), shine)
        put(g, int(cx - 3 * grow), int(cy - 3 * grow), shine)
        if phase == 'intro' and k == 0:
            rows(g, int(cx) - 3, int(cy) - 4, ['w..w', '.v..', '..wv'])
        if phase == 'idle':
            spots = [(-5, 1), (3, -2), (1, 4)]
            bx, by = spots[k]
            rows(g, int(cx) + bx, int(cy) + by, ['.' + bubble + '.', bubble + 'W' + bubble, '.' + bubble + '.'])
            popped = spots[(k + 2) % 3]
            for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
                put(g, int(cx) + popped[0] + 1 + dx * 2, int(cy) + popped[1] + 1 + dy * 2, bubble)
        frames.append(g)
    return frames


def cauldron(era, intro):
    size = 128
    cx, cy = center(size)
    rng = random.Random(23)
    base, light, puff = ('-', 'o', 'J') if era == 'passado' else ('-', 'o', '%')
    lobes = [(math.cos(i * 2 * math.pi / 9), math.sin(i * 2 * math.pi / 9), rng.uniform(17, 22)) for i in range(9)]
    frames = []
    count = 4
    for k in range(count):
        g = canvas(size)
        scale = (k + 1) / count if intro else 1
        drift = 0 if intro else math.sin(k * math.pi / 2) * 2
        for i, (dx, dy, lr) in enumerate(lobes):
            d = 34 * scale
            disc(g, cx + dx * d + drift, cy + dy * d, lr * scale, base)
        disc(g, cx, cy, 30 * scale, base)
        for i, (dx, dy, lr) in enumerate(lobes[::2]):
            d = 24 * scale
            disc(g, cx + dx * d - drift, cy + dy * d - 3, lr * 0.6 * scale, light)
        if not intro:
            for i in range(5):
                bx = int(cx + rng.uniform(-38, 38))
                by = int(cy + rng.uniform(-32, 32) - ((k + i) % count) * 4)
                rows(g, bx, by, ['.' + puff + puff + '.', puff + 'W' + puff + puff, '.' + puff + puff + '.'])
            skull_y = int(cy) - 10 - k * 3
            rows(g, int(cx) - 3, skull_y, ['.WWWWW.', 'WW3W3WW', '.WWWWW.', '..W.W..'])
        frames.append(g)
    return frames


def flask_burst_frames(era):
    size = 48
    cx, cy = center(size)
    rng = random.Random(24)
    liquid = 'J' if era == 'passado' else '%'
    frames = []
    for k in range(4):
        g = canvas(size)
        r = 6 + k * 5
        if k < 3:
            disc(g, cx, cy, r, 'o')
            ring(g, cx, cy, r, 2, liquid)
        for _ in range(8):
            a = rng.random() * 2 * math.pi
            d = r + rng.uniform(0, 4)
            put(g, int(cx + math.cos(a) * d), int(cy + math.sin(a) * d), 'w' if k < 2 else liquid)
        frames.append(g)
    return frames


def shield_link_frames():
    frames = []
    for phase in range(3):
        g = canvas(16, 4)
        for x in range(16):
            put(g, x, 1, 'C')
            put(g, x, 2, 'c')
        for x in range(phase * 5, 16, 15):
            put(g, x, 0, 'Y')
            put(g, x, 1, 'W')
            put(g, x, 2, 'W')
            put(g, x, 3, 'Y')
        frames.append(g)
    return frames


def chain_frames():
    frames = []
    for phase in range(2):
        g = canvas(16, 8)
        for start in (0, 8):
            x0 = start + phase * 4
            vertical_link = (start // 8) % 2 == 0
            for dx in range(7):
                x = (x0 + dx) % 16
                if vertical_link:
                    put(g, x, 1, 'w')
                    put(g, x, 6, '6')
                else:
                    put(g, x, 3, 'w')
                    put(g, x, 4, '6')
            if vertical_link:
                for y in range(2, 6):
                    put(g, x0 % 16, y, 'w')
                    put(g, (x0 + 6) % 16, y, '6')
        frames.append(outline(g, '2'))
    return frames


def shadow_pool_frames():
    size = 48
    cx, cy = center(size)
    frames = []
    for k in range(3):
        g = canvas(size)
        disc(g, cx, cy, 22, '@')
        disc(g, cx + math.cos(k) * 2, cy + math.sin(k) * 2, 14, 'P')
        for ex in (-4, 3):
            put(g, int(cx + ex), int(cy - 2), 'M' if k != 1 else 'p')
        frames.append(g)
    return frames


def dust_trail_frames():
    size = 32
    cx, cy = center(size)
    rng = random.Random(32)
    frames = []
    for k in range(3):
        g = canvas(size)
        disc(g, cx, cy, 11, '>')
        for _ in range(8):
            put(g, int(cx + rng.uniform(-9, 9)), int(cy + rng.uniform(-9, 9) - k), 'Y')
        frames.append(g)
    return frames


def laser_frames():
    frames = []
    for k in range(3):
        g = canvas(16, 6)
        jitter = (0, 1, 0)[k]
        for x in range(16):
            put(g, x, 1 + jitter, '9')
            put(g, x, 2, '+')
            put(g, x, 3, '+')
            put(g, x, 4 - jitter, '9')
            if (x + k * 3) % 7 == 0:
                put(g, x, 0, 'M')
                put(g, x, 5, 'M')
        frames.append(g)
    return frames


def laser_emitter_frames():
    frames = []
    for k in range(3):
        g = canvas(16)
        disc(g, 8, 8, 5 + (k % 2), '9')
        disc(g, 8, 8, 3, '+')
        frames.append(outline(g, '0'))
    return frames


def laser_impact_frames():
    frames = []
    for k in range(3):
        g = canvas(16)
        rays(g, 8, 8, 1, 4 + k * 2, 6, '+', offset=k * 0.5)
        disc(g, 8, 8, 2, '9')
        frames.append(g)
    return frames


def electric_trail_frames():
    size = 24
    cx, cy = center(size)
    rng = random.Random(34)
    frames = []
    for k in range(3):
        g = canvas(size)
        disc(g, cx, cy, 10, '#')
        x, y = cx - 8, cy + rng.uniform(-3, 3)
        for _ in range(6):
            nx, ny = x + 3, cy + rng.uniform(-5, 5)
            line(g, x, y, nx, ny, '+' if k % 2 else '8')
            x, y = nx, ny
        frames.append(g)
    return frames


def sweep_warning_frames():
    frames = []
    for phase in (0, 1):
        g = canvas(16)
        for x in range(16):
            if (x + phase * 4) % 8 < 4:
                put(g, x, 0, 'W')
                put(g, x, 15, 'W')
        for y in range(1, 15):
            for x in range(16):
                put(g, x, y, 'A' if (x + y + phase * 2) % 8 < 2 else None)
        frames.append(g)
    return frames


def eraser_frames():
    frames = []
    for wobble in (0, 1):
        g = canvas(32)
        for y in range(10, 22):
            for x in range(4, 28):
                ch = 'B' if y < 14 else 'C'
                if y == 10 or x == 4:
                    ch = 'a' if y < 14 else 'W'
                put(g, x, y + wobble, ch)
        for x in range(4, 28):
            put(g, x, 14 + wobble, 'b')
        frames.append(outline(g, 'O'))
    return frames


def eraser_dust_frames():
    size = 32
    cx, cy = center(size)
    rng = random.Random(35)
    frames = []
    for k in range(4):
        g = canvas(size)
        for _ in range(14 - k * 3):
            a, d = rng.random() * 2 * math.pi, rng.uniform(2, 6 + k * 3)
            put(g, int(cx + math.cos(a) * d), int(cy + math.sin(a) * d), 'W' if k < 2 else 'w')
        frames.append(g)
    return frames


def side_frames(warm):
    rng = random.Random(36 if warm else 37)
    tint = '$' if warm else '&'
    sparkle = ('F', 'Y') if warm else ('+', '8')
    frames = []
    for k in range(4):
        g = canvas(32)
        for y in range(32):
            for x in range(32):
                put(g, x, y, tint)
        for _ in range(4):
            x, y = rng.randrange(32), rng.randrange(32)
            put(g, x, (y - k * 4) % 32 if warm else y, sparkle[k % 2])
        frames.append(g)
    return frames


def oath_frames():
    size = 128
    cx, cy = center(size)
    frames = []
    for k in range(5):
        g = canvas(size)
        r = 12 + k * 12.5
        ring(g, cx, cy, r, 2, 'M')
        disc(g, cx, cy, r - 2, '*')
        for i in range(8):
            a = i * math.pi / 4 + k * 0.1
            hx, hy = int(cx + math.cos(a) * r), int(cy + math.sin(a) * r)
            rows(g, hx - 2, hy - 2, ['M.M', 'MMM', '.M.'])
        frames.append(g)
    return frames


def turret_frames(era, firing):
    frames = []
    for k in range(2):
        g = canvas(16)
        if era == 'passado':
            rows(g, 3, 6, ['.BBBBBBBB.', 'BaaaaaaaaB', 'BbbbbbbbbB', '.B......B.', '.B......B.', 'BB......BB'])
            line(g, 7, 6, 12 + (2 if firing and k == 0 else 0), 4, 'v')
        else:
            rows(g, 4, 5, ['..5555..', '.5888855', '58+88885', '.555555.', '..5..5..', '.55..55.'])
            if firing and k == 0:
                put(g, 13, 7, '+')
                put(g, 14, 7, '8')
        frames.append(outline(g, ERA_STYLE[era]['ink']))
    return frames


def smoke_frames():
    size = 48
    cx, cy = center(size)
    frames = []
    for k in range(5):
        g = canvas(size)
        for i in range(5):
            a = i * 2 * math.pi / 5 + k * 0.2
            d = 4 + k * 3.5
            disc(g, cx + math.cos(a) * d, cy + math.sin(a) * d - k, 5 + k * 1.2, '-')
        disc(g, cx, cy - k, 6 + k, '-')
        frames.append(g)
    return frames


def era_tags(code, name, make, ms, loop=False):
    suffix = '_idle' if loop else ''
    return {f'{code}_{era}_{name}{suffix}': ((lambda e=era: make(e)), ms) for era in ERA_STYLE}


FILES = {
    'fx_areas_seg4': {'size': (16, 4), 'tags': {
        'fx29_aviso_linha_idle': (line_warning_frames, 90),
        'fx30_elo_escudo': (shield_link_frames, 60),
    }},
    'fx_areas_seg6': {'size': (16, 6), 'tags': {
        'fx33_laser_idle': (laser_frames, 60),
    }},
    'fx_areas_seg8': {'size': (16, 8), 'tags': {
        'fx31_corrente_idle': (chain_frames, 100),
    }},
    'fx_areas_16': {'size': 16, 'tags': {
        'fx29_aviso_seta': (arrow_head_frames, 120),
        'fx33_laser_emissor_idle': (laser_emitter_frames, 80),
        'fx33_laser_impacto_idle': (laser_impact_frames, 60),
        'fx35_varrida_aviso_idle': (sweep_warning_frames, 120),
        **era_tags('fx38', 'torre', lambda e: turret_frames(e, False), 200, loop=True),
        **era_tags('fx38', 'torre_tiro', lambda e: turret_frames(e, True), 60),
    }},
    'fx_areas_24': {'size': 24, 'tags': {
        'fx34_rastro_eletrico_idle': (electric_trail_frames, 80),
    }},
    'fx_areas_32': {'size': 32, 'tags': {
        **era_tags('fx16', 'escudo', front_shield_frames, 100, loop=True),
        **era_tags('fx16', 'escudo_reflexo', lambda e: front_shield_frames(e, True), 50),
        'fx17_carga': (charge_frames, 166),
        'fx18_escudo_idle': (shield_bubble_frames, 120),
        **era_tags('fx22', 'poca', lambda e: toxic_puddle(e, 'intro'), 50),
        **era_tags('fx22', 'poca_idle', lambda e: toxic_puddle(e, 'idle'), 120),
        **era_tags('fx28', 'invocacao', summon_frames, 100),
        'fx32_rastro_poeira_idle': (dust_trail_frames, 150),
        'fx35_varrida_apagador': (eraser_frames, 80),
        'fx35_varrida_po': (eraser_dust_frames, 70),
        'fx36_lado_quente_idle': (lambda: side_frames(True), 120),
        'fx36_lado_frio_idle': (lambda: side_frames(False), 120),
    }},
    'fx_areas_48': {'size': 48, 'tags': {
        **era_tags('fx24', 'frasco', flask_burst_frames, 50),
        'fx32_poca_sombra_idle': (shadow_pool_frames, 150),
        'fx39_fumaca': (smoke_frames, 100),
    }},
    'fx_areas_64': {'size': 64, 'tags': {
        **{f'fx25_golpe_inimigo_{deg}': ((lambda d=deg: enemy_swing_frames(d)), 40) for deg in CONE_OPENINGS},
        **{f'fx26_aviso_cone_{deg}': ((lambda d=deg: cone_warning_frames(d)), 70) for deg in CONE_OPENINGS},
    }},
    'fx_areas_96': {'size': 96, 'tags': {
        **era_tags('fx15', 'onda_choque', shockwave_frames, 50),
        **era_tags('fx20', 'congelar', freeze_frames, 60),
    }},
    'fx_areas_128': {'size': 128, 'tags': {
        'fx27_aviso_circulo_idle': (circle_ring_frames, 120),
        'fx27_aviso_circulo_preenche': (circle_fill_frames, 120),
        **era_tags('fx19', 'circulo_runico', lambda e: rune_circle(e, True), 60),
        **era_tags('fx19', 'circulo_runico_idle', lambda e: rune_circle(e, False), 120),
        **era_tags('fx21', 'santuario', lambda e: sanctuary(e, True), 60),
        **era_tags('fx21', 'santuario_idle', lambda e: sanctuary(e, False), 150),
        **era_tags('fx23', 'caldeirao', lambda e: cauldron(e, True), 60),
        **era_tags('fx23', 'caldeirao_idle', lambda e: cauldron(e, False), 150),
        'fx37_juramento': (oath_frames, 60),
    }},
}


def painted_edge(frame):
    center = len(frame[0]) / 2
    edges = [abs(x + 0.5 - center) + 0.5 for row in frame for x, ch in enumerate(row) if ch is not None]
    return max(edges, default=0)


def painted_count(frame):
    return sum(ch is not None for row in frame for ch in row)


def drawn_radius(frames):
    fullest = max(painted_count(frame) for frame in frames)
    solid = [frame for frame in frames if painted_count(frame) >= SOLID_FRAME_SHARE * fullest]
    return round(max(painted_edge(frame) for frame in solid))


def build_file(name, spec, radii):
    tags = {tag: (make(), ms) for tag, (make, ms) in spec['tags'].items()}
    radii.update({tag: drawn_radius(frames) for tag, (frames, ms) in tags.items()})
    target = os.path.join(SOURCE_DIR, f'{name}.aseprite')
    size = spec['size'] if isinstance(spec['size'], tuple) else (spec['size'], spec['size'])
    return build_aseprite(os.path.join(WORK_DIR, name), target, size, tags)


def write_radii(radii):
    with open(RADII_PATH, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(radii.items())), f, indent=2)
        f.write('\n')


def main():
    os.makedirs(SOURCE_DIR, exist_ok=True)
    radii = {}
    sources = [build_file(name, spec, radii) for name, spec in FILES.items()]
    export_atlas(sources, os.path.join(ATLAS_DIR, f'{ATLAS_NAME}.png'), os.path.join(ATLAS_DIR, f'{ATLAS_NAME}.json'))
    write_radii(radii)
    print('built', len(sources), 'area fx files and the', ATLAS_NAME, 'atlas')


main()
