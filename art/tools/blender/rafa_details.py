from functools import partial

from details_kit import stamp, stamp_turned

FRONT_FACE_X = 25
FRONT_FACE_Y = 13
FRONT_FACE = [
    '.II....II.',
    '..........',
    '.OO....OO.',
    '.OO....OO.',
    '..........',
    '..OWWWWO..',
    '...OOOO...',
]

SIDE_FACE_X = 36
SIDE_FACE_Y = 13
SIDE_FACE = [
    '.III.',
    '.....',
    '..O..',
    '..O..',
    '.....',
    '...WO',
]

FRONT_FACE_FUTURO = [
    '..........',
    '0000000000',
    '0+=0000=+0',
    '.00....00.',
] + FRONT_FACE[4:]
SIDE_FACE_FUTURO = [
    '.....',
    '..000',
    '..0=+',
    '...00',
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
