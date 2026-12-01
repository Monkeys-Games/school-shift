import bpy

from model_kit import capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'fur': 'wv1', 'fur_dark': 'v12', 'skin': 'Ssk', 'tooth': 'WCc', 'claw': 'Ijj',
        'eye': 'RRr', 'star': 'YXy',
    },
    'futuro': {
        'fur': '612', 'fur_dark': '123', 'skin': '233', 'tooth': '874', 'claw': '233',
        'eye': '+88', 'star': '+87', 'glow': '%88',
    },
}

BODY_SCALE = 1.2
LEG_ROOTS = {
    'front_a': (-2.6, -4, 4), 'front_b': (2.6, -4, 4),
    'back_a': (-2.8, 4.5, 4), 'back_b': (2.8, 4.5, 4),
}
STAR_PARTS = [f'star_{i}' for i in range(3)]
TAIL_PARTS = [f'tail_{i}' for i in range(3)]


def build_rat_body(coll):
    ellipsoid('torso', (0, 1, 6), (4.2, 7.5, 3.8), coll, 'fur')
    ellipsoid('belly', (0, 0.5, 4), (3.2, 5.5, 2), coll, 'fur_dark')
    ellipsoid('haunch', (0, 4.5, 6.5), (4.4, 3.6, 3.6), coll, 'fur')
    points = [(0, 8, 5.5), (0, 11.5, 4.5), (1.5, 14.5, 3.5), (3, 17, 3)]
    for i in range(3):
        capsule_between(TAIL_PARTS[i], points[i], points[i + 1], 0.8 - i * 0.2, coll, 'skin', radius_end=0.6 - i * 0.2)


def build_rat_head(coll):
    ellipsoid('head', (0, -6, 8.4), (3.5, 3.8, 3.3), coll, 'fur')
    tapered('snout', (0, -9.8, 7.4), 0.8, 2.1, 3.8, coll, 'fur')
    bpy.data.objects['snout'].rotation_euler = (1.5708, 0, 0)
    ellipsoid('nose', (0, -11.8, 7.4), (1, 0.7, 0.9), coll, 'skin', segments=12)
    capsule_between('tooth', (0, -11, 6.3), (0, -11.2, 5.1), 0.6, coll, 'tooth')
    for side in (-1, 1):
        ellipsoid(f'ear_{side}', (side * 2.9, -5, 11.8), (2.1, 0.7, 2.1), coll, 'skin', segments=16)
        ellipsoid(f'eye_{side}', (side * 1.9, -8.6, 9.4), (0.95, 0.7, 0.95), coll, 'eye', segments=10)
        for k in range(2):
            capsule_between(f'whisker_{side}_{k}', (side * 1.4, -10.6, 7.6 - k * 0.7), (side * 4.6, -9.8 - k, 8.2 - k * 1.4), 0.18, coll, 'fur_dark')
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 3, -5, 15.5 + (i % 2)), (0.9, 0.9, 0.9), coll, 'star', segments=10)


def build_rat_legs(coll):
    for name, (x, y, z) in LEG_ROOTS.items():
        capsule_between(f'leg_{name}', (x, y, z), (x * 1.1, y - 0.6, 1.2), 1.0, coll, 'fur_dark', radius_end=0.7)
        ellipsoid(f'paw_{name}', (x * 1.1, y - 1.2, 0.8), (1.0, 1.4, 0.7), coll, 'claw', segments=12)


def build_bot_body(coll):
    ellipsoid('torso', (0, 1, 6), (4, 6, 3.6), coll, 'fur')
    ellipsoid('belly', (0, 1, 3.8), (3.4, 5, 1.6), coll, 'skin')
    ellipsoid('haunch', (0, 1, 9.2), (2.6, 3.6, 1.2), coll, 'glow')
    points = [(0, 6.5, 6), (0, 9.5, 7.5), (0, 12, 9.5), (0, 13.5, 12)]
    for i in range(3):
        capsule_between(TAIL_PARTS[i], points[i], points[i + 1], 0.7 - i * 0.15, coll, 'fur_dark', radius_end=0.55 - i * 0.15)


def build_bot_head(coll):
    ellipsoid('head', (0, -5.5, 6.2), (3.2, 3, 2.6), coll, 'fur')
    tapered('snout', (0, -8.6, 5.6), 0.9, 2, 3, coll, 'fur_dark')
    bpy.data.objects['snout'].rotation_euler = (1.5708, 0, 0)
    ellipsoid('nose', (0, -10.2, 5.6), (1, 0.6, 0.9), coll, 'glow', segments=12)
    capsule_between('tooth', (-1, -9.6, 4.4), (1, -9.6, 4.4), 0.35, coll, 'tooth')
    for side in (-1, 1):
        capsule_between(f'ear_{side}', (side * 1.6, -4.5, 8.2), (side * 2.6, -3.8, 11), 0.3, coll, 'tooth')
        ellipsoid(f'eye_{side}', (side * 1.5, -7.6, 7), (0.8, 0.6, 0.6), coll, 'eye', segments=10)
        for k in range(2):
            capsule_between(f'whisker_{side}_{k}', (side * 2.4, -6, 5 - k * 0.8), (side * 4.4, -6.5 - k, 4.6 - k * 1.2), 0.15, coll, 'tooth')
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 3, -5, 13 + (i % 2)), (0.9, 0.9, 0.9), coll, 'star', segments=10)


def build_bot_legs(coll):
    for name, (x, y, z) in LEG_ROOTS.items():
        capsule_between(f'leg_{name}', (x, y, z), (x * 1.5, y - 0.4, 1.2), 0.45, coll, 'tooth')
        ellipsoid(f'paw_{name}', (x * 1.5, y - 0.8, 0.8), (0.8, 1.1, 0.6), coll, 'claw', segments=12)


BUILDERS = {
    'passado': (build_rat_body, build_rat_head, build_rat_legs),
    'futuro': (build_bot_body, build_bot_head, build_bot_legs),
}


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    body, head, legs = BUILDERS[era]
    body(colls['corpo'])
    head(colls['corpo'])
    legs(colls['corpo'])
    for name in STAR_PARTS:
        bpy.data.objects[name].hide_render = True
    return colls
