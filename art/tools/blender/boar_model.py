from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hide': 'kmj', 'hide_dark': 'mjI', 'snout': 'Ssk', 'tusk': 'WCc', 'hoof': 'Ijj',
        'bristle': 'MpP', 'corrupt': 'MpP', 'eye': '9MM', 'star': 'YXy',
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


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_body(colls['corpo'])
    build_head(colls['corpo'])
    build_legs(colls['corpo'])
    for name in STAR_PARTS:
        __import__('bpy').data.objects[name].hide_render = True
    return colls
