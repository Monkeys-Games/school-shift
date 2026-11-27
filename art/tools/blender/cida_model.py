import math

import bpy

from model_kit import block, boolean_cut, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hair': 'Wwv', 'fur': 'WWw', 'skin': 'TSs', 'cape': 'Ggq', 'tunic': 'WCc', 'tabard': 'RRr',
        'gold': 'Yyy', 'leather': 'aBb', 'wood': 'Bbd', 'gem': 'RRr', 'shield': 'WCc',
    },
    'futuro': {
        'hair': 'Wwv', 'fur': 'wv6', 'skin': 'TSs', 'cape': '544', 'tunic': '123', 'tabard': '744',
        'gold': '+88', 'leather': '233', 'wood': '123', 'gem': '+88', 'shield': '+88',
    },
}

SHIELD_OUTLINE = [(-6, 11), (6, 11), (6.5, 4), (6, -1), (3.5, -7), (0, -12), (-3.5, -7), (-6, -1), (-6.5, 4)]
SHIELD_CENTER = (12.5, -7, 23)
SCEPTRE_X = -12
SCEPTRE_Y = -3.2
SCEPTRE_HEAD_Z = 53.5
SHOULDER_SCEPTRE = (-8.5, 0, 33)
SMEAR_RADIUS = 20
SMEAR_THICKNESS = 1.3
SMEAR_SWEEP = (-35, 55)
SIDE_SMEAR_SWEEP = (-40, 55)
SIDE_SMEAR_X = 17
SMEAR_PARTS = ['smear_front', 'smear_side']
TOGGLED_PARTS = SMEAR_PARTS + ['block_flash']


def build_head(coll):
    ellipsoid('face', (0, -6.5, 44), (7, 5, 7), coll, 'skin')
    ellipsoid('hair', (0, 1.5, 46.5), (10.5, 9, 9), coll, 'hair')
    ellipsoid('bangs', (0, -6.6, 50.2), (7.6, 4, 3.2), coll, 'hair')
    for side in (-1, 1):
        ellipsoid(f'hair_side_{side}', (side * 7.6, -1, 42.5), (3.2, 5.5, 6), coll, 'hair')
    ellipsoid('bun', (0, 2.5, 55.5), (4, 4, 3.4), coll, 'hair')
    tapered('tiara', (0, 1.5, 53.5), 7.8, 7.8, 1.4, coll, 'gold', scale_y=0.9)
    for side in (-1, 1):
        ellipsoid(f'earring_{side}', (side * 7.3, -3.5, 39.5), (1.1, 1.1, 1.3), coll, 'gold', segments=12)


def build_cape(coll):
    cape = tapered('cape', (0, 1.5, 17.5), 9.5, 15, 34, coll, 'cape', scale_y=0.75)
    hem = tapered('cape_hem', (0, 1.5, 1.6), 15.3, 15.3, 2.4, coll, 'fur', scale_y=0.77)
    opening = tapered('cape_opening', (0, -10, 17), 5, 10, 40, coll, 'cape')
    boolean_cut(cape, opening)
    hem_cut = hem.modifiers.new('cut', 'BOOLEAN')
    hem_cut.operation = 'DIFFERENCE'
    hem_cut.object = opening


def build_body(coll):
    tapered('tunic', (0, 0, 17), 7, 9.5, 34, coll, 'tunic', scale_y=0.7)
    block('tabard', (0, -6.2, 18), (5.5, 1, 26), coll, 'tabard')
    block('tabard_cross_vertical', (0, -6.8, 24), (1.6, 0.6, 9), coll, 'gold')
    block('tabard_cross_horizontal', (0, -6.8, 26), (5, 0.6, 1.6), coll, 'gold')
    ellipsoid('stole', (0, 0.5, 33.8), (13.5, 9, 5.2), coll, 'fur')
    ellipsoid('brooch_ring', (0, -7.6, 34.5), (2.4, 0.8, 2.6), coll, 'gold', segments=16)
    ellipsoid('brooch_gem', (0, -8.2, 34.5), (1.6, 1, 1.8), coll, 'gem', segments=16)
    for side in (-1, 1):
        block(f'boot_{side}', (side * 3.5, -3, 1.2), (4.5, 5, 2.4), coll, 'leather', bevel=0.8)
    capsule_between('arm_sceptre', (-8.5, 0, 33), (-11.5, -2, 27.5), 2.6, coll, 'cape', radius_end=2.2)
    capsule_between('arm_shield', (8.5, 0, 33), (10.5, -3, 27.5), 2.6, coll, 'cape', radius_end=2.2)


