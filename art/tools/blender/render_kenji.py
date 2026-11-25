import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector
import model_kit
import kenji_model
import pixel_rig

importlib.reload(model_kit)
importlib.reload(kenji_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
ERA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'passado'
PREFIX = f'aluno_kenji_{ERA}'
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_kenji_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', f'kenji_{ERA}')

BOW_PARTS = ['bow', 'bow_tip_top', 'bow_tip_bottom', 'bow_band_top', 'bow_band_bottom', 'bow_string', 'glove'] + kenji_model.TOGGLED_PARTS
QUIVER_PARTS = ['quiver', 'quiver_rim', 'quiver_band'] + [f'{part}_{i}' for part in ('shaft', 'fletch') for i in range(3)]
PIVOTS = [
    ('root', (0, 0, 0), None, []),
    ('hips', (0, 0.5, 21), 'root', ['belt', 'buckle', 'skirt']),
    ('leg_a_hip', (-3.4, 0.5, 15.5), 'hips', ['thigh_a']),
    ('leg_a_knee', (-3.4, 0.5, 11.5), 'leg_a_hip', ['boot_a', 'cuff_a']),
    ('leg_a_ankle', (-3.4, 0.5, 2.5), 'leg_a_knee', ['foot_a']),
    ('leg_b_hip', (3.4, 0.5, 15.5), 'hips', ['thigh_b']),
    ('leg_b_knee', (3.4, 0.5, 11.5), 'leg_b_hip', ['boot_b', 'cuff_b']),
    ('leg_b_ankle', (3.4, 0.5, 2.5), 'leg_b_knee', ['foot_b']),
    ('chest', (0, 0.5, 22), 'hips', ['torso', 'vest', 'strap', 'collar']),
    ('head', (0, 0.5, 38.5), 'chest', ['hood', 'hood_tip', 'hood_opening', 'face']),
    ('arm_bow', (-9.2, 0.5, 37.5), 'chest', ['arm_bow', 'bracer_bow']),
    ('bow_grip', (-22.5, -1.3, 30.5), 'arm_bow', BOW_PARTS),
    ('arm_free', (9.4, 0.5, 37.5), 'chest', ['arm_free', 'bracer_free', 'hand_free']),
    ('arm_hang', (-9.4, 0.5, 37.5), 'chest', ['arm_hang', 'bracer_hang', 'hand_hang']),
    ('quiver', (11, 6.5, 39), 'chest', QUIVER_PARTS),
]
DETAIL_ANCHORS = {'face': ('head', (0, -12, 46.5)), 'chest': ('chest', (0, -6, 30.5))}
AIM_POINTS = {
    'nock': ('bow_grip', kenji_model.NOCK),
    'release': ('bow_grip', (kenji_model.STRING_X + 12, -1, 33)),
}
FEET = ['foot_a', 'foot_b', 'boot_a', 'boot_b']

REST_FRAME = 1
IDLE_FRAMES = [11, 12, 13, 14]
IDLE_DURATIONS = [250, 200, 200, 250]
IDLE_BODY_DROP = [0, 1, 1, 0]
IDLE_LAG_DROP = [0, 0, 1, 1]

WALK_FRAMES = [21, 22, 23, 24, 25, 26]
WALK_DURATION = 100
WALK_HIP_SWING = 24
WALK_KNEE_BEND = 50
WALK_LEAN = 8
WALK_HEAD_COUNTER = -4
WALK_FREE_ARM = 1.2
WALK_BOW_ARM = 0.6
WALK_HANG_ARM = 1.2
WALK_CHEST_SINK = 1


ATTACK_FRAMES = {'down': [31, 32, 33, 34], 'up': [41, 42, 43, 44], 'side': [51, 52, 53, 54]}
ATTACK_DURATIONS = [120, 50, 80, 100]
SIDE_AIM_RAISE = 10
SIDE_AIM_CANT = 30
SIDE_AIM_TURN = 90
SCREEN_AIM = {
    'down': {'raised': ((0, -8, 29), (0, -90, 0)), 'lowered': ((-8, -6, 27), (0, -45, 0))},
    'up': {'raised': ((0, -8, 40), (0, 90, 0)), 'lowered': ((-8, -6, 33), (0, 45, 0))},
}
ARROW_PARTS = ['arrow_shaft', 'arrow_head', 'arrow_fletch']
FREE_ARM_REST_DIRECTION = Vector((0.6, -0.2, -10)).normalized()
BOW_ARM_REST_DIRECTION = Vector((-9.3, -1, -8.5)).normalized()
ATTACK_STEPS = [
    {'pull': kenji_model.DRAW_PULL, 'show': ARROW_PARTS, 'free_arm_target': 'nock', 'chest': -3, 'head': 2},
    {'show': ['release_smear'], 'free_arm_target': 'release', 'chest': 0, 'head': 0},
    {'free_arm_target': 'release', 'chest': (0, 0, -6), 'head': 0},
    {'free_arm_target': 'nock', 'free_arm_blend': 0.4, 'chest': 0, 'head': 0, 'lowered': True},
]
CHARGED = ARROW_PARTS + ['charge_glow']
HOLD_STEPS = [
    {'pull': kenji_model.DRAW_PULL, 'show': ARROW_PARTS, 'free_arm_target': 'nock', 'chest': -4, 'head': 2},
    {'pull': kenji_model.DRAW_PULL, 'show': CHARGED, 'free_arm_target': 'nock', 'chest': -4, 'head': 2, 'lift': 1},
]
SKILL_STEPS = [
    {'show': ['pierce_smear'], 'free_arm_target': 'release', 'chest': -5, 'head': 3, 'lift': 2},
    {'show': ['release_smear'], 'free_arm_target': 'release', 'chest': -4, 'head': 2, 'lift': 2},
    {'free_arm_target': 'release', 'chest': (-2, 0, -6), 'head': 0},
    {'free_arm_target': 'nock', 'free_arm_blend': 0.4, 'chest': 0, 'head': 0, 'lowered': True},
]
SIDE_LIFT_DEGREES = 1
STEP_KEYS = ('chest', 'head', 'lowered', 'lift')
HOLD_FRAMES = {'down': [61, 62], 'up': [71, 72], 'side': [81, 82]}
HOLD_DURATIONS = [150, 150]
SKILL_FRAMES = {'down': [63, 64, 65, 66], 'up': [73, 74, 75, 76], 'side': [83, 84, 85, 86]}
SKILL_DURATIONS = [80, 100, 120, 150]


class KenjiExtras:
    def pose(self, rig, pose):
        string = bpy.data.objects['bow_string'].data.splines[0].points[1]
        string.co = (kenji_model.STRING_X + pose.get('pull', 0), -1, 31, 1)
        bow_world = pose.get('bow_world')
        if bow_world:
            place_bow(rig, *bow_world)
        target = pose.get('free_arm_target')
        if target:
            point = bpy.data.objects[pixel_rig.ANCHOR_PREFIX + target]
            bpy.context.view_layer.update()
            aim_pivot(rig['arm_free'], FREE_ARM_REST_DIRECTION, point.matrix_world.translation.copy(), pose.get('free_arm_blend', 1.0))

    def key(self, frame):
        bpy.data.objects['bow_string'].data.splines[0].points[1].keyframe_insert('co', frame=frame)


def aim_pivot(pivot, rest_direction, point, blend=1.0):
    bpy.context.view_layer.update()
    shoulder = pivot.matrix_world.translation
    parent_rotation = pivot.parent.matrix_world.to_quaternion()
    direction = parent_rotation.inverted() @ (point - shoulder).normalized()
    rotation = Quaternion().slerp(rest_direction.rotation_difference(direction), blend)
    pivot.rotation_euler = rotation.to_euler('XYZ')


def place_bow(rig, location, degrees):
    aim_pivot(rig['arm_bow'], BOW_ARM_REST_DIRECTION, Vector(location))
    bpy.context.view_layer.update()
    rotation = Euler([math.radians(v) for v in degrees]).to_quaternion()
    rig['bow_grip'].matrix_world = Matrix.LocRotScale(Vector(location), rotation, None)


def side_bow(step):
    share = 0.5 if step.get('lowered') else 1.0
    raise_degrees = SIDE_AIM_RAISE * share + SIDE_LIFT_DEGREES * step.get('lift', 0)
    return {
        'arm_bow': (0, raise_degrees, SIDE_AIM_TURN * share),
        'bow_grip': (SIDE_AIM_CANT * share, -raise_degrees, 0),
    }


def screen_bow(view, step):
    location, degrees = SCREEN_AIM[view]['lowered' if step.get('lowered') else 'raised']
    lifted = (location[0], location[1], location[2] + step.get('lift', 0))
    return lifted, degrees


def bow_pose(view, step):
    pose = {key: value for key, value in step.items() if key not in STEP_KEYS}
    pose['rotate'] = {'chest': step['chest'], 'head': step['head']}
    if view == 'side':
        pose['rotate'].update(side_bow(step))
    else:
        pose['bow_world'] = screen_bow(view, step)
    return pose


def bow_sequence(frames, steps):
    return [(frame, bow_pose(view, steps[i])) for view, view_frames in frames.items() for i, frame in enumerate(view_frames)]


def idle_pose(i):
    drop = IDLE_BODY_DROP[i]
    lag = IDLE_LAG_DROP[i]
    return {'offset': {'chest': (0, 0, -drop), 'quiver': (0, 0, drop - lag)}}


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
            'arm_free': -WALK_FREE_ARM * swing,
            'arm_bow': WALK_BOW_ARM * swing,
            'arm_hang': WALK_HANG_ARM * swing,
        },
        'offset': {'chest': (0, 0, -WALK_CHEST_SINK)},
    }


