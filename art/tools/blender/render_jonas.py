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
import jonas_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(jonas_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_jonas_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'jonas_{ERA}')

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 21), 'root', ['belt', 'belt_knot', 'belt_tail', 'hips_cloth']),
    ('leg_a_hip', (-3.8, 0.5, 15.5), 'hips', ['thigh_a']),
    ('leg_a_knee', (-3.8, 0.5, 11.5), 'leg_a_hip', ['boot_a', 'cuff_a']),
    ('leg_a_ankle', (-3.8, 0.5, 2.5), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (3.8, 0.5, 15.5), 'hips', ['thigh_b']),
    ('leg_b_knee', (3.8, 0.5, 11.5), 'leg_b_hip', ['boot_b', 'cuff_b']),
    ('leg_b_ankle', (3.8, 0.5, 2.5), 'leg_b_knee', ['foot_b']),
    ('chest', (0, 0.5, 23), 'hips', ['torso', 'gi_open', 'neck']),
    ('head', (0, 0.5, 38.5), 'chest', ['face', 'hair', 'headband', 'band_tail', 'ear_-1', 'ear_1']),
    ('arm_main', jonas_model.SHOULDER_MAIN, 'chest', ['arm_main', 'fist_main'] + jonas_model.IMPACT_PARTS),
    ('arm_off', jonas_model.SHOULDER_OFF, 'chest', ['arm_off', 'fist_off']),
]
VIEWS = {**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}
DETAIL_ANCHORS = {'face': ('head', (0, -11.5, 44.5))}
FEET = ['foot_a', 'foot_b', 'boot_a', 'boot_b']
REST_FRAME = 1
PREFIX = f'aluno_jonas_{ERA}'


GUARD_MAIN = (-55, 0, 0)
GUARD_OFF = (-70, 0, 0)

IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [180, 160, 160, 180]
IDLE_BODY_DROP = [0, 1, 1, 0]
IDLE_GUARD_BOB = [0, 4, 6, 4]

WALK_FRAMES = [21, 22, 23, 24, 25, 26]
WALK_DURATION = 90
WALK_HIP_SWING = 24
WALK_KNEE_BEND = 45
WALK_LEAN = 6
WALK_HEAD_COUNTER = -3
WALK_GUARD_SWING = 8
WALK_CHEST_SINK = 1


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def guard(main_x, off_x):
    return {
        'arm_main': (GUARD_MAIN[0] + main_x, 0, 0),
        'arm_off': (GUARD_OFF[0] + off_x, 0, 0),
    }


def idle_pose(i):
    bob = IDLE_GUARD_BOB[i]
    return {
        'rotate': guard(bob, -bob),
        'offset': {'chest': (0, 0, -IDLE_BODY_DROP[i])},
    }


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = WALK_HIP_SWING * math.cos(phase)
    knee_a = WALK_KNEE_BEND * max(0.0, -math.sin(phase))
    knee_b = WALK_KNEE_BEND * max(0.0, math.sin(phase))
    guard_swing = WALK_GUARD_SWING * math.cos(phase)
    return {
        'rotate': {
            'leg_a_hip': -swing,
            'leg_b_hip': swing,
            'leg_a_knee': knee_a,
            'leg_b_knee': knee_b,
            'leg_a_ankle': swing - knee_a,
            'leg_b_ankle': -swing - knee_b,
            'chest': WALK_LEAN,
            'head': WALK_HEAD_COUNTER,
            **guard(guard_swing, -guard_swing),
        },
        'offset': {'chest': (0, 0, -WALK_CHEST_SINK)},
    }


ATTACK_FRAMES = {'down': [31, 32], 'up': [41, 42], 'side': [51, 52]}
ATTACK_DURATIONS = [60, 240]
FRONT_ATTACK_STEPS = [
    {'main': (-80, 20, 0), 'off': (-75, 0, 0), 'chest': (14, 0, -14), 'lunge': (6, 30), 'reach': 5, 'impact': True},
    {'main': (-65, 8, 0), 'off': (-72, 0, 0), 'chest': (6, 0, -6), 'lunge': (3, 15), 'reach': 2},
]
SIDE_ATTACK_STEPS = [
    {'main': (-82, 0, 0), 'off': (-40, 0, 0), 'chest': (16, 0, 0), 'lunge': (6, 30), 'reach': 5, 'impact': True},
    {'main': (-70, 0, 0), 'off': (-50, 0, 0), 'chest': (7, 0, 0), 'lunge': (3, 15), 'reach': 2},
]


