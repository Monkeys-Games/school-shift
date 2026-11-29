import importlib
import json
import re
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
import pixel_kit
from pixel_kit import COLORS, grid, outline, save

ASEPRITE = os.getenv('ASEPRITE_PATH', 'C:/aseprite/build/bin/aseprite.exe')
LAYERS = ['corpo', 'arma', 'mao', 'secundario']
ALPHA_CUTOFF = 128
PALETTE = {letter: tuple(int(value[i:i + 2], 16) for i in (1, 3, 5)) for letter, value in COLORS.items()}
FLAT_TONES = {
    'L': 'G', 'g': 'G', 'q': 'G',
    'a': 'B', 'b': 'B', 'd': 'b',
    'T': 'S', 's': 'S', 'k': 'S',
    'e': 'i', 'I': 'i',
    'Y': 'y', 'C': 'c', 'r': 'R',
    'W': 'w', 'v': 'w',
    '!': '5', '7': '4', '+': '8',
}
INKS = {'passado': 'O', 'futuro': '0'}


def nearest_letter(rgb, cache):
    if rgb not in cache:
        cache[rgb] = min(PALETTE, key=lambda letter: sum((a - b) ** 2 for a, b in zip(PALETTE[letter], rgb)))
    return cache[rgb]


def load_grid(path, cache):
    img = Image.open(path).convert('RGBA')
    pixel_kit.SIZE = img.width
    g = grid()
    for y in range(img.height):
        for x in range(img.width):
            r, green, b, a = img.getpixel((x, y))
            if a >= ALPHA_CUTOFF:
                g[y][x] = nearest_letter((r, green, b), cache)
    return g


def family(ch):
    return FLAT_TONES.get(ch, ch)


def is_seam(g, x, y, ink):
    for nx, ny in ((x + 1, y), (x, y + 1)):
        if nx >= len(g[0]) or ny >= len(g):
            continue
        neighbor = g[ny][nx]
        if neighbor not in (None, ink) and family(neighbor) != family(g[y][x]):
            return True
    return False


def outline_only(g, ink):
    seams = {(x, y) for y, row in enumerate(g) for x, ch in enumerate(row) if ch not in (None, ink) and is_seam(g, x, y, ink)}
    for y, row in enumerate(g):
        for x, ch in enumerate(row):
            if ch != ink:
                row[x] = ink if (x, y) in seams else None


def flat_colors(g, ink):
    for row in g:
        for x, ch in enumerate(row):
            if ch in FLAT_TONES:
                row[x] = FLAT_TONES[ch]


STAGES = {'outline': outline_only, 'flat': flat_colors}


def finish_frame(frame, cache, render_dir, details, ink):
    name = f"f{frame['index']:02d}"
    layers = {layer: load_grid(os.path.join(render_dir, name, f'{layer}.png'), cache) for layer in LAYERS}
    if frame.get('mirror'):
        layers = {layer: [list(reversed(row)) for row in g] for layer, g in layers.items()}
    add_details = details.get(frame['view'])
    if add_details:
        add_details(layers['corpo'], frame['offsets'], frame.get('face_turns', 0))
    stage = STAGES.get(frame.get('stage', 'full'))
    for layer, g in layers.items():
        outline(g, ink)
        if stage:
            stage(g, ink)
        save(g, os.path.join(render_dir, 'frames', name), layer)


def write_lists(meta, frames_dir):
    with open(os.path.join(frames_dir, 'frames.txt'), 'w') as f:
        f.write('\n'.join(str(frame['duration']) for frame in meta['frames']) + '\n')
    with open(os.path.join(frames_dir, 'tags.txt'), 'w') as f:
        f.write('\n'.join(','.join(str(v) for v in tag) for tag in meta['tags']) + '\n')


def render_dir_for(student, era):
    return os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'{student}_{era}')


ENEMY_ID = re.compile(r'^(e|el|b)\d+$')
BOSS_PHASE_ID = re.compile(r'^b\d+_f\d+$')


def is_enemy(character):
    return bool(ENEMY_ID.match(character)) or is_boss_phase(character)


def is_boss_phase(character):
    return bool(BOSS_PHASE_ID.match(character))


def target_for(character, era):
    if is_boss_phase(character):
        return os.path.join(ROOT, 'art', 'source', 'chefes', f'chefe_{character}.aseprite')
    if is_enemy(character):
        return os.path.join(ROOT, 'art', 'source', 'inimigos', f'inimigo_{character}_{era}.aseprite')
    return os.path.join(ROOT, 'art', 'source', 'alunos', f'aluno_{character}_{era}.aseprite')


def details_for(character, era):
    if is_enemy(character):
        return {}
    module = importlib.import_module(f'{character}_details')
    return getattr(module, 'DETAILS' if era == 'passado' else f'DETAILS_{era.upper()}')


def assemble(frames_dir, target):
    subprocess.run([
        ASEPRITE, '-b',
        '--script-param', f'dir={frames_dir}',
        '--script-param', f'target={target}',
        '--script', os.path.join(TOOLS, 'assemble_animation.lua'),
    ], check=True)


def main():
    args = [arg for arg in sys.argv[1:] if not arg.startswith('--')]
    student = args[0]
    era = args[1] if len(args) > 1 else 'passado'
    frames_only = '--frames-only' in sys.argv[2:]
    render_dir = render_dir_for(student, era)
    frames_dir = os.path.join(render_dir, 'frames')
    details = details_for(student, era)
    ink = INKS[era]
    with open(os.path.join(render_dir, 'meta.json')) as f:
        meta = json.load(f)
    cache = {}
    for frame in meta['frames']:
        finish_frame(frame, cache, render_dir, details, ink)
    write_lists(meta, frames_dir)
    if frames_only:
        print('finished', len(meta['frames']), 'frames in', frames_dir)
        return
    target = target_for(student, era)
    assemble(frames_dir, target)
    print('assembled', len(meta['frames']), 'frames into', target)


main()
