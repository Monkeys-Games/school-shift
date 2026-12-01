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
import werewolf_model as wm

importlib.reload(model_kit)
importlib.reload(wm)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ERA = ARGS[0] if ARGS else 'passado'
FORM = ARGS[1] if len(ARGS) > 1 else 'human'
SUFFIX = '' if FORM == 'human' else '_fera'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'inimigos', f'inimigo_el2_{ERA}{SUFFIX}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'el2_{ERA}')
PREFIX = f'inimigo_el2_{ERA}{SUFFIX}'
REST_FRAME = 1
IDLE_FRAMES = [11, 12]
WALK_FRAMES = [21, 22, 23, 24]
TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
ACTION_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
MORPH_FRAMES = [51, 52, 53, 54]
STUNNED_FRAMES = [61, 62]
DEATH_FRAMES = [71, 72, 73, 74]


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def human_leg(label, angle):
    return {f'leg_{label}': (angle, 0, 0)}


def human_rig():
    pivots = [
        ('root', (0, 0, 0), None, []),
        ('hips', (0, 0.5, 21), 'root', ['belt']),
        ('leg_a', (-3.4, 0.5, 20), 'hips', wm.HUMAN_LEGS['a']),
        ('leg_b', (3.4, 0.5, 20), 'hips', wm.HUMAN_LEGS['b']),
        ('chest', (0, 0.5, 22), 'hips', wm.HUMAN_BODY),
        ('head', (0, 0.5, 38), 'chest', wm.HUMAN_HEAD + wm.STAR_PARTS),
        ('arm_main', wm.SHOULDER_MAIN, 'chest', wm.HUMAN_ARMS['main'] + wm.SHOT_PARTS),
        ('arm_off', wm.SHOULDER_OFF, 'chest', wm.HUMAN_ARMS['off']),
    ]
    feet = ['foot_a', 'foot_b']

    def idle(i):
        return {'rotate': {'head': (-4 * i, 0, 0), 'chest': (10, 0, 0), 'arm_main': (-10, 0, 0), 'arm_off': (-10, 0, 0)}, 'offset': {'chest': (0, 0, -0.8 * i)}}

    def walk(i):
        swing = 24 * math.cos(2 * math.pi * i / 4)
        return {'rotate': {**human_leg('a', -swing), **human_leg('b', swing), 'chest': (14, 0, 0), 'arm_main': (-10 + swing / 2, 0, 0), 'arm_off': (-10 - swing / 2, 0, 0)}, 'offset': {'chest': (0, 0, -1 if i % 2 else 0)}}

    def telegraph(view, i):
        return {'rotate': {'arm_main': (-80, 0, 0), 'arm_off': (-30, 0, 0), 'chest': (-4, 0, 10)}, 'show': [wm.SHOT_PARTS[0]]}

    def shoot(view, i):
        arm = (-85, -95, -70)[i]
        return {'rotate': {'arm_main': (arm, 0, 0), 'arm_off': (-30, 0, 0), 'chest': (6 * i, 0, -6)}, 'show': [wm.SHOT_PARTS[1]] if i == 0 else []}

    def morph(i):
        return {'rotate': {'chest': (25 + 10 * i, 0, (-6, 6, -6, 6)[i]), 'head': (-25, 0, 0), 'arm_main': (-40 - 20 * i, 0, 30), 'arm_off': (-40 - 20 * i, 0, -30), **human_leg('a', -10), **human_leg('b', 10)}, 'offset': {'chest': (0, 0, -1.5)}}

    def stunned(i):
        return {'rotate': {'head': (14, 0, (-10, 10)[i]), 'chest': (16, (-4, 4)[i], 0), 'arm_main': (10, 0, 0), 'arm_off': (10, 0, 0)}, 'show': wm.STAR_PARTS}

    def death(i):
        fall = [0, 25, 80, 90][i]
        pose = {'rotate': {'chest': [-10, 25, 10, 5][i], 'head': [-15, 25, 35, 40][i], 'arm_main': [-50, 10, 40, 25][i], 'arm_off': [-40, 20, 30, 25][i], 'root': (0, fall, 0)}, 'ground_on': feet + ['head', 'torso']}
        if fall:
            pose['center_on'] = (['torso', 'head'], 0)
        return pose

    poses = [(REST_FRAME, {})]
    poses += [(f, idle(i)) for i, f in enumerate(IDLE_FRAMES)]
    poses += [(f, walk(i)) for i, f in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph)
    poses += per_view(ACTION_FRAMES, shoot)
    poses += [(f, morph(i)) for i, f in enumerate(MORPH_FRAMES)]
    poses += [(f, stunned(i)) for i, f in enumerate(STUNNED_FRAMES)]
    poses += [(f, death(i)) for i, f in enumerate(DEATH_FRAMES)]
    animations = {
        'attack': {'frames': ACTION_FRAMES, 'durations': [80, 120, 200], 'tag': PREFIX + '_attack_{view}', 'direction': 'forward', 'side_variant': False},
        'morph': {'frames': MORPH_FRAMES, 'durations': [120, 120, 120, 140], 'tag': PREFIX + '_morph_{view}', 'direction': 'forward'},
    }
    return pivots, feet, poses, animations, wm.HUMAN_SCALE, wm.STAR_PARTS + wm.SHOT_PARTS


