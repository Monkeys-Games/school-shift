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
import livia_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(livia_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_livia_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'livia_{ERA}')

STAFF_PARTS = [
    'staff_shaft', 'staff_band_low', 'staff_band_high', 'staff_cup', 'staff_orb', livia_model.CAST_GLOW, 'hand_staff',
]
SATCHEL_PARTS = ['satchel', 'satchel_flap', 'satchel_clasp']
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0, 18), 'root', ['robe', 'belt', 'belt_tail', 'hem']),
    ('boot_a', (-3.5, -3, 0), 'root', ['boot_-1']),
    ('boot_b', (3.5, -3, 0), 'root', ['boot_1']),
    ('satchel', (11.5, -1, 23), 'hips', SATCHEL_PARTS),
    ('chest', (0, 0, 30), 'hips', ['bodice', 'collar']),
    ('head', (0, 0, 37), 'chest', [
        'face', 'hair', 'bangs', 'hair_side_-1', 'hair_side_1', 'hair_back', 'hairpin',
    ]),
    ('braid', (7.8, -4.5, 38), 'head', ['braid', 'braid_tie']),
    ('arm_staff', livia_model.SHOULDER_STAFF, 'chest', ['arm_staff']),
    ('staff_grip', (livia_model.STAFF_X, livia_model.STAFF_Y, livia_model.HAND_Z), 'arm_staff', STAFF_PARTS),
    ('arm_free', livia_model.SHOULDER_FREE, 'chest', ['arm_free', 'hand_free']),
]
VIEWS = {**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}
DETAIL_ANCHORS = {'face': ('head', (0, -10.5, 44)), 'hem': ('hips', (0, -8, 4))}
FEET = ['boot_-1', 'boot_1']
REST_FRAME = 1
PREFIX = f'aluno_livia_{ERA}'


IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [250, 200, 200, 250]
IDLE_BODY_DROP = [0, 1, 1, 0]
IDLE_LAG_DROP = [0, 0, 1, 1]
IDLE_ORB_SWAY = [0, 1, 2, 1]

WALK_FRAMES = [21, 22, 23, 24, 25, 26]
WALK_DURATION = 100
WALK_STEP = 2.5
WALK_FOOT_LIFT = 1.5
WALK_BOB = [0, 1, 0, 0, 1, 0]
WALK_SWAY = 3
WALK_LEAN = 3
WALK_STAFF_SWING = 8
WALK_FREE_SWING = 14
WALK_BRAID_SWING = 6
WALK_SATCHEL_SWING = 8


def idle_pose(i):
    drop = IDLE_BODY_DROP[i]
    lag = IDLE_LAG_DROP[i]
    return {
        'rotate': {'staff_grip': (IDLE_ORB_SWAY[i], 0, 0)},
        'offset': {'chest': (0, 0, -drop), 'braid': (0, 0, drop - lag), 'satchel': (0, 0, -lag)},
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
            'arm_staff': -WALK_STAFF_SWING * swing,
            'arm_free': WALK_FREE_SWING * swing,
            'braid': (WALK_BRAID_SWING * lagged, 0, 0),
            'satchel': (WALK_SATCHEL_SWING * lagged, 0, 0),
        },
        'offset': {
            'chest': (0, 0, -WALK_BOB[i]),
            'boot_a': (0, -WALK_STEP * swing, lift_a),
            'boot_b': (0, WALK_STEP * swing, lift_b),
        },
    }


ATTACK_FRAMES = {'down': [31, 32, 33, 34], 'up': [41, 42, 43, 44], 'side': [51, 52, 53, 54]}
ATTACK_DURATIONS = [240, 70, 180, 210]
CAST = [livia_model.CAST_GLOW]
FRONT_ATTACK_STEPS = [
    {'arm': (-10, 6, 0), 'grip': (0, 12, 0), 'chest': (-4, 0, 6), 'free': (-20, 0, 0)},
    {'arm': (-40, -15, 0), 'grip': (-20, -22, 0), 'chest': (3, 0, -6), 'free': (-45, 0, 0), 'show': CAST},
    {'arm': (-45, -18, 0), 'grip': (-25, -26, 0), 'chest': (4, 0, -8), 'free': (-40, 0, 0)},
    {'arm': (-15, -5, 0), 'grip': (-5, -6, 0), 'chest': (0, 0, -3), 'free': (-10, 0, 0)},
]
SIDE_ARM_SHIFT = (21, 0, 0)
SIDE_ATTACK_STEPS = [
    {'arm': (-30, 0, 0), 'grip': (-15, 0, 0), 'chest': (-5, 0, 0), 'free': (-20, 0, 0)},
    {'arm': (25, 0, 0), 'grip': (20, 0, 0), 'chest': (4, 0, 0), 'free': (-45, 0, 0), 'show': CAST},
    {'arm': (30, 0, 0), 'grip': (30, 0, 0), 'chest': (6, 0, 0), 'free': (-40, 0, 0)},
    {'arm': (10, 0, 0), 'grip': (5, 0, 0), 'chest': (2, 0, 0), 'free': (-10, 0, 0)},
]


