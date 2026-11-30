import math
import random

from grid_kit import canvas, outline, put, rows

TILE = 16
INK = '0'
NEON_FRAMES = 6

















def cargo_box():
    g = canvas(TILE)
    for y in range(2, 15):
        for x in range(2, 14):
            ch = '5'
            if y < 6:
                ch = '!' if y == 2 or x == 2 else '5'
            elif y in (6, 14) or x in (2, 13):
                ch = '4'
            put(g, x, y, ch)
    for x in range(4, 12):
        put(g, x, 9, '9' if x % 3 else '+')
    for x in range(2, 14):
        put(g, x, 5, '4')
    return outline(g, INK)



def door(open_state):
    g = canvas(TILE, TILE * 2)
    for y in range(TILE * 2):
        for x in range(TILE):
            put(g, x, y, '1' if x < 2 or x > 13 or y < 2 else '3')
    for y in range(TILE * 2):
        put(g, 1, y, '8')
        put(g, 14, y, '8')
    if open_state:
        for y in range(3, TILE * 2):
            for x in range(3, 13):
                put(g, x, y, '0' if y % 6 else '4')
        for y in range(3, TILE * 2, 3):
            put(g, 8, y, '%')
        return g
    for y in range(3, TILE * 2):
        for x in range(3, 13):
            put(g, x, y, '2' if x != 8 else '0')
    for y in (10, 21):
        for x in range(3, 13):
            put(g, x, y, '1')
    put(g, 6, 16, '=')
    put(g, 10, 16, '=')
    return g




def alarm_beacon_frames():
    frames = []
    for k in range(NEON_FRAMES):
        g = canvas(TILE)
        rows(g, 4, 11, ['11111111', '.222222.', '..2222..'])
        for y in range(5, 11):
            for x in range(5, 11):
                put(g, x, y, '=')
        sweep = k * math.pi / 3
        for r in range(2, 7):
            put(g, int(8 + math.cos(sweep) * r), int(8 + math.sin(sweep) * r * 0.5), '+')
        rows(g, 6, 6, ['RR', 'RR'] if k % 2 else ['==', '=='])
        frames.append(g)
    return frames


def broken_lamp():
    g = canvas(TILE)
    rows(g, 5, 13, ['111111', '.2222.'])
    for y in range(6, 13):
        put(g, 7, y, '4')
        put(g, 8, y, '5')
    rows(g, 6, 1, ['1111'])
    rows(g, 9, 4, ['8', '.', '7'])
    return g


