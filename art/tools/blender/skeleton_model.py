import math

from model_kit import block, capsule_between, create_materials, ellipsoid, only_in, reset_scene, tapered

MATERIALS = {
    'passado': {
        'bone': 'WCc', 'bone_dark': 'Ccn', 'socket': '233', 'eye': 'YFE',
        'iron': 'v61', 'rust': 'aBb', 'cloth': 'RrP', 'wood': 'aBb', 'grip': 'Bbd',
    },
    'futuro': {
        'bone': 'Wwv', 'bone_dark': '123', 'socket': '043', 'eye': '+87',
        'iron': 'w61', 'rust': '874', 'cloth': '9Mp', 'wood': '540', 'grip': '233',
    },
}

BODY_SCALE = 0.64
SHOULDER_MAIN = (8.5, 0.5, 37)
SHOULDER_OFF = (-8.5, 0.5, 37)
SWORD_PARTS = ['sword_blade', 'sword_guard', 'sword_grip', 'sword_pommel']
SHIELD_PARTS = ['shield', 'shield_rim', 'shield_boss']


def build_head(coll):
    ellipsoid('skull', (0, 0.5, 47), (7, 7.5, 7.6), coll, 'bone')
    block('jaw', (0, -2.5, 40.6), (8, 6, 3), coll, 'bone', bevel=1.2)
    for side in (-1, 1):
        ellipsoid(f'socket_{side}', (side * 2.7, -6, 47), (2.1, 1.5, 2.3), coll, 'socket', segments=16)
        ellipsoid(f'eye_{side}', (side * 2.7, -7, 46.8), (0.8, 0.6, 0.8), coll, 'eye', segments=12)
    ellipsoid('nose', (0, -7, 44.6), (0.9, 0.6, 1.1), coll, 'socket', segments=12)
    for i in range(5):
        block(f'tooth_{i}', ((i - 2) * 1.5, -5.6, 41.9), (1, 0.6, 1.2), coll, 'bone')
    helmet = ellipsoid('helmet', (0, 0.5, 50.5), (7.8, 8.2, 6.4), coll, 'iron')
    tapered('helmet_brim', (0, 0.5, 49), 9.4, 9.4, 1.2, coll, 'iron')
    block('helmet_band', (0, -7.6, 49.4), (9, 0.8, 1.6), coll, 'rust', bevel=0.3)
    capsule_between('helmet_crest', (0, -5, 56), (0, 5, 56), 1, coll, 'rust')
    return helmet


def build_body(coll):
    capsule_between('neck', (0, 0.5, 40), (0, 0.5, 37), 1.4, coll, 'bone_dark')
    capsule_between('spine', (0, 1.5, 37), (0, 1.5, 20), 1.5, coll, 'bone_dark')
    for i, z in enumerate((34.5, 31.5, 28.5, 25.5)):
        width = 7.5 - i * 0.6
        tapered(f'rib_{i}', (0, 0.5, z), width, width, 1.4, coll, 'bone', scale_y=0.6)
    block('sternum', (0, -3.4, 30), (2, 1, 9), coll, 'bone', bevel=0.4)
    tapered('pelvis', (0, 0.5, 18.5), 6.8, 5, 4, coll, 'bone', scale_y=0.7)
    block('sash', (0, 0.4, 20.6), (14.5, 9.5, 2.4), coll, 'cloth', bevel=0.6)
    block('sash_tail', (4, -4.6, 15.5), (3, 0.8, 8), coll, 'cloth', rotation=(0, math.radians(-8), 0))
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 3.4
        capsule_between(f'thigh_{label}', (x, 0.5, 17), (x, 0.5, 10), 1.4, coll, 'bone')
        ellipsoid(f'knee_{label}', (x, -0.2, 10), (1.9, 1.9, 1.7), coll, 'bone', segments=16)
        capsule_between(f'shin_{label}', (x, 0.5, 10), (x, 0.5, 3), 1.3, coll, 'bone')
        block(f'foot_{label}', (x, -1.6, 1.5), (3.4, 6.5, 2.6), coll, 'bone', bevel=0.8)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        ellipsoid(f'shoulder_{label}', shoulder, (2.4, 2.4, 2.2), coll, 'bone', segments=16)
        elbow = (shoulder[0] + side * 1.2, -0.5, 29)
        capsule_between(f'upper_arm_{label}', shoulder, elbow, 1.2, coll, 'bone')
        capsule_between(f'forearm_{label}', elbow, (elbow[0], -2, 23), 1.1, coll, 'bone')
        ellipsoid(f'hand_{label}', (elbow[0], -2.2, 22), (1.7, 1.7, 1.8), coll, 'bone', segments=16)


def build_sword(coll):
    hand = (SHOULDER_MAIN[0] + 1.2, -2.2, 22)
    capsule_between('sword_grip', (hand[0], hand[1], hand[2] - 2), (hand[0], hand[1], hand[2] + 2.5), 0.8, coll, 'grip')
    block('sword_guard', (hand[0], hand[1], hand[2] + 3), (5, 1.4, 1.1), coll, 'rust', bevel=0.3)
    block('sword_blade', (hand[0], hand[1], hand[2] + 11), (2.4, 0.7, 15), coll, 'iron', bevel=0.3)
    ellipsoid('sword_pommel', (hand[0], hand[1], hand[2] - 2.8), (1, 1, 1), coll, 'rust', segments=12)


