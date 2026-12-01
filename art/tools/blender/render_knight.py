import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
import knight_model
import model_kit
import pixel_rig

importlib.reload(model_kit)
importlib.reload(knight_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', f'inimigo_el1_{ERA}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'el1_{ERA}')
PREFIX = f'inimigo_el1_{ERA}'

LEGS = knight_model.LEG_PARTS
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 19), 'root', knight_model.HIP_PARTS),
    ('leg_a_hip', (-4, 0.5, 17), 'hips', [LEGS['a'][0]]),
    ('leg_a_knee', (-4, 0.5, 10), 'leg_a_hip', [LEGS['a'][1]]),
    ('leg_a_ankle', (-4, 0.5, 3), 'leg_a_knee', [LEGS['a'][2]]),
    ('leg_b_hip', (4, 0.5, 17), 'hips', [LEGS['b'][0]]),
    ('leg_b_knee', (4, 0.5, 10), 'leg_b_hip', [LEGS['b'][1]]),
    ('leg_b_ankle', (4, 0.5, 3), 'leg_b_knee', [LEGS['b'][2]]),
    ('chest', (0, 0.5, 22), 'hips', knight_model.CHEST_PARTS),
    ('head', (0, 0.5, 40), 'chest', knight_model.HEAD_PARTS + knight_model.STAR_PARTS),
    ('arm_main', knight_model.SHOULDER_MAIN, 'chest', knight_model.ARM_PARTS['main'] + knight_model.SWORD_PARTS),
    ('arm_off', knight_model.SHOULDER_OFF, 'chest', knight_model.ARM_PARTS['off'] + knight_model.SHIELD_PARTS),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, knight_model.BODY_SCALE)
FEET = ['boot_a', 'boot_b']
REST_FRAME = 1

IDLE_FRAMES = [11, 12]
IDLE_DURATIONS = [340, 340]
WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 160
TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
ATTACK_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
ATTACK_DURATIONS = [60, 90, 180]
WINDUP = {'main': (-150, 0, 0), 'chest': (-10, 0, 14), 'lunge': (10, 10)}
ATTACK_STEPS = [
    {'main': (-100, 0, 0), 'chest': (10, 0, -8), 'lunge': (6, 25)},
    {'main': (-40, 0, 0), 'chest': (18, 0, -16), 'lunge': (6, 35)},
    {'main': (-25, 0, 0), 'chest': (8, 0, -8), 'lunge': (4, 15)},
]
SPIN_FRAMES = [51, 52, 53, 54]
SPIN_DURATIONS = [80, 80, 80, 80]
STUNNED_FRAMES = [61, 62]
STUNNED_DURATIONS = [240, 240]
DEATH_FRAMES = [71, 72, 73, 74]
DEATH_DURATIONS = [110, 130, 150, 400]
GROUND_PARTS = FEET + ['helmet', 'torso', 'gauntlet_main', 'gauntlet_off']


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def idle_pose(i):
    return {'rotate': {'head': (-2 * i, 0, 0), 'arm_main': (-12, 0, 0), 'arm_off': (-30, 0, 0)}, 'offset': {'chest': (0, 0, -0.8 * i)}}


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = 20 * math.cos(phase)
    knee_a = 30 * max(0.0, -math.sin(phase))
    knee_b = 30 * max(0.0, math.sin(phase))
    return {
        'rotate': {
            'leg_a_hip': -swing, 'leg_b_hip': swing, 'leg_a_knee': knee_a, 'leg_b_knee': knee_b,
            'leg_a_ankle': swing - knee_a, 'leg_b_ankle': -swing - knee_b,
            'chest': (6, 0, 3 * math.sin(phase)), 'arm_main': (-14 + 8 * math.cos(phase), 0, 0), 'arm_off': (-30, 0, 0),
        },
        'offset': {'chest': (0, 0, -1 if i % 2 else 0)},
    }


def strike(step):
    knee, hip = step['lunge']
    return {
        'rotate': {'arm_main': step['main'], 'arm_off': (-40, 0, 0), 'chest': step['chest'], **leg('a', -hip, knee), **leg('b', hip / 2, knee)},
        'offset': {'chest': (0, 0, -1)},
    }


def telegraph_pose(view, i):
    return strike(WINDUP)


def attack_pose(view, i):
    return strike(ATTACK_STEPS[i])


def spin_pose(i):
    return {
        'rotate': {'root': (0, 0, 90 * i), 'arm_main': (-90, 0, 70), 'arm_off': (-60, 0, -40), **leg('a', -10, 25), **leg('b', -10, 25)},
        'offset': {'chest': (0, 0, -1.5)},
    }


def stunned_pose(i):
    return {
        'rotate': {'head': (14, 0, (-10, 10)[i]), 'chest': (10, (-4, 4)[i], 0), 'arm_main': (8, 0, 0), 'arm_off': (0, 0, 0), **leg('a', -8, 16), **leg('b', -8, 16)},
        'show': knight_model.STAR_PARTS,
    }


def death_pose(i):
    fall = [0, 25, 80, 90][i]
    knees = [25, 60, 40, 30][i]
    upper = [
        {'chest': -15, 'head': -20, 'arm_main': -60, 'arm_off': -40},
        {'chest': 25, 'head': 25, 'arm_main': 10, 'arm_off': 20},
        {'chest': 10, 'head': 35, 'arm_main': 40, 'arm_off': 35},
        {'chest': 5, 'head': 45, 'arm_main': 20, 'arm_off': 25},
    ][i]
    pose = {'rotate': {**upper, **leg('a', -knees / 2, knees), **leg('b', -knees / 2, knees), 'root': (0, fall, 0)}, 'ground_on': GROUND_PARTS}
    if fall:
        pose['center_on'] = (['torso', 'helmet'], 0)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
    poses += per_view(ATTACK_FRAMES, attack_pose)
    poses += [(frame, spin_pose(i)) for i, frame in enumerate(SPIN_FRAMES)]
    poses += [(frame, stunned_pose(i)) for i, frame in enumerate(STUNNED_FRAMES)]
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [400], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward', 'side_variant': False},
    'attack': {'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}', 'direction': 'forward', 'side_variant': False},
    'spin': {'frames': SPIN_FRAMES, 'durations': SPIN_DURATIONS, 'tag': PREFIX + '_spin_{view}', 'direction': 'forward'},
    'stunned': {'frames': STUNNED_FRAMES, 'durations': STUNNED_DURATIONS, 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'},
    'death': {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
}


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    knight_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), knight_model.STAR_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, [], VIEWS, knight_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
