import os
from PIL import Image

SIZE = 64

COLORS = {
    'O': '#2B1D14',
    'W': '#EDE8E0', 'w': '#C4BDB2', 'v': '#8E8780',
    'T': '#F3CFAE', 'S': '#E8B48F', 's': '#C88A65', 'k': '#9A5F45',
    'm': '#6B3F2B', 'j': '#4A2C1E',
    'G': '#6E8B3D', 'g': '#3E5E2B', 'q': '#2A3F1F',
    'Y': '#F2C46D', 'y': '#C98B3A', 'z': '#8C5A2B',
    'C': '#E8DCC0', 'c': '#C9B994',
    'R': '#B84A3A', 'r': '#7A2E2E',
    'B': '#8C5A2B', 'b': '#5C3A21', 'a': '#A8743C', 'd': '#3E2716',
    'I': '#3B2A20', 'i': '#52392B', 'e': '#6E4F3C',
    'L': '#8E8E44', 'l': '#6B6B2E', 'u': '#4A4A22',
    'M': '#8F3C58', 'p': '#6D2840', 'P': '#4A1B2B',
    'X': '#E6BA45', 'x': '#C79A2A', 'Q': '#9C7418',
    'F': '#F5A83C', 'f': '#E07B2A', 'E': '#B8501E',
    'H': '#66896A', 'h': '#44684F', 'U': '#2F4A3A',
    'J': '#A6D86A', 'K': '#5BAA52', 'Z': '#2F6B3A',
    'N': '#BF9C6B', 'n': '#9C7B52',
    '1': '#504E5C', '2': '#34323D', '3': '#1B1A21',
    '6': '#5E5A57',
}

CIDA_HEAD = [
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

HEAD_X = 22
HEAD_Y = 1
FIRST_TEMPLATE_ROW = 6


def grid():
    return [[None] * SIZE for _ in range(SIZE)]


def put(g, x, y, ch):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        g[y][x] = ch


def rows(g, x0, y0, lines):
    for dy, line in enumerate(lines):
        for dx, ch in enumerate(line):
            if ch != '.':
                put(g, x0 + dx, y0 + dy, ch)


def box(g, x0, y0, x1, y1, ch):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(g, x, y, ch)


def shade_box(g, x0, y0, x1, y1, hi, mid, dark, edge=1):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ch = mid
            if x < x0 + edge:
                ch = hi
            elif x > x1 - edge:
                ch = dark
            put(g, x, y, ch)


def spans_fill(g, spans, hi, mid, dark, edge=2):
    for y, (left, right) in spans.items():
        for x in range(left, right + 1):
            ch = mid
            if x < left + edge:
                ch = hi
            elif x > right - edge:
                ch = dark
            put(g, x, y, ch)


def line(g, x0, y0, x1, y1, ch, width=1):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(steps + 1):
        x = round(x0 + (x1 - x0) * i / steps)
        y = round(y0 + (y1 - y0) * i / steps)
        for w in range(width):
            put(g, x + w, y, ch)


def tube(g, start, end, tones):
    x0, y0 = start
    x1, y1 = end
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(steps + 1):
        x = round(x0 + (x1 - x0) * i / steps)
        y = round(y0 + (y1 - y0) * i / steps)
        for offset, ch in enumerate(tones):
            put(g, x + offset, y, ch)


def outline(g, ink='O'):
    add = []
    for y in range(SIZE):
        for x in range(SIZE):
            if g[y][x] is not None:
                continue
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < SIZE and 0 <= ny < SIZE and g[ny][nx] not in (None, ink):
                    add.append((x, y))
                    break
    for x, y in add:
        g[y][x] = ink


def paint_head(g, spec):
    skin_hi, skin_mid, skin_shadow, skin_crease = spec['skin']
    hair_map = spec['hair']
    brow = spec['brow']
    cut = spec.get('cut', {})
    youthful = spec.get('youthful', True)
    for dy, line_text in enumerate(spec['top'][1:], start=1):
        for dx, ch in enumerate(line_text):
            if ch != '.':
                put(g, HEAD_X + dx, HEAD_Y + dy, ch)
    for idx in range(FIRST_TEMPLATE_ROW, len(CIDA_HEAD)):
        text = CIDA_HEAD[idx]
        cells = [(dx, ch) for dx, ch in enumerate(text) if ch != '.']
        inner = [(dx, ch) for dx, ch in cells if ch != 'O' or (idx == 12 and dx in (6, 10))]
        left_cut, right_cut = cut.get(idx, (0, 0))
        hair_cells = [dx for dx, ch in inner if ch in 'WwvY']
        left_hair = [dx for dx in hair_cells if dx < 8]
        right_hair = [dx for dx in hair_cells if dx >= 8]
        dropped = set(sorted(left_hair)[:left_cut] + sorted(right_hair, reverse=True)[:right_cut])
        for dx, ch in inner:
            if dx in dropped:
                continue
            out = ch
            if ch in 'WwvY':
                out = hair_map[ch]
            elif ch == 'S':
                out = skin_mid
                if skin_hi and 8 <= idx <= 11 and dx <= 8:
                    out = skin_hi
            elif ch == 's':
                out = skin_shadow
                if youthful and idx in (13, 14) and dx not in (9,):
                    out = skin_mid
                if youthful and idx == 14:
                    out = skin_mid
            elif ch == 'k':
                out = brow if idx == 11 else skin_crease
            elif ch == 'O':
                out = spec.get('eye', 'O')
            put(g, HEAD_X + dx, HEAD_Y + idx, out)
        if idx == 13 and youthful:
            put(g, HEAD_X + 7, HEAD_Y + idx, skin_mid)
            put(g, HEAD_X + 11, HEAD_Y + idx, skin_mid)
            put(g, HEAD_X + 6, HEAD_Y + idx, spec.get('eye', 'O'))
            put(g, HEAD_X + 10, HEAD_Y + idx, spec.get('eye', 'O'))
        if idx == 15:
            mouth = spec.get('mouth', skin_crease)
            put(g, HEAD_X + 8, HEAD_Y + idx, mouth)
            put(g, HEAD_X + 9, HEAD_Y + idx, mouth)


def dome(widths, hi, mid, dark, shift=0, width=18):
    result = []
    for w in widths:
        left = (width - w) // 2 + shift
        cells = []
        for i in range(w):
            ch = mid
            if i < (2 if w > 5 else 1):
                ch = hi
            elif i >= w - (2 if w > 7 else 1):
                ch = dark
            cells.append(ch)
        result.append('.' * left + ''.join(cells) + '.' * (width - left - w))
    return result


def blob(g, cx, cy, rx, ry, hi, mid, dark):
    for y in range(cy - ry, cy + ry + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 > 1:
                continue
            score = (x - cx) / (rx + 0.5) + (y - cy) / (ry + 0.5)
            ch = mid
            if score < -0.7:
                ch = hi
            elif score > 0.7:
                ch = dark
            put(g, x, y, ch)


def to_image(g):
    img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    for y in range(SIZE):
        for x in range(SIZE):
            ch = g[y][x]
            if ch:
                h = COLORS[ch].lstrip('#')
                img.putpixel((x, y), (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255))
    return img


def save(g, out_dir, name):
    os.makedirs(out_dir, exist_ok=True)
    to_image(g).save(f'{out_dir}/{name}.png')


def save_layers(out_dir, layers):
    for name, g in layers.items():
        save(g, out_dir, name)
    print('ok')
