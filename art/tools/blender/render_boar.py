import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import boar_model
import bpy
import model_kit
import pixel_rig

importlib.reload(model_kit)
importlib.reload(boar_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', 'inimigo_e03_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'e03_{ERA}')
PREFIX = f'inimigo_e03_{ERA}'

HEAD_PARTS = ['head', 'snout', 'nose'] + [f'{part}_{side}' for part in ('nostril', 'tusk', 'eye', 'ear') for side in (-1, 1)] + boar_model.STAR_PARTS
BODY_PARTS = ['torso', 'belly', 'hump', 'tail'] + [f'bristle_{i}' for i in range(7)] + [f'crack_{i}' for i in range(3)]
LEGS = list(boar_model.LEG_ROOTS)

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('body', (0, 1, 14), 'root', BODY_PARTS),
    ('head', (0, -12, 17), 'body', HEAD_PARTS),
    *[(f'leg_{name}', boar_model.LEG_ROOTS[name], 'body', [f'leg_{name}', f'hoof_{name}']) for name in LEGS],
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, boar_model.BODY_SCALE)
FEET = [f'hoof_{name}' for name in LEGS]
REST_FRAME = 1

IDLE_FRAMES = [11, 12]
IDLE_DURATIONS = [320, 320]
WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 110
WALK_SWING = 22
TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
CHARGE_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
CHARGE_DURATIONS = [70, 70, 70]
GALLOP = [
    {'front': -45, 'back': 40, 'body': 6, 'lift': 2},
    {'front': 10, 'back': -10, 'body': 0, 'lift': 4},
    {'front': 40, 'back': -45, 'body': -6, 'lift': 1},
]
STUNNED_FRAMES = [51, 52]
STUNNED_DURATIONS = [220, 220]
DEATH_FRAMES = [61, 62, 63, 64]
DEATH_DURATIONS = [100, 120, 140, 400]
GROUND_PARTS = FEET + ['torso', 'head', 'snout']


def legs(front_a, front_b, back_a, back_b):
    return {'leg_front_a': front_a, 'leg_front_b': front_b, 'leg_back_a': back_a, 'leg_back_b': back_b}


def idle_pose(i):
    return {'rotate': {'head': (6 * i, 0, 0)}, 'offset': {'body': (0, 0, -0.5 * i)}}


def walk_pose(i):
    swing = WALK_SWING * math.cos(2 * math.pi * i / len(WALK_FRAMES))
    return {'rotate': {**legs(-swing, swing, swing, -swing), 'head': (4 * math.sin(math.pi * i / 2), 0, 0)}}


def telegraph_pose(view, i):
    return {'rotate': {**legs(35, -10, -15, -15), 'head': (25, 0, 0), 'body': (8, 0, 0)}, 'offset': {'body': (0, 0, -1)}}


def charge_pose(view, i):
    step = GALLOP[i]
    return {
        'rotate': {**legs(step['front'], step['front'], step['back'], step['back']), 'body': (step['body'], 0, 0), 'head': (15, 0, 0)},
        'airborne': step['lift'],
    }


def stunned_pose(i):
    return {'rotate': {'head': (10, 0, (-12, 12)[i]), 'body': (0, (-3, 3)[i], 0)}, 'show': boar_model.STAR_PARTS}


def death_pose(i):
    roll = [0, 30, 80, 90][i]
    kick = [0, 20, 35, 40][i]
    pose = {'rotate': {'root': (0, roll, 0), **legs(kick, -kick, kick, -kick), 'head': (0, 0, -15 if i else 0)}, 'ground_on': GROUND_PARTS}
    if roll:
        pose['center_on'] = (['torso', 'head'], 0)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
    poses += per_view(CHARGE_FRAMES, charge_pose)
    poses += [(frame, stunned_pose(i)) for i, frame in enumerate(STUNNED_FRAMES)]
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [800], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward'},
    'charge': {'frames': CHARGE_FRAMES, 'durations': CHARGE_DURATIONS, 'tag': PREFIX + '_charge_{view}', 'direction': 'forward'},
    'stunned': {'frames': STUNNED_FRAMES, 'durations': STUNNED_DURATIONS, 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'},
    'death': {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
}


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    boar_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), boar_model.STAR_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, [], VIEWS, boar_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
