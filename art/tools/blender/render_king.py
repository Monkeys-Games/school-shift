import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
import king_model
import model_kit
import pixel_rig

importlib.reload(model_kit)
importlib.reload(king_model)
importlib.reload(pixel_rig)
pixel_rig.CANVAS = king_model.CANVAS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
PHASE = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'f1'
FORM = {'f1': 'king', 'f2': 'throne', 'f3': 'specter'}[PHASE]
SPECTER = FORM == 'specter'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'chefes', f'chefe_b1_{PHASE}.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'b1_{PHASE}_passado')
PREFIX = f'chefe_b1_{PHASE}'

HEAD_PARTS = ['head', 'hood'] + king_model.CROWN_PARTS
CHEST_PARTS = ['neck', 'torso', 'chest_plate', 'chest_gem', 'cape']
ARM_PARTS = {label: [f'pauldron_{label}', f'upper_arm_{label}', f'forearm_{label}', f'hand_{label}'] for label in ('main', 'off')}

LEG_PIVOTS = [
    ('leg_a_hip', (-4, 0.5, 17), 'hips', ['thigh_a']),
    ('leg_a_knee', (-4, 0.5, 10), 'leg_a_hip', ['knee_a', 'shin_a']),
    ('leg_a_ankle', (-4, 0.5, 3), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (4, 0.5, 17), 'hips', ['thigh_b']),
    ('leg_b_knee', (4, 0.5, 10), 'leg_b_hip', ['knee_b', 'shin_b']),
    ('leg_b_ankle', (4, 0.5, 3), 'leg_b_knee', ['foot_b']),
]
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 20), 'root', ['belt', 'buckle'] + (king_model.TAIL_PARTS if SPECTER else ['skirt'])),
    *([] if SPECTER else LEG_PIVOTS),
    ('chest', (0, 0.5, 22), 'hips', CHEST_PARTS),
    ('head', (0, 0.5, 41), 'chest', ['head', 'hood'] if SPECTER else HEAD_PARTS),
    ('arm_main', king_model.SHOULDER_MAIN, 'chest', ARM_PARTS['main'] + king_model.SWORD_PARTS),
    ('arm_off', king_model.SHOULDER_OFF, 'chest', ARM_PARTS['off']),
]
VIEWS = pixel_rig.scaled_views({**pixel_rig.VIEWS, 'side': pixel_rig.MIRRORED_SIDE}, king_model.BODY_SCALE)
FEET = ['tail_2'] if SPECTER else ['foot_a', 'foot_b']
FLOAT_HEIGHT = 4
SEATED = {'leg_a_hip': -90, 'leg_b_hip': -90, 'leg_a_knee': 90, 'leg_b_knee': 90, 'leg_a_ankle': 0, 'leg_b_ankle': 0}
THRONE_ARM = [-20, -45, -150, -60]
THRONE_DURATIONS = [300, 300, 420, 300]
DEATH_FRAMES = [61, 62, 63, 64]
DEATH_DURATIONS = [120, 140, 160, 500]
REST_FRAME = 1

IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [240, 240, 240, 240]
IDLE_BREATH = [0, 1, 1, 0]

WALK_FRAMES = [21, 22, 23, 24]
WALK_DURATION = 140
WALK_HIP_SWING = 22
WALK_KNEE_BEND = 34
WALK_LEAN = 6
WALK_ARM_SWING = 10

TELEGRAPH_FRAMES = {'down': [31], 'up': [32], 'side': [33]}
ATTACK_FRAMES = {'down': [41, 42, 43], 'up': [44, 45, 46], 'side': [47, 48, 49]}
ATTACK_DURATIONS = [60, 90, 180]
WINDUP = {'main': (-160, 0, 20), 'chest': (-8, 0, 18), 'lunge': (12, 10)}
ATTACK_STEPS = [
    {'main': (-110, 0, -10), 'chest': (8, 0, -8), 'lunge': (8, 25)},
    {'main': (-50, 0, -40), 'chest': (16, 0, -20), 'lunge': (8, 35)},
    {'main': (-30, 0, -30), 'chest': (8, 0, -10), 'lunge': (6, 15)},
]
CHARGE_FRAMES = {'down': [51, 52], 'up': [53, 54], 'side': [55, 56]}
CHARGE_DURATIONS = [90, 90]
CHARGE_STRIDE = [(30, 20), (-20, 40)]


def leg(side, hip, knee):
    if SPECTER:
        return {}
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def idle_pose(i):
    breath = IDLE_BREATH[i]
    return {
        'rotate': {'arm_main': (-10 - breath * 2, 0, 0), 'arm_off': (-6, 0, 0), 'head': (-breath * 2, 0, 0)},
        'offset': {'chest': (0, 0, -breath * 0.6)},
    }


def walk_pose(i):
    phase = 2 * math.pi * i / len(WALK_FRAMES)
    swing = WALK_HIP_SWING * math.cos(phase)
    knee_a = WALK_KNEE_BEND * max(0.0, -math.sin(phase))
    knee_b = WALK_KNEE_BEND * max(0.0, math.sin(phase))
    arms = WALK_ARM_SWING * math.cos(phase)
    return {
        'rotate': {
            'leg_a_hip': -swing, 'leg_b_hip': swing,
            'leg_a_knee': knee_a, 'leg_b_knee': knee_b,
            'leg_a_ankle': swing - knee_a, 'leg_b_ankle': -swing - knee_b,
            'chest': WALK_LEAN, 'arm_main': (-12 + arms, 0, 0), 'arm_off': (-8 - arms, 0, 0),
        },
        'offset': {'chest': (0, 0, -1 if i % 2 else 0)},
    }


