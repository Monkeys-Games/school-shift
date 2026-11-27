from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hair': 'eiI', 'skin': 'Ssk', 'band': 'CCc', 'gi': 'NnB', 'belt': '123', 'wrap': 'CCc',
        'pants': 'Ccc', 'sash': 'RRr', 'impact': 'WWw', 'bionic': 'NnB', 'bionic_fist': 'CCc',
    },
    'futuro': {
        'hair': 'eiI', 'skin': 'Ssk', 'band': '+RR', 'gi': '123', 'belt': 'RRr', 'wrap': '544',
        'pants': '233', 'sash': 'RRr', 'impact': '+RR', 'bionic': 'wv6', 'bionic_fist': '+wv',
    },
}

SHOULDER_MAIN = (10.5, 0.5, 35)
SHOULDER_OFF = (-10.5, 0.5, 35)
FIST_MAIN = (11, -5, 24)
FIST_OFF = (-11, -5, 24)
IMPACT_PARTS = ['impact_h', 'impact_v']
TOGGLED_PARTS = IMPACT_PARTS


def build_head(coll):
    ellipsoid('face', (0, -6, 44.5), (7.2, 5.4, 7.2), coll, 'skin')
    ellipsoid('hair', (0, 2.5, 49), (8.4, 7.2, 6.6), coll, 'hair')
    tapered('headband', (0, -0.6, 50.6), 8.4, 8.6, 2, coll, 'band', scale_y=0.9)
    capsule_between('band_tail', (2, 7, 50.6), (5, 9.5, 46), 1.1, coll, 'band', radius_end=0.7)
    for side in (-1, 1):
        ellipsoid(f'ear_{side}', (side * 7.2, -2, 44), (1.4, 1.6, 2), coll, 'skin', segments=12)


def build_body(coll):
    capsule_between('neck', (0, -0.5, 34), (0, -1, 39), 3.4, coll, 'skin')
    block('torso', (0, 0.5, 29.5), (19, 10, 14), coll, 'gi', bevel=2.4)
    block('gi_open', (0, -4.6, 31.5), (4, 1, 8), coll, 'skin', bevel=0.4)
    block('belt', (0, 0.5, 22.4), (17, 10.6, 2.4), coll, 'belt', bevel=0.6)
    block('belt_knot', (2.5, -5.3, 22), (2.4, 1, 2.4), coll, 'belt', bevel=0.4)
    capsule_between('belt_tail', (2.5, -5.6, 21), (3.5, -5.8, 16.5), 0.8, coll, 'belt')
    tapered('hips_cloth', (0, 0.5, 18.5), 8.4, 9, 5, coll, 'pants', scale_y=0.64)
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 3.8
        capsule_between(f'thigh_{label}', (x, 0.5, 16), (x, 0.5, 11), 3.2, coll, 'pants')
        tapered(f'boot_{label}', (x, 0.5, 6.5), 3.2, 2.6, 9, coll, 'wrap', scale_y=1.0)
        tapered(f'cuff_{label}', (x, 0.5, 11), 3.4, 3.4, 2, coll, 'pants')
        block(f'foot_{label}', (x + side * 0.4, -0.6, 1.5), (6.4, 8, 3), coll, 'skin', bevel=1.2)
    capsule_between('arm_main', SHOULDER_MAIN, (FIST_MAIN[0], FIST_MAIN[1] + 2, FIST_MAIN[2] + 2), 3, coll, 'bionic', radius_end=2.6)
    capsule_between('arm_off', SHOULDER_OFF, (FIST_OFF[0], FIST_OFF[1] + 2, FIST_OFF[2] + 2), 3, coll, 'gi', radius_end=2.6)


def build_fists(main_coll, off_coll):
    ellipsoid('fist_main', FIST_MAIN, (3, 3, 3), main_coll, 'bionic_fist')
    ellipsoid('fist_off', FIST_OFF, (3, 3, 3), off_coll, 'wrap')
    fx, fy, fz = FIST_MAIN
    block('impact_h', (fx, fy - 2, fz - 4), (9, 1, 1.4), main_coll, 'impact').hide_render = True
    block('impact_v', (fx, fy - 2, fz - 4), (1.4, 1, 9), main_coll, 'impact').hide_render = True


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_fists(colls['arma'], colls['secundario'])
    return colls
