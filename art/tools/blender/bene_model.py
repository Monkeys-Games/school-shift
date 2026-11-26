import math

import bpy

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hair': 'Wwv', 'skin': 'smj', 'robe': 'aBb', 'scapular': 'CCc', 'gold': 'Yyz', 'rope': 'Ccc',
        'sandal': 'Bbd', 'wood': 'Bbd', 'steel': 'Wwv', 'tool_grip': 'RRr',
    },
    'futuro': {
        'hair': 'Wwv', 'skin': 'smj', 'robe': 'wv6', 'scapular': '123', 'gold': '+%%', 'rope': '744',
        'sandal': '544', 'wood': '612', 'steel': '+88', 'tool_grip': '99!',
    },
}

STAFF_X = -12
STAFF_Y = -3.2
STAFF_TOP_Z = 49
HEAD_CENTER = (STAFF_X, STAFF_Y, 53)
HAND_Z = 27
SHOULDER_STAFF = (-8.5, 0, 33)
SHOULDER_FREE = (8.5, 0, 33)
BLESS_GLOW = 'bless_glow'
SMEAR_RADIUS = 20
SMEAR_THICKNESS = 1.3
SMEAR_SWEEP = (-35, 55)
SIDE_SMEAR_SWEEP = (-40, 55)
SIDE_SMEAR_X = 17
SMEAR_PARTS = ['smear_front', 'smear_side']
TOGGLED_PARTS = [BLESS_GLOW] + SMEAR_PARTS


def build_head(coll):
    ellipsoid('face', (0, -6.5, 44), (7, 5, 7), coll, 'skin')
    ellipsoid('hair', (0, 2, 48.5), (10, 8.5, 8.5), coll, 'hair')
    ellipsoid('hair_top', (0, -2, 53.5), (8.2, 5.6, 3.6), coll, 'hair')
    for side in (-1, 1):
        ellipsoid(f'hair_side_{side}', (side * 7.6, -1, 46), (2.6, 4, 4.4), coll, 'hair')
    ellipsoid('beard', (0, -8.6, 38.8), (4.6, 2.6, 2.8), coll, 'hair')
    ellipsoid('mustache', (0, -10.8, 41.6), (3.2, 1.1, 0.9), coll, 'hair')


def build_body(coll):
    tapered('robe', (0, 0, 18.5), 8, 11, 31, coll, 'robe', scale_y=0.72)
    tapered('bodice', (0, 0, 31), 9, 8.5, 8, coll, 'robe', scale_y=0.75)
    block('scapular', (0, -6.6, 22), (5.6, 1, 24), coll, 'scapular')
    for x in (-1.6, 1.6):
        block(f'scapular_cross_v_{x}', (x, -7.2, 29), (0.8, 0.5, 4), coll, 'gold')
        block(f'scapular_cross_h_{x}', (x, -7.2, 29.6), (2.2, 0.5, 0.8), coll, 'gold')
    tapered('rope', (0, 0, 22), 8.8, 9, 1.6, coll, 'rope', scale_y=0.76)
    block('rope_tail', (1.5, -6.9, 17), (1.2, 0.6, 8), coll, 'rope')
    for side in (-1, 1):
        block(f'sandal_{side}', (side * 3.5, -3, 1.2), (4.5, 5, 2.4), coll, 'sandal', bevel=0.8)
    capsule_between('arm_staff', SHOULDER_STAFF, (-11.5, -2, HAND_Z + 0.5), 2.7, coll, 'robe', radius_end=2.3)
    capsule_between('arm_free', SHOULDER_FREE, (10.5, -1.5, 26), 2.7, coll, 'robe', radius_end=2.3)
    ellipsoid('hand_free', (10.8, -1.8, 24.2), (2, 2, 2.2), coll, 'skin')


def build_tools(coll):
    capsule_between('tool_ring', (11.6, -2.6, 21), (11.6, -2.6, 17), 1.6, coll, 'steel', radius_end=1.6)
    block('tool_wrench', (10.6, -3.8, 14), (1.2, 0.8, 6), coll, 'steel')
    block('tool_pliers', (12.6, -3.8, 14.5), (1.2, 0.8, 5), coll, 'tool_grip')


def build_staff(coll, hand_coll):
    capsule_between('staff_shaft', (STAFF_X, STAFF_Y, 2.5), (STAFF_X, STAFF_Y, STAFF_TOP_Z), 1.0, coll, 'wood')
    for label, z in (('low', 12), ('high', 40)):
        ellipsoid(f'staff_band_{label}', (STAFF_X, STAFF_Y, z), (1.4, 1.4, 0.8), coll, 'gold', segments=12)
    ellipsoid('staff_head', HEAD_CENTER, (2.6, 2, 4), coll, 'gold')
    ellipsoid(BLESS_GLOW, HEAD_CENTER, (5, 5, 5), coll, 'gold', segments=16).hide_render = True
    ellipsoid('hand_staff', (STAFF_X, STAFF_Y - 0.3, HAND_Z), (2.3, 2.3, 2.5), hand_coll, 'skin')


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
    x, y, z = SHOULDER_STAFF
    smear_arc('smear_front', coll, (x, y - 7, z), (1, 0), SMEAR_SWEEP)
    smear_arc('smear_side', coll, (SIDE_SMEAR_X, y, z), (0, -1), SIDE_SMEAR_SWEEP)


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_tools(colls['secundario'])
    build_staff(colls['arma'], colls['mao'])
    build_smears(colls['arma'])
    return colls