def holo_screen(glitched=False):
    g = canvas(TILE, TILE * 2)
    for x in range(1, 15):
        put(g, x, 1, '1')
    for y in range(2, 28):
        for x in range(2, 14):
            ch = '4' if (y // 2) % 2 else '7'
            if x in (2, 13) or y in (2, 27):
                ch = '8'
            put(g, x, y, ch)
    rows(g, 4, 9, [
        '.8888888.'[:8],
        '8+....+8',
        '8.+..+.8',
        '8..++..8',
        '8.+..+.8',
        '8+....+8',
        '.888888.',
    ])
    for x in range(4, 12, 2):
        put(g, x, 20, '%')
    if glitched:
        rng = random.Random(77)
        for y in range(4, 26):
            if rng.random() < 0.35:
                shift = rng.choice((-2, -1, 1, 2))
                line = [g[y][x] for x in range(TILE)]
                for x in range(2, 14):
                    put(g, x, y, line[max(2, min(13, x - shift))] if rng.random() < 0.8 else '9')
        for y in range(20, 28):
            for x in range(2, 14):
                if rng.random() < 0.4:
                    g[y][x] = None
    return outline(g, INK)


def holo_halves(glitched=False):
    g = holo_screen(glitched)
    return g[:TILE], g[TILE:]


def screws(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(4):
        x, y = rng.randrange(2, 13), rng.randrange(4, 13)
        rows(g, x, y, ['16', '3.'] if rng.random() < 0.5 else ['6'])
    return g


def circuit_trace(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    x, y = 2, rng.randrange(5, 11)
    for _ in range(14):
        put(g, x, y, '7')
        if rng.random() < 0.3:
            y += rng.choice((-1, 1))
        else:
            x += 1
    put(g, x, y, '8')
    return g


def cable_corner(mirror):
    g = canvas(TILE)
    for i, col in enumerate(('5', '!', '7')):
        for t in range(12):
            x = t
            y = int(2 + i * 2 + math.sin(t / 3 + i) * 1.5)
            put(g, TILE - 1 - x if mirror else x, y, col)
    return g


NEON_DOODLES = [
    ['....999....', '...9...9...', '..9.9.9.9..', '..9.....9..', '..9.999.9..', '...9...9...', '....999....'],
    ['8.8.8.8....', '8.8.8.8....', '888888888..', '8.8.8.8....', '8.8.8.8....'],
    ['.....%.....', '....%%%....', '...%.%.%...', '.....%.....', '.....%.....', '.....%.....'],
]


def neon_doodle(index):
    g = canvas(TILE)
    art = NEON_DOODLES[index]
    rows(g, (TILE - len(art[0])) // 2, (TILE - len(art)) // 2, art)
    return g


def coolant_puddle():
    g = canvas(TILE)
    for y in range(6, 11):
        for x in range(2, 14):
            if ((x - 7.5) / 6) ** 2 + ((y - 8) / 2.6) ** 2 <= 1:
                put(g, x, y, '7' if y >= 9 else '8')
    put(g, 5, 7, '+')
    return g


def panel_crack(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    x, y = rng.randrange(4, 8), rng.randrange(4, 7)
    for step in range(8):
        put(g, x, y, '0')
        if step == 3:
            put(g, x + 1, y - 1, '8')
        x += rng.choice((1, 1, 0, -1))
        y += rng.choice((1, 0))
    return g


def drone_parts(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(3):
        x, y = rng.randrange(1, 11), rng.randrange(8, 12)
        rows(g, x, y, ['.16.', '1268', '2331', '.33.'])
    return g


def cable_bundle():
    g = canvas(TILE)
    for x0, col in ((4, '5'), (7, '!'), (11, '9')):
        for y in range(0, 13):
            put(g, x0 + (1 if 5 < y < 9 else 0), y, col)
    rows(g, 3, 12, ['11', '22'])
    rows(g, 10, 12, ['11', '22'])
    return g


def laser_scorch():
    g = canvas(TILE)
    for i, x0 in enumerate((4, 8, 11)):
        for step in range(8):
            put(g, x0 + step // 4, 3 + step + i % 2, '0')
            put(g, x0 + step // 4 + 1, 3 + step + i % 2, '=' if step % 3 == 0 else '3')
    return g


def robot_parts(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(2):
        x, y = rng.randrange(1, 8), rng.randrange(5, 12)
        rows(g, x, y, ['1.....1', '6111116', '1.....1'] if rng.random() < 0.5 else ['1.1', '.6.', '.1.', '.6.', '1.1'])
    return outline(g, '0')


def robot_head():
    g = canvas(TILE)
    rows(g, 4, 5, [
        '.11111.',
        '1222221',
        '1=2=2=1'[:7],
        '1222221',
        '.11111.',
        '..1.1..',
    ])
    put(g, 6, 7, '=')
    put(g, 9, 7, '=')
    return outline(g, '0')


def oil_stain(seed):
    rng = random.Random(seed)
    g = canvas(TILE)
    for _ in range(40):
        x = int(rng.gauss(8, 2.6))
        y = int(rng.gauss(9, 1.3))
        put(g, x, y, rng.choice('004'))
    put(g, 7, 8, '5')
    return g


def floor_beacons():
    g = canvas(TILE)
    for x, h in ((4, 3), (8, 4), (11, 3)):
        top = 13 - h
        for y in range(top, 13):
            put(g, x, y, '1')
            put(g, x + 1, y, '2')
        put(g, x, top - 1, '8')
        put(g, x + 1, top - 1, '+')
    rows(g, 2, 13, ['3' * 12, '0' * 12])
    return g


def floor_runway(edge):
    g = canvas(TILE)
    for y in range(TILE):
        for x in range(TILE):
            ch = '4' if (x + y) % 8 else '5'
            if edge == 'top' and y < 2:
                ch = '9' if y == 1 else '!'
            if edge == 'bottom' and y > 13:
                ch = '9' if y == 14 else '!'
            put(g, x, y, ch)
    return g
