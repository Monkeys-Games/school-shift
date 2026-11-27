from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hair': 'eiI', 'skin': 'TSs', 'scarf': 'HhU', 'gold': 'Yyz', 'blouse': 'CCc', 'apron': 'HhU',
        'skirt': 'aBb', 'hem': 'Yyz', 'shoe': 'Bbd', 'glass': 'wvv', 'potion': 'MpP', 'cork': 'Bbd',
        'pouch': 'Bbd', 'cloud': 'JKZ',
    },
    'futuro': {
        'hair': 'eiI', 'skin': 'TSs', 'scarf': '5!4', 'gold': '+!!', 'blouse': '123', 'apron': '5!4',
        'skirt': '233', 'hem': '+!!', 'shoe': '544', 'glass': 'wv6', 'potion': '+!!', 'cork': '233',
        'pouch': '744', 'cloud': '+!5',
    },
}

SHOULDER_THROW = (9, 0, 33)
SHOULDER_FREE = (-9, 0, 33)
THROW_HAND = (11.5, -4, 24.5)
FLASK_CENTER = (12, -6, 20.5)
FLASK_RADIUS = 3.4
CLOUD_SMALL = [((-4, -9, 4), 3.4), ((3, -10, 3.5), 3), ((0, -12, 6), 2.6)]
CLOUD_BIG = [((-11, -6, 6), 4.2), ((11, -6, 6), 4.2), ((-6, -11, 3.5), 3.6), ((6, -11, 4), 3.8), ((0, -13, 8), 3.6),
             ((-13, 2, 9), 3.4), ((13, 2, 9), 3.4)]


def build_head(coll):
    ellipsoid('face', (0, -6.5, 44), (7, 5, 7), coll, 'skin')
    ellipsoid('hair', (0, 2, 46), (9.6, 8, 8), coll, 'hair')
    ellipsoid('hair_bun', (0, 8.5, 45), (4.6, 3.6, 4.6), coll, 'hair')
    ellipsoid('scarf', (0, 0.6, 50), (9.8, 8.8, 5.4), coll, 'scarf')
    tapered('scarf_band', (0, -0.2, 48.2), 9.4, 9.6, 2, coll, 'apron', scale_y=0.92)
    ellipsoid('scarf_knot', (7, 6, 50.5), (2.4, 2.2, 2.2), coll, 'scarf')
    capsule_between('scarf_tail', (7.5, 7, 49.5), (9.5, 8.5, 44), 1.4, coll, 'scarf', radius_end=0.9)
    for side in (-1, 1):
        ellipsoid(f'earring_{side}', (side * 7.4, -3, 39.6), (0.9, 1.6, 1.6), coll, 'gold', segments=12)


def build_body(coll):
    tapered('skirt', (0, 0, 11.5), 8.2, 11.5, 19, coll, 'skirt', scale_y=0.74)
    tapered('hem', (0, 0, 2.6), 11.5, 11.7, 1.6, coll, 'hem', scale_y=0.76)
    block('apron', (0, -7, 13), (8, 1, 18), coll, 'apron', bevel=0.4)
    tapered('bodice', (0, 0, 27), 8.4, 8, 10, coll, 'blouse', scale_y=0.72)
    block('corset', (0, -5.6, 26), (7, 1.2, 8), coll, 'apron', bevel=0.4)
    tapered('waist', (0, 0, 21.6), 8.4, 8.4, 1.6, coll, 'pouch', scale_y=0.76)
    tapered('collar', (0, 0, 32.4), 6, 8, 1.6, coll, 'blouse', scale_y=0.8)
    capsule_between('neck', (0, -1, 32.5), (0, -1.5, 38.5), 2.8, coll, 'skin')
    for side in (-1, 1):
        block(f'shoe_{side}', (side * 3.4, -3, 1.2), (4.4, 5.2, 2.4), coll, 'shoe', bevel=0.8)
        ellipsoid(f'sleeve_{side}', (side * 9, 0, 32), (3.6, 3.6, 3.4), coll, 'blouse')
    capsule_between('arm_throw', SHOULDER_THROW, THROW_HAND, 2.5, coll, 'blouse', radius_end=2.1)
    capsule_between('arm_free', SHOULDER_FREE, (-10.5, -1.5, 25), 2.5, coll, 'blouse', radius_end=2.1)
    ellipsoid('hand_free', (-10.8, -1.8, 23.2), (2, 2, 2.2), coll, 'skin')


def build_pouches(coll):
    block('pouch', (-8.2, -3.6, 18.5), (3.4, 2.4, 4), coll, 'pouch', bevel=0.6)
    for i, x in enumerate((-9.2, -7.2)):
        capsule_between(f'vial_{i}', (x, -4.4, 20), (x, -4.4, 23), 0.8, coll, 'potion')


def build_flask(coll, hand_coll):
    cx, cy, cz = FLASK_CENTER
    ellipsoid('flask_body', FLASK_CENTER, (FLASK_RADIUS, FLASK_RADIUS, FLASK_RADIUS), coll, 'glass')
    ellipsoid('flask_potion', (cx, cy - 0.6, cz - 0.4), (3.1, 3.1, 2.9), coll, 'potion')
    capsule_between('flask_neck', (cx, cy, cz + 2), (cx, cy, cz + 4.4), 0.9, coll, 'glass')
    ellipsoid('flask_cork', (cx, cy, cz + 4.8), (1, 1, 0.8), coll, 'cork', segments=12)
    ellipsoid('hand_throw', THROW_HAND, (2, 2, 2.2), hand_coll, 'skin')


def build_cloud(name, puffs, coll):
    for i, (center, radius) in enumerate(puffs):
        ellipsoid(f'{name}_{i}', center, (radius, radius * 0.8, radius * 0.8), coll, 'cloud', segments=16)


def cloud_names(name, puffs):
    return [f'{name}_{i}' for i in range(len(puffs))]


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_pouches(colls['secundario'])
    build_flask(colls['arma'], colls['mao'])
    build_cloud('cloud_small', CLOUD_SMALL, colls['secundario'])
    build_cloud('cloud_big', CLOUD_BIG, colls['secundario'])
    return colls
