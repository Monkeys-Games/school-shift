import math

from grid_kit import canvas, outline, put, rows

TILE = 16
INK = '0'
EMBLEM = 48
MACHINE_FRAMES = 4
EMBLEM_FRAMES = 6
VENT_FRAMES = 4


def neon_strip(vertical):
    g = canvas(TILE)
    for i in range(TILE):
        for d, ch in ((6, '7'), (7, '8'), (8, '+'), (9, '7')):
            put(g, d if vertical else i, i if vertical else d, ch)
    return g


def neon_corner(turn):
    g = canvas(TILE)
    for i in range(7, TILE):
        for d, ch in ((6, '7'), (7, '8'), (8, '+'), (9, '7')):
            put(g, i, d, ch)
            put(g, d, i, ch)
    for d, ch in ((6, '7'), (7, '8'), (8, '+'), (9, '7')):
        put(g, d, d, ch)
    for _ in range(turn):
        g = [list(row) for row in zip(*g[::-1])]
    return g


def neon_arrow():
    g = canvas(TILE)
    rows(g, 3, 4, [
        '..8.....8...',
        '...8.....8..',
        '....8.....8.',
        '...8.....8..',
        '..8.....8...',
    ])
    rows(g, 3, 9, ['..7.....7...'])
    return g


def vent_frames():
    frames = []
    for k in range(VENT_FRAMES):
        g = canvas(TILE)
        for y in range(9, 14):
            for x in range(3, 13):
                put(g, x, y, '0' if x % 2 else '2')
        for x in range(3, 13):
            put(g, x, 9, '1')
        for i in range(3):
            y = 8 - (k + i * 2) % 7
            x = 5 + i * 3 + (k % 2)
            put(g, x, y, 'w' if y > 3 else 'v')
            put(g, x + 1, y - 1, 'v')
        frames.append(g)
    return frames


def emblem_frames():
    frames = []
    c = EMBLEM / 2
    for k in range(EMBLEM_FRAMES):
        g = canvas(EMBLEM)
        spin = k * math.pi / 12
        for y in range(EMBLEM):
            for x in range(EMBLEM):
                dx, dy = x + 0.5 - c, (y + 0.5 - c) * 2
                d = math.hypot(dx, dy)
                a = math.atan2(dy, dx) + spin
                if 21 < d <= 23:
                    put(g, x, y, '8')
                elif 19 < d <= 20 and int((a + math.pi) * 6) % 2 == 0:
                    put(g, x, y, '7')
                elif 9 < d <= 11:
                    put(g, x, y, '9' if k % 2 else '!')
        for i in range(4):
            a = spin + i * math.pi / 2
            x, y = c + math.cos(a) * 15, c + math.sin(a) * 7.5
            put(g, int(x), int(y), '+')
            put(g, int(x) + 1, int(y), '8')
        for dy, line in enumerate(['..9..', '.9+9.', '9+++9', '.9+9.', '..9..']):
            for dx, ch in enumerate(line):
                if ch != '.':
                    put(g, int(c) - 2 + dx, int(c) - 2 + dy, ch)
        frames.append(g)
    return frames


def machine_base(g, body, trim):
    for y in range(2, 31):
        for x in range(2, 14):
            ch = body
            if x in (2, 13) or y in (2, 30):
                ch = trim
            put(g, x, y, ch)
    for x in range(2, 14):
        put(g, x, 28, '3')
        put(g, x, 29, '3')


def generator_frames():
    frames = []
    for k in range(MACHINE_FRAMES):
        g = canvas(TILE, TILE * 2)
        machine_base(g, '2', '1')
        for y in range(6, 18, 3):
            for x in range(4, 12):
                put(g, x, y, '0')
        for i, x in enumerate((4, 7, 10)):
            put(g, x, 21, '%' if (k + i) % 3 else '=')
        for x in range(4, 12):
            put(g, x, 24, 'Y' if x % 2 == k % 2 else '0')
        frames.append(outline(g, INK))
    return frames


def vending_frames():
    frames = []
    for k in range(MACHINE_FRAMES):
        g = canvas(TILE, TILE * 2)
        machine_base(g, '5', '9')
        for y in range(4, 18):
            for x in range(4, 12):
                put(g, x, y, '0' if (y + x) % 4 else '!')
        for y in range(5, 17, 4):
            for x in range(5, 11, 2):
                put(g, x, y, '=' if (x + y) % 3 else '%')
        lit = '9' if k != 2 else '5'
        for x in range(3, 13):
            put(g, x, 3, lit)
        rows(g, 9, 20, ['88', '00'])
        frames.append(outline(g, INK))
    return frames


def server_frames():
    frames = []
    for k in range(MACHINE_FRAMES):
        g = canvas(TILE, TILE * 2)
        machine_base(g, '0', '1')
        for y in range(4, 27, 3):
            for x in range(4, 12):
                put(g, x, y, '4')
            put(g, 5, y + 1, '8' if (y // 3 + k) % 3 else '%')
            put(g, 7, y + 1, '9' if (y // 3 + k) % 4 == 0 else '7')
        frames.append(outline(g, INK))
    return frames
