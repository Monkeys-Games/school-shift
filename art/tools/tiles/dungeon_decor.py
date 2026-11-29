import random

from grid_kit import canvas, outline, put, rows

TILE = 16
INK = 'O'

TORCH_SCONCE = [
    '......bb........',
    '.....v1111......',
    '......2222......',
    '.......22.......',
    '.......11.......',
    '......2222......',
]
TORCH_SCONCE_TOP = 8
TORCH_FLAMES = [
    [
        '.......E........',
        '......EfE.......',
        '......fFf.......',
        '.....EfYFE......',
        '.....fFWYf......',
        '.....EFWYE......',
    ],
    [
        '........E.......',
        '.......Ef.......',
        '......EfFE......',
        '......fYFf......',
        '.....EFWYf......',
        '.....EfWYE......',
    ],
    [
        '................',
        '......E.E.......',
        '......fEfE......',
        '.....EfYFf......',
        '.....fYWFf......',
        '.....EFWYE......',
    ],
    [
        '.......E........',
        '.......fE.......',
        '......EFf.......',
        '.....EfYFE......',
        '.....fFWYf......',
        '.....EfWYE......',
    ],
    [
        '......E.........',
        '......Ef........',
        '......fFfE......',
        '.....EFYff......',
        '.....fYWFf......',
        '.....EFWYE......',
    ],
    [
        '................',
        '.......E........',
        '......EfE.......',
        '.....EfYFE......',
        '.....fFWYf......',
        '.....EfWYE......',
    ],
]
TORCH_FLAME_TOP = 2

BANNER_EMBLEM = [
    'CC....CC',
    'CcCCCCcC',
    'CccCCccC',
    'CCCccCCC',
    '...cc...',
]

CHALK_DOODLES = [
    [
        '....WwW....',
        '...W...W...',
        '..W.W.W.W..',
        '..W.....W..',
        '..W.WwW.W..',
        '...W...W...',
        '....WwW....',
    ],
    [
        'W.W.W.W....',
        'W.W.W.W....',
        'WwWwWwWwW..',
        'W.W.W.W....',
        'W.W.W.W....',
    ],
    [
        '.....W.....',
        '....WwW....',
        '...W.W.W...',
        '.....w.....',
        '.....W.....',
        '.....W.....',
    ],
]


def torch_frame(index):
    g = canvas(TILE)
    rows(g, 0, TORCH_FLAME_TOP, TORCH_FLAMES[index])
    rows(g, 0, TORCH_SCONCE_TOP, TORCH_SCONCE)
    return g


def torch_frames():
    return [torch_frame(i) for i in range(len(TORCH_FLAMES))]


def banner():
    g = canvas(TILE, TILE * 2)
    for x in range(1, 15):
        put(g, x, 1, 'z')
    put(g, 0, 1, 'Y')
    put(g, 15, 1, 'Y')
    for y in range(2, 30):
        for x in range(3, 13):
            notch = y >= 25 and abs(x - 7.5) < (y - 24)
            if notch:
                continue
            ch = 'R'
            if x in (3, 12):
                ch = 'x'
            elif x == 11 or y % 7 == 0:
                ch = 'r'
            put(g, x, y, ch)
    rows(g, 4, 9, BANNER_EMBLEM)
    return outline(g, INK)


def banner_halves():
    g = banner()
    return g[:TILE], g[TILE:]


