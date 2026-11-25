import math
import os
import random
import subprocess
import sys
import tempfile

FX_TOOLS = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(FX_TOOLS)
ROOT = os.path.dirname(os.path.dirname(TOOLS))
sys.path.insert(0, TOOLS)

from PIL import Image
from palette import COLORS

ASEPRITE = os.getenv('ASEPRITE_PATH', 'C:/aseprite/build/bin/aseprite.exe')
SOURCE_DIR = os.path.join(ROOT, 'art', 'source', 'fx')
ATLAS_DIR = os.path.join(ROOT, 'public', 'assets', 'atlases')
WORK_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_fx')
PASSADO_INK = 'O'
FUTURO_INK = '0'


def canvas(size):
    return [[None] * size for _ in range(size)]


def put(g, x, y, ch):
    if 0 <= y < len(g) and 0 <= x < len(g[0]):
        g[y][x] = ch


def outline(g, ink):
    size = len(g)
    edges = []
    for y in range(size):
        for x in range(size):
            if g[y][x] is not None:
                continue
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < size and 0 <= ny < size and g[ny][nx] not in (None, ink):
                    edges.append((x, y))
                    break
    for x, y in edges:
        g[y][x] = ink
    return g


def shaded_disc(g, cx, cy, r, tones):
    hi, mid, dark = tones
    for y in range(math.floor(cy - r), math.ceil(cy + r) + 1):
        for x in range(math.floor(cx - r), math.ceil(cx + r) + 1):
            dx, dy = x - cx, y - cy
            if dx * dx + dy * dy > r * r:
                continue
            light = -(dx + dy) / max(r, 1)
            put(g, x, y, hi if light > 0.45 else dark if light < -0.6 else mid)


