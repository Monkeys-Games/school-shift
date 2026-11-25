import math, sys
from PIL import Image

OUT = sys.argv[1]
P = {
    'O': '#2B1D14',
    'W': '#EDE8E0', 'w': '#C4BDB2', 'v': '#8E8780',
    'S': '#E8B48F', 's': '#C88A65', 'k': '#9A5F45',
    'G': '#6E8B3D', 'g': '#3E5E2B', 'q': '#2A3F1F',
    'Y': '#F2C46D', 'y': '#C98B3A', 'z': '#8C5A2B',
    'C': '#E8DCC0', 'c': '#C9B994',
    'R': '#B84A3A', 'r': '#7A2E2E',
    'B': '#8C5A2B', 'b': '#5C3A21',
}

def grid():
    return [[None] * 64 for _ in range(64)]

def put(g, x, y, ch):
    if 0 <= x < 64 and 0 <= y < 64:
        g[y][x] = ch

def rows(g, x0, y0, lines):
    for dy, line in enumerate(lines):
        for dx, ch in enumerate(line):
            if ch != '.':
                put(g, x0 + dx, y0 + dy, ch)

def outline(g):
    add = []
    for y in range(64):
        for x in range(64):
            if g[y][x] is None:
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < 64 and 0 <= ny < 64 and g[ny][nx] not in (None, 'O'):
                        add.append((x, y))
                        break
    for x, y in add:
        g[y][x] = 'O'

def save(g, name):
    img = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    for y in range(64):
        for x in range(64):
            ch = g[y][x]
            if ch:
                h = P[ch].lstrip('#')
                img.putpixel((x, y), (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255))
    img.save(f'{OUT}/{name}.png')

body = grid()

def cloak_span(y):
    if y < 21:
        return None
    table = {21: (22, 39), 22: (20, 41), 23: (19, 42), 24: (18, 43)}
    if y in table:
        return table[y]
    d = round((y - 25) * 5 / 32)
    return 18 - d, 43 + d

def opening(y):
    if y <= 44:
        d = round((y - 24) * 5 / 20)
        return 29 - d, 32 + d
    return 24, 37