def build_shield(coll):
    center = (SHOULDER_OFF[0] - 2.4, -4, 25)
    shield = tapered('shield', center, 6.5, 6.5, 1.6, coll, 'wood')
    shield.rotation_euler = (math.radians(90), 0, 0)
    rim = tapered('shield_rim', center, 7.1, 7.1, 1.2, coll, 'iron')
    rim.rotation_euler = (math.radians(90), 0, 0)
    ellipsoid('shield_boss', (center[0], center[1] - 1.2, center[2]), (2, 1.4, 2), coll, 'rust', segments=16)
    for part in (shield, rim):
        only_in(part, 'front')


def build_android_head(coll):
    ellipsoid('skull', (0, 0.5, 47), (7.2, 7.4, 7.2), coll, 'bone')
    block('jaw', (0, -2.8, 41), (9, 6, 3.4), coll, 'bone_dark', bevel=1.2)
    for side in (-1, 1):
        ellipsoid(f'socket_{side}', (side * 2.4, -6.2, 47), (3.6, 1.4, 1.9), coll, 'socket', segments=16)
        ellipsoid(f'eye_{side}', (side * 2.6, -7.3, 47), (1, 0.5, 0.7), coll, 'eye', segments=12)
    ellipsoid('nose', (0, -7, 43.8), (0.8, 0.5, 0.8), coll, 'eye', segments=12)
    for i in range(5):
        block(f'tooth_{i}', ((i - 2) * 1.5, -5.9, 41.4), (0.7, 0.6, 1.8), coll, 'socket')
    helmet = ellipsoid('helmet', (0, 1, 50.5), (7.6, 7.8, 5.6), coll, 'iron')
    tapered('helmet_brim', (0, 0.5, 49.4), 8.2, 8.2, 1, coll, 'bone_dark')
    block('helmet_band', (0, -7.2, 50.4), (3, 0.8, 1.2), coll, 'rust', bevel=0.3)
    capsule_between('helmet_crest', (5, 1, 52), (6.5, 2, 59), 0.5, coll, 'rust')
    return helmet


def build_android_body(coll):
    capsule_between('neck', (0, 0.5, 40), (0, 0.5, 37), 1.8, coll, 'bone_dark')
    capsule_between('spine', (0, 1.5, 37), (0, 1.5, 20), 2.6, coll, 'bone_dark')
    for i, z in enumerate((34.5, 31.5, 28.5, 25.5)):
        width = 8.4 - i * 0.7
        tapered(f'rib_{i}', (0, 0.5, z), width, width - 0.4, 2.6, coll, 'bone', scale_y=0.7)
    block('sternum', (0, -4.6, 31), (2.6, 1, 2.6), coll, 'eye', bevel=0.4)
    tapered('pelvis', (0, 0.5, 18.5), 6.8, 5.4, 4, coll, 'bone', scale_y=0.75)
    block('sash', (0, 0.4, 20.8), (13.5, 9.5, 1.8), coll, 'bone_dark', bevel=0.6)
    block('sash_tail', (0, -4.8, 20.8), (3, 0.8, 1.2), coll, 'cloth')
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 3.4
        capsule_between(f'thigh_{label}', (x, 0.5, 17), (x, 0.5, 10), 2.2, coll, 'bone')
        ellipsoid(f'knee_{label}', (x, -0.6, 10), (2, 2, 1.7), coll, 'bone_dark', segments=16)
        capsule_between(f'shin_{label}', (x, 0.5, 10), (x, 0.5, 3), 2, coll, 'bone', radius_end=1.6)
        block(f'foot_{label}', (x, -1.6, 1.5), (4, 6.8, 2.6), coll, 'bone_dark', bevel=0.8)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        ellipsoid(f'shoulder_{label}', shoulder, (3.2, 3, 2.8), coll, 'bone', segments=16)
        elbow = (shoulder[0] + side * 1.2, -0.5, 29)
        capsule_between(f'upper_arm_{label}', shoulder, elbow, 1.4, coll, 'bone_dark')
        capsule_between(f'forearm_{label}', elbow, (elbow[0], -2, 23), 1.8, coll, 'bone')
        ellipsoid(f'hand_{label}', (elbow[0], -2.2, 22), (1.8, 1.8, 1.8), coll, 'bone_dark', segments=16)


def build_baton(coll):
    hand = (SHOULDER_MAIN[0] + 1.2, -2.2, 22)
    capsule_between('sword_grip', (hand[0], hand[1], hand[2] - 2), (hand[0], hand[1], hand[2] + 2.5), 0.9, coll, 'grip')
    block('sword_guard', (hand[0], hand[1], hand[2] + 3), (3, 1.6, 1.1), coll, 'iron', bevel=0.3)
    capsule_between('sword_blade', (hand[0], hand[1], hand[2] + 3.5), (hand[0], hand[1], hand[2] + 16), 1, coll, 'eye')
    ellipsoid('sword_pommel', (hand[0], hand[1], hand[2] - 2.8), (1, 1, 1), coll, 'rust', segments=12)


def build_riot_shield(coll):
    center = (SHOULDER_OFF[0] - 2.4, -4, 25)
    shield = block('shield', center, (8, 1.2, 12), coll, 'wood', bevel=0.8)
    rim = block('shield_rim', (center[0], center[1] + 0.3, center[2]), (9, 1, 13), coll, 'rust', bevel=0.8)
    block('shield_boss', (center[0], center[1] - 0.8, center[2] + 3), (5, 0.6, 1), coll, 'eye', bevel=0.2)
    for part in (shield, rim):
        only_in(part, 'front')


BUILDERS = {
    'passado': (build_head, build_body, build_sword, build_shield),
    'futuro': (build_android_head, build_android_body, build_baton, build_riot_shield),
}


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    head, body, weapon, offhand = BUILDERS[era]
    head(colls['corpo'])
    body(colls['corpo'])
    weapon(colls['arma'])
    offhand(colls['secundario'])
    return colls
