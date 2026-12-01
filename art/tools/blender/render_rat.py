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
import rat_model

importlib.reload(model_kit)
importlib.reload(rat_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', f'inimigo_e04_{ERA}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'e04_{ERA}')
PREFIX = f'inimigo_e04_{ERA}'

WHISKERS = [f'whisker_{side}_{k}' for side in (-1, 1) for k in range(2)]
HEAD_PARTS = ['head', 'snout', 'nose', 'tooth'] + [f'{part}_{side}' for part in ('ear', 'eye') for side in (-1, 1)] + WHISKERS + rat_model.STAR_PARTS
BODY_PARTS = ['torso', 'belly', 'haunch']
LEGS = list(rat_model.LEG_ROOTS)

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('body', (0, 1, 5), 'root', BODY_PARTS),
    ('head', (0, -4, 8), 'body', HEAD_PARTS),
    ('tail', (0, 7, 5.5), 'body', rat_model.TAIL_PARTS),
    *[(f'leg_{name}', rat_model.LEG_ROOTS[name], 'body', [f'leg_{name}', f'paw_{name}']) for name in LEGS],
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, rat_model.BODY_SCALE)
FEET = [f'paw_{name}' for name in LEGS]
REST_FRAME = 1

IDLE_FRAMES = [11, 12]
IDLE_DURATIONS = [200, 200]
WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 80
WALK_SWING = 30
STUNNED_FRAMES = [51, 52]
STUNNED_DURATIONS = [220, 220]
DEATH_FRAMES = [61, 62, 63, 64]
DEATH_DURATIONS = [80, 100, 120, 400]
GROUND_PARTS = FEET + ['torso', 'head']


def legs(front_a, front_b, back_a, back_b):
    return {'leg_front_a': front_a, 'leg_front_b': front_b, 'leg_back_a': back_a, 'leg_back_b': back_b}


def idle_pose(i):
    return {'rotate': {'head': (-8 * i, 0, 6 * i), 'tail': (0, 0, 15 - 30 * i)}, 'offset': {'body': (0, 0, -0.3 * i)}}


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = WALK_SWING * math.cos(phase)
    return {'rotate': {**legs(-swing, swing, swing, -swing), 'tail': (0, 0, 20 * math.sin(phase)), 'head': (3 * math.sin(phase), 0, 0)}}


def stunned_pose(i):
    return {'rotate': {'head': (12, 0, (-15, 15)[i]), 'body': (0, (-4, 4)[i], 0), 'tail': (-20, 0, 0)}, 'show': rat_model.STAR_PARTS}


def death_pose(i):
    roll = [0, 40, 85, 90][i]
    kick = [0, 25, 40, 45][i]
    pose = {'rotate': {'root': (0, roll, 0), **legs(kick, -kick, kick, -kick), 'tail': (0, 0, 30 if i else 0)}, 'ground_on': GROUND_PARTS}
    if roll:
        pose['center_on'] = (['torso', 'head'], 0)
    return pose


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += [(frame, stunned_pose(i)) for i, frame in enumerate(STUNNED_FRAMES)]
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'stunned': {'frames': STUNNED_FRAMES, 'durations': STUNNED_DURATIONS, 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'},
    'death': {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
}


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    rat_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), rat_model.STAR_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, [], VIEWS, rat_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
