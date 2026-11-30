import random

from grid_kit import canvas, outline, put, rows

TILE = 16
INK = '0'
NEON_FRAMES = 6
WET_TONES = (
    {'light': '4', 'base': '4', 'seam': '0'},
    {'light': '4', 'base': '4', 'seam': '0'},
    {'light': '5', 'base': '4', 'seam': '0'},
)
SLAB_LAYOUTS = [
    [(0, 0, 16, 8), (0, 8, 16, 8)],
    [(0, 0, 8, 8), (8, 0, 8, 8), (0, 8, 16, 8)],
    [(0, 0, 16, 8), (0, 8, 8, 8), (8, 8, 8, 8)],
    [(0, 0, 12, 8), (12, 0, 4, 8), (0, 8, 6, 8), (6, 8, 10, 8)],
]


def wet_slab(layout, seed, reflection=None):
    rng = random.Random(seed)
    g = canvas(TILE)
    for x, y, w, h in layout:
        tone = rng.choice(WET_TONES)
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                ch = tone['base']
                if xx == x + w - 1 or yy == y + h - 1:
                    ch = tone['seam']
                elif yy == y:
                    ch = tone['light']
                put(g, xx, yy, ch)
    if reflection:
        x0 = rng.randrange(2, 10)
        for i in range(5):
            put(g, x0 + i, 10 + (i % 2), reflection)
        put(g, x0 + 1, 12, reflection)
    return g


def wet_shadow(top, left):
    g = wet_slab(SLAB_LAYOUTS[0], 11)
    darker = {'5': '4', '4': '0'}
    for y in range(TILE):
        for x in range(TILE):
            if ((top and y < 6) or (left and x < 3)) and g[y][x] is not None:
                g[y][x] = darker.get(g[y][x], g[y][x])
    return g


def sky(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(TILE):
            put(g, x, y, '4' if y > 9 else '0')
    if seed % 3 == 0:
        h = rng.randrange(6, 12)
        x0 = rng.randrange(1, 10)
        for y in range(TILE - h, TILE):
            for x in range(x0, x0 + 4):
                put(g, x, y, '5')
        for y in range(TILE - h + 1, TILE, 3):
            put(g, x0 + 1, y, rng.choice('8Y9'))
    for _ in range(2):
        put(g, rng.randrange(TILE), rng.randrange(6), '!')
    return g


def city_below(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(TILE):
            put(g, x, y, '0')
    for _ in range(7):
        put(g, rng.randrange(TILE), rng.randrange(TILE), rng.choice('YY894'))
    if seed % 2 == 0:
        y = rng.randrange(4, 12)
        for x in range(rng.randrange(0, 6), TILE):
            if x % 5 < 3:
                put(g, x, y, '=' if x % 2 else '9')
    return g


def facade(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    body = '0' if seed % 2 else '4'
    for y in range(TILE):
        for x in range(TILE):
            put(g, x, y, body)
    for x in (0, 15):
        for y in range(TILE):
            put(g, x, y, '5')
    for y in range(2, TILE - 1, 4):
        for x in range(2, 14, 3):
            lit = rng.random()
            ch = 'Y' if lit < 0.35 else '8' if lit < 0.45 else '9' if lit < 0.5 else '5'
            put(g, x, y, ch)
            put(g, x + 1, y, ch)
    if seed % 4 == 3:
        for y in range(1, 15):
            for x in (6, 7, 8, 9):
                put(g, x, y, '9' if x in (6, 9) else 'P')
        for y in range(3, 13, 3):
            rows(g, 7, y, ['++', '9+'])
    return g


def roof_top(seed):
    g = facade(seed)
    for y in range(0, 5):
        for x in range(TILE):
            put(g, x, y, '0')
    for x in range(TILE):
        put(g, x, 5, '!')
        put(g, x, 6, '5')
    if seed % 2 == 0:
        for y in range(0, 5):
            put(g, 4, y, '1')
        put(g, 4, 0, '=')
    else:
        rows(g, 9, 2, ['1111', '1221'])
    return g


def parapet(seed):
    g = facade(seed + 7)
    for y in range(8, TILE):
        for x in range(TILE):
            put(g, x, y, '2' if y < 13 else '3')
    for x in range(TILE):
        put(g, x, 8, '6')
        put(g, x, 12, '9' if seed % 2 else '8')
        put(g, x, 2, '6')
    for x in range(0, TILE, 4):
        for y in range(2, 8):
            put(g, x, y, '1')
    return g


def ledge(seed):
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(TILE):
            put(g, x, y, '2' if (x + y) % 9 else '1')
    for i in range(TILE):
        put(g, i, 0, '6')
        put(g, 0, i, '6')
    for x in range(2, TILE, 5):
        rows(g, x, 6, ['16', '33'])
    put(g, 8, 13, '8' if seed % 2 else '9')
    return g


def ac_unit(seed):
    g = canvas(TILE)
    for y in range(3, 15):
        for x in range(2, 14):
            ch = '1'
            if y < 5:
                ch = '6'
            elif x in (2, 13) or y == 14:
                ch = '2'
            put(g, x, y, ch)
    for y in range(6, 13):
        for x in range(4, 12):
            if (x - 7.5) ** 2 + (y - 8.5) ** 2 <= 12:
                put(g, x, y, '3' if (x + y + seed) % 2 else '2')
    put(g, 8, 9, '6')
    return outline(g, INK)


def planter():
    g = canvas(TILE)
    for y in range(10, 15):
        for x in range(3, 13):
            put(g, x, y, '1' if y > 10 else '6')
    for y in range(1, 11):
        for x in range(3, 13):
            if (x - 8) ** 2 / 25 + (y - 5.5) ** 2 / 20 <= 1:
                put(g, x, y, 'G' if (x + y) % 3 else 'g')
    put(g, 6, 3, 'J')
    put(g, 7, 2, 'J')
    for y in range(8, 11):
        put(g, 8, y, 'm')
    return outline(g, INK)


def hazard_barrier():
    g = canvas(TILE)
    for y in range(5, 12):
        for x in range(1, 15):
            put(g, x, y, 'Y' if ((x + y) // 2) % 2 else '0')
    for x in range(1, 15):
        put(g, x, 5, 'X')
    for x in (3, 12):
        for y in range(12, 15):
            put(g, x, y, '1')
    return outline(g, INK)


def sign_pylon_top():
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(3, 13):
            put(g, x, y, '1' if y < 5 else '0')
    for x in range(3, 13):
        put(g, x, 0, '6')
    for x in range(4, 12):
        put(g, x, 6, '9')
    rows(g, 6, 8, ['9.99', '9999', '..9.'])
    return outline(g, INK)


def sign_pylon_body():
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(3, 13):
            put(g, x, y, '0')
        put(g, 3, y, '9')
        put(g, 12, y, '9')
    glyphs = [['99.9', '.99.', '9..9'], ['999.', '9.9.', '.999'], ['.9.9', '9999', '.9..']]
    for i, y in enumerate((1, 6, 11)):
        rows(g, 6, y, glyphs[i])
    return outline(g, INK)


def neon_post_frames():
    frames = []
    for k in range(NEON_FRAMES):
        g = canvas(TILE)
        for y in range(4, 15):
            put(g, 8, y, '1')
        rows(g, 5, 1, ['.1111.', '188881', '.1111.'])
        for x in range(6, 10):
            put(g, x, 2, '4' if k == 4 else '+')
        frames.append(outline(g, INK))
    return frames
