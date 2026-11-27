from functools import partial

from details_kit import stamp, stamp_turned

FRONT_FACE_X = 25
FRONT_FACE_Y = 14
FRONT_FACE = [
    '.vv......vv.',
    '............',
    'kOO......OOk',
    '.OO......OO.',
    '......s.....',
    '...k....k...',
    '....kkkk....',
]

SIDE_FACE_X = 37
SIDE_FACE_Y = 14
SIDE_FACE = [
    '.vvv..',
    '......',
    '..O...',
    '..O...',
    '.....S',
    '......',
    '...k..',
]


FRONT_FACE_FUTURO = [
    '.vv......vv.',
    '000000000000',
    '0+88888888+0',
    '.0000000000.',
] + FRONT_FACE[4:]
SIDE_FACE_FUTURO = [
    '.vvv..',
    '.00000',
    '.0888+',
    '.00000',
] + SIDE_FACE[4:]

PASSADO_LOOK = {'front_face': FRONT_FACE, 'side_face': SIDE_FACE}
FUTURO_LOOK = {'front_face': FRONT_FACE_FUTURO, 'side_face': SIDE_FACE_FUTURO}


def front_details(look, body, offsets, face_turns=0):
    fx, fy = offsets['face']
    if face_turns:
        stamp_turned(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, look['front_face'], face_turns)
        return
    stamp(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, look['front_face'])


def side_details(look, body, offsets, face_turns=0):
    fx, fy = offsets['face']
    stamp(body, SIDE_FACE_X + fx, SIDE_FACE_Y + fy, look['side_face'])


def details_for(look):
    return {'down': partial(front_details, look), 'side': partial(side_details, look)}


DETAILS = details_for(PASSADO_LOOK)
DETAILS_FUTURO = details_for(FUTURO_LOOK)
