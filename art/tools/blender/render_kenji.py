import importlib
import math
import os
import sys
import tempfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import bpy
import kenji_model
import pixel_rig

importlib.reload(kenji_model)
importlib.reload(pixel_rig)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(TOOLS_DIR)))
BLEND_PATH = os.path.join(ROOT, 'art', 'source', 'alunos', 'aluno_kenji_passado.blend')
RENDER_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_blender', 'kenji')

BOW_PARTS = ['arm_bow', 'bracer_bow', 'bow', 'bow_tip_top', 'bow_tip_bottom', 'bow_band_top', 'bow_band_bottom', 'bow_string', 'glove']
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
    ('arm_bow', (-9.2, 0.5, 37.5), 'chest', BOW_PARTS),
    ('arm_free', (9.4, 0.5, 37.5), 'chest', ['arm_free', 'bracer_free', 'hand_free']),
    ('arm_hang', (-9.4, 0.5, 37.5), 'chest', ['arm_hang', 'bracer_hang', 'hand_hang']),
    ('quiver', (11, 6.5, 39), 'chest', QUIVER_PARTS),
]
ANCHORS = {'face': ('head', (0, -12, 46.5)), 'chest': ('chest', (0, -6, 30.5))}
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


def keyed_poses():
    poses = [(REST_FRAME, {})]
    poses += [(frame, idle_pose(i)) for i, frame in enumerate(IDLE_FRAMES)]
    poses += [(frame, walk_pose(i)) for i, frame in enumerate(WALK_FRAMES)]
    return poses


ANIMATIONS = {
    'idle': {'frames': IDLE_FRAMES, 'durations': IDLE_DURATIONS, 'tag': 'aluno_kenji_passado_idle_{view}', 'direction': 'pingpong'},
    'walk': {'frames': WALK_FRAMES, 'durations': [WALK_DURATION] * len(WALK_FRAMES), 'tag': 'aluno_kenji_passado_walk_{view}', 'direction': 'forward'},
}


def main():
    kenji_model.build()
    rig, rest_local = pixel_rig.build_rig(PIVOTS, ANCHORS)
    pixel_rig.key_all(rig, rest_local, FEET, keyed_poses())
    scene = bpy.context.scene
    scene.frame_start = REST_FRAME
    scene.frame_end = WALK_FRAMES[-1]
    count = pixel_rig.render_animations(RENDER_DIR, ANIMATIONS, REST_FRAME, list(ANCHORS))
    scene.frame_set(REST_FRAME)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('rendered', count, 'frames to', RENDER_DIR)


main()
