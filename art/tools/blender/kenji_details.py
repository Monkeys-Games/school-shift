from pixel_kit import put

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


def stamp(g, x0, y0, template):
    for dy, text in enumerate(template):
        for dx, ch in enumerate(text):
            if ch != '.':
                put(g, x0 + dx, y0 + dy, ch)


def add_clip(g, x, y):
    put(g, x, y, 'W')
    put(g, x + 1, y, 'w')
    put(g, x, y + 1, 'w')
    put(g, x + 1, y + 1, 'v')


def turned_clockwise(template, turns):
    for _ in range(turns):
        template = [''.join(row[i] for row in reversed(template)) for i in range(len(template[0]))]
    return template


def stamp_turned(g, x0, y0, template, turns):
    center_x = x0 + len(template[0]) / 2
    center_y = y0 + len(template) / 2
    turned = turned_clockwise(template, turns)
    stamp(g, round(center_x - len(turned[0]) / 2), round(center_y - len(turned) / 2), turned)


def front_details(body, offsets, face_turns=0):
    fx, fy = offsets['face']
    if face_turns:
        stamp_turned(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, FRONT_FACE, face_turns)
        return
    cx, cy = offsets['chest']
    stamp(body, FRONT_FACE_X + fx, FRONT_FACE_Y + fy, FRONT_FACE)
    add_clip(body, FRONT_CLIP[0] + fx, FRONT_CLIP[1] + fy)
    for x, y in VEST_BUTTONS:
        put(body, x + cx, y + cy, 'Y')
        put(body, x + 1 + cx, y + cy, 'y')


def side_details(body, offsets, face_turns=0):
    fx, fy = offsets['face']
    stamp(body, SIDE_FACE_X + fx, SIDE_FACE_Y + fy, SIDE_FACE)
    add_clip(body, SIDE_CLIP[0] + fx, SIDE_CLIP[1] + fy)


DETAILS = {'down': front_details, 'side': side_details}