def floating(pose, lift=FLOAT_HEIGHT):
    if SPECTER:
        pose['airborne'] = lift
    return pose


def strike(step):
    knee, hip = step['lunge']
    return floating({
        'rotate': {'arm_main': step['main'], 'arm_off': (-30, 0, -20), 'chest': step['chest'], **leg('a', -hip, knee), **leg('b', hip / 2, knee)},
        'offset': {'chest': (0, 0, -1)},
    })


def throne_pose(i):
    return {'rotate': {**SEATED, 'arm_main': (THRONE_ARM[i], 0, 0), 'arm_off': (-40, 0, 0), 'head': (-4 if i == 2 else 0, 0, 0)}}


def specter_idle(i):
    bob = IDLE_BREATH[i]
    return floating({'rotate': {'arm_main': (-14, 0, 0), 'arm_off': (-10, 0, 0), 'hips': (0, 0, (-6, 0, 6, 0)[i])}}, FLOAT_HEIGHT + bob * 2)


def specter_walk(i):
    sway = 10 * math.cos(2 * math.pi * i / len(WALK_FRAMES))
    return floating({'rotate': {'chest': 14, 'hips': (8, 0, sway), 'arm_main': (-20, 0, 0), 'arm_off': (10, 0, 0)}}, FLOAT_HEIGHT + i % 2)


def specter_death(i):
    fall = [0, 15, 60, 85][i]
    pose = {
        'rotate': {'root': (0, fall, 0), 'chest': (20 + i * 8, 0, 0), 'head': (25, 0, 0), 'arm_main': (20, 0, 0), 'arm_off': (30, 0, 0)},
        'ground_on': ['head', 'torso', 'tail_0'],
    }
    if fall:
        pose['center_on'] = (['torso', 'tail_0'], 0)
    return pose


def telegraph_pose(view, i):
    return strike(WINDUP)


def attack_pose(view, i):
    return strike(ATTACK_STEPS[i])


def charge_pose(view, i):
    hip, knee = CHARGE_STRIDE[i]
    return {
        'rotate': {**leg('a', -hip, knee), **leg('b', hip, knee / 2), 'chest': (24, 0, 0), 'head': (-14, 0, 0), 'arm_main': (-70, 0, 0), 'arm_off': (30, 0, 0)},
        'offset': {'chest': (0, 0, -1)},
    }


def per_view(frames, make_pose):
    return [(frame, make_pose(view, i)) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def keyed_poses():
    if FORM == 'throne':
        return [(REST_FRAME, throne_pose(0))] + [(frame, throne_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    if SPECTER:
        poses = [(REST_FRAME, floating({}))]
        poses += [(frame, specter_idle(i)) for i, frame in enumerate(IDLE_FRAMES)]
        poses += [(frame, specter_walk(i)) for i, frame in enumerate(WALK_FRAMES)]
        poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
        poses += per_view(ATTACK_FRAMES, attack_pose)
        poses += [(frame, specter_death(i)) for i, frame in enumerate(DEATH_FRAMES)]
        return poses
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += per_view(TELEGRAPH_FRAMES, telegraph_pose)
    poses += per_view(ATTACK_FRAMES, attack_pose)
    poses += per_view(CHARGE_FRAMES, charge_pose)
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'forward'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'telegraph': {'frames': TELEGRAPH_FRAMES, 'durations': [500], 'tag': PREFIX + '_telegraph_{view}', 'direction': 'forward', 'side_variant': False},
    'attack': {'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}', 'direction': 'forward', 'side_variant': False},
    'charge': {'frames': CHARGE_FRAMES, 'durations': CHARGE_DURATIONS, 'tag': PREFIX + '_charge_{view}', 'direction': 'forward'},
}


def animations_for_form():
    if FORM == 'throne':
        return {'idle': {**ANIMATIONS['idle'], 'durations': THRONE_DURATIONS}}
    if SPECTER:
        return {
            **{name: ANIMATIONS[name] for name in ('idle', 'walk', 'telegraph', 'attack')},
            'death': {'frames': DEATH_FRAMES, 'durations': DEATH_DURATIONS, 'tag': PREFIX + '_death', 'direction': 'forward', 'side_variant': False, 'views': ['down']},
        }
    return ANIMATIONS


def last_frame(animations):
    frames = []
    for anim in animations.values():
        value = anim['frames']
        frames += [f for group in value.values() for f in group] if isinstance(value, dict) else value
    return max(frames)


def main():
    pixel_rig.HIDDEN_LAYERS['side'] = ()
    king_model.build('passado', FORM)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses())
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    animations = animations_for_form()
    scene.frame_end = last_frame(animations)
    count = pixel_rig.render_animations(RENDER_DIR, animations, REST_FRAME, [], VIEWS, king_model.BODY_SCALE)
    scene.frame_set(REST_FRAME)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
