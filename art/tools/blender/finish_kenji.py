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


def finish_frame(frame, cache):
    name = f"f{frame['index']:02d}"
    layers = {layer: load_grid(os.path.join(RENDER_DIR, name, f'{layer}.png'), cache) for layer in LAYERS}
    add_details = DETAILS.get(frame['view'])
    if add_details:
        add_details(layers['corpo'], frame['offsets'], frame.get('face_turns', 0))
    for layer, g in layers.items():
        outline(g)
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