def flat_disc(g, cx, cy, r, ch):
    for y in range(math.floor(cy - r), math.ceil(cy + r) + 1):
        for x in range(math.floor(cx - r), math.ceil(cx + r) + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                put(g, x, y, ch)


def ring(g, cx, cy, r, width, ch):
    for y in range(math.floor(cy - r) - 1, math.ceil(cy + r) + 2):
        for x in range(math.floor(cx - r) - 1, math.ceil(cx + r) + 2):
            d = math.hypot(x - cx, y - cy)
            if r - width < d <= r:
                put(g, x, y, ch)


def segment(g, x0, y0, x1, y1, ch):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(steps + 1):
        put(g, round(x0 + (x1 - x0) * i / steps), round(y0 + (y1 - y0) * i / steps), ch)


def rows(g, x0, y0, lines):
    for dy, text in enumerate(lines):
        for dx, ch in enumerate(text):
            if ch != '.':
                put(g, x0 + dx, y0 + dy, ch)


def poof_frames():
    rng = random.Random(3)
    puffs = [(0, 0, 1.0), (-5, -2, 0.8), (5, -3, 0.75), (-4, 4, 0.7), (4, 4, 0.8), (0, -6, 0.6), (0, 6, 0.6)]
    spread = [0.2, 0.45, 0.7, 0.9, 1.0, 1.05, 1.1, 1.15]
    size = [3.5, 5, 6, 6, 5.2, 4, 2.6, 1.4]
    frames = []
    for spread_k, size_k in zip(spread, size):
        g = canvas(32)
        for dx, dy, scale in puffs:
            shaded_disc(g, 16 + dx * spread_k * 1.6, 16 + dy * spread_k * 1.6, size_k * scale, ('W', 'W', 'w'))
        for _ in range(round(spread_k * 6)):
            angle = rng.uniform(0, 2 * math.pi)
            dist = 7 + spread_k * 8
            put(g, round(16 + math.cos(angle) * dist), round(16 + math.sin(angle) * dist), 'w')
        frames.append(g)
    return frames


SPARK_STARS = [
    ['..Y..', '.YWY.', 'YWWWY', '.YWY.', '..Y..'],
    ['Y.....Y', '.Y.Y.Y.', '..WWW..', '.YWWWY.', '..WWW..', '.Y.Y.Y.', 'Y.....Y'],
    ['...Y...', '.......', '...W...', 'Y.W.W.Y', '...W...', '.......', '...Y...'],
    [],
]
SPARK_CHIPS = [
    [],
    [(3, 3), (11, 3), (3, 11), (11, 11)],
    [(1, 2), (13, 1), (1, 12), (13, 12), (7, 0)],
    [(0, 1), (14, 13), (14, 0)],
]


def chip_block(g, x, y):
    rows(g, x, y, ['Ca', 'aa'])


def passado_spark_frames():
    frames = []
    for star, chips in zip(SPARK_STARS, SPARK_CHIPS):
        g = canvas(16)
        if star:
            offset = 8 - (len(star) + 1) // 2
            rows(g, offset, offset, star)
        for x, y in chips:
            chip_block(g, x, y)
        frames.append(outline(g, PASSADO_INK))
    return frames


def futuro_spark_frames():
    layouts = [
        [(6, 6, '+', 4, 4), (9, 7, '8', 2, 2)],
        [(3, 6, '8', 10, 1), (5, 8, '9', 8, 1), (7, 4, '+', 2, 2)],
        [(2, 3, '8', 2, 2), (12, 4, '9', 2, 2), (4, 11, '9', 2, 1), (11, 11, '8', 2, 2)],
        [(1, 2, '8', 1, 1), (14, 12, '9', 1, 1), (12, 3, '+', 1, 1)],
    ]
    frames = []
    for blocks in layouts:
        g = canvas(16)
        for x, y, ch, w, h in blocks:
            for yy in range(y, y + h):
                for xx in range(x, x + w):
                    put(g, xx, yy, ch)
        frames.append(outline(g, FUTURO_INK))
    return frames


def crescent(size, start_deg, end_deg, thickness):
    g = canvas(size)
    c = size / 2 - 0.5
    outer = size / 2 - 3
    for y in range(size):
        for x in range(size):
            dx, dy = x - c, y - c
            d = math.hypot(dx, dy)
            if not outer - thickness <= d <= outer:
                continue
            angle = math.degrees(math.atan2(dy, dx))
            if not start_deg <= angle <= end_deg:
                continue
            along = (angle - start_deg) / max(end_deg - start_deg, 1)
            edge = outer - d
            ch = 'W' if edge < thickness * 0.45 else 'w'
            if along < 0.25:
                ch = 'v' if edge < thickness * 0.6 else None
            if ch:
                put(g, x, y, ch)
    return g


def rotate(g, quarter_turns):
    for _ in range(quarter_turns):
        g = [list(row) for row in zip(*g[::-1])]
    return g


def smear_frames():
    arcs = [(-80, -20, 3), (-80, 75, 5), (10, 80, 2)]
    side = [crescent(32, start, end, width) for start, end, width in arcs]
    return {'side': side, 'down': [rotate(g, 1) for g in side], 'up': [rotate(g, 3) for g in side]}


def arrow_frames():
    frames = []
    for flutter in (0, 1):
        g = canvas(16)
        segment(g, 3, 8, 11, 8, 'c')
        rows(g, 11, 6, ['w..', 'Wwv', 'WWw', 'Wwv', 'w..'][0:5])
        put(g, 14, 8, 'W')
        rows(g, 1, 6 + flutter, ['RR.', '...', 'rr.'] if flutter else ['RR.', '.Rc', 'rr.'])
        put(g, 2, 7, 'R')
        frames.append(outline(g, PASSADO_INK))
    return frames


def bolt_frames():
    frames = []
    for length in (10, 12):
        g = canvas(16)
        start = 14 - length
        for x in range(start, 14):
            put(g, x, 7, '8')
            put(g, x, 8, '+')
            put(g, x, 9, '8')
        for x in range(start + 2, 13):
            put(g, x, 6 if (x + length) % 3 else 10, '7')
        frames.append(outline(g, FUTURO_INK))
    return frames


def orb_frames(core, glow, rim, marks, ink):
    frames = []
    for turn in (0, 1):
        g = canvas(16)
        shaded_disc(g, 7.5, 7.5, 5, (core, glow, rim))
        flat_disc(g, 6.5, 6.5, 1.2, core)
        spots = [(3, 7), (12, 8), (7, 3), (8, 12)] if turn == 0 else [(4, 4), (11, 11), (11, 4), (4, 11)]
        for x, y in spots:
            put(g, x, y, marks)
        frames.append(outline(g, ink))
    return frames


def wave_frames(light, mid, ink):
    frames = []
    for shift in (0, 2):
        g = canvas(16)
        for radius, ch in ((4 + shift, light), (8 + shift, mid)):
            for y in range(16):
                for x in range(16):
                    d = math.hypot(x + 2, y - 7.5)
                    if radius - 1 < d <= radius and abs(y - 7.5) <= radius * 0.75:
                        put(g, x, y, ch)
        frames.append(outline(g, ink))
    return frames


def explosion_frames(fire, smoke, ember, ink):
    hot, warm, deep = fire
    smoke_hi, smoke_mid, smoke_dark = smoke
    frames = []
    plan = [(3, 0, 0), (7, 0, 0), (10, 4, 0), (9, 9, 1), (5, 11, 2), (0, 9, 3)]
    rng = random.Random(8)
    for fire_r, smoke_r, fade in plan:
        g = canvas(32)
        if smoke_r:
            for dx, dy in ((-4, -3), (4, -4), (-5, 3), (5, 3), (0, -6)):
                spread = 1 + fade * 0.15
                shaded_disc(g, 15.5 + dx * spread, 16 + dy * spread, smoke_r * 0.45 + 1, (smoke_hi, smoke_mid, smoke_dark))
        if fire_r:
            shaded_disc(g, 16, 16, fire_r, (hot, warm, deep))
            flat_disc(g, 15, 15, fire_r * 0.45, hot)
        for _ in range(4 if fade < 3 else 2):
            angle = rng.uniform(0, 2 * math.pi)
            dist = 8 + fade * 2
            put(g, round(16 + math.cos(angle) * dist), round(16 + math.sin(angle) * dist), ember)
        frames.append(outline(g, ink))
    return frames


FX_FILES = {
    'fx03_poof_giz': {'size': 32, 'tags': {'fx03_poof': (poof_frames, 50)}},
    'fx05_faiscas': {'size': 16, 'tags': {
        'fx05_passado_faiscas': (passado_spark_frames, 50),
        'fx05_futuro_faiscas': (futuro_spark_frames, 50),
    }},
    'fx06_smear': {'size': 32, 'tags': {
        'fx06_smear_down': (lambda: smear_frames()['down'], 40),
        'fx06_smear_up': (lambda: smear_frames()['up'], 40),
        'fx06_smear_side': (lambda: smear_frames()['side'], 40),
    }},
    'fx07_projeteis': {'size': 16, 'tags': {
        'fx07_passado_flecha': (arrow_frames, 80),
        'fx07_futuro_raio': (bolt_frames, 80),
        'fx07_passado_orbe_runico': (lambda: orb_frames('W', 'F', 'E', 'E', PASSADO_INK), 100),
        'fx07_futuro_orbe_dados': (lambda: orb_frames('+', '!', '5', '8', FUTURO_INK), 100),
        'fx07_passado_onda_sonora': (lambda: wave_frames('Y', 'y', PASSADO_INK), 80),
        'fx07_futuro_onda_sonora': (lambda: wave_frames('9', '!', FUTURO_INK), 80),
    }},
    'fx08_explosao': {'size': 32, 'tags': {
        'fx08_passado_explosao': (lambda: explosion_frames(('W', 'F', 'E'), ('w', 'v', '6'), 'Y', PASSADO_INK), 70),
        'fx08_futuro_explosao': (lambda: explosion_frames(('+', '8', '!'), ('5', '4', '0'), '9', FUTURO_INK), 70),
    }},
}


def to_image(g):
    size = len(g)
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    for y in range(size):
        for x in range(size):
            ch = g[y][x]
            if ch:
                value = COLORS[ch].lstrip('#')
                img.putpixel((x, y), (int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16), 255))
    return img