CANVAS_CENTER_X = 1
ENTRY_DURATIONS = [70, 70, 80]
ENTRY_STAGES = ['outline', 'flat', 'full']
DASH_FRAMES = {'down': [91, 92], 'up': [93, 94], 'side': [95, 96]}
DASH_DURATIONS = [70, 70]
DEATH_FRAMES = [101, 102, 103, 104, 105]
DEATH_DURATIONS = [120, 150, 120, 150, 200]
DEATH_FACE_TURNS = [0, 0, 1, 1, 1]
BODY_PARTS = [
    'hood', 'face', 'collar', 'torso', 'vest', 'belt', 'skirt', 'boot_a', 'boot_b', 'foot_a', 'foot_b',
    'arm_free', 'hand_free', 'quiver',
]
FLAT_BOW = tuple(math.degrees(angle) for angle in Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_euler('XYZ'))
DROPPED_BOW = [None, None, ((CANVAS_CENTER_X, -9, 6), FLAT_BOW), ((CANVAS_CENTER_X, -9, 3), FLAT_BOW), ((CANVAS_CENTER_X, -9, 3), FLAT_BOW)]


def leg(side, hip, knee):
    return {f'leg_{side}_hip': hip, f'leg_{side}_knee': knee, f'leg_{side}_ankle': -(hip + knee)}


