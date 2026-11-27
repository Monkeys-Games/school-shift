import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
import model_kit
import cida_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(cida_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_cida_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'cida_{ERA}')

SCEPTRE_PARTS = [
    'sceptre_shaft', 'sceptre_band_low', 'sceptre_band_high', 'sceptre_knob', 'sceptre_star_vertical',
    'sceptre_star_horizontal', 'sceptre_star_diagonal_a', 'sceptre_star_diagonal_b', 'sceptre_gem', 'glove',
]
SHIELD_PARTS = ['shield_face', 'shield_border', 'shield_cross_vertical', 'shield_cross_horizontal', 'shield_gem', 'block_flash']
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0, 18), 'root', ['tunic', 'tabard', 'tabard_cross_vertical', 'tabard_cross_horizontal', 'cape', 'cape_hem', 'cape_opening']),
    ('boot_a', (-3.5, -3, 0), 'root', ['boot_-1']),
    ('boot_b', (3.5, -3, 0), 'root', ['boot_1']),
    ('chest', (0, 0, 30), 'hips', ['stole', 'brooch_ring', 'brooch_gem'] + cida_model.SMEAR_PARTS),
    ('head', (0, 0, 37), 'chest', ['face', 'hair', 'bangs', 'hair_side_-1', 'hair_side_1', 'bun', 'tiara', 'earring_-1', 'earring_1']),
    ('arm_sceptre', (-8.5, 0, 33), 'chest', ['arm_sceptre']),
    ('sceptre_grip', (-12, -3.2, 27), 'arm_sceptre', SCEPTRE_PARTS),
    ('arm_shield', (8.5, 0, 33), 'chest', ['arm_shield']),
    ('shield', cida_model.SHIELD_CENTER, 'arm_shield', SHIELD_PARTS),
]
SHIELD_TURN = 35
VIEWS = {**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}


def posed(pose=None):
    pose = dict(pose or {})
    pose['rotate'] = {'shield': (0, 0, SHIELD_TURN), **pose.get('rotate', {})}
    return pose


DETAIL_ANCHORS = {'face': ('head', (0, -10.5, 44)), 'chest': ('chest', (0, -8, 30))}
FEET = ['boot_-1', 'boot_1']
REST_FRAME = 1
PREFIX = f'aluno_cida_{ERA}'

IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [250, 200, 200, 250]
IDLE_BODY_DROP = [0, 1, 1, 0]
IDLE_LAG_DROP = [0, 0, 1, 1]

WALK_FRAMES = [21, 22, 23, 24, 25, 26]
WALK_DURATION = 110
WALK_STEP = 2.5
WALK_FOOT_LIFT = 1.5
WALK_BOB = [0, 1, 0, 0, 1, 0]
WALK_SWAY = 3
WALK_LEAN = 3
WALK_SCEPTRE_SWING = 10
WALK_SHIELD_SWING = 8


def idle_pose(i):
    drop = IDLE_BODY_DROP[i]
    lag = IDLE_LAG_DROP[i]
    return posed({'offset': {'chest': (0, 0, -drop), 'shield': (0, 0, drop - lag)}})


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = math.cos(phase)
    lift_a = round(max(0.0, -math.sin(phase)) * WALK_FOOT_LIFT)
    lift_b = round(max(0.0, math.sin(phase)) * WALK_FOOT_LIFT)
    return posed({
        'rotate': {
            'hips': (0, WALK_SWAY * swing, 0),
            'chest': WALK_LEAN,
            'arm_sceptre': -WALK_SCEPTRE_SWING * swing,
            'arm_shield': WALK_SHIELD_SWING * swing,
        },
        'offset': {
            'chest': (0, 0, -WALK_BOB[i]),
            'boot_a': (0, -WALK_STEP * swing, lift_a),
            'boot_b': (0, WALK_STEP * swing, lift_b),
        },
    })


