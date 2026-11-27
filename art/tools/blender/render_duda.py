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
import duda_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(duda_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_duda_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'duda_{ERA}')

MAIN_DAGGER = ['main_blade', 'main_guard', 'main_grip', 'main_hand']
OFF_DAGGER = ['off_blade', 'off_guard', 'off_grip', 'off_hand']
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 21), 'root', ['belt', 'buckle', 'hips_cloth', 'pouch', 'pouch_flap']),
    ('leg_a_hip', (-3.4, 0.5, 15.5), 'hips', ['thigh_a']),
    ('leg_a_knee', (-3.4, 0.5, 11.5), 'leg_a_hip', ['boot_a', 'cuff_a']),
    ('leg_a_ankle', (-3.4, 0.5, 2.5), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (3.4, 0.5, 15.5), 'hips', ['thigh_b']),
    ('leg_b_knee', (3.4, 0.5, 11.5), 'leg_b_hip', ['boot_b', 'cuff_b']),
    ('leg_b_ankle', (3.4, 0.5, 2.5), 'leg_b_knee', ['foot_b']),
    ('chest', (0, 0.5, 22), 'hips', ['torso', 'vest', 'strap', 'collar'] + duda_model.SLASH_PARTS),
    ('head', (0, 0.5, 38.5), 'chest', ['hood', 'hood_tip', 'hood_opening', 'face', 'fringe', 'mask', 'mask_knot']),
    ('arm_main', duda_model.SHOULDER_MAIN, 'chest', ['arm_main']),
    ('main_grip', duda_model.HAND_MAIN, 'arm_main', MAIN_DAGGER),
    ('arm_off', duda_model.SHOULDER_OFF, 'chest', ['arm_off']),
    ('off_grip', duda_model.HAND_OFF, 'arm_off', OFF_DAGGER),
]
VIEWS = {**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}
DETAIL_ANCHORS = {'face': ('head', (0, -12, 46.5))}
FEET = ['foot_a', 'foot_b', 'boot_a', 'boot_b']
REST_FRAME = 1
PREFIX = f'aluno_duda_{ERA}'


IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [220, 180, 180, 220]
IDLE_BODY_DROP = [0, 1, 1, 0]
IDLE_DAGGER_TWIRL = [0, 6, 10, 6]

WALK_FRAMES = [21, 22, 23, 24, 25, 26]
WALK_DURATION = 90
WALK_HIP_SWING = 26
WALK_KNEE_BEND = 50
WALK_LEAN = 8
WALK_HEAD_COUNTER = -4
WALK_ARM_SWING = 1.1
WALK_CHEST_SINK = 1


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def idle_pose(i):
    return {
        'rotate': {'main_grip': (IDLE_DAGGER_TWIRL[i], 0, 0)},
        'offset': {'chest': (0, 0, -IDLE_BODY_DROP[i])},
    }


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = WALK_HIP_SWING * math.cos(phase)
    knee_a = WALK_KNEE_BEND * max(0.0, -math.sin(phase))
    knee_b = WALK_KNEE_BEND * max(0.0, math.sin(phase))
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
            'arm_main': WALK_ARM_SWING * swing,
            'arm_off': -WALK_ARM_SWING * swing,
        },
        'offset': {'chest': (0, 0, -WALK_CHEST_SINK)},
    }


ATTACK_FRAMES = {'down': [31, 32], 'up': [41, 42], 'side': [51, 52]}
ATTACK_DURATIONS = [60, 190]
FRONT_ATTACK_STEPS = [
    {'arm': (-60, 40, 0), 'grip': (-50, 0, 0), 'chest': (3, 0, -10), 'off': (-15, 0, 0), 'show': ['slash_front']},
    {'arm': (-75, 55, 0), 'grip': (-60, 0, 0), 'chest': (4, 0, -14), 'off': (-25, 0, 0)},
]
SIDE_ARM_SHIFT = (21, 0, 0)
SIDE_ATTACK_STEPS = [
    {'arm': (-55, 0, 0), 'grip': (120, 0, 0), 'chest': (6, 0, 0), 'off': (-20, 0, 0), 'show': ['slash_side']},
    {'arm': (-70, 0, 0), 'grip': (160, 0, 0), 'chest': (9, 0, 0), 'off': (-30, 0, 0)},
]


def attack_pose(view, i):
    step = (SIDE_ATTACK_STEPS if view == 'side' else FRONT_ATTACK_STEPS)[i]
    return {
        'rotate': {'arm_main': step['arm'], 'main_grip': step['grip'], 'chest': step['chest'], 'arm_off': step['off']},
        'offset': {'arm_main': SIDE_ARM_SHIFT} if view == 'side' else {},
        'show': step.get('show', []),
    }


