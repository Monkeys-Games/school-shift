from details_kit import stamp, stamp_turned

FRONT_FACE_X = 25
FRONT_FACE_Y = 14
FRONT_FACE = [
    '.II......II.',
    '............',
    '.OO......OO.',
    '.OO......OO.',
    '......s.....',
    '............',
    '....kkkk....',
]

SIDE_FACE_X = 37
SIDE_FACE_Y = 14
SIDE_FACE = [
    '.III..',
    '......',
    '..O...',
    '..O...',
    '.....S',
    '......',
    '...k..',
]

HEM_TOP_Y = 56
HEM_GOLD = set('Yyz')
RUNE_INK = 'P'
RUNE_SPACING = 4
RUNE_ROWS = ((0, 1), (1, 3))


def hem_runes(body, offsets):
    hx, hy = offsets['hem']
    for row, phase in RUNE_ROWS:
        y = HEM_TOP_Y + hy + row
        if not 0 <= y < len(body):
            continue
        for x, ch in enumerate(body[y]):
            if ch in HEM_GOLD and (x - hx) % RUNE_SPACING == phase:
                body[y][x] = RUNE_INK


def front_details(body, offsets, face_turns=0):
    fx, fy = offsets['face']
    if face_turns:
        stamp_turned(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, FRONT_FACE, face_turns)
        return
    hem_runes(body, offsets)
    stamp(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, FRONT_FACE)


def side_details(body, offsets, face_turns=0):
    fx, fy = offsets['face']
    hem_runes(body, offsets)
    stamp(body, SIDE_FACE_X + fx, SIDE_FACE_Y + fy, SIDE_FACE)


def back_details(body, offsets, face_turns=0):
    hem_runes(body, offsets)


DETAILS = {'down': front_details, 'up': back_details, 'side': side_details}
