import bpy

from model_kit import block, capsule_between, create_materials, ellipsoid, reset_scene, tapered

MATERIALS = {
    'passado': {
        'fur': 'mjI', 'fur_light': 'kmj', 'skin': 'skm', 'cloth': 'RrP', 'cloth_dark': 'nbd',
        'claw': 'WCc', 'eye': 'XYF', 'nose': '233', 'shot': 'XFE', 'star': 'YXy',
    },
    'futuro': {
        'fur': 'Wwv', 'fur_light': 'wv6', 'skin': 'Wwv', 'cloth': 'v61', 'cloth_dark': '612',
        'claw': '+88', 'eye': '=RR', 'nose': '612', 'shot': '+88', 'star': '+87',
    },
}

HUMAN_SCALE = 0.8
BEAST_SCALE = 0.86
STAR_PARTS = [f'star_{i}' for i in range(3)]

HUMAN_HEAD = ['head', 'muzzle', 'nose', 'ear_-1', 'ear_1', 'eye_-1', 'eye_1', 'mane']
HUMAN_BODY = ['torso', 'belt', 'shirt']
HUMAN_ARMS = {label: [f'arm_{label}', f'hand_{label}', f'claws_{label}'] for label in ('main', 'off')}
HUMAN_LEGS = {label: [f'leg_{label}', f'foot_{label}'] for label in ('a', 'b')}
SHOT_PARTS = ['shot_0', 'shot_1']
SHOULDER_MAIN = (8.5, 0.5, 35)
SHOULDER_OFF = (-8.5, 0.5, 35)

BEAST_LEGS = {
    'front_a': (-5, -9, 12), 'front_b': (5, -9, 12),
    'back_a': (-5, 10, 12), 'back_b': (5, 10, 12),
}
BEAST_HEAD = ['head', 'muzzle', 'nose', 'jaw', 'ear_-1', 'ear_1', 'eye_-1', 'eye_1']
BEAST_BODY = ['torso', 'chest_fur', 'mane', 'tail']


def wolf_head(coll, center, scale=1.0):
    cx, cy, cz = center
    ellipsoid('head', center, (5 * scale, 5.4 * scale, 5 * scale), coll, 'fur')
    tapered('muzzle', (cx, cy - 6 * scale, cz - 1 * scale), 1.8 * scale, 3 * scale, 6 * scale, coll, 'fur_light')
    bpy.data.objects['muzzle'].rotation_euler = (1.5708, 0, 0)
    ellipsoid('nose', (cx, cy - 9.2 * scale, cz - 0.6 * scale), (1.2 * scale, 0.8 * scale, 1 * scale), coll, 'nose', segments=12)
    for side in (-1, 1):
        capsule_between(f'ear_{side}', (cx + side * 3 * scale, cy, cz + 3.5 * scale), (cx + side * 4 * scale, cy + 1 * scale, cz + 8 * scale), 1.6 * scale, coll, 'fur', radius_end=0.3)
        ellipsoid(f'eye_{side}', (cx + side * 2.2 * scale, cy - 4.4 * scale, cz + 1.4 * scale), (0.9 * scale, 0.6 * scale, 0.7 * scale), coll, 'eye', segments=10)


def build_human(coll, era):
    wolf_head(coll, (0, -0.5, 44))
    ellipsoid('mane', (0, 2, 39), (7.5, 6, 5), coll, 'fur')
    block('torso', (0, 0.5, 28), (13, 9, 14), coll, 'cloth', bevel=2.4)
    block('shirt', (0, -4.2, 29), (7, 1, 10), coll, 'fur_light', bevel=0.6)
    tapered('belt', (0, 0.5, 21), 7.2, 7.2, 1.6, coll, 'cloth_dark', scale_y=0.7)
    for side, label in ((-1, 'a'), (1, 'b')):
        capsule_between(f'leg_{label}', (side * 3.4, 0.5, 20), (side * 3.8, 0.5, 4), 2.4, coll, 'cloth_dark', radius_end=2)
        block(f'foot_{label}', (side * 3.8, -2, 1.6), (4, 7, 3), coll, 'fur', bevel=1)
    for side, label, shoulder in ((1, 'main', SHOULDER_MAIN), (-1, 'off', SHOULDER_OFF)):
        hand = (shoulder[0] + side * 2, -2, 21)
        capsule_between(f'arm_{label}', shoulder, hand, 2.4, coll, 'fur', radius_end=2)
        ellipsoid(f'hand_{label}', hand, (2.4, 2.4, 2.4), coll, 'fur', segments=14)
        capsule_between(f'claws_{label}', (hand[0], hand[1] - 1.6, hand[2] - 1), (hand[0], hand[1] - 3.2, hand[2] - 3.4), 0.8, coll, 'claw', radius_end=0.2)
    ellipsoid('shot_0', (SHOULDER_MAIN[0] + 2, -6, 21), (1.8, 1.8, 1.8), coll, 'shot', segments=12)
    ellipsoid('shot_1', (SHOULDER_MAIN[0] + 2, -6, 21), (2.8, 2.8, 2.8), coll, 'shot', segments=12)
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 6, 0, 56 + (i % 2) * 2), (1.3, 1.3, 1.3), coll, 'star', segments=10)


def build_beast(coll, era):
    ellipsoid('torso', (0, 1, 17), (7.5, 14, 7), coll, 'fur')
    ellipsoid('chest_fur', (0, -8, 15), (6, 5, 6.5), coll, 'fur_light')
    ellipsoid('mane', (0, -6, 22), (7, 7, 5.5), coll, 'fur')
    capsule_between('tail', (0, 14, 19), (0, 22, 23), 2.2, coll, 'fur', radius_end=0.8)
    wolf_head(coll, (0, -15, 21), 1.1)
    capsule_between('jaw', (0, -18, 17.5), (0, -23, 17.5), 1.4, coll, 'fur_light')
    for name, (x, y, z) in BEAST_LEGS.items():
        capsule_between(f'leg_{name}', (x, y, z), (x, y - 1, 3), 2.4, coll, 'fur', radius_end=1.8)
        ellipsoid(f'paw_{name}', (x, y - 2, 2), (2.4, 3, 1.6), coll, 'claw' if era == 'futuro' else 'fur_light', segments=12)
    for i in range(3):
        ellipsoid(STAR_PARTS[i], ((i - 1) * 6, -12, 36 + (i % 2) * 2), (1.3, 1.3, 1.3), coll, 'star', segments=10)


def build(era='passado', form='human'):
    create_materials(MATERIALS[era])
    colls = reset_scene()
    (build_human if form == 'human' else build_beast)(colls['corpo'], era)
    hidden = STAR_PARTS + (SHOT_PARTS if form == 'human' else [])
    for name in hidden:
        bpy.data.objects[name].hide_render = True
    return colls
