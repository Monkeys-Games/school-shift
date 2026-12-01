import math

from model_kit import block, capsule_between, create_materials, ellipsoid, only_in, reset_scene, tapered

MATERIALS = {
    'passado': {
        'armor': 'v61', 'armor_dark': '123', 'void': '333', 'gold': 'XxQ',
        'cape': 'RrP', 'cape_lining': 'rPP', 'leather': 'bdd', 'blade': 'Wwv', 'grip': 'Bbd',
        'stone': '612', 'velvet': 'RrP',
    },
}
SPECTER_MATERIALS = {
    'armor': '!54', 'armor_dark': '544', 'void': '000', 'gold': '!54',
    'cape': '!54', 'cape_lining': '544', 'leather': '544', 'blade': '+87', 'grip': '544', 'smoke': '!54',
}
FORMS = ('king', 'throne', 'specter')
SEAT_TOP = 4.2
THRONE_PARTS = ['throne_seat', 'throne_back', 'throne_crest', 'throne_arm_a', 'throne_arm_b', 'throne_cushion']
TAIL_PARTS = ['tail_0', 'tail_1', 'tail_2']

BODY_SCALE = 2.0
CANVAS = 128
SHOULDER_MAIN = (9.5, 0.5, 37)
SHOULDER_OFF = (-9.5, 0.5, 37)
CROWN_POINTS = 5
SWORD_PARTS = ['sword_blade', 'sword_guard', 'sword_grip', 'sword_pommel']
CROWN_PARTS = ['crown'] + [f'crown_point_{i}' for i in range(CROWN_POINTS)]


def build_head(coll):
    ellipsoid('head', (0, 0.5, 47), (6.4, 6.6, 7), coll, 'void')
    ellipsoid('hood', (0, 3, 47.5), (7.6, 6.6, 8), coll, 'cape_lining')
    tapered('crown', (0, 0.5, 54.2), 6.6, 6.2, 2.4, coll, 'gold')
    for i in range(CROWN_POINTS):
        angle = math.radians(-90 + (i - (CROWN_POINTS - 1) / 2) * 34)
        x, y = 6.2 * math.cos(angle), 0.5 + 6.2 * math.sin(angle)
        capsule_between(f'crown_point_{i}', (x, y, 55), (x * 1.05, y * 1.05, 58.5), 0.9, coll, 'gold', radius_end=0.3)


def build_body(coll):
    capsule_between('neck', (0, 0.5, 41), (0, 0.5, 38), 2.4, coll, 'armor_dark')
    tapered('torso', (0, 0.5, 30), 9.6, 7.6, 15, coll, 'armor', scale_y=0.75)
    block('chest_plate', (0, -5.2, 32), (11, 1.4, 9), coll, 'armor_dark', bevel=1)
    ellipsoid('chest_gem', (0, -6.2, 33), (1.4, 0.8, 1.6), coll, 'gold', segments=12)
    block('belt', (0, 0.5, 22), (17, 13, 2.4), coll, 'leather', bevel=0.6)
    block('buckle', (0, -6.2, 22), (3, 0.8, 2), coll, 'gold', bevel=0.3)
    tapered('skirt', (0, 0.5, 18), 8.6, 9.8, 6, coll, 'armor_dark', scale_y=0.75)
    cape = tapered('cape', (0, 6.8, 22), 9, 12, 30, coll, 'cape', scale_y=0.14)
    cape.rotation_euler = (math.radians(-6), 0, 0)
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 4
        capsule_between(f'thigh_{label}', (x, 0.5, 17), (x, 0.5, 10), 2.8, coll, 'armor_dark')
        ellipsoid(f'knee_{label}', (x, -0.8, 10), (2.6, 2.4, 2.2), coll, 'armor', segments=16)
        capsule_between(f'shin_{label}', (x, 0.5, 10), (x, 0.5, 3), 2.6, coll, 'armor', radius_end=2.2)
        block(f'foot_{label}', (x, -1.8, 1.6), (5, 8, 3.2), coll, 'armor_dark', bevel=1)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        ellipsoid(f'pauldron_{label}', (shoulder[0], shoulder[1], shoulder[2] + 0.8), (4.4, 4.4, 3.4), coll, 'armor', segments=16)
        elbow = (shoulder[0] + side * 1.2, -0.5, 29)
        capsule_between(f'upper_arm_{label}', shoulder, elbow, 2.1, coll, 'armor_dark')
        capsule_between(f'forearm_{label}', elbow, (elbow[0], -2, 23), 2.3, coll, 'armor')
        ellipsoid(f'hand_{label}', (elbow[0], -2.2, 22), (2.2, 2.2, 2.2), coll, 'armor_dark', segments=16)


def build_sword(coll):
    hand = (SHOULDER_MAIN[0] + 1.2, -2.2, 22)
    capsule_between('sword_grip', (hand[0], hand[1], hand[2] - 2.5), (hand[0], hand[1], hand[2] + 3), 1, coll, 'grip')
    block('sword_guard', (hand[0], hand[1], hand[2] + 3.6), (8, 1.8, 1.4), coll, 'gold', bevel=0.4)
    block('sword_blade', (hand[0], hand[1], hand[2] + 15.5), (3.6, 1, 22), coll, 'blade', bevel=0.4)
    ellipsoid('sword_pommel', (hand[0], hand[1], hand[2] - 3.4), (1.4, 1.4, 1.4), coll, 'gold', segments=12)


def build_throne(coll):
    block('throne_seat', (0, 2, SEAT_TOP / 2), (20, 16, SEAT_TOP), coll, 'stone', bevel=0.8)
    block('throne_cushion', (0, 1, SEAT_TOP + 0.6), (16, 12, 1.2), coll, 'velvet', bevel=0.4)
    block('throne_back', (0, 10, 24), (22, 3, 48), coll, 'stone', bevel=1)
    tapered('throne_crest', (0, 10, 50), 4, 7, 6, coll, 'gold', scale_y=0.4)
    for side, label in ((-1, 'a'), (1, 'b')):
        block(f'throne_arm_{label}', (side * 11, 2, SEAT_TOP + 5), (3, 15, 3), coll, 'stone', bevel=0.6)


def build_tail(coll):
    capsule_between('tail_0', (0, 0.5, 18), (0, 1.5, 11), 6.5, coll, 'smoke', radius_end=4.5)
    capsule_between('tail_1', (0, 1.5, 11), (0, 3, 5), 4.5, coll, 'smoke', radius_end=2.5)
    capsule_between('tail_2', (0, 3, 5), (0, 5, 1), 2.5, coll, 'smoke', radius_end=0.6)


def drop_parts(names):
    import bpy
    for name in names:
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)


def build(era='passado', form='king'):
    create_materials({**MATERIALS[era], **(SPECTER_MATERIALS if form == 'specter' else {})})
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_sword(colls['arma'])
    if form == 'throne':
        build_throne(colls['corpo'])
    if form == 'specter':
        drop_parts(CROWN_PARTS + ['skirt'] + [f'{part}_{side}' for part in ('thigh', 'knee', 'shin', 'foot') for side in ('a', 'b')])
        build_tail(colls['corpo'])
    return colls
