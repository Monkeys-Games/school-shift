import math

import bpy

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'hair': 'eiI', 'skin': 'TSs', 'cap': 'RRr', 'band': 'Yyz', 'feather': 'CCc', 'red': 'RRr',
        'yellow': 'XxQ', 'ruff': 'CCc', 'pants': 'bdd', 'boot': 'aBb', 'lute': 'aBb', 'wood': 'Bbd',
        'string': 'CCC',
    },
    'futuro': {
        'hair': 'eiI', 'skin': 'TSs', 'cap': '123', 'band': '+==', 'feather': '+==', 'red': '123',
        'yellow': '5!4', 'ruff': 'wv6', 'pants': '233', 'boot': '544', 'lute': '612', 'wood': '233',
        'string': '+==',
    },
}

SHOULDER_NECK = (-9.4, 0.5, 37.5)
SHOULDER_STRUM = (9.4, 0.5, 37.5)
LUTE_CENTER = (5, -7.5, 21)
NECK_HAND = (-10, -7, 31)
STRUM_HAND = (6.5, -10, 22)
LUTE_TILT = 40
NOTE = 'note_glow'
WAVE_THICKNESS = 0.8
FRONT_WAVES = {'wave_front_near': 11, 'wave_front_far': 16}
SIDE_WAVES = {'wave_side_near': 5, 'wave_side_far': 10}
SIDE_WAVE_CENTER = (5, -12, 25)
FRONT_WAVE_SWEEPS = ((45, 135), (225, 315))
SIDE_WAVE_SWEEP = (40, 140)
WAVE_PARTS = list(FRONT_WAVES) + list(SIDE_WAVES)
TOGGLED_PARTS = [NOTE] + WAVE_PARTS


def build_head(coll):
    ellipsoid('face', (0, -7.5, 46), (7, 4.5, 6.8), coll, 'skin')
    ellipsoid('hair', (0, 1, 46), (12, 9, 8.6), coll, 'hair')
    for side in (-1, 1):
        ellipsoid(f'curls_{side}', (side * 9.5, -2, 44), (4.2, 5.5, 6), coll, 'hair')
    tapered('cap_brim', (0, 0, 53), 12.5, 12.5, 1.6, coll, 'cap', scale_y=0.9)
    tapered('cap_crown', (0, 1, 55.8), 6.5, 9.5, 4.6, coll, 'cap', scale_y=0.9)
    tapered('cap_band', (0, 1, 54.6), 9.6, 9.6, 1.6, coll, 'band', scale_y=0.92)
    capsule_between('feather', (6, 4, 55), (10.5, 6.5, 58.4), 1.3, coll, 'feather', radius_end=0.5)


def build_body(coll):
    block('torso_red', (-3.8, 0.5, 30), (8, 9, 18), coll, 'red', bevel=2)
    block('torso_yellow', (3.8, 0.5, 30), (8, 9, 18), coll, 'yellow', bevel=2)
    tapered('ruff', (0, 0.5, 38.5), 8.6, 9.6, 3, coll, 'ruff', scale_y=0.9)
    block('belt', (0, 0.5, 22), (16.4, 10, 2), coll, 'pants', bevel=0.6)
    tapered('hips_cloth', (0, 0.5, 18.5), 8.2, 8.6, 5, coll, 'yellow', scale_y=0.62)
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 3.4
        capsule_between(f'thigh_{label}', (x, 0.5, 16), (x, 0.5, 11), 2.8, coll, 'pants')
        tapered(f'boot_{label}', (x, 0.5, 6.5), 3, 2.8, 9, coll, 'boot', scale_y=1.0)
        tapered(f'cuff_{label}', (x, 0.5, 11), 3.3, 3.3, 2, coll, 'boot')
        block(f'foot_{label}', (x + side * 0.4, -0.6, 1.5), (7, 8.5, 3), coll, 'boot', bevel=1.2)
    capsule_between('arm_neck', SHOULDER_NECK, (NECK_HAND[0], NECK_HAND[1] + 1.5, NECK_HAND[2] + 1), 2.3, coll, 'red', radius_end=1.9)
    capsule_between('arm_strum', SHOULDER_STRUM, (STRUM_HAND[0] + 1, STRUM_HAND[1] + 2, STRUM_HAND[2] + 2), 2.3, coll, 'yellow', radius_end=1.9)


def build_lute(coll, hand_coll):
    cx, cy, cz = LUTE_CENTER
    tilt = math.radians(LUTE_TILT)
    ellipsoid('lute_body', LUTE_CENTER, (7, 2.4, 8), coll, 'lute')
    ellipsoid('lute_hole', (cx - 0.6, cy - 2.1, cz + 1), (1.6, 0.4, 1.6), coll, 'wood', segments=12)
    neck_end = (cx - 19 * math.sin(tilt), cy, cz + 19 * math.cos(tilt))
    capsule_between('lute_neck', (cx - 3 * math.sin(tilt), cy - 1, cz + 3 * math.cos(tilt)), neck_end, 1.1, coll, 'wood')
    block('lute_head', neck_end, (3, 1.6, 4), coll, 'wood', bevel=0.4, rotation=(0, -tilt, 0))
    capsule_between('lute_string', (cx + 1.5 * math.sin(tilt), cy - 2.4, cz - 4 * math.cos(tilt)), neck_end, 0.25, coll, 'string')
    ellipsoid(NOTE, (cx - 1, cy - 4, cz + 6), (3.5, 1, 3.5), coll, 'band', segments=16).hide_render = True
    ellipsoid('hand_neck', NECK_HAND, (2, 2, 2.2), coll, 'skin')
    ellipsoid('hand_strum', STRUM_HAND, (2, 2, 2.2), hand_coll, 'skin')


def wave_arc(name, coll, center, radius, sweeps, axis=(1, 0)):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = WAVE_THICKNESS
    curve.bevel_resolution = 1
    cx, cy, cz = center
    steps = 10
    for start, end in sweeps:
        spline = curve.splines.new('POLY')
        spline.points.add(steps - 1)
        for i, point in enumerate(spline.points):
            angle = math.radians(start + (end - start) * i / (steps - 1))
            reach = math.sin(angle) * radius
            point.co = (cx + axis[0] * reach, cy + axis[1] * reach, cz + math.cos(angle) * radius, 1)
    obj = bpy.data.objects.new(name, curve)
    coll.objects.link(obj)
    obj.data.materials.append(bpy.data.materials['band'])
    obj.hide_render = True
    return obj


def build_waves(coll):
    cx, cy, cz = LUTE_CENTER
    for name, radius in FRONT_WAVES.items():
        wave_arc(name, coll, (cx, cy - 6, cz), radius, FRONT_WAVE_SWEEPS)
    for name, radius in SIDE_WAVES.items():
        wave_arc(name, coll, SIDE_WAVE_CENTER, radius, (SIDE_WAVE_SWEEP,), axis=(0, -1))


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    build_lute(colls['arma'], colls['mao'])
    build_waves(colls['secundario'])
    return colls
