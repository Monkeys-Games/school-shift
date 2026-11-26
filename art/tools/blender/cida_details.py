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


def front_details(body, offsets, face_turns=0):
    fx, fy = offsets['face']
    if face_turns:
        stamp_turned(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, FRONT_FACE, face_turns)
        return
    stamp(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, FRONT_FACE)


def side_details(body, offsets, face_turns=0):
    fx, fy = offsets['face']
    stamp(body, SIDE_FACE_X + fx, SIDE_FACE_Y + fy, SIDE_FACE)


DETAILS = {'down': front_details, 'side': side_details}
