import bpy

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'coat': 'NnB', 'coat_dark': 'nbd', 'apron': 'CcN', 'skin': 'Ssk', 'hair': 'Wwv',
        'goggle': 'xQz', 'lens': 'JKZ', 'glass': 'JKZ', 'cork': 'aBb', 'spark': 'XFE', 'boot': 'bdI', 'star': 'YXy',
    },
    'futuro': {
        'coat': 'w61', 'coat_dark': '612', 'apron': '233', 'skin': '123', 'hair': '612',
        'goggle': '233', 'lens': '=RR', 'glass': '9Mp', 'cork': '233', 'spark': '=FE', 'boot': '233', 'star': '+87',
    },
}

BODY_SCALE = 0.64
STAR_PARTS = [f'star_{i}' for i in range(3)]
SPARK_PARTS = ['spark_0', 'spark_1']
BOMB_PARTS = ['bomb', 'bomb_neck', 'fuse'] + SPARK_PARTS
HAND_MAIN = (8, -4, 22)


def build_alchemist(colls):
    coll = colls['corpo']
    ellipsoid('body', (0, 1, 22), (7.5, 6.5, 9), coll, 'coat')
    block('apron', (0, -4.6, 19), (9, 1, 13), coll, 'apron', bevel=0.6)
    tapered('coat_hem', (0, 1, 11.5), 8, 8.8, 4, coll, 'coat_dark', scale_y=0.85)
    ellipsoid('head', (0, -0.5, 37), (5.6, 5.6, 6), coll, 'skin')
    for side in (-1, 1):
        ellipsoid(f'hair_{side}', (side * 5, 1, 39), (2.6, 3.6, 3.4), coll, 'hair')
        ellipsoid(f'goggle_{side}', (side * 2.4, -5.6, 38.4), (2, 1, 2), coll, 'goggle', segments=16)
        ellipsoid(f'lens_{side}', (side * 2.4, -6.4, 38.4), (1.3, 0.6, 1.3), coll, 'lens', segments=12)
        capsule_between(f'leg_{side}', (side * 3, 1, 11), (side * 3, 1, 3), 1.6, coll, 'coat_dark')
        block(f'foot_{side}', (side * 3, -1, 1.5), (3.4, 6, 2.6), coll, 'boot', bevel=0.8)
    ellipsoid('nose', (0, -6.2, 35.6), (1.2, 1.2, 1.4), coll, 'skin', segments=12)
    ellipsoid('pack', (0, 7.5, 25), (5, 3, 6), coll, 'glass')
    capsule_between('pack_cork', (0, 7.5, 31), (0, 7.5, 33.5), 1.6, coll, 'cork')
    capsule_between('arm_off_part', (-7, 0, 29), (-8.5, -3, 20), 1.8, coll, 'coat')
    ellipsoid('hand_off', (-8.5, -3.4, 19.4), (1.6, 1.6, 1.6), coll, 'skin', segments=12)
    capsule_between('arm_main_part', (7, 0, 29), HAND_MAIN, 1.8, coll, 'coat')
    ellipsoid('hand_main', (HAND_MAIN[0], -4.4, 21.4), (1.6, 1.6, 1.6), coll, 'skin', segments=12)
    ellipsoid('bomb', (HAND_MAIN[0] + 1, -6, 25), (3.4, 3.4, 3.6), coll, 'glass')
    capsule_between('bomb_neck', (HAND_MAIN[0] + 1, -6, 28), (HAND_MAIN[0] + 1, -6, 30), 1.2, coll, 'cork')
    capsule_between('fuse', (HAND_MAIN[0] + 1, -6, 30), (HAND_MAIN[0] + 2.5, -6, 32.5), 0.4, coll, 'cork')
    ellipsoid('spark_0', (HAND_MAIN[0] + 2.8, -6.4, 33.2), (1.4, 1.4, 1.4), coll, 'spark', segments=10)
    ellipsoid('spark_1', (HAND_MAIN[0] + 2.8, -6.4, 33.8), (2.2, 2.2, 2.2), coll, 'spark', segments=10)
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 5, 0, 48 + (i % 2) * 2), (1.2, 1.2, 1.2), coll, 'star', segments=10)