def beast_rig():
    legs = list(wm.BEAST_LEGS)
    pivots = [
        ('root', (0, 0, 0), None, []),
        ('body', (0, 1, 15), 'root', wm.BEAST_BODY),
        ('head', (0, -11, 20), 'body', wm.BEAST_HEAD + wm.STAR_PARTS),
        *[(f'leg_{name}', wm.BEAST_LEGS[name], 'body', [f'leg_{name}', f'paw_{name}']) for name in legs],
    ]
    feet = [f'paw_{name}' for name in legs]

    def quad(fa, fb, ba, bb):
        return {'leg_front_a': fa, 'leg_front_b': fb, 'leg_back_a': ba, 'leg_back_b': bb}

    def idle(i):
        return {'rotate': {'head': (6 * i, 0, 0)}, 'offset': {'body': (0, 0, -0.6 * i)}}

    def walk(i):
        swing = 26 * math.cos(2 * math.pi * i / 4)
        return {'rotate': {**quad(-swing, swing, swing, -swing), 'head': (4 * math.sin(math.pi * i / 2), 0, 0)}}

    def telegraph(view, i):
        return {'rotate': {**quad(35, -10, -15, -15), 'head': (20, 0, 0), 'body': (8, 0, 0)}, 'offset': {'body': (0, 0, -1)}}

    gallop = [(-45, 40, 6, 2), (10, -10, 0, 4), (40, -45, -6, 1)]

    def charge(view, i):
        front, back, tilt, lift = gallop[i]
        return {'rotate': {**quad(front, front, back, back), 'body': (tilt, 0, 0), 'head': (15, 0, 0)}, 'airborne': lift}

    def stunned(i):
        return {'rotate': {'head': (10, 0, (-12, 12)[i]), 'body': (0, (-3, 3)[i], 0)}, 'show': wm.STAR_PARTS}

    def death(i):
        roll = [0, 30, 80, 90][i]
        kick = [0, 20, 35, 40][i]
        pose = {'rotate': {'root': (0, roll, 0), **quad(kick, -kick, kick, -kick)}, 'ground_on': feet + ['torso', 'head']}
        if roll:
            pose['center_on'] = (['torso', 'head'], 0)
        return pose

    poses = [(REST_FRAME, {})]
    poses += [(f, idle(i)) for i, f in enumerate(IDLE_FRAMES)]
    poses += [(f, walk(i)) for i, f in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph)
    poses += per_view(ACTION_FRAMES, charge)
    poses += [(f, stunned(i)) for i, f in enumerate(STUNNED_FRAMES)]
    poses += [(f, death(i)) for i, f in enumerate(DEATH_FRAMES)]
    animations = {
        'charge': {'frames': ACTION_FRAMES, 'durations': [60, 60, 60], 'tag': PREFIX + '_charge_{view}', 'direction': 'forward'},
    }
    return pivots, feet, poses, animations, wm.BEAST_SCALE, wm.STAR_PARTS


def common_animations():
    return {
        'idle': {'frames': IDLE_FRAMES, 'durations': [300, 300], 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
        'walk': {'frames': WALK_FRAMES, 'durations': [120] * 4, 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
        'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [450], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward', 'side_variant': False},
        'stunned': {'frames': STUNNED_FRAMES, 'durations': [220, 220], 'tag': PREFIX + '_stunned_{view}', 'direction': 'forward'},
        'death': {'frames': DEATH_FRAMES, 'durations': [100, 120, 140, 400], 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
    }


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    wm.build(ERA, FORM)
    pivots, feet, poses, extra, scale, toggled = (human_rig if FORM == 'human' else beast_rig)()
    animations = {**common_animations(), **extra}
    rig, rest_local = pixel_rig.build_rig(pivots, {})
    pixel_rig.key_all(rig, rest_local, feet, poses, toggled)
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    views = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, scale)
    count = pixel_rig.render_animations(RENDER_DIR, animations, REST_FRAME, [], views, scale)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
