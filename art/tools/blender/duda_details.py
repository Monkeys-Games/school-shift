from functools import partial

from details_kit import stamp, stamp_turned

FRONT_FACE_X = 25
FRONT_FACE_Y = 11
FRONT_FACE = [
    '.II....II.',
    '..........',
    '.OO....OO.',
    '.OO....OO.',
]

SIDE_FACE_X = 36
SIDE_FACE_Y = 11
SIDE_FACE = [
    '.III.',
    '.....',
    '..O..',
    '..O..',
]

FRONT_FACE_FUTURO = FRONT_FACE[:2] + [
    '+%%%%%%%%%',
    'ZZZZZZZZZZ',
]
SIDE_FACE_FUTURO = SIDE_FACE[:2] + [
    '..+%%',
    '..ZZZ',
]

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