def build_sceptre(coll, hand_coll):
    capsule_between('sceptre_shaft', (SCEPTRE_X, SCEPTRE_Y, 3), (SCEPTRE_X, SCEPTRE_Y, 49), 1.0, coll, 'wood')
    for label, z in (('low', 15), ('high', 40)):
        ellipsoid(f'sceptre_band_{label}', (SCEPTRE_X, SCEPTRE_Y, z), (1.4, 1.4, 0.8), coll, 'gold', segments=12)
    ellipsoid('sceptre_knob', (SCEPTRE_X, SCEPTRE_Y, 48.5), (1.7, 1.7, 1.3), coll, 'gold', segments=12)
    head = (SCEPTRE_X, SCEPTRE_Y, SCEPTRE_HEAD_Z)
    block('sceptre_star_vertical', head, (2, 1.4, 9), coll, 'gold', bevel=0.4)
    block('sceptre_star_horizontal', head, (8, 1.4, 2), coll, 'gold', bevel=0.4)
    block('sceptre_star_diagonal_a', head, (1.5, 1.2, 6), coll, 'gold', rotation=(0, math.radians(45), 0))
    block('sceptre_star_diagonal_b', head, (1.5, 1.2, 6), coll, 'gold', rotation=(0, math.radians(-45), 0))
    ellipsoid('sceptre_gem', (SCEPTRE_X, SCEPTRE_Y - 1, SCEPTRE_HEAD_Z), (1.3, 0.8, 1.3), coll, 'gem', segments=16)
    ellipsoid('glove', (SCEPTRE_X, SCEPTRE_Y - 0.3, 27), (2.6, 2.6, 2.8), hand_coll, 'leather')


def smear_arc(name, coll, center, sideways, sweep):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = SMEAR_THICKNESS
    curve.bevel_resolution = 1
    spline = curve.splines.new('POLY')
    start, end = sweep
    steps = 12
    spline.points.add(steps - 1)
    cx, cy, cz = center
    hx, hy = sideways
    for i, point in enumerate(spline.points):
        angle = math.radians(start + (end - start) * i / (steps - 1))
        reach = math.sin(angle) * SMEAR_RADIUS
        point.co = (cx + hx * reach, cy + hy * reach, cz + math.cos(angle) * SMEAR_RADIUS, 1)
    obj = bpy.data.objects.new(name, curve)
    coll.objects.link(obj)
    obj.data.materials.append(bpy.data.materials['gold'])
    obj.hide_render = True
    return obj


def build_smears(coll):
    x, y, z = SHOULDER_SCEPTRE
    smear_arc('smear_front', coll, (x, y - 7, z), (1, 0), SMEAR_SWEEP)
    smear_arc('smear_side', coll, (SIDE_SMEAR_X, y, z), (0, -1), SIDE_SMEAR_SWEEP)


def shield_curve(name, coll, material, filled):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '2D' if filled else '3D'
    spline = curve.splines.new('POLY')
    spline.points.add(len(SHIELD_OUTLINE) - 1)
    for point, (x, z) in zip(spline.points, SHIELD_OUTLINE):
        point.co = (x, z, 0, 1)
    spline.use_cyclic_u = True
    if filled:
        curve.fill_mode = 'BOTH'
        curve.extrude = 0.5
    else:
        curve.bevel_depth = 0.8
        curve.bevel_resolution = 1
    obj = bpy.data.objects.new(name, curve)
    coll.objects.link(obj)
    obj.rotation_euler = (math.radians(90), 0, 0)
    x, y, z = SHIELD_CENTER
    obj.location = (x, y - (0 if filled else 0.6), z)
    obj.data.materials.append(bpy.data.materials[material])
    return obj


def build_shield(coll):
    shield_curve('shield_face', coll, 'shield', True)
    shield_curve('shield_border', coll, 'gold', False)
    x, y, z = SHIELD_CENTER
    block('shield_cross_vertical', (x, y - 0.8, z + 1), (1.6, 0.5, 15), coll, 'gold')
    block('shield_cross_horizontal', (x, y - 0.8, z + 4), (8, 0.5, 1.6), coll, 'gold')
    ellipsoid('shield_gem', (x, y - 1.2, z + 4), (1.3, 0.6, 1.3), coll, 'gem', segments=16)
    ellipsoid('block_flash', (x, y - 2, z + 4), (4, 1, 4), coll, 'gold', segments=16).hide_render = True


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_cape(colls['corpo'])
    build_body(colls['corpo'])
    build_sceptre(colls['arma'], colls['mao'])
    build_smears(colls['arma'])
    build_shield(colls['secundario'])
    return colls
