import os
import random
import subprocess
import sys
import tempfile

from PIL import Image

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(TOOLS))
SOURCE_DIR = os.path.join(ROOT, 'art', 'source', 'hud')
ATLAS_DIR = os.path.join(ROOT, 'public', 'assets', 'atlases')
ASEPRITE = os.getenv('ASEPRITE_PATH', 'C:/aseprite/build/bin/aseprite.exe')

ERAS = ('passado', 'futuro')
SLOT_STATES = ('ativo', 'espera', 'caido', 'recarga')
SLOT_SIZE = (22, 24)
FRAME_SIZE = 32
FRAME_BORDER = 8
PANEL_SIZE = 24
BAR_SIZE = (16, 8)
KEY_SIZE = 9

PALETTES = {
    'passado': {
        'ink': '#1b1410', 'deep': '#2b1d14', 'stone_dark': '#4a4038', 'stone': '#6e645a', 'stone_light': '#9a8f80',
        'moss': '#4a5e2b', 'gold': '#e6ba45', 'gold_dark': '#9c7418', 'panel': '#24180fe6', 'panel_edge': '#5c3a21',
        'accent': '#f2c46d', 'glass': '#1a120c', 'fallen': '#5e5a57', 'cooldown': '#3a3330',
    },
    'futuro': {
        'ink': '#05050f', 'deep': '#0b0b1a', 'stone_dark': '#1c1a3a', 'stone': '#2e2a6b', 'stone_light': '#504e8c',
        'moss': '#142e4a', 'gold': '#3fe0ff', 'gold_dark': '#1f7a99', 'panel': '#0b0b1ae6', 'panel_edge': '#2e2a6b',
        'accent': '#ff3fd2', 'glass': '#070714', 'fallen': '#34323d', 'cooldown': '#1b1a21',
    },
}


def rgba(value):
    if isinstance(value, tuple):
        return value if len(value) == 4 else value + (255,)
    value = value.lstrip('#')
    alpha = int(value[6:8], 16) if len(value) == 8 else 255
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4)) + (alpha,)


class Canvas:
    def __init__(self, width, height, palette):
        self.img = Image.new('RGBA', (width, height), (0, 0, 0, 0))
        self.width = width
        self.height = height
        self.palette = palette

    def put(self, x, y, tone):
        if 0 <= x < self.width and 0 <= y < self.height:
            self.img.putpixel((x, y), rgba(self.palette.get(tone, tone)))

    def rect(self, x0, y0, x1, y1, tone):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, tone)

    def box(self, x0, y0, x1, y1, tone):
        for x in range(x0, x1 + 1):
            self.put(x, y0, tone)
            self.put(x, y1, tone)
        for y in range(y0, y1 + 1):
            self.put(x0, y, tone)
            self.put(x1, y, tone)

    def save(self, name):
        self.img.save(os.path.join(SOURCE_DIR, f'{name}.png'))


def stone_band(c, x0, y0, x1, y1, rng):
    c.rect(x0, y0, x1, y1, 'stone')
    for y in range(y0, y1 + 1, 4):
        offset = 0 if (y - y0) // 4 % 2 == 0 else 3
        c.rect(x0, y, x1, y, 'stone_dark')
        for x in range(x0 + offset, x1 + 1, 6):
            c.put(x, y + 1, 'stone_dark')
            c.put(x, y + 2, 'stone_dark')
        for x in range(x0, x1 + 1):
            if rng.random() < 0.12:
                c.put(x, y + 1, 'stone_light')


def frame_passado(c):
    rng = random.Random(7)
    size, border = FRAME_SIZE, FRAME_BORDER
    stone_band(c, 0, 0, size - 1, border - 1, rng)
    stone_band(c, 0, size - border, size - 1, size - 1, rng)
    stone_band(c, 0, 0, border - 1, size - 1, rng)
    stone_band(c, size - border, 0, size - 1, size - 1, rng)
    c.rect(border, border, size - border - 1, size - border - 1, (0, 0, 0, 0))
    c.box(0, 0, size - 1, size - 1, 'ink')
    c.box(border - 1, border - 1, size - border, size - border, 'ink')
    c.box(border - 2, border - 2, size - border + 1, size - border + 1, 'gold_dark')
    for x, y in ((1, 1), (size - 7, 1), (1, size - 7), (size - 7, size - 7)):
        c.rect(x, y, x + 5, y + 5, 'stone_light')
        c.box(x, y, x + 5, y + 5, 'ink')
        c.rect(x + 2, y + 2, x + 3, y + 3, 'gold')
        c.put(x + 2, y + 2, 'accent')
    for x in range(border, size - border, 5):
        c.put(x, size - border + 1, 'moss')


def frame_futuro(c):
    size, border = FRAME_SIZE, FRAME_BORDER
    c.rect(0, 0, size - 1, size - 1, 'stone_dark')
    c.rect(border, border, size - border - 1, size - border - 1, (0, 0, 0, 0))
    for i in range(0, size, 4):
        c.put(i, 2, 'stone')
        c.put(i, size - 3, 'stone')
        c.put(2, i, 'stone')
        c.put(size - 3, i, 'stone')
    c.box(0, 0, size - 1, size - 1, 'ink')
    c.box(border - 1, border - 1, size - border, size - border, 'ink')
    c.box(border - 2, border - 2, size - border + 1, size - border + 1, 'gold')
    for x, y in ((1, 1), (size - 7, 1), (1, size - 7), (size - 7, size - 7)):
        c.rect(x, y, x + 5, y + 5, 'stone')
        c.box(x, y, x + 5, y + 5, 'ink')
        c.rect(x + 2, y + 2, x + 3, y + 3, 'accent')


