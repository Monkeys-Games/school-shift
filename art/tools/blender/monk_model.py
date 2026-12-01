import bpy

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'robe': 'hUU', 'robe_dark': 'UU3', 'rope': 'Yyz', 'skin': 'skm', 'shadow': '233',
        'eye': 'XYF', 'wood': 'aBb', 'metal': 'xQz', 'light': 'XXY', 'star': 'YXy',
    },
    'futuro': {
        'robe': '612', 'robe_dark': '123', 'rope': '9Mp', 'skin': 'skm', 'shadow': '043',
        'eye': '%88', 'wood': '233', 'metal': '612', 'light': '%88', 'star': '+87',
    },
}

BODY_SCALE = 0.64
SHOULDER_MAIN = (7.5, 0.5, 37)
SHOULDER_OFF = (-7.5, 0.5, 37)
STAR_PARTS = [f'star_{i}' for i in range(3)]
HEAD_PARTS = ['hood', 'hood_rim', 'face', 'eye_-1', 'eye_1']
ROBE_PARTS = ['robe', 'robe_hem', 'chest', 'belt', 'belt_knot']
ARM_PARTS = {label: [f'sleeve_{label}', f'cuff_{label}', f'hand_{label}'] for label in ('main', 'off')}
FOOT_PARTS = ['foot_a', 'foot_b']


def build_head(coll):
    ellipsoid('hood', (0, 1, 46), (7.5, 8, 8.5), coll, 'robe')
    tapered('hood_rim', (0, -5.2, 45), 5.6, 5.6, 1.6, coll, 'robe_dark')
    bpy.data.objects['hood_rim'].rotation_euler = (1.5708, 0, 0)
    ellipsoid('face', (0, -5.6, 44.6), (4.4, 1.6, 4.8), coll, 'shadow')
    for side in (-1, 1):
        ellipsoid(f'eye_{side}', (side * 1.9, -7.9, 45.4), (1.1, 0.6, 0.9), coll, 'eye', segments=12)
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 5, 0, 58 + (i % 2) * 2), (1.2, 1.2, 1.2), coll, 'star', segments=10)


def build_body(coll):
    tapered('robe', (0, 0.5, 19), 6.5, 10.5, 30, coll, 'robe', scale_y=0.8)
    tapered('robe_hem', (0, 0.5, 4.6), 10.6, 11.2, 2.4, coll, 'robe_dark', scale_y=0.8)
    ellipsoid('chest', (0, 0.5, 34), (7.4, 6, 5.5), coll, 'robe')
    tapered('belt', (0, 0.5, 26), 7.8, 7.8, 1.6, coll, 'rope', scale_y=0.8)
    capsule_between('belt_knot', (2.5, -6, 26), (3.4, -6.4, 19), 0.8, coll, 'rope')
    for side, label in ((-1, 'a'), (1, 'b')):
        block(f'foot_{label}', (side * 3.2, -2.6, 1.4), (3.2, 5.4, 2.4), coll, 'robe_dark', bevel=0.8)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        cuff = (shoulder[0] + side * 2, -2, 26)
        capsule_between(f'sleeve_{label}', shoulder, cuff, 2.2, coll, 'robe', radius_end=3)
        tapered(f'cuff_{label}', cuff, 3.1, 3.1, 1.2, coll, 'robe_dark')
        ellipsoid(f'hand_{label}', (cuff[0], -2.4, 24.2), (1.6, 1.6, 1.7), coll, 'skin', segments=16)


def build_staff(coll):
    x = SHOULDER_MAIN[0] + 2
    capsule_between('staff', (x, -2.6, 4), (x, -2.6, 50), 0.8, coll, 'wood')
    capsule_between('staff_hook', (x, -2.6, 50), (x + 4, -2.6, 53), 0.7, coll, 'wood')
    block('lantern', (x + 4, -2.6, 48.5), (3.4, 3.4, 4.4), coll, 'metal', bevel=0.4)
    ellipsoid('lantern_light', (x + 4, -3.8, 48.5), (1.8, 1.4, 2.4), coll, 'light', segments=12)


def build_tablet(coll):
    x = SHOULDER_MAIN[0] + 2
    block('staff', (x - 1, -5, 24), (6, 0.8, 8), coll, 'wood', bevel=0.3)
    block('lantern', (x - 1, -5.6, 24.4), (5, 0.4, 6.4), coll, 'light')
    capsule_between('staff_hook', (x - 1, -4, 28), (x - 1, -1, 52), 0.3, coll, 'metal')
    ellipsoid('lantern_light', (x - 1, -1, 53), (1.2, 1.2, 1.2), coll, 'light', segments=12)


TOOL_PARTS = ['staff', 'staff_hook', 'lantern', 'lantern_light']
BUILDERS = {'passado': build_staff, 'futuro': build_tablet}


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    build_head(colls['corpo'])
    build_body(colls['corpo'])
    BUILDERS[era](colls['corpo'])
    for name in STAR_PARTS:
        bpy.data.objects[name].hide_render = True
    return colls
