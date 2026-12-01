import bpy

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

PHASE_MATERIALS = {
    'f1': {
        'dust': 'WCc', 'dust_dark': 'Ccn', 'wood': 'aBb', 'wood_dark': 'Bbd', 'felt': '233', 'band': 'xQz',
        'eye': 'FfE', 'warm': 'WCc', 'cold': 'WCc', 'star': 'YXy',
    },
    'f2': {
        'dust': 'Wwv', 'dust_dark': 'w61', 'wood': '612', 'wood_dark': '123', 'felt': '043', 'band': '874',
        'eye': '+88', 'warm': 'Wwv', 'cold': 'Wwv', 'star': '+87', 'glitch': '9Mp',
    },
    'f3': {
        'dust': 'Wwv', 'dust_dark': 'w61', 'wood': '612', 'wood_dark': '123', 'felt': '233', 'band': 'w61',
        'eye': '+88', 'warm': 'FfE', 'cold': '875', 'star': 'YXy',
    },
    'f4': {
        'dust': 'Wwv', 'dust_dark': 'HhU', 'wood': 'HhU', 'wood_dark': 'hUU', 'felt': 'UU3', 'band': 'Wwv',
        'eye': 'WWw', 'warm': 'Wwv', 'cold': 'Wwv', 'star': 'YXy',
    },
}

BODY_SCALE = 3.0
CANVAS = 192
SHOULDER_MAIN = (11, 0.5, 38)
SHOULDER_OFF = (-11, 0.5, 38)
STAR_PARTS = [f'star_{i}' for i in range(3)]
HEAD_PARTS = ['eraser_wood', 'eraser_top', 'eraser_band', 'eraser_felt', 'eye_-1', 'eye_1', 'brow']
CHEST_PARTS = ['torso', 'chest_dust', 'shoulder_main', 'shoulder_off']
DUST_PARTS = ['dust_skirt', 'dust_swirl', 'dust_tail'] + [f'puff_{i}' for i in range(4)]
GLITCH_PARTS = ['glitch_0', 'glitch_1']
ARM_PARTS = {label: [f'arm_{label}', f'forearm_{label}', f'hand_{label}'] + [f'finger_{label}_{i}' for i in range(3)] for label in ('main', 'off')}
ARM_MATERIAL = {'main': 'cold', 'off': 'warm'}


def build_head(coll):
    block('eraser_wood', (0, 0.5, 48), (20, 10, 7), coll, 'wood', bevel=1.6)
    block('eraser_top', (0, 0.5, 52), (16, 7, 1.6), coll, 'wood_dark', bevel=0.6)
    block('eraser_band', (0, -4.8, 48.6), (20.4, 0.6, 2), coll, 'band')
    block('eraser_felt', (0, 0.5, 42.6), (21, 11, 4), coll, 'felt', bevel=0.8)
    block('brow', (0, -5.4, 44.8), (12, 0.6, 1), coll, 'felt')
    for side in (-1, 1):
        block(f'eye_{side}', (side * 4.6, -6, 42.8), (4, 0.8, 1.4), coll, 'eye', bevel=0.3)
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 8, 0, 60 + (i % 2) * 2), (1.6, 1.6, 1.6), coll, 'star', segments=10)


def build_body(coll):
    ellipsoid('torso', (0, 1, 31), (10, 7, 9.5), coll, 'dust')
    ellipsoid('chest_dust', (0, -3.6, 27), (6, 2.6, 4), coll, 'dust_dark')
    ellipsoid('dust_skirt', (0, 1, 19), (8.5, 6.5, 6), coll, 'dust')
    ellipsoid('dust_swirl', (0, 1, 12), (5.5, 4.5, 4.5), coll, 'dust_dark')
    ellipsoid('dust_tail', (0, 1, 6), (3, 3, 2.6), coll, 'dust_dark', segments=16)
    for i, (x, y, z, r) in enumerate(((-9, -2, 16, 3.2), (9, 2, 14, 2.8), (-5, 6, 10, 2.4), (6, -5, 9, 2.2))):
        ellipsoid(f'puff_{i}', (x, y, z), (r, r, r), coll, 'dust', segments=14)
    for label, shoulder in (('main', SHOULDER_MAIN), ('off', SHOULDER_OFF)):
        ellipsoid(f'shoulder_{label}', shoulder, (4.6, 4.6, 4.2), coll, ARM_MATERIAL[label])
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        elbow = (shoulder[0] + side * 3, -1, 28)
        wrist = (elbow[0] + side * 0.5, -3, 20)
        material = ARM_MATERIAL[label]
        capsule_between(f'arm_{label}', shoulder, elbow, 3.2, coll, material, radius_end=2.8)
        capsule_between(f'forearm_{label}', elbow, wrist, 2.8, coll, material, radius_end=3.2)
        ellipsoid(f'hand_{label}', wrist, (3.8, 3.4, 3.4), coll, material, segments=16)
        for i in range(3):
            fx = wrist[0] + (i - 1) * 1.6
            capsule_between(f'finger_{label}_{i}', (fx, wrist[1] - 1.5, wrist[2] - 2), (fx, wrist[1] - 2.6, wrist[2] - 5.4), 0.9, coll, material, radius_end=0.6)


def build_glitch(coll):
    block('glitch_0', (-13, -6, 34), (5, 0.6, 1.4), coll, 'glitch')
    block('glitch_1', (12, -6, 46), (6, 0.6, 1.2), coll, 'glitch')


def build(phase='f1'):
    create_materials(PHASE_MATERIALS[phase])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    hidden = list(STAR_PARTS)
    if phase == 'f2':
        build_glitch(colls['corpo'])
        hidden += GLITCH_PARTS
    for name in hidden:
        bpy.data.objects[name].hide_render = True
    return colls