def build_file(name, spec):
    work = os.path.join(WORK_DIR, name)
    os.makedirs(work, exist_ok=True)
    durations, tags = [], []
    for tag, (make_frames, duration) in spec['tags'].items():
        first = len(durations) + 1
        for g in make_frames():
            to_image(g).save(os.path.join(work, f'f{len(durations) + 1:02d}.png'))
            durations.append(duration)
        tags.append((tag, first, len(durations)))
    with open(os.path.join(work, 'frames.txt'), 'w') as f:
        f.write('\n'.join(str(d) for d in durations) + '\n')
    with open(os.path.join(work, 'tags.txt'), 'w') as f:
        f.write('\n'.join(f'{tag},{a},{b}' for tag, a, b in tags) + '\n')
    target = os.path.join(SOURCE_DIR, f'{name}.aseprite')
    subprocess.run([
        ASEPRITE, '-b',
        '--script-param', f'dir={work}',
        '--script-param', f'target={target}',
        '--script-param', f'width={spec["size"]}',
        '--script-param', f'height={spec["size"]}',
        '--script', os.path.join(FX_TOOLS, 'assemble_fx.lua'),
    ], check=True)
    return target


def export_atlas(sources):
    subprocess.run([
        ASEPRITE, '-b', *sources,
        '--sheet', os.path.join(ATLAS_DIR, 'fx.png'),
        '--data', os.path.join(ATLAS_DIR, 'fx.json'),
        '--format', 'json-array', '--filename-format', '{tag}_{tagframe}', '--sheet-pack',
    ], check=True)


def main():
    os.makedirs(SOURCE_DIR, exist_ok=True)
    sources = [build_file(name, spec) for name, spec in FX_FILES.items()]
    export_atlas(sources)
    print('built', len(sources), 'fx files and the fx atlas')


main()
