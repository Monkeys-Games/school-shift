import math

import bpy

from model_kit import block, boolean_cut, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hood': 'aBb', 'hair': 'eiI', 'skin': 'TSs', 'mask': 'RRr', 'shirt': 'CCc', 'vest': 'Bbd',
        'strap': 'bdd', 'belt': 'bdd', 'gold': 'Yyz', 'pants': 'bdd', 'boot': 'aBb', 'pouch': 'aBb',
        'steel': 'Wwv', 'grip': 'bdd',
    },
    'futuro': {
        'hood': '544', 'hair': 'eiI', 'skin': 'TSs', 'mask': '%%Z', 'shirt': 'wv6', 'vest': '123',
        'strap': '%%Z', 'belt': '233', 'gold': '+%%', 'pants': '233', 'boot': '544', 'pouch': '744',
        'steel': '+==', 'grip': '233',
    },
}

SHOULDER_MAIN = (-9.4, 0.5, 37.5)
SHOULDER_OFF = (9.4, 0.5, 37.5)
HAND_MAIN = (-12, -3, 25.5)
HAND_OFF = (12, -3, 25.5)
BLADE_LENGTH = 12
SLASH_RADIUS = 15
SLASH_THICKNESS = 1.2
SLASH_SWEEP = (-60, 70)
SIDE_SLASH_X = 15
SLASH_PARTS = ['slash_front', 'slash_side']
TOGGLED_PARTS = SLASH_PARTS


def build_head(coll):
    hood = ellipsoid('hood', (0, 0.5, 47.5), (11.2, 10.5, 10.4), coll, 'hood')
    capsule_between('hood_tip', (0, 3.5, 54.5), (0, 6, 58.6), 2.8, coll, 'hood', radius_end=0.5)
    opening = ellipsoid('hood_opening', (0, -11.5, 46.5), (7.4, 6, 7), coll, 'hood')
    boolean_cut(hood, opening)
    ellipsoid('face', (0, -8, 46.5), (7, 4, 6.6), coll, 'skin')
    ellipsoid('fringe', (0, -9.2, 52), (6.8, 2.6, 1.8), coll, 'hair')
    ellipsoid('mask', (0, -9.8, 42.2), (7.4, 3.6, 3.2), coll, 'mask')
    capsule_between('mask_knot', (6.2, -7, 42.5), (8.4, -5, 40), 1.4, coll, 'mask', radius_end=1)
    tapered('collar', (0, 0.5, 38.5), 8.2, 9.6, 4, coll, 'shirt', scale_y=0.85)


def build_body(coll):
    block('torso', (0, 0.5, 30), (16, 9, 18), coll, 'shirt', bevel=2.5)
    block('vest', (0, 0.5, 30.5), (13.6, 10.6, 15), coll, 'vest', bevel=1.5)
    block('strap', (0.5, -5.1, 30.5), (2, 0.8, 20), coll, 'strap', rotation=(0, math.radians(42), 0))
    block('belt', (0, 0.5, 22), (16.6, 10.8, 2), coll, 'belt', bevel=0.6)
    block('buckle', (0, -5.1, 22), (3.4, 0.6, 2), coll, 'gold')
    tapered('hips_cloth', (0, 0.5, 18.5), 8.2, 8.6, 5, coll, 'pants', scale_y=0.62)
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 3.4
        capsule_between(f'thigh_{label}', (x, 0.5, 16), (x, 0.5, 11), 2.8, coll, 'pants')
        tapered(f'boot_{label}', (x, 0.5, 6.5), 3, 2.8, 9, coll, 'boot', scale_y=1.0)
        tapered(f'cuff_{label}', (x, 0.5, 11), 3.3, 3.3, 2, coll, 'boot')
        block(f'foot_{label}', (x + side * 0.4, -0.6, 1.5), (7, 8.5, 3), coll, 'boot', bevel=1.2)
    capsule_between('arm_main', SHOULDER_MAIN, (HAND_MAIN[0], HAND_MAIN[1] + 0.5, HAND_MAIN[2] + 2.5), 2.3, coll, 'shirt', radius_end=1.9)
    capsule_between('arm_off', SHOULDER_OFF, (HAND_OFF[0], HAND_OFF[1] + 0.5, HAND_OFF[2] + 2.5), 2.3, coll, 'shirt', radius_end=1.9)


def build_pouch(coll):
    block('pouch', (-6.5, -4.6, 18.5), (5, 3.4, 4.4), coll, 'pouch', bevel=0.8)
    block('pouch_flap', (-6.5, -6.3, 20), (5.2, 0.6, 2), coll, 'belt')


def dagger(prefix, hand, direction, coll, hand_coll):
    hx, hy, hz = hand
    tip_z = hz + direction * (2.5 + BLADE_LENGTH)
    capsule_between(f'{prefix}_blade', (hx, hy, hz + direction * 2.5), (hx, hy, tip_z), 1.1, coll, 'steel', radius_end=0.3)
    block(f'{prefix}_guard', (hx, hy, hz + direction * 2), (4.2, 1.4, 1), coll, 'gold', bevel=0.3)
    capsule_between(f'{prefix}_grip', (hx, hy, hz + direction * 1.5), (hx, hy, hz - direction * 2), 0.9, coll, 'grip')
    ellipsoid(f'{prefix}_hand', (hx, hy - 0.3, hz), (2, 2, 2.2), hand_coll, 'skin')


def slash_arc(name, coll, center, sideways):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = SLASH_THICKNESS
    curve.bevel_resolution = 1
    spline = curve.splines.new('POLY')
    steps = 12
    spline.points.add(steps - 1)
    start, end = SLASH_SWEEP
    cx, cy, cz = center
    hx, hy = sideways
    for i, point in enumerate(spline.points):
        angle = math.radians(start + (end - start) * i / (steps - 1))
        reach = math.sin(angle) * SLASH_RADIUS
        point.co = (cx + hx * reach, cy + hy * reach, cz + math.cos(angle) * SLASH_RADIUS * 0.6, 1)
    obj = bpy.data.objects.new(name, curve)
    coll.objects.link(obj)
    obj.data.materials.append(bpy.data.materials['steel'])
    obj.hide_render = True
    return obj


def build_slashes(coll):
    slash_arc('slash_front', coll, (0, -12, 26), (1, 0))
    slash_arc('slash_side', coll, (SIDE_SLASH_X, -2, 26), (0, -1))


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_pouch(colls['corpo'])
    dagger('main', HAND_MAIN, 1, colls['arma'], colls['mao'])
    build_slashes(colls['arma'])
    dagger('off', HAND_OFF, -1, colls['secundario'], colls['secundario'])
    return colls
