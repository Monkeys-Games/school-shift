import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
import goblin_model
import model_kit
import pixel_rig

importlib.reload(model_kit)
importlib.reload(goblin_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', 'inimigo_e02_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'e02_{ERA}')
PREFIX = f'inimigo_e02_{ERA}'

HEAD_PARTS = ['head', 'nose', 'mouth', 'hood', 'hood_tail'] + [f'{part}_{side}' for part in ('ear', 'eye', 'pupil', 'tooth') for side in (-1, 1)]

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 17), 'root', ['belt', 'buckle']),
    ('leg_a_hip', (-4, 0.5, 15), 'hips', ['thigh_a']),
    ('leg_a_knee', (-4, 0.5, 8.5), 'leg_a_hip', ['shin_a']),
    ('leg_a_ankle', (-4, 0.5, 3), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (4, 0.5, 15), 'hips', ['thigh_b']),
    ('leg_b_knee', (4, 0.5, 8.5), 'leg_b_hip', ['shin_b']),
    ('leg_b_ankle', (4, 0.5, 3), 'leg_b_knee', ['foot_b']),
    ('chest', (0, 0.5, 18), 'hips', ['tunic']),
    ('head', (0, 0, 33), 'chest', HEAD_PARTS),
    ('arm_main', goblin_model.SHOULDER_MAIN, 'chest', ['arm_main', 'hand_main']),
    ('arm_off', goblin_model.SHOULDER_OFF, 'chest', ['arm_off', 'hand_off']),
    ('crossbow', (0, -9, 24), 'chest', goblin_model.CROSSBOW_PARTS),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, goblin_model.BODY_SCALE)
FEET = ['foot_a', 'foot_b']
REST_FRAME = 1

IDLE_FRAMES = [11, 12]
IDLE_DURATIONS = [300, 300]

WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 110
WALK_HIP_SWING = 28
WALK_KNEE_BEND = 45

TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
ATTACK_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
ATTACK_DURATIONS = [70, 110, 220]
AIM = {'crossbow': (0, 0, 0), 'lift': 6, 'chest': -6, 'arms': -40}
SHOTS = [
    {'crossbow': (25, 0, 0), 'lift': 7, 'chest': -14, 'arms': -55},
    {'crossbow': (12, 0, 0), 'lift': 6, 'chest': -9, 'arms': -45},
    {'crossbow': (0, 0, 0), 'lift': 2, 'chest': -2, 'arms': -25},
]

DEATH_FRAMES = [51, 52, 53, 54]
DEATH_DURATIONS = [100, 120, 140, 400]
BODY_PARTS = ['head', 'tunic', 'foot_a', 'foot_b']
GROUND_PARTS = BODY_PARTS + ['crossbow_stock', 'hand_main', 'hand_off', 'ear_-1', 'ear_1']


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def idle_pose(i):
    return {
        'rotate': {'head': (0, 0, (-4, 4)[i]), 'arm_main': -20, 'arm_off': -20},
        'offset': {'chest': (0, 0, -i), 'crossbow': (0, 0, -i)},
    }


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = WALK_HIP_SWING * math.cos(phase)
    knee_a = WALK_KNEE_BEND * max(0.0, -math.sin(phase))
    knee_b = WALK_KNEE_BEND * max(0.0, math.sin(phase))
    return {
        'rotate': {
            'leg_a_hip': -swing, 'leg_b_hip': swing,
            'leg_a_knee': knee_a, 'leg_b_knee': knee_b,
            'leg_a_ankle': swing - knee_a, 'leg_b_ankle': -swing - knee_b,
            'chest': 10, 'head': (0, 0, 5 * math.sin(phase)), 'arm_main': -22, 'arm_off': -22,
        },
        'offset': {'chest': (0, 0, -1 if i % 2 else 0)},
    }


def aim_pose(step):
    return {
        'rotate': {'crossbow': step['crossbow'], 'chest': step['chest'], 'arm_main': step['arms'], 'arm_off': step['arms'], **leg('a', -10, 10), **leg('b', 10, 10)},
        'offset': {'crossbow': (0, 0, step['lift'])},
    }


def telegraph_pose(view, i):
    return aim_pose(AIM)


def attack_pose(view, i):
    return aim_pose(SHOTS[i])


def death_pose(i):
    fall = [0, 25, 80, 90][i]
    knees = [30, 70, 40, 30][i]
    upper = [
        {'chest': 15, 'head': 20, 'arm_main': 20, 'arm_off': 20},
        {'chest': -20, 'head': -25, 'arm_main': -60, 'arm_off': -50},
        {'chest': -10, 'head': -35, 'arm_main': -90, 'arm_off': -80},
        {'chest': -5, 'head': -40, 'arm_main': -100, 'arm_off': -90},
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
    'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [500], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward', 'side_variant': False},
    'attack': {'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}', 'direction': 'forward', 'side_variant': False},
    'death': {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
}


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    goblin_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses())
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, [], VIEWS, goblin_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
