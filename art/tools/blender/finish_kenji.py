import json
import os
import subprocess
import sys
import tempfile

BLENDER_TOOLS = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(BLENDER_TOOLS)
ROOT = os.path.dirname(os.path.dirname(TOOLS))
sys.path.insert(0, TOOLS)
sys.path.insert(0, BLENDER_TOOLS)

from PIL import Image
from pixel_kit import COLORS, grid, outline, save
from kenji_details import DETAILS

ASEPRITE = os.getenv('ASEPRITE_PATH', 'C:/aseprite/build/bin/aseprite.exe')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', 'kenji')
FRAMES_DIR = os.path.join(RENDER_DIR, 'frames')
TARGET = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_kenji_passado.aseprite')
LAYERS = ['corpo', 'arma', 'mao', 'secundario']
ALPHA_CUTOFF = 128
PALETTE = {letter: tuple(int(value[i:i + 2], 16) for i in (1, 3, 5)) for letter, value in COLORS.items()}


def nearest_letter(rgb, cache):
    if rgb not in cache:
        cache[rgb] = min(PALETTE, key=lambda letter: sum((a - b) ** 2 for a, b in zip(PALETTE[letter], rgb)))
    return cache[rgb]


def load_grid(path, cache):
    img = Image.open(path).convert('RGBA')
    g = grid()
    for y in range(64):
        for x in range(64):
            r, green, b, a = img.getpixel((x, y))
            if a >= ALPHA_CUTOFF:
                g[y][x] = nearest_letter((r, green, b), cache)
    return g


FLAT_TONES = {
    'L': 'G', 'g': 'G', 'q': 'G',
    'a': 'B', 'b': 'B', 'd': 'b',
    'T': 'S', 's': 'S', 'k': 'S',
    'e': 'i', 'I': 'i',
    'Y': 'y', 'C': 'c', 'r': 'R',
    'W': 'w', 'v': 'w',
}
OUTLINE = 'O'


def family(ch):
    return FLAT_TONES.get(ch, ch)


def is_seam(g, x, y):
    for nx, ny in ((x + 1, y), (x, y + 1)):
        if nx >= len(g[0]) or ny >= len(g):
            continue
        neighbor = g[ny][nx]
        if neighbor not in (None, OUTLINE) and family(neighbor) != family(g[y][x]):
            return True
    return False


def outline_only(g):
    seams = {(x, y) for y, row in enumerate(g) for x, ch in enumerate(row) if ch not in (None, OUTLINE) and is_seam(g, x, y)}
    for y, row in enumerate(g):
        for x, ch in enumerate(row):
            if ch != OUTLINE:
                row[x] = OUTLINE if (x, y) in seams else None


def flat_colors(g):
    for row in g:
        for x, ch in enumerate(row):
            if ch in FLAT_TONES:
                row[x] = FLAT_TONES[ch]


STAGES = {'outline': outline_only, 'flat': flat_colors}


def finish_frame(frame, cache):
    name = f"f{frame['index']:02d}"
    layers = {layer: load_grid(os.path.join(RENDER_DIR, name, f'{layer}.png'), cache) for layer in LAYERS}
    add_details = DETAILS.get(frame['view'])
    if add_details:
        add_details(layers['corpo'], frame['offsets'], frame.get('face_turns', 0))
    stage = STAGES.get(frame.get('stage', 'full'))
    for layer, g in layers.items():
        outline(g)
        if stage:
            stage(g)
        save(g, os.path.join(FRAMES_DIR, name), layer)


def write_lists(meta):
    with open(os.path.join(FRAMES_DIR, 'frames.txt'), 'w') as f:
        f.write('\n'.join(str(frame['duration']) for frame in meta['frames']) + '\n')
    with open(os.path.join(FRAMES_DIR, 'tags.txt'), 'w') as f:
        f.write('\n'.join(','.join(str(v) for v in tag) for tag in meta['tags']) + '\n')


def main():
    with open(os.path.join(RENDER_DIR, 'meta.json')) as f:
        meta = json.load(f)
    cache = {}
    for frame in meta['frames']:
        finish_frame(frame, cache)
    write_lists(meta)
    subprocess.run([
        ASEPRITE, '-b',
        '--script-param', f'dir={FRAMES_DIR}',
        '--script-param', f'target={TARGET}',
        '--script', os.path.join(TOOLS, 'assemble_animation.lua'),
    ], check=True)
    print('assembled', len(meta['frames']), 'frames into', TARGET)


main()