SKILL_FRAMES = {'down': [61, 62, 63, 64], 'up': [65, 66, 67, 68], 'side': [71, 72, 73, 74]}
SKILL_DURATIONS = [80, 100, 120, 150]
SKILL_LEGS = [(-20, 50), (35, 20), (25, 15), (5, 10)]
FRONT_SKILL_STEPS = [
    {'arm': (20, -20, 0), 'grip': (20, 0, 0), 'chest': 10, 'off': (20, 0, 0), 'drop': 2},
    {'arm': (-60, 40, 0), 'grip': (-50, 0, 0), 'chest': (16, 0, -10), 'off': (35, 0, 0), 'show': ['slash_front']},
    {'arm': (-75, 55, 0), 'grip': (-60, 0, 0), 'chest': (14, 0, -14), 'off': (30, 0, 0)},
    {'arm': (-20, 10, 0), 'grip': (-10, 0, 0), 'chest': 4, 'off': (5, 0, 0)},
]
SIDE_SKILL_STEPS = [
    {'arm': (20, 0, 0), 'grip': (20, 0, 0), 'chest': 10, 'off': (20, 0, 0), 'drop': 2},
    {'arm': (-55, 0, 0), 'grip': (120, 0, 0), 'chest': 18, 'off': (35, 0, 0), 'show': ['slash_side']},
    {'arm': (-70, 0, 0), 'grip': (160, 0, 0), 'chest': 16, 'off': (30, 0, 0)},
    {'arm': (-20, 0, 0), 'grip': (40, 0, 0), 'chest': 4, 'off': (5, 0, 0)},
]


def skill_pose(view, i):
    step = (SIDE_SKILL_STEPS if view == 'side' else FRONT_SKILL_STEPS)[i]
    hip, knee = SKILL_LEGS[i]
    offsets = {'chest': (0, 0, -step.get('drop', 0))}
    if view == 'side':
        offsets['arm_main'] = SIDE_ARM_SHIFT
    return {
        'rotate': {
            **leg('a', -hip, knee), **leg('b', hip, knee / 2),
            'arm_main': step['arm'], 'main_grip': step['grip'], 'chest': step['chest'], 'arm_off': step['off'],
        },
        'offset': offsets,
        'show': step.get('show', []),
    }


DASH_FRAMES = {'down': [91, 92], 'up': [93, 94], 'side': [95, 96]}
DASH_DURATIONS = [70, 70]
ENTRY_DURATIONS = [70, 70, 80]
ENTRY_STAGES = ['outline', 'flat', 'full']
DEATH_FRAMES = [101, 102, 103, 104, 105]
DEATH_DURATIONS = [120, 150, 120, 150, 200]
DEATH_FACE_TURNS = [0, 0, 1, 1, 1]
BODY_PARTS = ['hood', 'face', 'collar', 'torso', 'vest', 'belt', 'boot_a', 'boot_b', 'foot_a', 'foot_b']
GROUND_PARTS = BODY_PARTS + ['main_blade', 'off_blade']
CANVAS_CENTER_X = 0


def dash_pose(view, i):
    legs = [{**leg('a', -30, 20), **leg('b', 35, 55)}, {**leg('a', -10, 60), **leg('b', 25, 10)}][i]
    lean = [20, 14][i]
    return {
        'rotate': {**legs, 'chest': lean, 'head': -lean / 2, 'arm_main': 40, 'arm_off': 40},
        'offset': {'chest': (0, 0, -1)},
    }


def death_pose(i):
    fall = [0, 12, 88, 90, 90][i]
    lift = [0, 0, 2, 1, 1][i]
    knees = [0, 70, 50, 40, 45][i]
    arms = [
        {'chest': -12, 'head': -10, 'arm_main': -40, 'arm_off': -20},
        {'chest': 20, 'head': 10, 'arm_main': -10, 'arm_off': 10},
        {'chest': 10, 'head': 0, 'arm_main': 30, 'arm_off': 30},
        {'chest': 6, 'head': 0, 'arm_main': 10, 'arm_off': 15},
        {'chest': 4, 'head': 0, 'arm_main': 0, 'arm_off': 10},
    ][i]
    pose = {
        'rotate': {**arms, **leg('a', -knees / 2, knees), **leg('b', -knees / 2, knees), 'root': (0, fall, 0)},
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
    duda_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, DETAIL_ANCHORS)
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), duda_model.TOGGLED_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(DETAIL_ANCHORS), VIEWS)
    scene.frame_set(REST_FRAME)
    if ERA == 'passado':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
