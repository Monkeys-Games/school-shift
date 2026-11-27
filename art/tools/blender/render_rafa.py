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
import rafa_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(rafa_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_rafa_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'rafa_{ERA}')

LUTE_PARTS = ['lute_body', 'lute_hole', 'lute_neck', 'lute_head', 'lute_string', rafa_model.NOTE, 'hand_neck', 'hand_strum']
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 21), 'root', ['belt', 'hips_cloth']),
    ('leg_a_hip', (-3.4, 0.5, 15.5), 'hips', ['thigh_a']),
    ('leg_a_knee', (-3.4, 0.5, 11.5), 'leg_a_hip', ['boot_a', 'cuff_a']),
    ('leg_a_ankle', (-3.4, 0.5, 2.5), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (3.4, 0.5, 15.5), 'hips', ['thigh_b']),
    ('leg_b_knee', (3.4, 0.5, 11.5), 'leg_b_hip', ['boot_b', 'cuff_b']),
    ('leg_b_ankle', (3.4, 0.5, 2.5), 'leg_b_knee', ['foot_b']),
    ('chest', (0, 0.5, 22), 'hips', ['torso_red', 'torso_yellow', 'ruff', 'arm_neck', 'arm_strum']),
    ('head', (0, 0.5, 38.5), 'chest', [
        'face', 'hair', 'curls_-1', 'curls_1', 'cap_brim', 'cap_crown', 'cap_band', 'feather',
    ]),
    ('lute', rafa_model.LUTE_CENTER, 'chest', LUTE_PARTS),
]
VIEWS = {**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}
DETAIL_ANCHORS = {'face': ('head', (0, -12, 46))}
FEET = ['foot_a', 'foot_b', 'boot_a', 'boot_b']
REST_FRAME = 1
PREFIX = f'aluno_rafa_{ERA}'


IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [220, 180, 180, 220]
IDLE_BODY_DROP = [0, 1, 1, 0]
IDLE_HEAD_BOB = [0, 3, 5, 3]
IDLE_LUTE_SWAY = [0, -3, -5, -3]

WALK_FRAMES = [21, 22, 23, 24, 25, 26]
WALK_DURATION = 90
WALK_HIP_SWING = 26
WALK_KNEE_BEND = 50
WALK_LEAN = 6
WALK_HEAD_COUNTER = -4
WALK_LUTE_BOUNCE = 4
WALK_CHEST_SINK = 1


def idle_pose(i):
    return {
        'rotate': {'head': (IDLE_HEAD_BOB[i], 0, 0), 'lute': (0, IDLE_LUTE_SWAY[i], 0)},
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
            'lute': (0, WALK_LUTE_BOUNCE * math.sin(2 * phase), 0),
        },
        'offset': {'chest': (0, 0, -WALK_CHEST_SINK)},
    }


ATTACK_FRAMES = {'down': [31, 32, 33, 34], 'up': [41, 42, 43, 44], 'side': [51, 52, 53, 54]}
ATTACK_DURATIONS = [150, 60, 110, 130]
NEAR_WAVE = {'down': 'wave_front_near', 'up': 'wave_front_near', 'side': 'wave_side_near'}
FAR_WAVE = {'down': 'wave_front_far', 'up': 'wave_front_far', 'side': 'wave_side_far'}
FRONT_ATTACK_STEPS = [
    {'lute': (8, 10, 0), 'chest': (-4, 0, 0), 'lift': 1},
    {'lute': (-6, -8, 0), 'chest': (4, 0, 0), 'waves': [NEAR_WAVE]},
    {'lute': (-4, -5, 0), 'chest': (3, 0, 0), 'waves': [NEAR_WAVE, FAR_WAVE]},
    {'lute': (0, 0, 0), 'chest': (1, 0, 0), 'waves': [FAR_WAVE]},
]
SIDE_LUTE_SHIFT = (12, 0, 0)
SIDE_ATTACK_STEPS = [
    {'lute': (15, 0, 0), 'chest': (-5, 0, 0), 'lift': 1},
    {'lute': (-15, 0, 0), 'chest': (5, 0, 0), 'waves': [NEAR_WAVE]},
    {'lute': (-10, 0, 0), 'chest': (4, 0, 0), 'waves': [NEAR_WAVE, FAR_WAVE]},
    {'lute': (0, 0, 0), 'chest': (1, 0, 0), 'waves': [FAR_WAVE]},
]


