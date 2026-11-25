from functools import partial

from pixel_kit import put

from details_kit import stamp, stamp_turned

FRONT_FACE_X = 24
FRONT_FACE_Y = 8
FRONT_FACE = [
    '...eiiiiiiI...',
    '.eeiiiiiiiiII.',
    'eeiSiiiSiiSiII',
    'eSSSSSSSSSSSsI',
    'iTTSSSSSSSSSss',
    'iTIISSSSSSIISs',
    'iTOOSSSSSSOOSs',
    'STOOSSSSSSOOss',
    'STTSSSSSSSSSss',
    'STSSSSSsSSSSss',
    '.SSSSSkkSSSSs.',
    '.sSSSSSSSSSss.',
    '...ssssssss...',
]
FRONT_CLIP = (37, 7)

SIDE_FACE_X = 32
SIDE_FACE_Y = 9
SIDE_FACE = [
    '.eiiiiiI..',
    'eeiiiiiiI.',
    'eiiSiSSii.',
    'iiSSTTTSS.',
    'iiSSSIIIS.',
    'isSSSSOSS.',
    'isSSSSOSSS',
    'isSSSSSSSs',
    'ssSSSSSSS.',
    '.sSSSSSkS.',
    '.ssSSSSSs.',
    '..sssss...',
]
SIDE_CLIP = (36, 6)

VEST_BUTTONS = [(30, y) for y in (27, 30, 33, 36)]


FRONT_FACE_FUTURO = FRONT_FACE[:6] + [
    'i+88888888888s',
    'S77777777777ss',
] + FRONT_FACE[8:]
SIDE_FACE_FUTURO = SIDE_FACE[:5] + [
    'isSS88888.',
    'isSS7777SS',
] + SIDE_FACE[7:]

PASSADO_LOOK = {
    'front_face': FRONT_FACE, 'side_face': SIDE_FACE, 'clip': ('W', 'w', 'w', 'v'), 'button': ('Y', 'y'),
}
FUTURO_LOOK = {
    'front_face': FRONT_FACE_FUTURO, 'side_face': SIDE_FACE_FUTURO, 'clip': ('+', '8', '8', '7'), 'button': ('+', '8'),
}


def add_clip(g, x, y, colors):
    top_left, top_right, bottom_left, bottom_right = colors
    put(g, x, y, top_left)
    put(g, x + 1, y, top_right)
    put(g, x, y + 1, bottom_left)
    put(g, x + 1, y + 1, bottom_right)


def front_details(look, body, offsets, face_turns=0):
    fx, fy = offsets['face']
    if face_turns:
        stamp_turned(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, look['front_face'], face_turns)
        return
    cx, cy = offsets['chest']
    stamp(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, look['front_face'])
    add_clip(body, FRONT_CLIP[0] + fx, FRONT_CLIP[1] + fy, look['clip'])
    light, dark = look['button']
    for x, y in VEST_BUTTONS:
        put(body, x + cx, y + cy, light)
        put(body, x + 1 + cx, y + cy, dark)


def side_details(look, body, offsets, face_turns=0):
    fx, fy = offsets['face']
    stamp(body, SIDE_FACE_X + fx, SIDE_FACE_Y + fy, look['side_face'])
    add_clip(body, SIDE_CLIP[0] + fx, SIDE_CLIP[1] + fy, look['clip'])


def details_for(look):
    return {'down': partial(front_details, look), 'side': partial(side_details, look)}


DETAILS = details_for(PASSADO_LOOK)
DETAILS_FUTURO = details_for(FUTURO_LOOK)
