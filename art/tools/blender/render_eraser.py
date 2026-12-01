import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
import eraser_model as em
import model_kit
import pixel_rig

importlib.reload(model_kit)
importlib.reload(em)
importlib.reload(pixel_rig)
pixel_rig.CANVAS = em.CANVAS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
PHASE = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'f1'
ERA = 'futuro' if PHASE == 'f2' else 'passado'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'chefes', f'chefe_b3_{PHASE}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'b3_{PHASE}_{ERA}')
PREFIX = f'chefe_b3_{PHASE}'
SUMMONS = PHASE in ('f1', 'f2')
DIES = PHASE == 'f4'
GLITCHY = PHASE == 'f2'

PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('base', (0, 1, 14), 'root', em.DUST_PARTS),
    ('chest', (0, 1, 22), 'base', em.CHEST_PARTS + (em.GLITCH_PARTS if GLITCHY else [])),
    ('head', (0, 0.5, 40), 'chest', em.HEAD_PARTS + em.STAR_PARTS),
    ('arm_main', em.SHOULDER_MAIN, 'chest', em.ARM_PARTS['main']),
    ('arm_off', em.SHOULDER_OFF, 'chest', em.ARM_PARTS['off']),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, em.BODY_SCALE)
FEET = ['dust_tail']
TOGGLED = em.STAR_PARTS + (em.GLITCH_PARTS if GLITCHY else [])
HOVER = 3
REST_FRAME = 1

IDLE_FRAMES = [11, 12, 13, 14]
WALK_FRAMES = [21, 22, 23, 24]
TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
ATTACK_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
ATTACK_STEPS = [
    {'main': (-110, 0, 60), 'off': (-30, 0, 0), 'chest': (6, 0, 25)},
    {'main': (-90, 0, -10), 'off': (-30, 0, 0), 'chest': (10, 0, 0)},
    {'main': (-70, 0, -70), 'off': (-20, 0, 0), 'chest': (8, 0, -25)},
]
CAST_FRAMES = [51, 52, 53, 54]
STUNNED_FRAMES = [61, 62]
DEATH_FRAMES = [71, 72, 73, 74, 75, 76]
GROUND_PARTS = FEET + ['torso', 'eraser_wood', 'eraser_felt']


def hover(pose, extra=0.0):
    pose['airborne'] = HOVER + extra
    return pose


def glitch(i):
    return [em.GLITCH_PARTS[i % 2]] if GLITCHY else []


def idle_pose(i):
    bob = math.sin(2 * math.pi * i / len(IDLE_FRAMES))
    return hover({
        'rotate': {'head': (-3 * bob, 0, 2 * bob), 'arm_main': (-12 - 4 * bob, 0, 0), 'arm_off': (-12 + 4 * bob, 0, 0), 'base': (0, 0, 8 * bob)},
        'show': glitch(i) if i == 2 else [],
    }, bob)


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    return hover({
        'rotate': {'chest': (10, 0, 4 * math.sin(phase)), 'base': (16, 0, 12 * math.sin(phase)), 'arm_main': (-10 + 10 * math.cos(phase), 0, 0), 'arm_off': (-10 - 10 * math.cos(phase), 0, 0)},
        'show': glitch(i) if i == 1 else [],
    }, 0.6 * math.sin(phase))


def telegraph_pose(view, i):
    return hover({'rotate': {'arm_main': (-125, 0, 35), 'arm_off': (-40, 0, -20), 'chest': (-8, 0, 15), 'head': (-10, 0, 0)}})


def attack_pose(view, i):
    step = ATTACK_STEPS[i]
    return hover({'rotate': {'arm_main': step['main'], 'arm_off': step['off'], 'chest': step['chest'], 'head': (6, 0, 0)}, 'show': glitch(i)})


def cast_pose(i):
    lift = (-50, -95, -115, -95)[i]
    return hover({'rotate': {'arm_main': (lift, 0, 30), 'arm_off': (lift, 0, -30), 'chest': (-8, 0, 0), 'head': (-12, 0, 0)}, 'show': glitch(i)}, 1)


def stunned_pose(i):
    return hover({'rotate': {'head': (14, 0, (-12, 12)[i]), 'chest': (12, (-5, 5)[i], 0), 'arm_main': (10, 0, 0), 'arm_off': (10, 0, 0)}, 'show': em.STAR_PARTS}, -2)


def death_pose(i):
    fall = [0, 15, 40, 75, 90, 90][i]
    pose = {
        'rotate': {'root': (0, fall, 0), 'head': (0, 0, (0, 10, -15, 20, 25, 25)[i]), 'arm_main': (-40 + 20 * i, 0, 0), 'arm_off': (-40 + 15 * i, 0, 0), 'base': ((0, 20, 40, 60, 70, 70)[i], 0, 0)},
        'ground_on': GROUND_PARTS,
    }
    if fall:
        pose['center_on'] = (['torso', 'eraser_wood'], 0)
    return pose


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    poses = [(REST_FRAME, hover({}))]
    poses += [(f, idle_pose(i)) for i, f in enumerate(IDLE_FRAMES)]
    poses += [(f, walk_pose(i)) for i, f in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
    poses += per_view(ATTACK_FRAMES, attack_pose)
    if SUMMONS:
        poses += [(f, cast_pose(i)) for i, f in enumerate(CAST_FRAMES)]
    poses += [(f, stunned_pose(i)) for i, f in enumerate(STUNNED_FRAMES)]
    if DIES:
        poses += [(f, death_pose(i)) for i, f in enumerate(DEATH_FRAMES)]
    return poses


def animations():
    result = {
        'idle': {'frames': IDLE_FRAMES, 'durations': [220] * 4, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
        'walk': {'frames': WALK_FRAMES, 'durations': [160] * 4, 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
        'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [1000], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward', 'side_variant': False},
        'attack': {'frames': ATTACK_FRAMES, 'durations': [90, 110, 220], 'tag': PREFIX + '_attack_{view}', 'direction': 'forward', 'side_variant': False},
        'stunned': {'frames': STUNNED_FRAMES, 'durations': [240, 240], 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'},
    }
    if SUMMONS:
        result['cast'] = {'frames': CAST_FRAMES, 'durations': [120, 140, 260, 160], 'tag': PREFIX + '_cast_{view}', 'direction': 'forward'}
    if DIES:
        result['death'] = {'frames': DEATH_FRAMES, 'durations': [140, 140, 160, 180, 200, 600], 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']}
    return result


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    em.build(PHASE)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    poses = keyed_poses()
    pixel_rig.key_all(rig, rest_local, FEET, poses, TOGGLED)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = max(frame for frame, _ in poses)
    count = pixel_rig.render_animations(RENDER_DIR, animations(), REST_FRAME, [], VIEWS, em.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
