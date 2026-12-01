import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bomber_model
import bpy
import model_kit
import pixel_rig

importlib.reload(model_kit)
importlib.reload(bomber_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', f'inimigo_e06_{ERA}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'e06_{ERA}')
PREFIX = f'inimigo_e06_{ERA}'
FLYING = ERA == 'futuro'

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('body', (0, 1, 14), 'root', bomber_model.BODY_PARTS),
    ('leg_a', (-3, 1, 11), 'body', bomber_model.LEG_PARTS[-1]),
    ('leg_b', (3, 1, 11), 'body', bomber_model.LEG_PARTS[1]),
    ('head', (0, 0, 31), 'body', bomber_model.HEAD_PARTS + bomber_model.STAR_PARTS),
    ('arm_main', (7, 0, 29), 'body', bomber_model.ARM_MAIN_PARTS),
    ('arm_off', (-7, 0, 29), 'body', bomber_model.ARM_OFF_PARTS),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, bomber_model.BODY_SCALE)
FEET = ['foot_-1', 'foot_1']
TOGGLED = bomber_model.STAR_PARTS + bomber_model.SPARK_PARTS
HOVER = 6
REST_FRAME = 1

IDLE_FRAMES = [11, 12]
IDLE_DURATIONS = [260, 260]
WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 120
FUSE_FRAMES = [31, 32, 33, 34]
FUSE_DURATIONS = [80, 80, 80, 80]
STUNNED_FRAMES = [51, 52]
STUNNED_DURATIONS = [220, 220]
DEATH_FRAMES = [61, 62, 63, 64]
DEATH_DURATIONS = [100, 120, 140, 400]
GROUND_PARTS = FEET + ['body', 'head']


def lift(pose, amount=0.0):
    if FLYING:
        pose['airborne'] = HOVER + amount
    return pose


def idle_pose(i):
    if FLYING:
        return lift({'rotate': {'body': (0, (-3, 3)[i], 0)}}, i)
    return {'rotate': {'head': (-4 * i, 0, 0), 'arm_main': (-20, 0, 0), 'arm_off': (-10 - 4 * i, 0, 0)}, 'offset': {'body': (0, 0, -0.5 * i)}, 'show': [bomber_model.SPARK_PARTS[i]]}


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    if FLYING:
        return lift({'rotate': {'body': (10, 4 * math.sin(phase), 0)}}, math.sin(phase))
    swing = 24 * math.cos(phase)
    return {
        'rotate': {'leg_a': (-swing, 0, 0), 'leg_b': (swing, 0, 0), 'body': (8, 0, 4 * math.sin(phase)), 'arm_main': (-25, 0, 0), 'arm_off': (-15 - swing / 2, 0, 0)},
        'offset': {'body': (0, 0, -0.8 if i % 2 else 0)},
        'show': [bomber_model.SPARK_PARTS[i % 2]],
    }


def fuse_pose(i):
    shake = (-6, 6, -4, 4)[i]
    if FLYING:
        return lift({'rotate': {'body': (0, shake, 0)}, 'show': [bomber_model.SPARK_PARTS[i % 2]]}, -2)
    return {
        'rotate': {'body': (0, shake, 0), 'arm_main': (-110, 0, 0), 'arm_off': (-60, 0, 20), 'head': (-12, 0, 0)},
        'show': [bomber_model.SPARK_PARTS[i % 2]],
    }


def stunned_pose(i):
    pose = {'rotate': {'head': (10, 0, (-12, 12)[i]), 'body': (0, (-6, 6)[i], 0)}, 'show': bomber_model.STAR_PARTS}
    return lift(pose, -3) if FLYING else pose


def death_pose(i):
    roll = [0, 30, 80, 90][i]
    pose = {'rotate': {'root': (0, roll, 0), 'arm_main': (30 if i else 0, 0, 0), 'head': (20 if i else 0, 0, 0)}, 'ground_on': GROUND_PARTS}
    if roll:
        pose['center_on'] = (['body'], 0)
    return pose


def keyed_poses():
    poses = [(REST_FRAME, lift({}))]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += [(frame, fuse_pose(i)) for i, frame in enumerate(FUSE_FRAMES)]
    poses += [(frame, stunned_pose(i)) for i, frame in enumerate(STUNNED_FRAMES)]
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'fuse': {'frames': FUSE_FRAMES, 'durations': FUSE_DURATIONS, 'tag': PREFIX + '_fuse_{view}', 'direction': 'forward'},
    'stunned': {'frames': STUNNED_FRAMES, 'durations': STUNNED_DURATIONS, 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'},
    'death': {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
}


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    bomber_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), TOGGLED)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, [], VIEWS, bomber_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
