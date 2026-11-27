from functools import partial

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
FRONT_FACE_FUTURO = FRONT_FACE[:2] + [
    '+99999999999',
    '!!!!!!!!!!!!',
] + FRONT_FACE[4:]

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
SIDE_FACE_FUTURO = SIDE_FACE[:2] + [
    '..+999',
    '..!!!!',
] + SIDE_FACE[4:]

HEM_TOP_Y = 56
RUNE_SPACING = 4
RUNE_ROWS = ((0, 1), (1, 3))

PASSADO_LOOK = {'front_face': FRONT_FACE, 'side_face': SIDE_FACE, 'hem': set('Yyz'), 'rune': 'P'}
FUTURO_LOOK = {'front_face': FRONT_FACE_FUTURO, 'side_face': SIDE_FACE_FUTURO, 'hem': set('+9'), 'rune': '8'}


def hem_runes(look, body, offsets):
    hx, hy = offsets['hem']
    for row, phase in RUNE_ROWS:
        y = HEM_TOP_Y + hy + row
        if not 0 <= y < len(body):
            continue
        for x, ch in enumerate(body[y]):
            if ch in look['hem'] and (x - hx) % RUNE_SPACING == phase:
                body[y][x] = look['rune']


def front_details(look, body, offsets, face_turns=0):
    fx, fy = offsets['face']
    if face_turns:
        stamp_turned(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, look['front_face'], face_turns)
        return
    hem_runes(look, body, offsets)
    stamp(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, look['front_face'])


def side_details(look, body, offsets, face_turns=0):
    fx, fy = offsets['face']
    hem_runes(look, body, offsets)
    stamp(body, SIDE_FACE_X + fx, SIDE_FACE_Y + fy, look['side_face'])


def back_details(look, body, offsets, face_turns=0):
    hem_runes(look, body, offsets)


def details_for(look):
    return {
        'down': partial(front_details, look),
        'up': partial(back_details, look),
        'side': partial(side_details, look),
    }


DETAILS = details_for(PASSADO_LOOK)
DETAILS_FUTURO = details_for(FUTURO_LOOK)
