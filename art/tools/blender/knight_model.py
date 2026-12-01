import bpy

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'armor': 'v12', 'armor_dark': '123', 'trim': 'xQz', 'visor': '033', 'eye': 'RRr',
        'cape': 'rPP', 'blade': 'Wwv', 'grip': 'bdI', 'shield': 'v12', 'emblem': 'rPP', 'star': 'YXy',
    },
    'futuro': {
        'armor': 'w61', 'armor_dark': '612', 'trim': '874', 'visor': '043', 'eye': '=RR',
        'cape': '233', 'blade': '+88', 'grip': '233', 'shield': '612', 'emblem': '=RR', 'star': '+87',
    },
}

BODY_SCALE = 0.86
SHOULDER_MAIN = (10, 0.5, 37)
SHOULDER_OFF = (-10, 0.5, 37)
STAR_PARTS = [f'star_{i}' for i in range(3)]
HEAD_PARTS = ['helmet', 'visor', 'eye_-1', 'eye_1', 'plume']
CHEST_PARTS = ['torso', 'belt', 'cape', 'pauldron_main', 'pauldron_off']
HIP_PARTS = ['skirt']
SWORD_PARTS = ['blade', 'guard', 'grip', 'pommel']
SHIELD_PARTS = ['shield', 'shield_rim', 'emblem']
ARM_PARTS = {label: [f'upper_arm_{label}', f'forearm_{label}', f'gauntlet_{label}'] for label in ('main', 'off')}
LEG_PARTS = {label: [f'thigh_{label}', f'greave_{label}', f'boot_{label}'] for label in ('a', 'b')}


def build_head(coll, era):
    ellipsoid('helmet', (0, 0.5, 46), (6.5, 7, 7), coll, 'armor')
    block('visor', (0, -5.8, 45.5), (8, 2, 4.6), coll, 'visor', bevel=0.6)
    for side in (-1, 1):
        ellipsoid(f'eye_{side}', (side * 2, -7, 45.8), (1, 0.5, 0.7), coll, 'eye', segments=10)
    if era == 'passado':
        capsule_between('plume', (0, 1, 52), (0, 8, 49), 2, coll, 'cape', radius_end=0.8)
    else:
        capsule_between('plume', (-4, 0.5, 52), (4, 0.5, 52), 1, coll, 'trim')
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 6, 0, 58 + (i % 2) * 2), (1.3, 1.3, 1.3), coll, 'star', segments=10)


def build_body(coll):
    block('torso', (0, 0.5, 31), (17, 11, 13), coll, 'armor', bevel=2.4)
    tapered('belt', (0, 0.5, 24), 8.4, 8.4, 2, coll, 'trim', scale_y=0.7)
    block('cape', (0, 6.5, 26), (14, 1.2, 22), coll, 'cape', bevel=0.4)
    tapered('skirt', (0, 0.5, 19.5), 8.6, 10, 7, coll, 'armor_dark', scale_y=0.7)
    for label, shoulder in (('main', SHOULDER_MAIN), ('off', SHOULDER_OFF)):
        ellipsoid(f'pauldron_{label}', shoulder, (4.4, 4.4, 3.4), coll, 'trim')
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 4
        capsule_between(f'thigh_{label}', (x, 0.5, 17), (x, 0.5, 10), 2.6, coll, 'armor_dark')
        capsule_between(f'greave_{label}', (x, 0.5, 10), (x, 0.5, 3.5), 2.4, coll, 'armor')
        block(f'boot_{label}', (x, -1.6, 1.6), (4.6, 7, 3), coll, 'armor_dark', bevel=1)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        elbow = (shoulder[0] + side * 1, -0.5, 29)
        capsule_between(f'upper_arm_{label}', shoulder, elbow, 2.2, coll, 'armor_dark')
        capsule_between(f'forearm_{label}', elbow, (elbow[0], -2, 23), 2.2, coll, 'armor')
        ellipsoid(f'gauntlet_{label}', (elbow[0], -2.4, 22), (2.6, 2.6, 2.6), coll, 'armor_dark', segments=16)


def build_weapons(coll):
    x = SHOULDER_MAIN[0] + 1
    capsule_between('grip', (x, -2.4, 19), (x, -2.4, 25), 1, coll, 'grip')
    block('guard', (x, -2.4, 25.5), (7, 2, 1.4), coll, 'trim', bevel=0.3)
    block('blade', (x, -2.4, 37), (3, 1, 22), coll, 'blade', bevel=0.3)
    ellipsoid('pommel', (x, -2.4, 18.4), (1.4, 1.4, 1.4), coll, 'trim', segments=12)
    ox = SHOULDER_OFF[0] - 1
    block('shield_rim', (ox, -5.6, 25), (11, 1, 17), coll, 'trim', bevel=0.4)
    block('shield', (ox, -6.4, 25), (9.4, 1, 15.4), coll, 'shield', bevel=0.8)
    block('emblem', (ox, -7.1, 26), (4, 0.4, 7), coll, 'emblem')


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'], era)
    build_body(colls['corpo'])
    build_weapons(colls['corpo'])
    for name in STAR_PARTS:
        bpy.data.objects[name].hide_render = True
    return colls
