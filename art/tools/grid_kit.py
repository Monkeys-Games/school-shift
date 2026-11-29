import os
import subprocess

from PIL import Image
from palette import ALPHA_COLORS, COLORS

TOOLS = os.path.dirname(os.path.abspath(__file__))
ASEPRITE = os.getenv('ASEPRITE_PATH', 'C:/aseprite/build/bin/aseprite.exe')
ASSEMBLE_SCRIPT = os.path.join(TOOLS, 'fx', 'assemble_fx.lua')


def canvas(width, height=None):
    return [[None] * width for _ in range(height or width)]


def put(g, x, y, ch):
    if 0 <= y < len(g) and 0 <= x < len(g[0]):
        g[y][x] = ch


def rows(g, x0, y0, lines):
    for dy, text in enumerate(lines):
        for dx, ch in enumerate(text):
            if ch != '.':
                put(g, x0 + dx, y0 + dy, ch)


def outline(g, ink):
    height, width = len(g), len(g[0])
    edges = []
    for y in range(height):
        for x in range(width):
            if g[y][x] is not None:
                continue
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < width and 0 <= ny < height and g[ny][nx] not in (None, ink):
                    edges.append((x, y))
                    break
    for x, y in edges:
        g[y][x] = ink
    return g


def to_image(g):
    height, width = len(g), len(g[0])
    img = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    for y in range(height):
        for x in range(width):
            ch = g[y][x]
            if ch:
                value = (COLORS.get(ch) or ALPHA_COLORS[ch]).lstrip('#')
                alpha = int(value[6:8], 16) if len(value) == 8 else 255
                img.putpixel((x, y), (int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16), alpha))
    return img


def build_aseprite(work, target, size, tags):
    width, height = size
    os.makedirs(work, exist_ok=True)
    durations, ranges = [], []
    for tag, (frames, duration) in tags.items():
        first = len(durations) + 1
        for g in frames:
            to_image(g).save(os.path.join(work, f'f{len(durations) + 1:02d}.png'))
            durations.append(duration)
        ranges.append((tag, first, len(durations)))
    with open(os.path.join(work, 'frames.txt'), 'w') as f:
        f.write('\n'.join(str(d) for d in durations) + '\n')
    with open(os.path.join(work, 'tags.txt'), 'w') as f:
        f.write('\n'.join(f'{tag},{a},{b}' for tag, a, b in ranges) + '\n')
    subprocess.run([
        ASEPRITE, '-b',
        '--script-param', f'dir={work}',
        '--script-param', f'target={target}',
        '--script-param', f'width={width}',
        '--script-param', f'height={height}',
        '--script', ASSEMBLE_SCRIPT,
    ], check=True)
    return target


def export_atlas(sources, sheet, data):
    subprocess.run([
        ASEPRITE, '-b', *sources,
        '--sheet', sheet,
        '--data', data,
        '--format', 'json-array', '--filename-format', '{tag}_{tagframe}', '--sheet-pack',
    ], check=True)
