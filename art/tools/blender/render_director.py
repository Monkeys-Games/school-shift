import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
import director_model
import model_kit
import pixel_rig

importlib.reload(model_kit)
importlib.reload(director_model)
importlib.reload(pixel_rig)
pixel_rig.CANVAS = director_model.CANVAS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
GEAR = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'f1'
OVERDRIVE = GEAR == 'f3'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'chefes', f'chefe_b2_{GEAR}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'b2_{GEAR}_futuro')
PREFIX = f'chefe_b2_{GEAR}'

HEAD_PARTS = ['head', 'hair', 'hair_lock_-1', 'hair_lock_1', 'visor', 'visor_light']
GEAR_PARTS = {'f1': [], 'f2': director_model.EXHAUST_PARTS, 'f3': director_model.EXHAUST_PARTS + director_model.VENT_PARTS}
CHEST_PARTS = ['collar', 'torso', 'chest_core', 'tie', 'core_light', 'backpack'] + GEAR_PARTS[GEAR]
ARM_PARTS = {label: [f'pauldron_{label}', f'pauldron_light_{label}', f'upper_arm_{label}', f'forearm_{label}', f'hand_{label}'] for label in ('main', 'off')}

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 1, 22.5), 'root', ['waist']),
    ('leg_a_hip', (-5.6, 1, 20), 'hips', ['thigh_a']),
    ('leg_a_knee', (-5.6, 0, 11), 'leg_a_hip', ['knee_a', 'knee_light_a', 'shin_a']),
    ('leg_a_ankle', (-5.6, 0, 4), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (5.6, 1, 20), 'hips', ['thigh_b']),
    ('leg_b_knee', (5.6, 0, 11), 'leg_b_hip', ['knee_b', 'knee_light_b', 'shin_b']),
    ('leg_b_ankle', (5.6, 0, 4), 'leg_b_knee', ['foot_b']),
    ('chest', (0, 1, 24), 'hips', CHEST_PARTS),
    ('head', (0, -1, 42), 'chest', HEAD_PARTS),
    ('arm_main', director_model.SHOULDER_MAIN, 'chest', ARM_PARTS['main'] + director_model.CANNON_PARTS),
    ('arm_off', director_model.SHOULDER_OFF, 'chest', ARM_PARTS['off']),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, director_model.BODY_SCALE)
FEET = ['foot_a', 'foot_b']
REST_FRAME = 1

IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [220, 220, 220, 220]
IDLE_BREATH = [0, 1, 1, 0]
WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 150
TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
ATTACK_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
ATTACK_DURATIONS = [70, 110, 200]
ATTACK_STEPS = [(-95, 2, 30), (-70, 3, 10), (-80, 1, 0)]
CHARGE_FRAMES = {'down': [51, 52], 'up': [53, 54], 'side': [55, 56]}
CHARGE_STRIDE = [(30, 20), (-20, 40)]
STUNNED_FRAMES = [61, 62]
STUNNED_DURATIONS = [260, 260]
DEATH_FRAMES = [71, 72, 73, 74]
DEATH_DURATIONS = [120, 140, 160, 500]


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def idle_pose(i):
    breath = IDLE_BREATH[i]
    return {'rotate': {'arm_main': (-8 - breath * 2, 0, 0), 'arm_off': (-4, 0, 0)}, 'offset': {'chest': (0, 0, -breath * 0.7)}}


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = 18 * math.cos(phase)
    knee_a = 30 * max(0.0, -math.sin(phase))
    knee_b = 30 * max(0.0, math.sin(phase))
    return {
        'rotate': {
            'leg_a_hip': -swing, 'leg_b_hip': swing, 'leg_a_knee': knee_a, 'leg_b_knee': knee_b,
            'leg_a_ankle': swing - knee_a, 'leg_b_ankle': -swing - knee_b,
            'chest': (4, 0, 4 * math.sin(phase)), 'arm_main': (-20 + 8 * math.cos(phase), 0, 0), 'arm_off': (-8 * math.cos(phase), 0, 0),
        },
        'offset': {'chest': (0, 0, -1.2 if i % 2 else 0)},
    }


def telegraph_pose(view, i):
    return {'rotate': {'arm_main': (-90, 0, 0), 'arm_off': (-20, 0, 15), 'chest': (-6, 0, 0), **leg('a', -20, 35), **leg('b', -20, 35)}, 'offset': {'chest': (0, 0, -1)}}


def attack_pose(view, i):
    arm, sink, knee = ATTACK_STEPS[i]
    return {'rotate': {'arm_main': (arm, 0, 0), 'arm_off': (-10, 0, 0), 'chest': (8, 0, 0), **leg('a', -knee / 2, knee), **leg('b', -knee / 2, knee)}, 'offset': {'chest': (0, 0, -sink)}}


def charge_pose(view, i):
    hip, knee = CHARGE_STRIDE[i]
    return {'rotate': {**leg('a', -hip, knee), **leg('b', hip, knee / 2), 'chest': (22, 0, 0), 'head': (-12, 0, 0), 'arm_main': (40, 0, 0), 'arm_off': (40, 0, 0)}, 'offset': {'chest': (0, 0, -1)}}


def stunned_pose(i):
    return {'rotate': {'chest': (24, 0, (-5, 5)[i]), 'head': (20, 0, 0), 'arm_main': (25, 0, 0), 'arm_off': (25, 0, 0), **leg('a', -15, 30), **leg('b', -15, 30)}, 'offset': {'chest': (0, 0, -2)}}


def death_pose(i):
    fall = [0, 20, 70, 88][i]
    pose = {
        'rotate': {'root': (0, fall, 0), 'chest': (-10, 0, 0), 'head': (-20, 0, 0), 'arm_main': (-40, 0, 0), 'arm_off': (-30, 0, 0), **leg('a', -10, 20), **leg('b', -10, 20)},
        'ground_on': ['torso', 'head', 'foot_a', 'foot_b', 'backpack'],
    }
    if fall:
        pose['center_on'] = (['torso', 'head'], 0)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
    poses += per_view(ATTACK_FRAMES, attack_pose)
    poses += per_view(CHARGE_FRAMES, charge_pose)
    if OVERDRIVE:
        poses += [(frame, stunned_pose(i)) for i, frame in enumerate(STUNNED_FRAMES)]
        poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


def animations():
    anims = {
        'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
        'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
        'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [500], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward', 'side_variant': False},
        'attack': {'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}', 'direction': 'forward', 'side_variant': False},
        'charge': {'frames': CHARGE_FRAMES, 'durations': [90, 90], 'tag': PREFIX + '_charge_{view}', 'direction': 'forward'},
    }
    if OVERDRIVE:
        anims['stunned'] = {'frames': STUNNED_FRAMES, 'durations': STUNNED_DURATIONS, 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'}
        anims['death'] = {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']}
    return anims


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    director_model.build('futuro', GEAR)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses())
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1] if OVERDRIVE else CHARGE_FRAMES['side'][-1]
    count = pixel_rig.render_animations(RENDER_DIR, animations(), REST_FRAME, [], VIEWS, director_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
