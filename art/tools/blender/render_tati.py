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
import tati_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(tati_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_tati_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'tati_{ERA}')

FLASK_PARTS = ['flask_body', 'flask_potion', 'flask_neck', 'flask_cork', 'hand_throw']
POUCH_PARTS = ['pouch', 'vial_0', 'vial_1']
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0, 20), 'root', ['skirt', 'hem', 'apron', 'waist']),
    ('boot_a', (-3.4, -3, 0), 'root', ['shoe_-1']),
    ('boot_b', (3.4, -3, 0), 'root', ['shoe_1']),
    ('pouches', (-8.2, -3.6, 21), 'hips', POUCH_PARTS),
    ('chest', (0, 0, 22), 'hips', ['bodice', 'corset', 'collar', 'neck', 'sleeve_-1', 'sleeve_1']),
    ('head', (0, 0, 37), 'chest', [
        'face', 'hair', 'hair_bun', 'scarf', 'scarf_band', 'scarf_knot', 'scarf_tail', 'earring_-1', 'earring_1',
    ]),
    ('arm_throw', tati_model.SHOULDER_THROW, 'chest', ['arm_throw']),
    ('flask_grip', tati_model.THROW_HAND, 'arm_throw', FLASK_PARTS),
    ('arm_free', tati_model.SHOULDER_FREE, 'chest', ['arm_free', 'hand_free']),
]
VIEWS = {**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}
DETAIL_ANCHORS = {'face': ('head', (0, -10.5, 44))}
FEET = ['shoe_-1', 'shoe_1']
REST_FRAME = 1
PREFIX = f'aluno_tati_{ERA}'
FLASK_VISIBLE = ['flask_body', 'flask_potion', 'flask_neck', 'flask_cork']
SMALL_CLOUD = tati_model.cloud_names('cloud_small', tati_model.CLOUD_SMALL)
BIG_CLOUD = tati_model.cloud_names('cloud_big', tati_model.CLOUD_BIG)
TOGGLED_PARTS = FLASK_VISIBLE + SMALL_CLOUD + BIG_CLOUD


IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [240, 200, 200, 240]
IDLE_BODY_DROP = [0, 1, 1, 0]
IDLE_LAG_DROP = [0, 0, 1, 1]
IDLE_FLASK_SWIRL = [0, 8, 14, 8]

WALK_FRAMES = [21, 22, 23, 24, 25, 26]
WALK_DURATION = 100
WALK_STEP = 2.5
WALK_FOOT_LIFT = 1.5
WALK_BOB = [0, 1, 0, 0, 1, 0]
WALK_SWAY = 4
WALK_LEAN = 3
WALK_THROW_SWING = 10
WALK_FREE_SWING = 14
WALK_POUCH_SWING = 10


def idle_pose(i):
    return {
        'rotate': {'flask_grip': (0, IDLE_FLASK_SWIRL[i], 0)},
        'offset': {'chest': (0, 0, -IDLE_BODY_DROP[i]), 'pouches': (0, 0, -IDLE_LAG_DROP[i])},
    }


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = math.cos(phase)
    lagged = math.cos(phase - 2 * math.pi / len(WALK_FRAMES))
    lift_a = round(max(0.0, -math.sin(phase)) * WALK_FOOT_LIFT)
    lift_b = round(max(0.0, math.sin(phase)) * WALK_FOOT_LIFT)
    return {
        'rotate': {
            'hips': (0, WALK_SWAY * swing, 0),
            'chest': WALK_LEAN,
            'arm_throw': -WALK_THROW_SWING * swing,
            'arm_free': WALK_FREE_SWING * swing,
            'pouches': (WALK_POUCH_SWING * lagged, 0, 0),
        },
        'offset': {
            'chest': (0, 0, -WALK_BOB[i]),
            'boot_a': (0, -WALK_STEP * swing, lift_a),
            'boot_b': (0, WALK_STEP * swing, lift_b),
        },
    }


ATTACK_FRAMES = {'down': [31, 32, 33, 34], 'up': [41, 42, 43, 44], 'side': [51, 52, 53, 54]}
ATTACK_DURATIONS = [200, 60, 160, 180]
SIDE_ARM_SHIFT = (4, 0, 0)
FRONT_ATTACK_STEPS = [
    {'arm': (25, -115, 0), 'grip': (0, 0, 0), 'chest': (-5, 0, 0), 'free': (-20, 0, 0)},
    {'arm': (-75, -25, 0), 'grip': (-20, 0, 0), 'chest': (6, 0, 0), 'free': (15, 0, 0)},
    {'arm': (-55, -5, 0), 'grip': (0, 0, 0), 'chest': (5, 0, 0), 'free': (10, 0, 0), 'thrown': True},
    {'arm': (-15, 0, 0), 'grip': (0, 0, 0), 'chest': (2, 0, 0), 'free': (0, 0, 0), 'thrown': True},
]
SIDE_ATTACK_STEPS = [
    {'arm': (150, 0, 0), 'grip': (0, 0, 0), 'chest': (-6, 0, 0), 'free': (-25, 0, 0)},
    {'arm': (-80, 0, 0), 'grip': (-20, 0, 0), 'chest': (8, 0, 0), 'free': (20, 0, 0)},
    {'arm': (-60, 0, 0), 'grip': (0, 0, 0), 'chest': (6, 0, 0), 'free': (15, 0, 0), 'thrown': True},
    {'arm': (-15, 0, 0), 'grip': (0, 0, 0), 'chest': (2, 0, 0), 'free': (0, 0, 0), 'thrown': True},
]


