import os
import random
import sys
import tempfile

TILE_TOOLS = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(TILE_TOOLS)
ROOT = os.path.dirname(os.path.dirname(TOOLS))
sys.path.insert(0, TOOLS)

from grid_kit import build_aseprite, canvas, export_atlas, outline, put, rows

sys.path.insert(0, TILE_TOOLS)
import dungeon_decor as decor

SOURCE_DIR = os.path.join(ROOT, 'art', 'source', 'tiles')
ATLAS_DIR = os.path.join(ROOT, 'public', 'assets', 'atlases')
WORK_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_tiles')
TILE = 16
INK = 'O'
STATIC = 1000
TORCH_FRAME_MS = 100

STONE = {'light': 'v', 'base': '6', 'shade': '1', 'grout': '2'}
DARKER = {'v': '6', '6': '1', '1': '2', '2': '3', 'w': 'v', 'h': 'U', 'H': 'h'}

FLOOR_LAYOUTS = [
    [(0, 0, 11, 8), (11, 0, 5, 8), (0, 8, 6, 8), (6, 8, 10, 8)],
    [(0, 0, 16, 8), (0, 8, 9, 8), (9, 8, 7, 8)],
    [(0, 0, 5, 8), (5, 0, 11, 8), (0, 8, 13, 8), (13, 8, 3, 8)],
    [(0, 0, 13, 8), (13, 0, 3, 8), (0, 8, 4, 8), (4, 8, 12, 8)],
]
FLAGSTONE_TONES = (
    {'light': 'v', 'base': '6', 'shade': '1', 'grout': '2'},
    {'light': '6', 'base': '6', 'shade': '1', 'grout': '2'},
    {'light': '6', 'base': '1', 'shade': '2', 'grout': '2'},
)
WALL_SHADOW_ROWS = 6
FLAGSTONE_WEIGHTS = (5, 3, 1)
CAP_LAYOUT = ((0, 0, 9, 5), (9, 0, 7, 5), (0, 5, 4, 6), (4, 5, 12, 6), (0, 11, 11, 5), (11, 11, 5, 5))
PILLAR_TOP_ROWS = 6


