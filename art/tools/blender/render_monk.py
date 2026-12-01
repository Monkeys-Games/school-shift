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
import monk_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(monk_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', f'inimigo_e05_{ERA}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'e05_{ERA}')
PREFIX = f'inimigo_e05_{ERA}'

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 22), 'root', ['robe', 'robe_hem', 'belt', 'belt_knot']),
    ('foot_a', (-3.2, 0, 4), 'root', ['foot_a']),
    ('foot_b', (3.2, 0, 4), 'root', ['foot_b']),
    ('chest', (0, 0.5, 28), 'hips', ['chest']),
    ('head', (0, 0.5, 40), 'chest', monk_model.HEAD_PARTS + monk_model.STAR_PARTS),
    ('arm_main', monk_model.SHOULDER_MAIN, 'chest', monk_model.ARM_PARTS['main'] + monk_model.TOOL_PARTS),
    ('arm_off', monk_model.SHOULDER_OFF, 'chest', monk_model.ARM_PARTS['off']),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, monk_model.BODY_SCALE)
FEET = monk_model.FOOT_PARTS
REST_FRAME = 1

IDLE_FRAMES = [11, 12]
IDLE_DURATIONS = [320, 320]
WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 150
TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
CAST_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
CAST_DURATIONS = [90, 140, 220]
CAST_STEPS = [
    {'main': (-70, 0, 0), 'off': (-40, 0, -20), 'chest': -6},
    {'main': (-140, 0, 0), 'off': (-90, 0, -30), 'chest': -10},
    {'main': (-160, 0, 0), 'off': (-110, 0, -40), 'chest': -12},
]
STUNNED_FRAMES = [51, 52]
STUNNED_DURATIONS = [220, 220]
DEATH_FRAMES = [61, 62, 63, 64]
DEATH_DURATIONS = [100, 120, 140, 400]
GROUND_PARTS = FEET + ['hood', 'robe', 'robe_hem', 'staff']


def idle_pose(i):
    return {
        'rotate': {'head': (-3 * i, 0, 0), 'arm_main': (-10, 0, 0), 'arm_off': (-14 - 4 * i, 0, 0)},
        'offset': {'chest': (0, 0, -0.6 * i)},
    }


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    step = 3 * math.cos(phase)
    return {
        'rotate': {'hips': (0, 4 * math.sin(phase), 0), 'chest': (4, 0, 0), 'arm_main': (-12 + 6 * math.cos(phase), 0, 0), 'arm_off': (-14 - 8 * math.cos(phase), 0, 0)},
        'offset': {'foot_a': (0, -step, 0), 'foot_b': (0, step, 0), 'hips': (0, 0, -0.6 if i % 2 else 0)},
    }


def cast_pose(view, i):
    step = CAST_STEPS[i]
    return {'rotate': {'arm_main': step['main'], 'arm_off': step['off'], 'chest': (step['chest'], 0, 0), 'head': (-8, 0, 0)}}


def telegraph_pose(view, i):
    return cast_pose(view, 0)


def stunned_pose(i):
    return {
        'rotate': {'head': (12, 0, (-10, 10)[i]), 'chest': (6, (-4, 4)[i], 0), 'arm_main': (10, 0, 0), 'arm_off': (5, 0, 0)},
        'show': monk_model.STAR_PARTS,
    }


def death_pose(i):
    fall = [0, 25, 80, 90][i]
    upper = [
        {'chest': -10, 'head': -15, 'arm_main': -50, 'arm_off': -40},
        {'chest': 20, 'head': 20, 'arm_main': 20, 'arm_off': 20},
        {'chest': 10, 'head': 30, 'arm_main': 40, 'arm_off': 30},
        {'chest': 5, 'head': 35, 'arm_main': 30, 'arm_off': 25},
    ][i]
    pose = {'rotate': {**upper, 'root': (0, fall, 0)}, 'ground_on': GROUND_PARTS}
    if fall:
        pose['center_on'] = (['hood', 'robe'], 0)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
    poses += per_view(CAST_FRAMES, cast_pose)
    poses += [(frame, stunned_pose(i)) for i, frame in enumerate(STUNNED_FRAMES)]
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [400], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward', 'side_variant': False},
    'cast': {'frames': CAST_FRAMES, 'durations': CAST_DURATIONS, 'tag': PREFIX + '_cast_{view}', 'direction': 'forward', 'side_variant': False},
    'stunned': {'frames': STUNNED_FRAMES, 'durations': STUNNED_DURATIONS, 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'},
    'death': {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
}


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    monk_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), monk_model.STAR_PARTS)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, [], VIEWS, monk_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