def build_drone(colls):
    coll = colls['corpo']
    ellipsoid('body', (0, 1, 22), (8, 8, 6), coll, 'coat')
    tapered('apron', (0, 1, 17), 8.2, 6, 3, coll, 'coat_dark')
    tapered('coat_hem', (0, 1, 26.5), 4, 7.6, 2.4, coll, 'apron')
    ellipsoid('head', (0, -6.5, 22), (3.4, 2, 3.4), coll, 'goggle', segments=16)
    for side in (-1, 1):
        ellipsoid(f'hair_{side}', (side * 8.5, 1, 24), (1.4, 1.4, 1.4), coll, 'apron', segments=12)
        ellipsoid(f'goggle_{side}', (side * 13, 1, 26), (5, 5, 0.6), coll, 'skin', segments=16)
        ellipsoid(f'lens_{side}', (side * 13, 1, 26.6), (1.2, 1.2, 0.8), coll, 'lens', segments=10)
        capsule_between(f'leg_{side}', (side * 4, 1, 17), (side * 6, 1, 6), 0.7, coll, 'coat_dark')
        block(f'foot_{side}', (side * 6, 1, 5), (1.6, 8, 1.2), coll, 'boot')
    ellipsoid('nose', (0, -7.8, 22), (1.6, 0.8, 1.6), coll, 'lens', segments=12)
    ellipsoid('pack', (0, 7.5, 22), (3, 2, 2.4), coll, 'apron')
    capsule_between('pack_cork', (0, 9, 22), (0, 11, 22), 0.6, coll, 'lens')
    capsule_between('arm_off_part', (-8, 1, 24), (-12, 1, 26), 0.7, coll, 'coat_dark')
    ellipsoid('hand_off', (-12, 1, 26), (0.6, 0.6, 0.6), coll, 'coat_dark', segments=8)
    capsule_between('arm_main_part', (8, 1, 24), (12, 1, 26), 0.7, coll, 'coat_dark')
    ellipsoid('hand_main', (12, 1, 26), (0.6, 0.6, 0.6), coll, 'coat_dark', segments=8)
    ellipsoid('bomb', (0, 1, 12.5), (3.6, 3.6, 3.4), coll, 'glass')
    capsule_between('bomb_neck', (0, 1, 15.5), (0, 1, 17), 1.2, coll, 'cork')
    capsule_between('fuse', (0, -2.6, 13), (0, -3.6, 15), 0.4, coll, 'cork')
    ellipsoid('spark_0', (0, -4, 15.6), (1.2, 1.2, 1.2), coll, 'spark', segments=10)
    ellipsoid('spark_1', (0, -4, 16), (2, 2, 2), coll, 'spark', segments=10)
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 5, 0, 34 + (i % 2) * 2), (1.2, 1.2, 1.2), coll, 'star', segments=10)


BUILDERS = {'passado': build_alchemist, 'futuro': build_drone}
HEAD_PARTS = ['head', 'nose', 'hair_-1', 'hair_1', 'goggle_-1', 'goggle_1', 'lens_-1', 'lens_1']
BODY_PARTS = ['body', 'apron', 'coat_hem', 'pack', 'pack_cork']
ARM_MAIN_PARTS = ['arm_main_part', 'hand_main'] + BOMB_PARTS
ARM_OFF_PARTS = ['arm_off_part', 'hand_off']
LEG_PARTS = {side: [f'leg_{side}', f'foot_{side}'] for side in (-1, 1)}


def build(era='passado'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    BUILDERS[era](colls)
    for name in STAR_PARTS + SPARK_PARTS:
        bpy.data.objects[name].hide_render = True
    return colls