ATTACK_FRAMES = {'down': [31, 32, 33, 34], 'up': [41, 42, 43, 44], 'side': [51, 52, 53, 54]}
ATTACK_DURATIONS = [200, 60, 160, 180]
FRONT_ATTACK_STEPS = [
    {'arm': (-20, -20, 0), 'grip': (-15, -15, 0), 'chest': (-4, 0, 8)},
    {'arm': (-40, 10, 0), 'grip': (60, 25, 0), 'chest': (3, 0, -8), 'shield': (0, -1.5, 0), 'show': ['smear_front']},
    {'arm': (-45, 15, 0), 'grip': (80, 30, 0), 'chest': (4, 0, -10), 'shield': (0, -1.5, 0)},
    {'arm': (-15, 5, 0), 'grip': (25, 10, 0), 'chest': (0, 0, -4)},
]
SIDE_ARM_SHIFT = (21, 0, 0)
SIDE_ATTACK_STEPS = [
    {'arm': (-30, 0, 0), 'grip': (-20, 0, 0), 'chest': (-5, 0, 0)},
    {'arm': (40, 0, 0), 'grip': (45, 0, 0), 'chest': (4, 0, 0), 'shield': (0, -1.5, 0), 'show': ['smear_side']},
    {'arm': (55, 0, 0), 'grip': (60, 0, 0), 'chest': (6, 0, 0), 'shield': (0, -1.5, 0)},
    {'arm': (15, 0, 0), 'grip': (15, 0, 0), 'chest': (2, 0, 0)},
]


def attack_pose(view, i):
    step = (SIDE_ATTACK_STEPS if view == 'side' else FRONT_ATTACK_STEPS)[i]
    offsets = {'shield': step.get('shield', (0, 0, 0))}
    if view == 'side':
        offsets['arm_sceptre'] = SIDE_ARM_SHIFT
    return posed({
        'rotate': {'arm_sceptre': step['arm'], 'sceptre_grip': step['grip'], 'chest': step['chest']},
        'offset': offsets,
        'show': step.get('show', []),
    })


BLOCK_OFFSET = (-10.5, -5, 4)
BLOCK_HALF = (-5, -2.5, 2)
BLOCK_TURN = {'down': (0, 0, 0), 'up': (0, 0, 0), 'side': (0, 0, 55)}
BLOCK_SCEPTRE = (25, 0, 0)
BLOCK_LEAN = 4
SHAKE = (1, 0, 0)
HOLD_FRAMES = {'down': [61, 62], 'up': [63, 64], 'side': [65, 66]}
HOLD_DURATIONS = [150, 150]
SKILL_FRAMES = {'down': [71, 72, 73, 74], 'up': [75, 76, 77, 78], 'side': [81, 82, 83, 84]}
SKILL_DURATIONS = [80, 100, 120, 150]


def shifted(a, b):
    return tuple(x + y for x, y in zip(a, b))


def block_pose(view, offset, lean, flash=False):
    return posed({
        'rotate': {'shield': BLOCK_TURN[view], 'arm_sceptre': BLOCK_SCEPTRE, 'chest': lean},
        'offset': {'shield': offset},
        'show': ['block_flash'] if flash else [],
    })


def hold_pose(view, i):
    return block_pose(view, shifted(BLOCK_OFFSET, SHAKE) if i else BLOCK_OFFSET, BLOCK_LEAN)


def skill_pose(view, i):
    steps = [
        (BLOCK_HALF, -2, False),
        (shifted(BLOCK_OFFSET, (0, -2, 0)), BLOCK_LEAN + 2, True),
        (BLOCK_OFFSET, BLOCK_LEAN, False),
        (BLOCK_OFFSET, BLOCK_LEAN, False),
    ]
    offset, lean, flash = steps[i]
    return block_pose(view, offset, lean, flash)