def dash_pose(i):
    legs = [{**leg('a', -30, 20), **leg('b', 35, 55)}, {**leg('a', -10, 60), **leg('b', 25, 10)}][i]
    lean = [20, 14][i]
    return {
        'rotate': {
            **legs,
            'chest': lean,
            'head': -lean / 2,
            'arm_free': 45,
            'arm_bow': 25,
            'arm_hang': 45,
        },
        'offset': {'chest': (0, 0, -1), 'quiver': (0, 1, 0)},
    }


def death_pose(i):
    fall = [0, 12, 88, 90, 90][i]
    lift = [0, 0, 2, 0, 0][i]
    knees = [0, 70, 50, 40, 45][i]
    poses = [
        {'chest': -12, 'head': -10, 'arm_free': -40, 'arm_bow': -20},
        {'chest': 20, 'head': 10, 'arm_free': -10, 'arm_bow': 10},
        {'chest': 10, 'head': 0, 'arm_free': 30, 'arm_bow': 30},
        {'chest': 6, 'head': 0, 'arm_free': 10, 'arm_bow': 15},
        {'chest': 4, 'head': 0, 'arm_free': 0, 'arm_bow': 10},
    ][i]
    pose = {
        'rotate': {**poses, **leg('a', -knees / 2, knees), **leg('b', -knees / 2, knees), 'root': (0, fall, 0)},
        'ground_on': BODY_PARTS,
        'airborne': lift,
    }
    if fall:
        pose['center_on'] = (BODY_PARTS, CANVAS_CENTER_X)
    if DROPPED_BOW[i]:
        pose['bow_world'] = DROPPED_BOW[i]
    return pose


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    poses += bow_sequence(ATTACK_FRAMES, ATTACK_STEPS)
    poses += bow_sequence(HOLD_FRAMES, HOLD_STEPS)
    poses += bow_sequence(SKILL_FRAMES, SKILL_STEPS)
    poses += [(frame, dash_pose(i)) for view_frames in DASH_FRAMES.values() for i, frame in enumerate(view_frames)]
    poses += [(frame, death_pose(i)) for i, frame in enumerate(DEATH_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': PREFIX + '_idle_{view}', 'direction': 'pingpong'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': PREFIX + '_walk_{view}', 'direction': 'forward'},
    'attack': {
        'frames': ATTACK_FRAMES, 'durations': ATTACK_DURATIONS, 'tag': PREFIX + '_attack_{view}',
        'direction': 'forward', 'side_variant': False,
    },
    'skill_hold': {
        'frames': HOLD_FRAMES, 'durations': HOLD_DURATIONS, 'tag': PREFIX + '_skill_hold_{view}',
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
    kenji_model.build(ERA)
    rig, rest_local = pixel_rig.build_rig(PIVOTS, {**DETAIL_ANCHORS, **AIM_POINTS})
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses(), kenji_model.TOGGLED_PARTS, KenjiExtras())
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = DEATH_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(DETAIL_ANCHORS))
    scene.frame_set(REST_FRAME)
    if ERA == 'passado':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
