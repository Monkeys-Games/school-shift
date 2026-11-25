import math

import bpy

from model_kit import block, boolean_cut, capsule_between, create_materials, ellipsoid, only_in, reset_scene, tapered

MATERIALS = {
    'passado': {
        'cloth': 'LGg', 'leather': 'aBb', 'boot': 'Bbd', 'belt': 'bdd', 'gold': 'Yyy',
        'skin': 'TSs', 'hair': 'eiI', 'wood': 'aBb', 'quiver': 'Bbd', 'shaft': 'Ccc',
        'fletch': 'RRr', 'clip': 'Wwv', 'cuff': 'aaB', 'string': 'CCC',
    },
    'futuro': {
        'cloth': '!54', 'leather': '744', 'boot': '544', 'belt': '444', 'gold': '+88',
        'skin': 'TSs', 'hair': 'eiI', 'wood': '544', 'quiver': '744', 'shaft': '++8',
        'fletch': '99!', 'clip': '+87', 'cuff': '887', 'string': '888',
    },
}


def build_head(coll):
    hood = ellipsoid('hood', (0, 0.5, 48), (12, 10.5, 10.9), coll, 'cloth')
    capsule_between('hood_tip', (0, 6, 55.5), (0, 11, 58.6), 3.2, coll, 'cloth', radius_end=0.6)
    opening = ellipsoid('hood_opening', (0, -11.5, 46.5), (7.2, 6, 6.8), coll, 'cloth')
    boolean_cut(hood, opening)
    ellipsoid('face', (0, -8, 46.5), (7, 4, 6.6), coll, 'skin')
    tapered('collar', (0, 0.5, 38.5), 8.2, 9.6, 4, coll, 'cloth', scale_y=0.85)


def build_body(coll):
    block('torso', (0, 0.5, 30), (16, 9, 18), coll, 'cloth', bevel=2.5)
    block('vest', (0, 0.5, 30.5), (13.6, 11, 15), coll, 'leather', bevel=1.5)
    block('strap', (0.5, -5.2, 30.5), (1.8, 0.8, 20), coll, 'belt', rotation=(0, math.radians(-42), 0))
    block('belt', (0, 0.5, 22), (16.6, 11, 2), coll, 'belt', bevel=0.6)
    block('buckle', (0, -5.2, 22), (3.4, 0.6, 2), coll, 'gold')
    tapered('skirt', (0, 0.5, 16.8), 8.2, 9.2, 8.6, coll, 'cloth', scale_y=0.62)
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 3.4
        capsule_between(f'thigh_{label}', (x, 0.5, 16), (x, 0.5, 11), 2.7, coll, 'boot')
        tapered(f'boot_{label}', (x, 0.5, 7), 2.9, 2.7, 10, coll, 'boot', scale_y=1.0)
        tapered(f'cuff_{label}', (x, 0.5, 11.6), 3.2, 3.2, 2.2, coll, 'cuff')
        block(f'foot_{label}', (x + side * 0.4, -0.6, 1.5), (7, 8.5, 3), coll, 'boot', bevel=1.2)
    only_in(capsule_between('arm_bow', (-9.2, 0.5, 37.5), (-18.5, -0.5, 29), 2.3, coll, 'cloth', radius_end=1.9), 'front')
    only_in(capsule_between('bracer_bow', (-17.2, -0.4, 30.2), (-19.2, -0.6, 28.4), 2.1, coll, 'boot'), 'front')
    only_in(capsule_between('arm_hang', (-9.4, 0.5, 37.5), (-9.8, -0.6, 27.5), 2.2, coll, 'cloth', radius_end=1.9), 'side')
    only_in(capsule_between('bracer_hang', (-9.8, -0.6, 28.8), (-9.9, -0.7, 26.6), 2.1, coll, 'boot'), 'side')
    only_in(ellipsoid('hand_hang', (-9.9, -0.8, 24.6), (1.9, 1.9, 2.1), coll, 'skin'), 'side')
    capsule_between('arm_free', (9.4, 0.5, 37.5), (10, 0.3, 27.5), 2.2, coll, 'cloth', radius_end=1.9)
    capsule_between('bracer_free', (10, 0.3, 28.8), (10.1, 0.3, 26.6), 2.1, coll, 'boot')
    ellipsoid('hand_free', (10.1, 0.2, 24.6), (1.9, 1.9, 2.1), coll, 'skin')