for y in range(21, 58):
    L, R = cloak_span(y)
    for x in range(L, R + 1):
        ch = 'g'
        if x <= L + 2:
            ch = 'G'
        elif x >= R - 2:
            ch = 'q'
        put(body, x, y, ch)
    if y >= 30:
        for fx in (L + 5, R - 6):
            put(body, fx, y, 'q' if (y // 2) % 3 else 'g')
    if y >= 40:
        put(body, L + 3, y, 'g')

L, R = cloak_span(56)
for y in (56, 57):
    L, R = cloak_span(y)
    for x in range(L, R + 1):
        put(body, x, y, 'Y' if y == 56 else 'y')
for y in (53, 54):
    L, R = cloak_span(y)
    for x in range(L + 1, R, 3):
        put(body, x, y, 'y')

for y in range(24, 58):
    IL, IR = opening(y)
    for x in range(IL + 1, IR):
        ch = 'C'
        if x >= IR - 2:
            ch = 'c'
        put(body, x, y, ch)
    for fx in (IL + 3, IR - 3):
        if y >= 40:
            put(body, fx, y, 'c')
    put(body, IL, y, 'Y')
    put(body, IL - 1, y, 'y')
    put(body, IR, y, 'y')
    put(body, IR + 1, y, 'z')
for y in (56, 57):
    IL, IR = opening(y)
    for x in range(IL + 1, IR):
        put(body, x, y, 'c' if y == 57 else 'y')

tabard = {}
for y in range(29, 52):
    tabard[y] = (28, 33)
tabard[52] = (29, 32)
tabard[53] = (30, 31)
for y, (a, b) in tabard.items():
    for x in range(a, b + 1):
        ch = 'R'
        if x == b - 1:
            ch = 'r'
        if x in (a, b) or y == 29:
            ch = 'y'
        put(body, x, y, ch)
for y in range(38, 50):
    put(body, 30, y, 'Y'); put(body, 31, y, 'y')
for x in range(28, 34):
    put(body, x, 41, 'Y'); put(body, x, 42, 'y')
put(body, 30, 50, 'Y'); put(body, 31, 50, 'y')

for y in (33, 34, 35):
    IL, IR = opening(y)
    for x in range(IL - 1, IR + 2):
        put(body, x, y, 'b' if y == 35 else 'B')
rows(body, 29, 31, [
    '.YY.',
    'YRRy',
    'YRry',
    'yrry',
    'yyyz',
    '.zz.',
])
for y in range(37, 41):
    put(body, 27, y, 'y'); put(body, 34, y, 'y')

mantle = {21: (22, 39), 22: (20, 41), 23: (19, 42), 24: (19, 42), 25: (21, 40)}
for y, (a, b) in mantle.items():
    for x in range(a, b + 1):
        ch = 'W'
        if x >= b - 2 or y == 25:
            ch = 'w'
        if y == 25 and (x % 2):
            continue
        put(body, x, y, ch)
rows(body, 28, 21, [
    '.YYYY.',
    'yYRRYy',
    'yYrrYy',
    '.yyzz.',
])
put(body, 22, 23, 'Y'); put(body, 39, 23, 'y')

rows(body, 15, 25, [
    '...GGGG.',
    '..GGGGgq',
    '.GGGGggq',
    '.GGGgggq',
    '.GGGgggq',
    '.GGGgggq',
    'GGGgggq.',
    'yYYYyyy.',
    'yyyyzz..',
])

for x in range(28, 34):
    put(body, x, 20, 's' if x in (28, 33) else 'S')

head = [
    '......OOOOOO......',
    '.....OWWWWwwO.....',
    '....OWWWwWWwvO....',
    '....OWwWWWwwvO....',
    '.....OwwwwvvO.....',
    '...OOOYyyYYOOOO...',
    '..OWWWWWWWWwwwvO..',
    '.OWWWwWWWWWwwwvvO.',
    '.OWWwwvSSSSvwwvvO.',
    '.OWwwvSSSSSSvwvvO.',
    '.OWwvSSSSSSSSvwvO.',
    '.OWwvSkkSSkkSvwvO.',
    '.OWwvSOkSSOkSvwvO.',
    '.OWwvSSSSsSSSvwvO.',
    '.OWwvSsSSsSSsvwvO.',
    '.OWYvSSSkkSSSvYvO.',
    '.OwvvsSSSSSSsvvvO.',
    '..OvvssSSSSssvvO..',
    '...OOOOssssOOOO...',
]
rows(body, 22, 1, head)

rows(body, 22, 58, [
    '.BBBBB.....BBBBB.',
    'BBBBBbb...BBBBBbb',
    'bbbbbbb...bbbbbbb',
])
outline(body)
save(body, 'corpo')

weapon = grid()
rows(weapon, 12, 9, [
    '.....YY.....',
    '.....YY.....',
    '...yYYYYy...',
    '..Y..YY..Y..',
    '.Y..YRRY..Y.',
    'YYYYYRRYYYYY',
    'yyyyYrrYyyyy',
    '.Y..YrrY..Y.',
    '..Y..yy..Y..',
    '...yYyyYy...',
    '.....Yy.....',
    '.....Yy.....',
    '....yYYy....',
])
for y in range(22, 53):
    put(weapon, 17, y, 'B'); put(weapon, 18, y, 'b')
for y in (27, 44):
    put(weapon, 17, y, 'Y'); put(weapon, 18, y, 'y')
rows(weapon, 16, 53, ['yYYy', '.yz.'])
outline(weapon)
save(weapon, 'arma')

hand = grid()
rows(hand, 15, 33, [
    '.BBBB.',
    'BBBBBb',
    'BBBBbb',
    '.BBbbb',
    '..bbb.',
])
outline(hand)
save(hand, 'mao')

shield = grid()
def shield_span(y):
    if y == 28:
        return 42, 53
    if y == 29:
        return 41, 54
    if y <= 44:
        return 40, 55
    d = round((y - 44) * 7 / 12)
    return 40 + d, 55 - d

for y in range(28, 57):
    L, R = shield_span(y)
    for x in range(L, R + 1):
        ch = 'C'
        if x >= R - 3 or y >= 50:
            ch = 'c'
        put(shield, x, y, ch)
for y in range(28, 57):
    L, R = shield_span(y)
    put(shield, L, y, 'Y'); put(shield, R, y, 'y')
    if y > 29:
        put(shield, L + 1, y, 'y'); put(shield, R - 1, y, 'z')
for x in range(42, 54):
    put(shield, x, 28, 'Y')
for x in range(43, 53):
    put(shield, x, 29, 'y')
cx, cy = 47.5, 37.5
for y in range(31, 53):
    put(shield, 47, y, 'Y'); put(shield, 48, y, 'y')
for x in range(43, 53):
    put(shield, x, 37, 'Y'); put(shield, x, 38, 'y')
for y in range(30, 46):
    for x in range(40, 56):
        dist = math.hypot(x - cx, y - cy)
        if 3.6 <= dist <= 4.6:
            put(shield, x, y, 'y' if x > cx else 'Y')
put(shield, 47, 37, 'R'); put(shield, 48, 37, 'r'); put(shield, 47, 38, 'r'); put(shield, 48, 38, 'r')
for x, y in ((42, 31), (53, 31), (42, 45), (53, 45)):
    put(shield, x, y, 'y')
outline(shield)
save(shield, 'secundario')
print('ok')