def attack_pose(view, i):
    step = (SIDE_ATTACK_STEPS if view == 'side' else FRONT_ATTACK_STEPS)[i]
    knee, hip = step['lunge']
    return {
        'rotate': {
            'arm_main': step['main'], 'arm_off': step['off'], 'chest': step['chest'],
            **leg('a', -hip, knee), **leg('b', hip / 2, knee),
        },
        'offset': {'chest': (0, 0, -1), 'arm_main': (0, -step['reach'], 0)},
        'show': jonas_model.IMPACT_PARTS if step.get('impact') else [],
    }


SKILL_FRAMES = {'down': [61, 62, 63, 64], 'up': [65, 66, 67, 68], 'side': [71, 72, 73, 74]}
SKILL_DURATIONS = [80, 100, 120, 150]
SKILL_STEPS = [
    {'main': (-88, 10, 0), 'off': (-88, -10, 0), 'chest': (14, 0, 0), 'lunge': (8, 30), 'reach': 4},
    {'main': (-70, 25, 0), 'off': (-70, -25, 0), 'chest': (4, 0, 0), 'lunge': (25, 15), 'reach': 0, 'dip': 2},
    {'main': (-30, -85, 0), 'off': (-30, 85, 0), 'chest': (-8, 0, 25), 'lunge': (10, 10), 'reach': 0,
     'side_main': (140, 0, 0), 'side_off': (120, 0, 0)},
    {'main': (-50, 0, 0), 'off': (-45, 0, 0), 'chest': (14, 0, -20), 'lunge': (6, 25), 'reach': 3, 'impact': True},
]


def skill_pose(view, i):
    step = SKILL_STEPS[i]
    knee, hip = step['lunge']
    main = step.get('side_main', step['main']) if view == 'side' else step['main']
    off = step.get('side_off', step['off']) if view == 'side' else step['off']
    return {
        'rotate': {
            'arm_main': main, 'arm_off': off, 'chest': step['chest'],
            **leg('a', -hip, knee), **leg('b', hip / 2, knee),
        },
        'offset': {'chest': (0, 0, -step.get('dip', 1)), 'arm_main': (0, -step['reach'], 0),
                   'arm_off': (0, -step['reach'], 0)},
        'show': jonas_model.IMPACT_PARTS if step.get('impact') else [],
    }


DASH_FRAMES = {'down': [91, 92], 'up': [93, 94], 'side': [95, 96]}
DASH_DURATIONS = [70, 70]
ENTRY_DURATIONS = [70, 70, 80]
ENTRY_STAGES = ['outline', 'flat', 'full']
DEATH_FRAMES = [101, 102, 103, 104, 105]
DEATH_DURATIONS = [120, 150, 120, 150, 200]
DEATH_FACE_TURNS = [0, 0, 1, 1, 1]
BODY_PARTS = ['hair', 'face', 'torso', 'belt', 'boot_a', 'boot_b', 'foot_a', 'foot_b']
GROUND_PARTS = BODY_PARTS + ['headband', 'fist_main', 'fist_off']
CANVAS_CENTER_X = 0


def dash_pose(view, i):
    legs = [{**leg('a', -30, 20), **leg('b', 35, 55)}, {**leg('a', -10, 60), **leg('b', 25, 10)}][i]
    lean = [20, 14][i]
    return {
        'rotate': {**legs, 'chest': lean, 'head': -lean / 2, **guard(-15, -10)},
        'offset': {'chest': (0, 0, -1)},
    }


def death_pose(i):
    fall = [0, 12, 88, 90, 90][i]
    lift = [0, 0, 2, 1, 1][i]
    knees = [0, 70, 50, 40, 45][i]
    upper = [
        {'chest': -12, 'head': -10, 'arm_main': -40, 'arm_off': -20},
        {'chest': 20, 'head': 10, 'arm_main': -10, 'arm_off': 10},
        {'chest': 10, 'head': 0, 'arm_main': 30, 'arm_off': 30},
        {'chest': 6, 'head': 0, 'arm_main': 10, 'arm_off': 15},
        {'chest': 4, 'head': 0, 'arm_main': 0, 'arm_off': 10},
    ][i]
    pose = {
        'rotate': {**upper, **leg('a', -knees / 2, knees), **leg('b', -knees / 2, knees), 'root': (0, fall, 0)},
        'ground_on': GROUND_PARTS,
        'airborne': lift,
    }
    if fall:
        pose['center_on'] = (BODY_PARTS, CANVAS_CENTER_X)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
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
    jonas_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, DETAIL_ANCHORS)
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), jonas_model.TOGGLED_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(DETAIL_ANCHORS), VIEWS)
    scene.frame_set(REST_FRAME)
    if ERA == 'passado':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
