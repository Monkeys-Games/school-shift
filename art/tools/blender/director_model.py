import math

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

BASE_MATERIALS = {
    'shell': '612', 'shell_dark': '233', 'suit': 'Wwv', 'skin': 'TSs', 'hair': '233',
    'visor': '043', 'joint': '233', 'metal': '612',
}
GEAR_LIGHTS = {'f1': '9Mp', 'f2': 'FfE', 'f3': '=Rr'}
GEARS = tuple(GEAR_LIGHTS)

BODY_SCALE = 2.0
CANVAS = 128
SHOULDER_MAIN = (12, 1, 34)
SHOULDER_OFF = (-12, 1, 34)
CANNON_PARTS = ['cannon', 'cannon_ring', 'cannon_muzzle']
EXHAUST_PARTS = ['exhaust_a', 'exhaust_b', 'flame_a', 'flame_b']
VENT_PARTS = ['vent_a', 'vent_b', 'steam_a', 'steam_b']


def build_pilot(coll):
    ellipsoid('head', (0, -1, 47), (5, 5, 5.6), coll, 'skin')
    ellipsoid('hair', (0, 0.2, 49.6), (5.8, 6, 4.6), coll, 'hair')
    for side in (-1, 1):
        capsule_between(f'hair_lock_{side}', (side * 4.6, -1.5, 49), (side * 5, -1, 43), 1.6, coll, 'hair', radius_end=1)
    block('visor', (0, -5.4, 47.4), (8, 1.2, 2.4), coll, 'visor', bevel=0.4)
    block('visor_light', (0, -6.1, 47.4), (6, 0.4, 0.8), coll, 'light')
    tapered('collar', (0, -0.5, 41.5), 5, 6, 3, coll, 'suit')


def build_frame(coll):
    tapered('torso', (0, 1, 32), 12, 9, 16, coll, 'shell', scale_y=0.8)
    block('chest_core', (0, -6.6, 35), (8, 1.4, 10), coll, 'suit', bevel=1)
    block('tie', (0, -7.5, 35.5), (1.6, 0.6, 7), coll, 'light')
    ellipsoid('core_light', (0, -7.6, 27.5), (1.8, 0.8, 1.6), coll, 'light', segments=12)
    block('backpack', (0, 9.5, 34), (14, 5, 12), coll, 'shell_dark', bevel=1.4)
    block('waist', (0, 1, 22.5), (16, 12, 3.4), coll, 'joint', bevel=0.8)
    for side, label in ((-1, 'a'), (1, 'b')):
        x = side * 5.6
        capsule_between(f'thigh_{label}', (x, 1, 20), (x, 0, 11), 3.6, coll, 'shell')
        ellipsoid(f'knee_{label}', (x, -1.4, 11), (3.2, 3, 2.8), coll, 'joint', segments=16)
        capsule_between(f'shin_{label}', (x, 0, 11), (x, 0, 4), 3.4, coll, 'shell_dark', radius_end=3)
        block(f'foot_{label}', (x, -2, 1.8), (7, 10, 3.6), coll, 'shell', bevel=1.2)
        block(f'knee_light_{label}', (x, -4.2, 11), (2, 0.4, 0.8), coll, 'light')
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        ellipsoid(f'pauldron_{label}', (shoulder[0], shoulder[1], shoulder[2] + 1), (5.4, 5.4, 4.4), coll, 'shell', segments=16)
        block(f'pauldron_light_{label}', (shoulder[0], shoulder[1] - 5, shoulder[2] + 1.5), (4.5, 0.6, 1), coll, 'light')
        elbow = (shoulder[0] + side * 1, -0.5, 26)
        capsule_between(f'upper_arm_{label}', shoulder, elbow, 2.4, coll, 'joint')
        capsule_between(f'forearm_{label}', elbow, (elbow[0], -2.5, 19), 3.4, coll, 'shell', radius_end=3)
        ellipsoid(f'hand_{label}', (elbow[0], -2.8, 17.6), (2.8, 2.8, 2.6), coll, 'shell_dark', segments=16)


def build_cannon(coll):
    x = SHOULDER_MAIN[0] + 1
    capsule_between('cannon', (x, -1, 21), (x, -9, 21), 2, coll, 'metal')
    tapered('cannon_ring', (x, -6, 21), 2.6, 2.6, 1.2, coll, 'light')
    __import__('bpy').data.objects['cannon_ring'].rotation_euler = (math.radians(90), 0, 0)
    ellipsoid('cannon_muzzle', (x, -9.4, 21), (1.4, 0.6, 1.4), coll, 'light', segments=12)


def build_exhaust(coll):
    for side, label in ((-1, 'a'), (1, 'b')):
        capsule_between(f'exhaust_{label}', (side * 4, 12, 40), (side * 4, 13, 46), 1.6, coll, 'metal')
        capsule_between(f'flame_{label}', (side * 4, 13, 46.5), (side * 4.4, 14, 51), 1.4, coll, 'light', radius_end=0.3)


def build_vents(coll):
    for side, label in ((-1, 'a'), (1, 'b')):
        block(f'vent_{label}', (side * 9, 4, 31), (2, 6, 8), coll, 'light', bevel=0.3)
        ellipsoid(f'steam_{label}', (side * 10, 9, 44), (2.6, 2.6, 3.4), coll, 'suit', segments=12)


def build(era='futuro', gear='f1'):
    create_materials({**BASE_MATERIALS, 'light': GEAR_LIGHTS[gear]})
    colls = reset_scene()
    build_pilot(colls['corpo'])
    build_frame(colls['corpo'])
    build_cannon(colls['arma'])
    if gear in ('f2', 'f3'):
        build_exhaust(colls['corpo'])
    if gear == 'f3':
        build_vents(colls['corpo'])
    return colls