DASH_FRAMES = {'down': [91, 92], 'up': [93, 94], 'side': [95, 96]}
DASH_DURATIONS = [70, 70]
DASH_STEPS = [
    {'lean': 16, 'hips': 8, 'step': 3, 'lift': 1, 'arms': 25},
    {'lean': 13, 'hips': 6, 'step': 2, 'lift': 0, 'arms': 15},
]
ENTRY_DURATIONS = [70, 70, 80]
ENTRY_STAGES = ['outline', 'flat', 'full']
DEATH_FRAMES = [101, 102, 103, 104, 105]
DEATH_DURATIONS = [120, 150, 120, 150, 200]
DEATH_FACE_TURNS = [0, 0, 1, 1, 1]
DEATH_STEPS = [
    {'fall': 0, 'lift': 0, 'chest': -10, 'head': -8, 'hips': 0},
    {'fall': 12, 'lift': 0, 'chest': 15, 'head': 8, 'hips': 10},
    {'fall': 88, 'lift': 2, 'chest': 8, 'head': 0, 'hips': 4},
    {'fall': 90, 'lift': 0, 'chest': 4, 'head': 0, 'hips': 0},
    {'fall': 90, 'lift': 0, 'chest': 2, 'head': 0, 'hips': 0},
]
BODY_PARTS = ['hair', 'face', 'bun', 'cape', 'cape_hem', 'tunic', 'stole', 'boot_-1', 'boot_1', 'shield_face']
GROUND_PARTS = BODY_PARTS + ['shield_border', 'sceptre_shaft', 'sceptre_star_vertical']
DRESS_PARTS = ['cape', 'cape_hem', 'tunic', 'boot_-1', 'boot_1']
CANVAS_CENTER_X = 1


def dash_pose(view, i):
    step = DASH_STEPS[i]
    return posed({
        'rotate': {
            'chest': step['lean'],
            'hips': step['hips'],
            'arm_sceptre': step['arms'],
            'arm_shield': step['arms'],
        },
        'offset': {
            'boot_a': (0, -step['step'], 0),
            'boot_b': (0, step['step'], step['lift']),
        },
        'ground_on': DRESS_PARTS,
    })


def death_pose(i):
    step = DEATH_STEPS[i]
    pose = posed({
        'rotate': {'root': (0, step['fall'], 0), 'chest': step['chest'], 'head': step['head'], 'hips': step['hips']},
        'ground_on': GROUND_PARTS,
        'airborne': step['lift'],
    })
    if step['fall']:
        pose['center_on'] = (BODY_PARTS, CANVAS_CENTER_X)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    poses = [(REST_FRAME, posed())]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(ATTACK_FRAMES, attack_pose)
    poses += per_view(HOLD_FRAMES, hold_pose)
    poses += per_view(SKILL_FRAMES, skill_pose)
    poses += per_view(DASH_FRAMES, dash_pose)
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'pingpong'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'attack': {
        'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}',
        'direction': 'forward', 'side_variant': False,
    },
    'skill_hold': {
        'frames': HOLD_FRAMES, 'durations': HOLD_DURATIONS, 'tag': PREFIX + '_skill_hold_{view}',
        'direction': 'forward', 'side_variant': False,
    },
    'skill': {
        'frames': SKILL_FRAMES, 'durations': SKILL_DURATIONS, 'tag': PREFIX + '_skill_{view}',
        'direction': 'forward', 'side_variant': False,
    },
    'dash': {'frames': DASH_FRAMES, 'durations': DASH_DURATIONS, 'tag': PREFIX + '_dash_{view}', 'direction': 'forward'},
    'entry': {
        'frames': [REST_FRAME] * len(ENTRY_STAGES), 'durations': ENTRY_DURATIONS, 'tag': PREFIX + '_entry',
        'direction': 'forward', 'side_variant': False, 'views': ['down'], 'stages': ENTRY_STAGES,
    },
    'death': {
        'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death',
        'direction': 'forward', 'side_variant': False, 'views': ['down'], 'face_turns': DEATH_FACE_TURNS,
    },
}


def main():
    cida_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, DETAIL_ANCHORS)
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), cida_model.TOGGLED_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(DETAIL_ANCHORS), VIEWS)
    scene.frame_set(REST_FRAME)
    if ERA == 'passado':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