def attack_pose(view, i):
    step = (SIDE_ATTACK_STEPS if view == 'side' else FRONT_ATTACK_STEPS)[i]
    return {
        'rotate': {'arm_staff': step['arm'], 'staff_grip': step['grip'], 'chest': step['chest'], 'arm_free': step['free']},
        'offset': {'arm_staff': SIDE_ARM_SHIFT} if view == 'side' else {},
        'show': step.get('show', []),
    }


SKILL_FRAMES = {'down': [61, 62, 63, 64], 'up': [65, 66, 67, 68], 'side': [71, 72, 73, 74]}
SKILL_DURATIONS = [80, 100, 120, 150]
FRONT_SKILL_STEPS = [
    {'arm': (0, -35, 0), 'grip': (0, 15, 0), 'chest': -4, 'free': (-30, 0, 0), 'show': CAST},
    {'arm': (0, -12, 0), 'grip': (0, 6, 0), 'chest': 4, 'free': (-50, 0, 0), 'show': CAST},
    {'arm': (-10, 4, 0), 'grip': (0, 0, 0), 'chest': 7, 'free': (-45, 0, 0), 'show': CAST, 'dip': 1},
    {'arm': (-4, 1, 0), 'grip': (0, 0, 0), 'chest': 2, 'free': (-15, 0, 0)},
]
SIDE_SKILL_STEPS = [
    {'arm': (-35, 0, 0), 'grip': (5, 0, 0), 'chest': -4, 'free': (-70, 0, 0), 'show': CAST},
    {'arm': (12, 0, 0), 'grip': (-12, 0, 0), 'chest': 8, 'free': (-50, 0, 0), 'show': CAST},
    {'arm': (10, 0, 0), 'grip': (-10, 0, 0), 'chest': 7, 'free': (-45, 0, 0), 'show': CAST, 'dip': 1},
    {'arm': (4, 0, 0), 'grip': (-4, 0, 0), 'chest': 2, 'free': (-15, 0, 0)},
]


def skill_pose(view, i):
    step = (SIDE_SKILL_STEPS if view == 'side' else FRONT_SKILL_STEPS)[i]
    offsets = {'chest': (0, 0, -step.get('dip', 0))}
    if view == 'side':
        offsets['arm_staff'] = SIDE_ARM_SHIFT
    return {
        'rotate': {'arm_staff': step['arm'], 'staff_grip': step['grip'], 'chest': step['chest'], 'arm_free': step['free']},
        'offset': offsets,
        'show': step.get('show', []),
    }


DASH_FRAMES = {'down': [91, 92], 'up': [93, 94], 'side': [95, 96]}
DASH_DURATIONS = [70, 70]
DASH_STEPS = [
    {'lean': 16, 'hips': 8, 'step': 3, 'lift': 1, 'arms': 25, 'braid': -25},
    {'lean': 13, 'hips': 6, 'step': 2, 'lift': 0, 'arms': 15, 'braid': -15},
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
DRESS_PARTS = ['robe', 'hem', 'boot_-1', 'boot_1']
BODY_PARTS = ['hair', 'face', 'hair_back', 'bodice'] + DRESS_PARTS
GROUND_PARTS = BODY_PARTS + ['staff_shaft', 'staff_orb', 'satchel']
CANVAS_CENTER_X = 1


def dash_pose(view, i):
    step = DASH_STEPS[i]
    return {
        'rotate': {
            'chest': step['lean'],
            'hips': step['hips'],
            'arm_staff': step['arms'],
            'arm_free': step['arms'],
            'braid': (step['braid'], 0, 0),
            'satchel': (step['braid'], 0, 0),
        },
        'offset': {
            'boot_a': (0, -step['step'], 0),
            'boot_b': (0, step['step'], step['lift']),
        },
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
    livia_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, DETAIL_ANCHORS)
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), livia_model.TOGGLED_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(DETAIL_ANCHORS), VIEWS)
    scene.frame_set(REST_FRAME)
    if ERA == 'passado':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
