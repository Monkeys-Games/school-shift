import math

from model_kit import block, capsule_between, create_materials, ellipsoid, only_in, reset_scene, tapered

MATERIALS = {
    'passado': {
        'skin': 'JKZ', 'skin_dark': 'KZq', 'eye': 'YyE', 'pupil': '333', 'tooth': 'WCc',
        'leather': 'aBb', 'hood': 'NnB', 'belt': 'bdd', 'iron': 'v61', 'wood': 'aBb', 'string': 'CCC', 'bolt': 'Ccc',
    },
    'futuro': {
        'skin': 'w61', 'skin_dark': '123', 'eye': '=RR', 'pupil': '303', 'tooth': '874',
        'leather': '612', 'hood': 'Wwv', 'belt': '123', 'iron': '874', 'wood': 'w61', 'string': '=Rr', 'bolt': '=RR',
    },
}

BODY_SCALE = 0.62
SHOULDER_MAIN = (9, 0.5, 30)
SHOULDER_OFF = (-9, 0.5, 30)
CROSSBOW_PARTS = ['crossbow_stock', 'crossbow_bow', 'crossbow_string', 'crossbow_bolt', 'crossbow_tip']


def build_head(coll):
    ellipsoid('head', (0, 0, 40), (9, 8.5, 8), coll, 'skin')
    capsule_between('nose', (0, -7, 40), (0, -12.5, 38), 2.2, coll, 'skin_dark', radius_end=1.2)
    for side in (-1, 1):
        capsule_between(f'ear_{side}', (side * 8, 0.5, 42), (side * 17, 2, 46), 2.8, coll, 'skin', radius_end=0.6)
        ellipsoid(f'eye_{side}', (side * 3.6, -7, 42.5), (2.2, 1.2, 1.8), coll, 'eye', segments=16)
        ellipsoid(f'pupil_{side}', (side * 3.6, -8, 42.3), (0.9, 0.6, 1.1), coll, 'pupil', segments=12)
    block('mouth', (0, -7.2, 35.6), (6, 1, 1.2), coll, 'pupil')
    for side in (-1, 1):
        block(f'tooth_{side}', (side * 1.8, -7.6, 36.4), (1, 0.6, 1.4), coll, 'tooth')
    ellipsoid('hood', (0, 2, 44.5), (9.6, 8.6, 6.2), coll, 'hood')
    capsule_between('hood_tail', (0, 7, 46), (0, 12, 40), 2.4, coll, 'hood', radius_end=0.8)


def build_body(coll):
    tapered('tunic', (0, 0.5, 23), 8.4, 9.8, 13, coll, 'leather', scale_y=0.8)
    block('belt', (0, 0.5, 18.5), (17, 13, 2), coll, 'belt', bevel=0.5)
    block('buckle', (0, -6, 18.5), (2.6, 0.6, 1.8), coll, 'iron')
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 4
        capsule_between(f'thigh_{label}', (x, 0.5, 15), (x, 0.5, 8.5), 2.4, coll, 'skin_dark')
        capsule_between(f'shin_{label}', (x, 0.5, 8.5), (x, 0.5, 3), 2.1, coll, 'skin')
        block(f'foot_{label}', (x, -2, 1.5), (5, 8, 3), coll, 'skin_dark', bevel=1)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        hand = (shoulder[0] + side * 0.5, -6, 23)
        capsule_between(f'arm_{label}', shoulder, hand, 2, coll, 'skin', radius_end=1.7)
        ellipsoid(f'hand_{label}', hand, (2, 2, 2), coll, 'skin_dark', segments=16)


def build_crossbow(coll):
    y = -9
    block('crossbow_stock', (0, y - 4, 24), (3, 16, 2.6), coll, 'wood', bevel=0.5)
    capsule_between('crossbow_bow', (-11, y - 10, 25), (11, y - 10, 25), 1.2, coll, 'wood')
    capsule_between('crossbow_string', (-10.5, y - 9.5, 25), (10.5, y - 9.5, 25), 0.35, coll, 'string')
    capsule_between('crossbow_bolt', (0, y + 1, 26), (0, y - 13, 26), 0.6, coll, 'bolt')
    capsule_between('crossbow_tip', (0, y - 13, 26), (0, y - 15.5, 26), 1.1, coll, 'iron', radius_end=0.2)


def build_drone_head(coll):
    ellipsoid('head', (0, 0, 39), (10, 9.5, 7.5), coll, 'skin')
    capsule_between('nose', (0, -7, 38), (0, -10.5, 38), 3.2, coll, 'skin_dark', radius_end=3)
    for side in (-1, 1):
        capsule_between(f'ear_{side}', (side * 8, 0, 41), (side * 17, 0, 43), 1.3, coll, 'skin_dark')
        ellipsoid(f'eye_{side}', (side * 0.01, -10.8, 38), (3, 1, 3), coll, 'eye', segments=16)
        ellipsoid(f'pupil_{side}', (side * 17, 0, 44), (5.5, 5.5, 1), coll, 'leather', segments=20)
    block('mouth', (0, -8.4, 34), (6, 1, 0.8), coll, 'tooth')
    for side in (-1, 1):
        block(f'tooth_{side}', (side * 6, -7.2, 41.5), (1.6, 0.6, 0.8), coll, 'tooth')
    ellipsoid('hood', (0, 0.5, 44), (8, 7.5, 4.2), coll, 'hood')
    capsule_between('hood_tail', (3, 3, 47), (4.5, 5, 53), 0.5, coll, 'tooth')


def build_drone_body(coll):
    tapered('tunic', (0, 0.5, 30), 8.6, 5, 5, coll, 'leather', scale_y=0.9)
    block('belt', (0, 0.5, 33), (19, 16, 1.6), coll, 'belt', bevel=0.5)
    block('buckle', (0, -8, 33), (3, 0.6, 1), coll, 'iron')
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 4
        capsule_between(f'thigh_{label}', (x, 0.5, 27), (x, 0.5, 22), 0.6, coll, 'skin_dark')
        capsule_between(f'shin_{label}', (x, 0.5, 22), (x, 0.5, 18), 0.5, coll, 'skin_dark')
        ellipsoid(f'foot_{label}', (x, 0.5, 17), (1.6, 1.6, 1.2), coll, 'tooth', segments=12)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        hand = (shoulder[0] * 0.6, -5, 28)
        capsule_between(f'arm_{label}', (shoulder[0] * 0.6, 0, 31), hand, 1, coll, 'skin_dark')
        ellipsoid(f'hand_{label}', hand, (1.4, 1.4, 1.4), coll, 'skin_dark', segments=12)


def build_blaster(coll):
    y = -6
    block('crossbow_stock', (0, y - 2, 26), (4, 10, 3), coll, 'wood', bevel=0.6)
    capsule_between('crossbow_bow', (-3.5, y - 1, 26), (3.5, y - 1, 26), 1.4, coll, 'iron')
    capsule_between('crossbow_string', (-1.6, y + 1, 27.8), (1.6, y + 1, 27.8), 0.4, coll, 'string')
    capsule_between('crossbow_bolt', (0, y - 4, 26), (0, y - 9, 26), 1, coll, 'skin_dark')
    capsule_between('crossbow_tip', (0, y - 9, 26), (0, y - 10, 26), 1.1, coll, 'bolt', radius_end=0.6)


BUILDERS = {
    'passado': (build_head, build_body, build_crossbow),
    'futuro': (build_drone_head, build_drone_body, build_blaster),
}


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    head, body, weapon = BUILDERS[era]
    head(colls['corpo'])
    body(colls['corpo'])
    weapon(colls['arma'])
    return colls
