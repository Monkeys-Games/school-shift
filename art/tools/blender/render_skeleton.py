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
import pixel_rig
import skeleton_model

importlib.reload(model_kit)
importlib.reload(skeleton_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', 'inimigo_e01_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'e01_{ERA}')
PREFIX = f'inimigo_e01_{ERA}'

HEAD_PARTS = ['skull', 'jaw', 'nose', 'helmet', 'helmet_brim', 'helmet_band', 'helmet_crest', 'socket_-1', 'socket_1', 'eye_-1', 'eye_1'] + [f'tooth_{i}' for i in range(5)]
CHEST_PARTS = ['spine', 'sternum', 'neck'] + [f'rib_{i}' for i in range(4)]
ARM_PARTS = {label: [f'shoulder_{label}', f'upper_arm_{label}', f'forearm_{label}', f'hand_{label}'] for label in ('main', 'off')}

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 19), 'root', ['pelvis', 'sash', 'sash_tail']),
    ('leg_a_hip', (-3.4, 0.5, 17), 'hips', ['thigh_a']),
    ('leg_a_knee', (-3.4, 0.5, 10), 'leg_a_hip', ['knee_a', 'shin_a']),
    ('leg_a_ankle', (-3.4, 0.5, 3), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (3.4, 0.5, 17), 'hips', ['thigh_b']),
    ('leg_b_knee', (3.4, 0.5, 10), 'leg_b_hip', ['knee_b', 'shin_b']),
    ('leg_b_ankle', (3.4, 0.5, 3), 'leg_b_knee', ['foot_b']),
    ('chest', (0, 0.5, 20), 'hips', CHEST_PARTS),
    ('head', (0, 0.5, 40), 'chest', HEAD_PARTS),
    ('arm_main', skeleton_model.SHOULDER_MAIN, 'chest', ARM_PARTS['main'] + skeleton_model.SWORD_PARTS),
    ('arm_off', skeleton_model.SHOULDER_OFF, 'chest', ARM_PARTS['off'] + skeleton_model.SHIELD_PARTS),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, skeleton_model.BODY_SCALE)
FEET = ['foot_a', 'foot_b']
REST_FRAME = 1

IDLE_FRAMES = [11, 12]
IDLE_DURATIONS = [260, 260]
IDLE_SAG = [0, 1]
IDLE_JAW = [0, 6]

WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 120
WALK_HIP_SWING = 26
WALK_KNEE_BEND = 40
WALK_LEAN = 8
WALK_ARM_SWING = 14

TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
ATTACK_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
ATTACK_DURATIONS = [60, 90, 160]
WINDUP = {'main': (-150, 0, 0), 'chest': (-10, 0, 12), 'lunge': (10, 10)}
ATTACK_STEPS = [
    {'main': (-100, 0, 0), 'chest': (10, 0, -6), 'lunge': (6, 25)},
    {'main': (-40, 0, 0), 'chest': (18, 0, -14), 'lunge': (6, 35)},
    {'main': (-25, 0, 0), 'chest': (8, 0, -6), 'lunge': (4, 15)},
]

DEATH_FRAMES = [51, 52, 53, 54]
DEATH_DURATIONS = [100, 120, 140, 400]
BODY_PARTS = ['skull', 'pelvis', 'spine', 'foot_a', 'foot_b']
GROUND_PARTS = BODY_PARTS + ['hand_main', 'hand_off', 'helmet']


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def idle_pose(i):
    return {
        'rotate': {'head': (-IDLE_JAW[i] / 2, 0, 0), 'arm_main': (-12 - IDLE_SAG[i] * 3, 0, 0), 'arm_off': (-20, 0, 0)},
        'offset': {'chest': (0, 0, -IDLE_SAG[i])},
    }


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = WALK_HIP_SWING * math.cos(phase)
    knee_a = WALK_KNEE_BEND * max(0.0, -math.sin(phase))
    knee_b = WALK_KNEE_BEND * max(0.0, math.sin(phase))
    arms = WALK_ARM_SWING * math.cos(phase)
    return {
        'rotate': {
            'leg_a_hip': -swing, 'leg_b_hip': swing,
            'leg_a_knee': knee_a, 'leg_b_knee': knee_b,
            'leg_a_ankle': swing - knee_a, 'leg_b_ankle': -swing - knee_b,
            'chest': WALK_LEAN, 'head': (-4, 0, 3 * math.sin(phase)),
            'arm_main': (-15 + arms, 0, 0), 'arm_off': (-25 - arms, 0, 0),
        },
        'offset': {'chest': (0, 0, -1 if i % 2 else 0)},
    }


def strike(step):
    knee, hip = step['lunge']
    return {
        'rotate': {'arm_main': step['main'], 'arm_off': (-35, 0, 0), 'chest': step['chest'], **leg('a', -hip, knee), **leg('b', hip / 2, knee)},
        'offset': {'chest': (0, 0, -1)},
    }


def telegraph_pose(view, i):
    return strike(WINDUP)


def attack_pose(view, i):
    return strike(ATTACK_STEPS[i])


def death_pose(i):
    fall = [0, 25, 80, 90][i]
    knees = [20, 60, 40, 30][i]
    upper = [
        {'chest': -15, 'head': -20, 'arm_main': -60, 'arm_off': -40},
        {'chest': 25, 'head': 25, 'arm_main': 10, 'arm_off': 20},
        {'chest': 10, 'head': 35, 'arm_main': 40, 'arm_off': 35},
        {'chest': 5, 'head': 45, 'arm_main': 20, 'arm_off': 25},
    ][i]
    pose = {
        'rotate': {**upper, **leg('a', -knees / 2, knees), **leg('b', -knees / 2, knees), 'root': (0, fall, 0)},
        'ground_on': GROUND_PARTS,
    }
    if fall:
        pose['center_on'] = (BODY_PARTS, 0)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
    poses += per_view(ATTACK_FRAMES, attack_pose)
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'telegraph': {
        'frames': TELEGRAPH_FRAMES, 'durations': [400], 'tag': PREFIX + '_telegraph_{view}',
        'direction': 'forward', 'side_variant': False,
    },
    'attack': {
        'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}',
        'direction': 'forward', 'side_variant': False,
    },
    'death': {
        'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death',
        'direction': 'forward', 'side_variant': False, 'views': ['down'],
    },
}


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    skeleton_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses())
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, [], VIEWS, skeleton_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
