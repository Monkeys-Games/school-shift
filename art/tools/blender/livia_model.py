from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hair': 'eiI', 'skin': 'TSs', 'robe': 'MpP', 'gold': 'Yyz', 'leather': 'aBb', 'boot': 'Bbd',
        'wood': 'Bbd', 'orb': 'FfE', 'satchel': 'aBb',
    },
    'futuro': {
        'hair': 'eiI', 'skin': 'TSs', 'robe': '123', 'gold': '+99', 'leather': '744', 'boot': '544',
        'wood': '612', 'orb': '+87', 'satchel': '744',
    },
}

STAFF_X = -12
STAFF_Y = -3.2
STAFF_TOP_Z = 50
ORB_CENTER = (STAFF_X, STAFF_Y, 54)
ORB_RADIUS = 3.6
HAND_Z = 27
SHOULDER_STAFF = (-8.5, 0, 33)
SHOULDER_FREE = (8.5, 0, 33)
CAST_GLOW = 'cast_glow'
TOGGLED_PARTS = [CAST_GLOW]


def build_head(coll):
    ellipsoid('face', (0, -6.5, 44), (7, 5, 7), coll, 'skin')
    ellipsoid('hair', (0, 1.5, 46.5), (10.5, 9, 9.5), coll, 'hair')
    ellipsoid('bangs', (0, -6.4, 50), (7.8, 4, 3.6), coll, 'hair')
    for side in (-1, 1):
        ellipsoid(f'hair_side_{side}', (side * 7.8, -1.5, 41), (3.2, 5, 7.5), coll, 'hair')
    ellipsoid('hair_back', (0, 4.5, 37), (9, 5, 9), coll, 'hair')
    capsule_between('braid', (7.8, -4.5, 38), (8.8, -8.6, 25), 2.7, coll, 'hair', radius_end=2)
    ellipsoid('braid_tie', (8.8, -8.8, 25.8), (1.9, 1.9, 1.1), coll, 'gold', segments=12)
    ellipsoid('hairpin', (5.5, -6.2, 50.5), (1.2, 0.8, 1.2), coll, 'gold', segments=12)


def build_body(coll):
    tapered('robe', (0, 0, 18.5), 7.5, 11, 31, coll, 'robe', scale_y=0.72)
    tapered('bodice', (0, 0, 31), 8.5, 8, 8, coll, 'robe', scale_y=0.75)
    tapered('collar', (0, -0.5, 35), 5.6, 7.4, 2.4, coll, 'robe', scale_y=0.85)
    tapered('belt', (0, 0, 25), 8.6, 8.8, 2.2, coll, 'gold', scale_y=0.76)
    block('belt_tail', (-2, -6.6, 21.5), (1.6, 0.6, 5), coll, 'gold')
    tapered('hem', (0, 0, 4.2), 11, 11.1, 2.2, coll, 'gold', scale_y=0.73)
    for side in (-1, 1):
        block(f'boot_{side}', (side * 3.5, -3, 1.4), (4.5, 5, 2.8), coll, 'boot', bevel=0.8)
    capsule_between('arm_staff', SHOULDER_STAFF, (-11.5, -2, HAND_Z + 0.5), 2.6, coll, 'robe', radius_end=2.2)
    capsule_between('arm_free', SHOULDER_FREE, (10.5, -1.5, 26), 2.6, coll, 'robe', radius_end=2.2)
    ellipsoid('hand_free', (10.8, -1.8, 24.2), (2, 2, 2.2), coll, 'skin')


def build_satchel(coll):
    block('satchel', (11.5, -1, 19.5), (4.2, 3.4, 5), coll, 'satchel', bevel=0.7)
    block('satchel_flap', (11.5, -2.8, 21), (4.4, 0.6, 2.4), coll, 'boot')
    ellipsoid('satchel_clasp', (11.5, -3.2, 20.2), (0.9, 0.5, 0.9), coll, 'gold', segments=12)


def build_staff(coll, hand_coll):
    capsule_between('staff_shaft', (STAFF_X, STAFF_Y, 2.5), (STAFF_X, STAFF_Y, STAFF_TOP_Z), 1.0, coll, 'wood')
    for label, z in (('low', 12), ('high', 38)):
        ellipsoid(f'staff_band_{label}', (STAFF_X, STAFF_Y, z), (1.4, 1.4, 0.8), coll, 'gold', segments=12)
    tapered('staff_cup', (STAFF_X, STAFF_Y, STAFF_TOP_Z), 2.6, 1.2, 2, coll, 'gold')
    ellipsoid('staff_orb', ORB_CENTER, (ORB_RADIUS, ORB_RADIUS, ORB_RADIUS), coll, 'orb')
    ellipsoid(CAST_GLOW, ORB_CENTER, (5, 5, 5), coll, 'orb', segments=16).hide_render = True
    ellipsoid('hand_staff', (STAFF_X, STAFF_Y - 0.3, HAND_Z), (2.3, 2.3, 2.5), hand_coll, 'skin')


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_satchel(colls['secundario'])
    build_staff(colls['arma'], colls['mao'])
    return colls