def attack_pose(view, i):
    step = (SIDE_ATTACK_STEPS if view == 'side' else FRONT_ATTACK_STEPS)[i]
    offsets = {'chest': (0, 0, step.get('lift', 0))}
    if view == 'side':
        offsets['lute'] = SIDE_LUTE_SHIFT
    return {
        'rotate': {'lute': step['lute'], 'chest': step['chest']},
        'offset': offsets,
        'show': [wave[view] for wave in step.get('waves', [])],
    }


SKILL_FRAMES = {'down': [61, 62, 63, 64], 'up': [65, 66, 67, 68], 'side': [71, 72, 73, 74]}
SKILL_DURATIONS = [80, 100, 120, 150]
NOTE_GLOW = [rafa_model.NOTE]
FRONT_SKILL_STEPS = [
    {'lute': (6, 6, 0), 'chest': (-3, 0, 0), 'head': (6, 0, 0)},
    {'lute': (-6, -12, 0), 'chest': (-3, 0, 0), 'head': (-3, 0, 0), 'note': True},
    {'lute': (-6, -18, 0), 'chest': (4, 0, 0), 'head': (-3, 0, 0), 'note': True, 'waves': [FAR_WAVE]},
    {'lute': (0, -4, 0), 'chest': (2, 0, 0), 'head': (0, 0, 0)},
]
SIDE_SKILL_STEPS = [
    {'lute': (10, 0, 0), 'chest': (-4, 0, 0), 'head': (6, 0, 0)},
    {'lute': (-14, 0, 0), 'chest': (-3, 0, 0), 'head': (-3, 0, 0), 'note': True},
    {'lute': (-14, 0, 0), 'chest': (4, 0, 0), 'head': (-3, 0, 0), 'note': True, 'waves': [FAR_WAVE]},
    {'lute': (0, 0, 0), 'chest': (2, 0, 0), 'head': (0, 0, 0)},
]


def skill_pose(view, i):
    step = (SIDE_SKILL_STEPS if view == 'side' else FRONT_SKILL_STEPS)[i]
    offsets = {'chest': (0, 0, step.get('lift', 0))}
    if view == 'side':
        offsets['lute'] = SIDE_LUTE_SHIFT
    shown = [wave[view] for wave in step.get('waves', [])]
    if step.get('note'):
        shown += NOTE_GLOW
    return {
        'rotate': {'lute': step['lute'], 'chest': step['chest'], 'head': step['head']},
        'offset': offsets,
        'show': shown,
    }


DASH_FRAMES = {'down': [91, 92], 'up': [93, 94], 'side': [95, 96]}
DASH_DURATIONS = [70, 70]
ENTRY_DURATIONS = [70, 70, 80]
ENTRY_STAGES = ['outline', 'flat', 'full']
DEATH_FRAMES = [101, 102, 103, 104, 105]
DEATH_DURATIONS = [120, 150, 120, 150, 200]
DEATH_FACE_TURNS = [0, 0, 1, 1, 1]
BODY_PARTS = ['hair', 'face', 'ruff', 'torso_red', 'torso_yellow', 'belt', 'boot_a', 'boot_b', 'foot_a', 'foot_b']
GROUND_PARTS = BODY_PARTS + ['cap_brim', 'cap_crown', 'feather', 'lute_body', 'lute_head']
CANVAS_CENTER_X = 0


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def dash_pose(view, i):
    legs = [{**leg('a', -30, 20), **leg('b', 35, 55)}, {**leg('a', -10, 60), **leg('b', 25, 10)}][i]
    lean = [20, 14][i]
    return {
        'rotate': {**legs, 'chest': lean, 'head': -lean / 2, 'lute': (lean / 2, 0, 0)},
        'offset': {'chest': (0, 0, -1)},
    }


def death_pose(i):
    fall = [0, 12, 88, 90, 90][i]
    lift = [0, 0, 2, 1, 1][i]
    knees = [0, 70, 50, 40, 45][i]
    upper = [
        {'chest': -12, 'head': -10, 'lute': (-10, 0, 0)},
        {'chest': 20, 'head': 10, 'lute': (15, 0, 0)},
        {'chest': 10, 'head': 0, 'lute': (25, 0, 0)},
        {'chest': 6, 'head': 0, 'lute': (20, 0, 0)},
        {'chest': 4, 'head': 0, 'lute': (18, 0, 0)},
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
    rafa_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, DETAIL_ANCHORS)
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), rafa_model.TOGGLED_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(DETAIL_ANCHORS), VIEWS)
    scene.frame_set(REST_FRAME)
    if ERA == 'passado':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
