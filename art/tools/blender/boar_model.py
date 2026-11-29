from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hide': 'kmj', 'hide_dark': 'mjI', 'snout': 'Ssk', 'tusk': 'WCc', 'hoof': 'Ijj',
        'bristle': 'MpP', 'corrupt': 'MpP', 'eye': '9MM', 'star': 'YXy',
    },
    'futuro': {
        'hide': '123', 'hide_dark': '233', 'snout': 'w61', 'tusk': '612', 'hoof': '233',
        'bristle': '9Mp', 'corrupt': '874', 'eye': '+87', 'star': '+87',
        'helmet': 'Wwv', 'visor': '043', 'tail_light': '=RR', 'rim': '874',
    },
}

BODY_SCALE = 1.0
LEG_ROOTS = {
    'front_a': (-6, -11, 10), 'front_b': (6, -11, 10),
    'back_a': (-6, 12, 10), 'back_b': (6, 12, 10),
}
STAR_PARTS = [f'star_{i}' for i in range(3)]


def build_body(coll):
    ellipsoid('torso', (0, 1, 17), (10, 19, 10.5), coll, 'hide')
    ellipsoid('belly', (0, 1, 12.5), (8, 15, 5), coll, 'hide_dark')
    ellipsoid('hump', (0, -6, 23), (8.5, 9, 6), coll, 'hide')
    for i in range(7):
        y = -12 + i * 4.5
        capsule_between(f'bristle_{i}', (0, y, 25.5 - i * 0.6), (0, y + 2, 32 - i * 0.9), 1.7, coll, 'bristle', radius_end=0.3)
    capsule_between('tail', (0, 19.5, 19), (0, 23, 15), 0.9, coll, 'hide_dark', radius_end=0.4)
    for i, (x, y, z) in enumerate(((-9.6, -2, 19), (9.8, 5, 16), (-8.4, 9, 21))):
        capsule_between(f'crack_{i}', (x, y - 3, z + 2), (x * 1.02, y + 3, z - 2), 1.1, coll, 'corrupt')


def build_head(coll):
    ellipsoid('head', (0, -18, 16), (7.5, 8, 7.5), coll, 'hide')
    tapered('snout', (0, -25.5, 13.5), 4, 5, 7, coll, 'snout', scale_y=1)
    bpy_snout = __import__('bpy').data.objects['snout']
    bpy_snout.rotation_euler = (1.5708, 0, 0)
    ellipsoid('nose', (0, -29, 13.5), (4, 1.4, 3.2), coll, 'snout', segments=16)
    for side in (-1, 1):
        ellipsoid(f'nostril_{side}', (side * 1.5, -30, 13.5), (0.8, 0.5, 0.9), coll, 'hoof', segments=10)
        capsule_between(f'tusk_{side}', (side * 3.5, -26, 11), (side * 5.2, -29, 16.5), 1.1, coll, 'tusk', radius_end=0.3)
        ellipsoid(f'eye_{side}', (side * 4.8, -22.5, 18.5), (1.4, 1.2, 1.2), coll, 'eye', segments=12)
        capsule_between(f'ear_{side}', (side * 4.5, -15, 22), (side * 7.5, -13, 26.5), 2, coll, 'hide_dark', radius_end=0.5)
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 5, -18, 29 + (i % 2) * 2), (1.2, 1.2, 1.2), coll, 'star', segments=10)


def build_legs(coll):
    for name, (x, y, z) in LEG_ROOTS.items():
        capsule_between(f'leg_{name}', (x, y, z), (x, y, 4), 2.6, coll, 'hide_dark', radius_end=2)
        block(f'hoof_{name}', (x, y - 0.5, 2), (4.2, 5, 4), coll, 'hoof', bevel=0.8)


def build_bike_body(coll):
    ellipsoid('torso', (0, 1, 12), (4.5, 16, 4.6), coll, 'hide')
    block('belly', (0, 2, 8.5), (6, 9, 4), coll, 'snout', bevel=1)
    ellipsoid('hump', (0, 4, 21), (5, 4, 6), coll, 'bristle')
    ellipsoid('bristle_0', (0, 3, 30), (4, 4.2, 4), coll, 'helmet')
    ellipsoid('bristle_1', (0, -0.8, 30), (3.2, 1.4, 1.6), coll, 'visor', segments=16)
    for i, side in ((2, -1), (3, 1)):
        capsule_between(f'bristle_{i}', (side * 4.6, 3, 24), (side * 5.5, -11, 19), 1.4, coll, 'bristle')
    for i, side in ((4, -1), (5, 1)):
        capsule_between(f'bristle_{i}', (side * 4, 4, 16), (side * 5, -3, 9), 1.8, coll, 'hide_dark')
    block('bristle_6', (0, 12, 15.5), (5, 7, 2), coll, 'hide', bevel=0.8)
    ellipsoid('tail', (0, 17, 14), (2.4, 1, 1.4), coll, 'tail_light', segments=12)
    for i, (x, y, z) in enumerate(((-4.6, 0, 12), (4.6, 0, 12), (0, -5, 16.6))):
        capsule_between(f'crack_{i}', (x, y - 8, z), (x, y + 8, z), 0.6, coll, 'corrupt')


def build_bike_head(coll):
    ellipsoid('head', (0, -16, 14), (5, 6, 5.5), coll, 'bristle')
    tapered('snout', (0, -14, 8), 1.4, 1.4, 9, coll, 'tusk')
    bpy_snout = __import__('bpy').data.objects['snout']
    bpy_snout.rotation_euler = (0.35, 0, 0)
    ellipsoid('nose', (0, -21.5, 14.5), (2.6, 1.2, 2), coll, 'eye', segments=16)
    for side in (-1, 1):
        ellipsoid(f'nostril_{side}', (side * 3.4, -20.5, 11.5), (0.8, 0.6, 0.8), coll, 'tail_light', segments=10)
        capsule_between(f'tusk_{side}', (side * 2, -13, 19), (side * 6.5, -11, 19.5), 0.7, coll, 'tusk')
        ellipsoid(f'eye_{side}', (side * 1.2, -22.2, 14.6), (0.7, 0.5, 0.7), coll, 'eye', segments=10)
        capsule_between(f'ear_{side}', (side * 5, -12, 20), (side * 6.5, -12, 23), 0.5, coll, 'tusk')
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 5, 2, 36 + (i % 2) * 2), (1, 1, 1), coll, 'star', segments=10)


def build_wheels(coll):
    for name, (x, y, z) in LEG_ROOTS.items():
        wx = x * 0.25
        capsule_between(f'leg_{name}', (wx, y, z), (wx, y, 4.5), 0.8, coll, 'tusk')
        wheel = tapered(f'hoof_{name}', (wx, y, 4.5), 4.5, 4.5, 1.6, coll, 'hoof')
        wheel.rotation_euler = (0, 1.5708, 0)
        ellipsoid(f'rim_{name}', (wx + (1 if x > 0 else -1) * 0.9, y, 4.5), (0.3, 2.6, 2.6), coll, 'rim', segments=12)


BUILDERS = {
    'passado': (build_body, build_head, build_legs),
    'futuro': (build_bike_body, build_bike_head, build_wheels),
}


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    body, head, legs = BUILDERS[era]
    body(colls['corpo'])
    head(colls['corpo'])
    legs(colls['corpo'])
    for name in STAR_PARTS:
        __import__('bpy').data.objects[name].hide_render = True
    return colls