def pebbles(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(4):
        x, y = rng.randrange(2, 13), rng.randrange(4, 13)
        rows(g, x, y, ['v6', '12'] if rng.random() < 0.5 else ['6', '2'])
    return g


def moss_patch(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(26):
        x = int(rng.gauss(8, 2.4))
        y = int(rng.gauss(9, 1.4))
        put(g, x, y, rng.choice('HhhU'))
    return g


def cobweb(mirror):
    g = canvas(TILE)
    strands = [(i, i // 2) for i in range(0, 11, 1)] + [(i // 2, i) for i in range(0, 9)] + [(i, i) for i in range(0, 8)]
    arcs = [(x, y) for r in (4, 7) for x in range(r + 1) for y in range(r + 1) if abs((x * x + y * y) ** 0.5 - r) < 0.5 and (x + y) % 2 == 0]
    for x, y in strands + arcs:
        put(g, TILE - 1 - x if mirror else x, y, 'v')
    return g


def chalk(index):
    g = canvas(TILE)
    art = CHALK_DOODLES[index]
    rows(g, (TILE - len(art[0])) // 2, (TILE - len(art)) // 2, art)
    return g


def puddle():
    g = canvas(TILE)
    for y in range(6, 11):
        for x in range(2, 14):
            if ((x - 7.5) / 6) ** 2 + ((y - 8) / 2.6) ** 2 <= 1:
                put(g, x, y, '4' if y >= 9 else '7')
    put(g, 5, 7, 'v')
    put(g, 6, 7, 'v')
    put(g, 10, 8, '1')
    return g


def crack(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    x, y = rng.randrange(4, 8), rng.randrange(4, 7)
    for step in range(8):
        put(g, x, y, '3')
        if step == 3:
            put(g, x + 1, y - 1, '2')
            put(g, x + 2, y - 1, '3')
        x += rng.choice((1, 1, 0, -1))
        y += rng.choice((1, 0))
    return g


def rubble(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(3):
        x, y = rng.randrange(1, 11), rng.randrange(8, 12)
        rows(g, x, y, ['.v6.', 'v661', '6112', '.22.'])
    return g


def crate():
    g = canvas(TILE)
    for y in range(2, 15):
        for x in range(2, 14):
            ch = 'B'
            if y < 6:
                ch = 'a' if y == 2 or x == 2 else 'B'
            elif y in (6, 14) or x in (2, 13):
                ch = 'b'
            elif (x + y) % 9 == 0:
                ch = 'd'
            put(g, x, y, ch)
    for x in range(2, 14):
        put(g, x, 5, 'd')
    for i in range(7):
        put(g, 3 + i * 10 // 6, 13 - i, 'b')
    return outline(g, INK)


def barrel():
    g = canvas(TILE)
    for y in range(2, 15):
        half = 5 if 3 < y < 13 else 4
        for x in range(8 - half, 8 + half):
            ch = 'B'
            if y < 5:
                ch = 'a' if y == 2 else 'b' if y == 4 else 'B'
            elif y in (6, 11):
                ch = '1'
            elif x == 8 - half:
                ch = 'a'
            elif x >= 8 + half - 2:
                ch = 'b'
            put(g, x, y, ch)
    put(g, 7, 3, 'd')
    put(g, 8, 3, 'd')
    return outline(g, INK)


def wall_crack(base):
    for x, y in ((9, 1), (9, 2), (10, 3), (10, 4), (9, 5), (9, 6), (10, 7), (11, 8), (11, 9), (10, 10)):
        put(base, x, y, '3')
        put(base, x + 1, y, '2')
    return base


def wall_moss(base, seed):
    rng = random.Random(seed)
    for x in range(TILE):
        drip = rng.choice((0, 1, 1, 2, 3, 5))
        for y in range(TILE - 3 - drip, TILE - 2):
            put(base, x, y, 'h' if (x + y) % 3 else 'H')
    return base


def wall_gap(base):
    for y in range(4, 8):
        for x in range(4, 12):
            put(base, x, y, '3' if y > 4 else '2')
    put(base, 6, 7, '1')
    put(base, 7, 7, '6')
    return base


def unlit_torch():
    g = canvas(TILE)
    rows(g, 0, TORCH_SCONCE_TOP, TORCH_SCONCE)
    rows(g, 6, TORCH_SCONCE_TOP - 1, ['.33.', '2112'])
    return g


def torn_banner():
    g = banner()
    rng = random.Random(71)
    for y in range(18, 30):
        for x in range(3, 13):
            if y > 18 + rng.randrange(0, 12) or (x in (5, 9) and y > 14):
                g[y][x] = None
    for y in range(10, 14):
        put(g, 9, y, '3')
    return outline(g, INK)


def torn_banner_halves():
    g = torn_banner()
    return g[:TILE], g[TILE:]


def chains():
    g = canvas(TILE)
    for x0 in (4, 11):
        for y in range(0, 13):
            put(g, x0, y, '1' if y % 3 else 'v')
            if y % 3 == 0:
                put(g, x0 - 1, y, '2')
                put(g, x0 + 1, y, '2')
    rows(g, 3, 12, ['1v1', '2.2'])
    rows(g, 10, 12, ['1v1', '2.2'])
    return g


def claw_marks():
    g = canvas(TILE)
    for i, x0 in enumerate((4, 7, 10)):
        for step in range(8):
            put(g, x0 + step // 3, 3 + step + i % 2, '3')
            put(g, x0 + step // 3 + 1, 3 + step + i % 2, 'v' if step % 2 else '2')
    return g


def bones(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(2):
        x, y = rng.randrange(1, 8), rng.randrange(5, 12)
        rows(g, x, y, ['W.....W', 'wWWWWWw', 'W.....W'] if rng.random() < 0.5 else ['W.W', '.w.', '.W.', '.w.', 'W.W'])
    return outline(g, '2')


def skull():
    g = canvas(TILE)
    rows(g, 4, 5, [
        '.WWWWW.',
        'WWwWWwW',
        'W3WW3W.',
        'WWW3WWW',
        '.wWwWw.',
        '..w.w..',
    ])
    return outline(g, '2')


def stain(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(40):
        x = int(rng.gauss(8, 2.6))
        y = int(rng.gauss(9, 1.3))
        put(g, x, y, rng.choice('rrP'))
    return g


def candles():
    g = canvas(TILE)
    for x, h in ((4, 5), (8, 7), (11, 4)):
        top = 13 - h
        for y in range(top, 13):
            put(g, x, y, 'C' if y > top else 'c')
            put(g, x + 1, y, 'c')
        put(g, x, top - 1, 'Y')
        put(g, x, top - 2, 'F')
    rows(g, 2, 13, ['C' * 12, 'c' * 12])
    return g


def carpet(edge):
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(TILE):
            ch = 'R' if (x + y) % 8 == 0 or (x - y) % 8 == 0 else 'r'
            if edge == 'top' and y < 3:
                ch = 'X' if y == 1 else 'x'
            if edge == 'bottom' and y > 12:
                ch = 'X' if y == 14 else 'x'
            put(g, x, y, ch)
    return g


def brazier_frames():
    frames = []
    for flame in TORCH_FLAMES:
        g = canvas(TILE)
        rows(g, 0, 1, flame)
        rows(g, 3, 7, ['..........', '2111111112', '.21vv1112.', '..211112..', '...2112...', '..222222..', '.21111112.'])
        frames.append(g)
    return frames