def build_bow(coll, hand_coll):
    curve = bpy.data.curves.new('bow_curve', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = 1.0
    curve.bevel_resolution = 2
    spline = curve.splines.new('BEZIER')
    spline.bezier_points.add(2)
    points = [(-15, -1, 58), (-23, -1, 31), (-15, -1, 4)]
    handles = [((-15.5, -1, 59), (-17.5, -1, 50)), ((-23, -1, 40), (-23, -1, 20)), ((-17.5, -1, 12), (-15.5, -1, 3))]
    for point, co, (left, right) in zip(spline.bezier_points, points, handles):
        point.co = co
        point.handle_left_type = 'FREE'
        point.handle_right_type = 'FREE'
        point.handle_left = left
        point.handle_right = right
    bow = bpy.data.objects.new('bow', curve)
    coll.objects.link(bow)
    bow.data.materials.append(bpy.data.materials['wood'])
    for label, z in (('top', 57.5), ('bottom', 4.5)):
        ellipsoid(f'bow_tip_{label}', (-15.3, -1, z), (1.3, 1.3, 1.4), coll, 'gold', segments=12)
    for label, z in (('top', 36.5), ('bottom', 23.5)):
        ellipsoid(f'bow_band_{label}', (-22.6, -1, z), (1.3, 1.3, 0.9), coll, 'gold', segments=12)
    build_string(coll)
    build_arrow(coll)
    ellipsoid('glove', (-21.8, -1.6, 29.5), (2.8, 2.6, 2.6), hand_coll, 'leather')


STRING_X = -13.5
STRING_TOP = (STRING_X, -1, 57)
STRING_MIDDLE = (STRING_X, -1, 31)
STRING_BOTTOM = (STRING_X, -1, 5)
DRAW_PULL = 6
NOCK = (STRING_X + DRAW_PULL, -1, 31)
TOGGLED_PARTS = ['arrow_shaft', 'arrow_head', 'arrow_fletch', 'release_smear', 'charge_glow', 'pierce_smear']


def build_string(coll):
    curve = bpy.data.curves.new('bow_string', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = 0.5
    curve.bevel_resolution = 1
    spline = curve.splines.new('POLY')
    spline.points.add(2)
    for point, co in zip(spline.points, (STRING_TOP, STRING_MIDDLE, STRING_BOTTOM)):
        point.co = (*co, 1)
    string = bpy.data.objects.new('bow_string', curve)
    coll.objects.link(string)
    string.data.materials.append(bpy.data.materials['string'])


def build_arrow(coll):
    tip_x = -31
    capsule_between('arrow_shaft', NOCK, (tip_x + 2, -1, 31), 0.5, coll, 'shaft')
    capsule_between('arrow_head', (tip_x + 2.5, -1, 31), (tip_x, -1, 31), 1.2, coll, 'clip', radius_end=0.2)
    capsule_between('arrow_fletch', (NOCK[0] - 0.5, -1, 31), (NOCK[0] - 3.5, -1, 31), 1.1, coll, 'fletch')
    capsule_between('release_smear', (-27, -1, 31), (-36, -1, 31), 0.7, coll, 'string')
    ellipsoid('charge_glow', (tip_x, -1, 31), (2.2, 2.2, 2.2), coll, 'gold', segments=12)
    capsule_between('pierce_smear', (-26, -1, 31), (-38, -1, 31), 1.7, coll, 'gold', radius_end=0.8)
    for name in TOGGLED_PARTS:
        bpy.data.objects[name].hide_render = True


def build_quiver(coll):
    depth = 6.5
    capsule_between('quiver', (11, depth, 39), (13, depth - 1, 20), 2.6, coll, 'quiver')
    capsule_between('quiver_rim', (10.9, depth, 39.8), (11.1, depth, 38.2), 2.9, coll, 'gold')
    capsule_between('quiver_band', (12, depth - 0.5, 30.4), (12.1, depth - 0.5, 29.2), 2.75, coll, 'gold')
    for index, (dx, top) in enumerate(((-1.2, 50), (0.4, 52), (1.8, 49))):
        start = (10.9 + dx * 0.6, depth, 39)
        end = (11.5 + dx * 1.6, depth + 2.5, top)
        capsule_between(f'shaft_{index}', start, end, 0.5, coll, 'shaft')
        capsule_between(f'fletch_{index}', (end[0] - 0.1, end[1] - 0.8, top - 3.6), end, 1.0, coll, 'fletch')


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_bow(colls['arma'], colls['mao'])
    build_quiver(colls['secundario'])
    return colls