def panel(c, edge='panel_edge', corner='gold'):
    size = PANEL_SIZE
    c.rect(1, 1, size - 2, size - 2, 'panel')
    c.box(0, 0, size - 1, size - 1, 'ink')
    c.box(1, 1, size - 2, size - 2, edge)
    for x, y in ((1, 1), (size - 2, 1), (1, size - 2), (size - 2, size - 2)):
        c.put(x, y, corner)


def panel_active(c):
    panel(c, 'gold', 'accent')


def slot(c, state):
    w, h = SLOT_SIZE
    edge = {'ativo': 'gold', 'espera': 'stone_light', 'caido': 'fallen', 'recarga': 'stone'}[state]
    trim = {'ativo': 'accent', 'espera': 'gold_dark', 'caido': 'fallen', 'recarga': 'stone_dark'}[state]
    c.rect(1, 1, w - 2, h - 2, edge)
    c.rect(3, 3, w - 4, h - 4, 'glass')
    c.box(0, 0, w - 1, h - 1, 'ink')
    c.box(2, 2, w - 3, h - 3, 'ink')
    for x in range(4, w - 4, 3):
        c.put(x, 1, trim)
        c.put(x, h - 2, trim)
    for x, y in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)):
        c.put(x, y, trim)
    if state == 'ativo':
        c.rect(w // 2 - 2, 0, w // 2 + 1, 1, 'accent')
        c.put(w // 2 - 1, 0, 'ink')
        c.put(w // 2, 0, 'ink')
    if state == 'caido':
        for i in range(6):
            c.put(4 + i * 3, 4 + i * 4, 'fallen')
            c.put(5 + i * 3, 5 + i * 4, 'fallen')
    if state == 'recarga':
        for y in range(3, h - 3, 2):
            for x in range(3 + y % 4 // 2, w - 3, 4):
                c.put(x, y, 'cooldown')


def bar(c):
    w, h = BAR_SIZE
    c.rect(1, 1, w - 2, h - 2, 'stone_dark')
    c.rect(3, 2, w - 4, h - 3, 'glass')
    c.box(0, 0, w - 1, h - 1, 'ink')
    for x in (1, w - 2):
        c.rect(x, 1, x, h - 2, 'stone_light')
        c.put(x, h // 2, 'gold')
    c.rect(2, 1, w - 3, 1, 'stone_light')
    c.rect(2, h - 2, w - 3, h - 2, 'stone')


def keycap(c):
    s = KEY_SIZE
    c.rect(1, 1, s - 2, s - 2, 'stone_dark')
    c.rect(1, 1, s - 2, 1, 'stone_light')
    c.rect(1, s - 2, s - 2, s - 2, 'ink')
    c.box(0, 0, s - 1, s - 1, 'ink')
    c.put(0, 0, (0, 0, 0, 0))
    c.put(s - 1, 0, (0, 0, 0, 0))
    c.put(0, s - 1, (0, 0, 0, 0))
    c.put(s - 1, s - 1, (0, 0, 0, 0))


def gem(c):
    for y, row in enumerate(['..I..', '.IAI.', 'IAgAI', '.IAI.', '..I..']):
        for x, ch in enumerate(row):
            if ch != '.':
                c.put(x, y, {'I': 'ink', 'A': 'gold', 'g': 'accent'}[ch])


def build_sources():
    os.makedirs(SOURCE_DIR, exist_ok=True)
    for era in ERAS:
        palette = PALETTES[era]
        frame = Canvas(FRAME_SIZE, FRAME_SIZE, palette)
        (frame_passado if era == 'passado' else frame_futuro)(frame)
        frame.save(f'hud_frame_{era}')
        for name, size, draw in (('panel', (PANEL_SIZE, PANEL_SIZE), panel), ('card', (PANEL_SIZE, PANEL_SIZE), panel_active), ('bar', BAR_SIZE, bar), ('key', (KEY_SIZE, KEY_SIZE), keycap), ('gem', (5, 5), gem)):
            c = Canvas(*size, palette)
            draw(c)
            c.save(f'hud_{name}_{era}')
        for state in SLOT_STATES:
            c = Canvas(*SLOT_SIZE, palette)
            slot(c, state)
            c.save(f'hud_slot_{era}_{state}')


def pack():
    sources = sorted(os.path.join(SOURCE_DIR, name) for name in os.listdir(SOURCE_DIR) if name.endswith('.png'))
    subprocess.run([
        ASEPRITE, '-b', *sources,
        '--sheet', os.path.join(ATLAS_DIR, 'hud.png'),
        '--data', os.path.join(ATLAS_DIR, 'hud.json'),
        '--format', 'json-array', '--sheet-pack', '--shape-padding', '2',
        '--filename-format', '{title}',
    ], check=True)


def main():
    build_sources()
    if '--sources-only' not in sys.argv:
        pack()
    print('hud built into', ATLAS_DIR)


main()