def attack_pose(view, i):
    step = (SIDE_ATTACK_STEPS if view == 'side' else FRONT_ATTACK_STEPS)[i]
    return {
        'rotate': {'arm_throw': step['arm'], 'flask_grip': step['grip'], 'chest': step['chest'], 'arm_free': step['free']},
        'offset': {'arm_throw': SIDE_ARM_SHIFT} if view == 'side' else {},
        'thrown': step.get('thrown', False),
    }


SKILL_FRAMES = {'down': [61, 62, 63, 64], 'up': [65, 66, 67, 68], 'side': [71, 72, 73, 74]}
SKILL_DURATIONS = [80, 100, 120, 150]
FRONT_SKILL_STEPS = [
    {'arm': (-60, -10, 0), 'grip': (0, 20, 0), 'chest': (-4, 0, 0), 'free': (-10, 0, 0)},
    {'arm': (-25, -5, 0), 'grip': (0, 0, 0), 'chest': (10, 0, 0), 'free': (10, 0, 0), 'dip': 1, 'thrown': True,
     'show': SMALL_CLOUD},
    {'arm': (-10, 0, 0), 'grip': (0, 0, 0), 'chest': (6, 0, 0), 'free': (5, 0, 0), 'thrown': True, 'show': BIG_CLOUD},
    {'arm': (0, 0, 0), 'grip': (0, 0, 0), 'chest': (2, 0, 0), 'free': (0, 0, 0), 'show': BIG_CLOUD},
]
SIDE_SKILL_STEPS = [
    {'arm': (-70, 0, 0), 'grip': (20, 0, 0), 'chest': (-4, 0, 0), 'free': (-15, 0, 0)},
    {'arm': (-30, 0, 0), 'grip': (0, 0, 0), 'chest': (12, 0, 0), 'free': (15, 0, 0), 'dip': 1, 'thrown': True,
     'show': SMALL_CLOUD},
    {'arm': (-10, 0, 0), 'grip': (0, 0, 0), 'chest': (6, 0, 0), 'free': (5, 0, 0), 'thrown': True, 'show': BIG_CLOUD},
    {'arm': (0, 0, 0), 'grip': (0, 0, 0), 'chest': (2, 0, 0), 'free': (0, 0, 0), 'show': BIG_CLOUD},
]


def skill_pose(view, i):
    step = (SIDE_SKILL_STEPS if view == 'side' else FRONT_SKILL_STEPS)[i]
    offsets = {'chest': (0, 0, -step.get('dip', 0))}
    if view == 'side':
        offsets['arm_throw'] = SIDE_ARM_SHIFT
    return {
        'rotate': {'arm_throw': step['arm'], 'flask_grip': step['grip'], 'chest': step['chest'], 'arm_free': step['free']},
        'offset': offsets,
        'thrown': step.get('thrown', False),
        'show': step.get('show', []),
    }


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
DRESS_PARTS = ['skirt', 'hem', 'shoe_-1', 'shoe_1']
BODY_PARTS = ['hair', 'face', 'scarf', 'bodice'] + DRESS_PARTS
GROUND_PARTS = BODY_PARTS + ['hair_bun', 'flask_body', 'pouch']
CANVAS_CENTER_X = 1


def dash_pose(view, i):
    step = DASH_STEPS[i]
    return {
        'rotate': {
            'chest': step['lean'], 'hips': step['hips'], 'arm_throw': step['arms'], 'arm_free': step['arms'],
            'pouches': (-step['arms'], 0, 0),
        },
        'offset': {'boot_a': (0, -step['step'], 0), 'boot_b': (0, step['step'], step['lift'])},
        'ground_on': DRESS_PARTS,
    }


def death_pose(i):
    step = DEATH_STEPS[i]
    pose = {
        'rotate': {'root': (0, step['fall'], 0), 'chest': step['chest'], 'head': step['head'], 'hips': step['hips']},
        'ground_on': GROUND_PARTS,
        'airborne': step['lift'],
    }
    if step['fall']:
        pose['center_on'] = (BODY_PARTS, CANVAS_CENTER_X)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def with_flask(pose):
    shown = list(pose.get('show', []))
    if not pose.pop('thrown', False):
        shown += FLASK_VISIBLE
    return {**pose, 'show': shown}


def keyed_poses():
    return [(frame, with_flask(pose)) for frame, pose in base_poses()]


def base_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(ATTACK_FRAMES, attack_pose)
    poses += per_view(SKILL_FRAMES, skill_pose)
    poses += per_view(DASH_FRAMES, dash_pose)
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'base': {
        'frames': [REST_FRAME], 'durations': [200], 'tag': PREFIX + '_base_{view}',
        'direction': 'forward', 'side_variant': False,
    },
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'pingpong'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'attack': {
        'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}',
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
    tati_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, DETAIL_ANCHORS)
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), TOGGLED_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(DETAIL_ANCHORS), VIEWS)
    scene.frame_set(REST_FRAME)
    if ERA == 'passado':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