def stone_block(g, x0, y0, w, h, rng, colors=STONE):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            edge_right = x == x0 + w - 1
            edge_bottom = y == y0 + h - 1
            if edge_right or edge_bottom:
                put(g, x, y, colors['grout'])
                continue
            ch = colors['base']
            if y == y0 or x == x0:
                ch = colors['light']
            elif x == x0 + w - 2 or y == y0 + h - 2:
                ch = colors['shade']
            put(g, x, y, ch)
    for _ in range(max(1, w * h // 40)):
        put(g, rng.randrange(x0 + 1, x0 + max(2, w - 2)), rng.randrange(y0 + 1, y0 + max(2, h - 2)), colors['shade'])


def flagstone(g, x0, y0, w, h, rng):
    tone = rng.choices(FLAGSTONE_TONES, FLAGSTONE_WEIGHTS)[0]
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            ch = tone['base']
            if x == x0 + w - 1 or y == y0 + h - 1:
                ch = tone['grout']
            elif y == y0:
                ch = tone['light']
            elif y == y0 + h - 2:
                ch = tone['shade']
            put(g, x, y, ch)
    for _ in range(max(1, w * h // 24)):
        put(g, rng.randrange(x0, x0 + max(1, w - 1)), rng.randrange(y0 + 1, y0 + h - 2), tone['shade'])


def floor_tile(layout, seed, moss=False, crack=False):
    rng = random.Random(seed)
    g = canvas(TILE)
    for x, y, w, h in layout:
        flagstone(g, x, y, w, h, rng)
    if moss:
        for x, y in ((2, 13), (3, 13), (3, 12), (12, 3), (13, 3), (12, 4)):
            put(g, x, y, 'h' if (x + y) % 2 else 'H')
    if crack:
        for x, y in ((8, 2), (9, 3), (10, 3), (11, 4)):
            put(g, x, y, '1')
    return g


def darkened(g, cells):
    for x, y in cells:
        if g[y][x] is not None:
            g[y][x] = DARKER.get(g[y][x], g[y][x])
    return g


def shadowed_floor(top, left):
    g = floor_tile(FLOOR_LAYOUTS[0], 11)
    cells = set()
    if top:
        cells |= {(x, y) for y in range(WALL_SHADOW_ROWS) for x in range(TILE)}
    if left:
        cells |= {(x, y) for y in range(TILE) for x in range(3)}
    return darkened(g, cells)


def dungeon_rock(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(TILE):
            put(g, x, y, '3')
    for _ in range(6):
        x, y = rng.randrange(1, 14), rng.randrange(1, 14)
        rows(g, x, y, ['22', '21'] if rng.random() < 0.5 else ['2'])
    return g


def wall_cap(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    colors = {'light': '6', 'base': '1', 'shade': '2', 'grout': '3'}
    for x, y, w, h in CAP_LAYOUT:
        stone_block(g, x, y, w, h, rng, colors)
    return g


def wall_front(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for row, y in enumerate(range(0, TILE, 4)):
        offset = 4 if row % 2 else 0
        for x in range(-offset, TILE, 8):
            stone_block(g, max(0, x), y, min(8, TILE - max(0, x)) if x >= 0 else 8 - offset, 4, rng)
    for x in range(TILE):
        put(g, x, TILE - 1, '3')
        put(g, x, TILE - 2, '2')
    return g


def rock_pile(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    boulders = [(4, 9, 3), (10, 10, 3), (7, 5, 3)] if seed % 2 == 0 else [(5, 6, 3), (11, 8, 2), (6, 11, 2)]
    for cx, cy, r in boulders:
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 1:
                    light = (cx - x) + (cy - y)
                    put(g, x, y, 'v' if light > 1 else '1' if light < -2 else '6')
        put(g, cx - 1, cy - 1, 'w')
        put(g, cx + rng.choice((0, 1)), cy + 1, '1')
    return outline(g, INK)


def hay_bale():
    g = canvas(TILE)
    for y in range(4, 14):
        for x in range(2, 14):
            ch = 'x'
            if y == 4 or x == 2:
                ch = 'X'
            elif y == 13 or x == 13:
                ch = 'Q'
            elif (x + y * 3) % 5 == 0:
                ch = 'X'
            put(g, x, y, ch)
    for y in range(4, 14):
        put(g, 6, y, 'z')
        put(g, 10, y, 'z')
    return outline(g, INK)


def pillar_top():
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(1, 15):
            ch = '6'
            if y < 1 or x < 3:
                ch = 'v'
            elif x > 12:
                ch = '1'
            if y > PILLAR_TOP_ROWS:
                ch = '6' if x < 3 else '2' if x > 12 else '1'
            put(g, x, y, ch)
    for x in range(1, 15):
        put(g, x, PILLAR_TOP_ROWS, '2')
    return outline(g, INK)


def pillar_body():
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(1, 15):
            ch = '1'
            if x < 3:
                ch = '6'
            elif x > 12:
                ch = '2'
            if y % 6 == 5:
                ch = '2'
            put(g, x, y, ch)
    return outline(g, INK)


def door(open_state):
    g = canvas(TILE, TILE * 2)
    for y in range(TILE * 2):
        for x in range(TILE):
            put(g, x, y, '1' if x < 3 or x > 12 or y < 3 else '2')
    for x in range(TILE):
        put(g, x, 0, '6')
    if open_state:
        for y in range(3, TILE * 2):
            for x in range(3, 13):
                put(g, x, y, '3')
        for y in range(6, 26):
            put(g, 11, y, 'y')
            put(g, 12, y, 'Y')
        return g
    for y in range(3, TILE * 2):
        for x in range(3, 13):
            ch = 'B'
            if x in (3, 7, 11):
                ch = 'a'
            elif x in (6, 10, 12):
                ch = 'b'
            put(g, x, y, ch)
    for y in (8, 23):
        for x in range(3, 13):
            put(g, x, y, '2')
    put(g, 10, 16, 'Y')
    put(g, 10, 17, 'y')
    return g


TILESETS = {
    'ts01_terreno_passado': {'size': (TILE, TILE), 'tags': {
        'ts01_piso': [
            floor_tile(FLOOR_LAYOUTS[0], 1),
            floor_tile(FLOOR_LAYOUTS[1], 2, crack=True),
            floor_tile(FLOOR_LAYOUTS[2], 3, moss=True),
            floor_tile(FLOOR_LAYOUTS[3], 4),
        ],
        'ts01_piso_sombra': [shadowed_floor(True, False), shadowed_floor(False, True), shadowed_floor(True, True)],
        'ts01_masmorra': [dungeon_rock(21), dungeon_rock(22)],
    }},
    'ts02_paredes_passado': {'size': (TILE, TILE), 'tags': {
        'ts02_parede_topo': [wall_cap(31), wall_cap(32)],
        'ts02_parede_frente': [wall_front(41), wall_front(42)],
        'ts02_parede_rachada': [decor.wall_crack(wall_front(43))],
        'ts02_parede_musgo': [decor.wall_moss(wall_front(44), 44)],
        'ts02_parede_falha': [decor.wall_gap(wall_front(45))],
    }},
    'pr01_props_passado': {'size': (TILE, TILE), 'tags': {
        'pr01_pedras': [rock_pile(50), rock_pile(51)],
        'pr01_feno': [hay_bale()],
        'pr01_caixote': [decor.crate()],
        'pr01_barril': [decor.barrel()],
        'pr01_pilar_topo': [pillar_top()],
        'pr01_pilar_corpo': [pillar_body()],
    }},
    'pr05_decoracao_passado': {'size': (TILE, TILE), 'tags': {
        'pr05_tocha_idle': (decor.torch_frames(), TORCH_FRAME_MS),
        'pr05_estandarte': list(decor.banner_halves()),
        'pr05_pedrinhas': [decor.pebbles(61), decor.pebbles(62)],
        'pr05_musgo': [decor.moss_patch(63), decor.moss_patch(64)],
        'pr05_teia': [decor.cobweb(False), decor.cobweb(True)],
        'pr05_giz': [decor.chalk(0), decor.chalk(1), decor.chalk(2)],
        'pr05_poca': [decor.puddle()],
        'pr05_rachadura': [decor.crack(65), decor.crack(66)],
        'pr05_entulho': [decor.rubble(67)],
        'pr05_tocha_apagada': [decor.unlit_torch()],
        'pr05_estandarte_rasgado': list(decor.torn_banner_halves()),
        'pr05_correntes': [decor.chains()],
        'pr05_garras': [decor.claw_marks()],
        'pr05_ossos': [decor.bones(81), decor.bones(82)],
        'pr05_cranio': [decor.skull()],
        'pr05_mancha': [decor.stain(83)],
        'pr05_velas': [decor.candles()],
        'pr05_tapete': [decor.carpet('top'), decor.carpet('bottom')],
        'pr05_braseiro_idle': (decor.brazier_frames(), TORCH_FRAME_MS),
    }},
    'pr04_portas_passado': {'size': (TILE, TILE * 2), 'tags': {
        'pr04_porta_fechada': [door(False)],
        'pr04_porta_aberta': [door(True)],
    }},
}


def main():
    os.makedirs(SOURCE_DIR, exist_ok=True)
    for name, spec in TILESETS.items():
        tags = {tag: frames if isinstance(frames, tuple) else (frames, STATIC) for tag, frames in spec['tags'].items()}
        source = build_aseprite(os.path.join(WORK_DIR, name), os.path.join(SOURCE_DIR, f'{name}.aseprite'), spec['size'], tags)
        export_atlas([source], os.path.join(ATLAS_DIR, f'{name}.png'), os.path.join(ATLAS_DIR, f'{name}.json'))
    print('built', len(TILESETS), 'tilesets')


main()
