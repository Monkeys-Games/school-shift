import json
import math
import os

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

LAYERS = ['corpo', 'arma', 'mao', 'secundario']
UNIT_VIEW = 64
CANVAS = UNIT_VIEW
CENTER_Z = 29
CAMERA_DISTANCE = 100
VIEWS = {
    'down': {'location': (1, -CAMERA_DISTANCE, CENTER_Z), 'rotation': (90, 0, 0)},
    'up': {'location': (-1, CAMERA_DISTANCE, CENTER_Z), 'rotation': (90, 0, 180)},
    'side': {'location': (-CAMERA_DISTANCE, -1, CENTER_Z), 'rotation': (90, 0, -90)},
}
MIRRORED_SIDE = {'location': (CAMERA_DISTANCE, -1, CENTER_Z), 'rotation': (90, 0, 90), 'mirror': True}
HIDDEN_LAYERS = {'down': (), 'up': (), 'side': ('arma', 'mao')}
PIVOT_PREFIX = 'pivot_'
ANCHOR_PREFIX = 'anchor_'


def pivot_name(name):
    return PIVOT_PREFIX + name


def new_empty(name, location, parent, rest_world):
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_size = 2
    bpy.context.scene.collection.objects.link(empty)
    if parent is None:
        empty.location = location
        return empty
    empty.parent = parent
    empty.location = Vector(location) - rest_world[parent.name]
    return empty


def build_rig(pivots, anchors):
    rest_world = {}
    rig = {}
    for name, location, parent_name, object_names in pivots:
        parent = rig.get(parent_name)
        empty = new_empty(pivot_name(name), location, parent, rest_world)
        rest_world[empty.name] = Vector(location)
        rig[name] = empty
    for name, (parent_name, location) in anchors.items():
        parent = rig[parent_name]
        new_empty(ANCHOR_PREFIX + name, location, parent, rest_world)
    bpy.context.view_layer.update()
    for name, _, _, object_names in pivots:
        for object_name in object_names:
            obj = bpy.data.objects[object_name]
            obj.parent = rig[name]
            obj.matrix_parent_inverse = rig[name].matrix_world.inverted()
    rest_local = {name: empty.location.copy() for name, empty in rig.items()}
    return rig, rest_local


def as_euler(degrees):
    if isinstance(degrees, (int, float)):
        return (degrees, 0, 0)
    return degrees


def apply_pose(rig, rest_local, pose):
    for name, empty in rig.items():
        empty.location = rest_local[name]
        empty.rotation_euler = (0, 0, 0)
    for name, degrees in pose.get('rotate', {}).items():
        rig[name].rotation_euler = [math.radians(v) for v in as_euler(degrees)]
    for name, offset in pose.get('offset', {}).items():
        rig[name].location = rest_local[name] + Vector(offset)


def lowest_point(object_names):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    lowest = math.inf
    for object_name in object_names:
        obj = bpy.data.objects[object_name].evaluated_get(depsgraph)
        mesh = obj.to_mesh()
        for vertex in mesh.vertices:
            lowest = min(lowest, (obj.matrix_world @ vertex.co).z)
        obj.to_mesh_clear()
    return lowest


def horizontal_center(object_names):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    xs = []
    for object_name in object_names:
        obj = bpy.data.objects[object_name].evaluated_get(depsgraph)
        mesh = obj.to_mesh()
        xs += [(obj.matrix_world @ vertex.co).x for vertex in mesh.vertices]
        obj.to_mesh_clear()
    return (min(xs) + max(xs)) / 2


def center(rig, parts, target_x):
    rig['root'].location.x += round(target_x - horizontal_center(parts))


def ground(rig, rest_local, feet):
    root = rig['root']
    root.location.z = rest_local['root'].z + math.floor(0.5 - lowest_point(feet))


def key_pose(rig, frame):
    for empty in rig.values():
        empty.keyframe_insert('location', frame=frame)
        empty.keyframe_insert('rotation_euler', frame=frame)


def key_visibility(toggled, shown, frame):
    for name in toggled:
        obj = bpy.data.objects[name]
        obj.hide_render = name not in shown
        obj.keyframe_insert('hide_render', frame=frame)


def key_all(rig, rest_local, feet, poses, toggled=(), extras=None):
    prefs = bpy.context.preferences.edit
    previous = prefs.keyframe_new_interpolation_type
    prefs.keyframe_new_interpolation_type = 'CONSTANT'
    for frame, pose in poses:
        apply_pose(rig, rest_local, pose)
        ground(rig, rest_local, pose.get('ground_on', feet))
        rig['root'].location.z += pose.get('airborne', 0)
        if 'center_on' in pose:
            center(rig, *pose['center_on'])
        if extras:
            extras.pose(rig, pose)
        key_pose(rig, frame)
        key_visibility(toggled, pose.get('show', ()), frame)
        if extras:
            extras.key(frame)
    prefs.keyframe_new_interpolation_type = previous


def setup_render(scene):
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = CANVAS
    scene.render.resolution_y = CANVAS
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.filter_size = 0.0
    scene.render.dither_intensity = 0.0
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.eevee.taa_render_samples = 1
    world = scene.world or bpy.data.worlds.new('World')
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = (0, 0, 0, 1)
    background.inputs['Strength'].default_value = 0.0


def rig_camera(scene, body_scale=1.0):
    cam = bpy.data.objects.new('pixel_camera', bpy.data.cameras.new('pixel_camera'))
    scene.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = CANVAS / body_scale
    cam.data.clip_end = 1000
    scene.camera = cam
    sun = bpy.data.objects.new('pixel_sun', bpy.data.lights.new('pixel_sun', 'SUN'))
    scene.collection.objects.link(sun)
    sun.data.energy = math.pi
    sun.data.angle = 0.0
    return cam, sun


def aim(cam, sun, view):
    cam.location = view['location']
    cam.rotation_euler = [math.radians(v) for v in view['rotation']]
    bpy.context.view_layer.update()
    matrix = cam.matrix_world.to_3x3()
    right, up, forward = matrix.col[0], matrix.col[1], -matrix.col[2]
    if view.get('mirror'):
        right = -right
    direction = (0.75 * right - 1.0 * up + 0.55 * forward).normalized()
    sun.rotation_mode = 'QUATERNION'
    sun.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(direction)


def scaled_views(views, body_scale):
    lift = (CANVAS / body_scale - UNIT_VIEW) / 2
    return {name: {**view, 'location': (view['location'][0], view['location'][1], view['location'][2] + lift)} for name, view in views.items()}


def view_group(view_name):
    return 'side' if view_name == 'side' else 'front'


def show_group(group):
    for obj in bpy.data.objects:
        tag = obj.get('view_group')
        if tag:
            obj.hide_render = tag != group


def isolate(layer, hidden_layers):
    for child in bpy.context.view_layer.layer_collection.children:
        child.exclude = child.name not in (layer, 'corpo') or child.name in hidden_layers
        child.holdout = child.name == 'corpo' and layer != 'corpo'


def restore_layers():
    for child in bpy.context.view_layer.layer_collection.children:
        child.exclude = False
        child.holdout = False
    show_group('front')


def anchor_pixels(scene, cam, names):
    bpy.context.view_layer.update()
    pixels = {}
    for name in names:
        co = bpy.data.objects[ANCHOR_PREFIX + name].matrix_world.translation
        u, v, _ = world_to_camera_view(scene, cam, co)
        pixels[name] = (u * CANVAS, (1 - v) * CANVAS)
    return pixels


def render_layers(scene, hidden_layers, frame_dir):
    for layer in LAYERS:
        isolate(layer, hidden_layers)
        scene.render.filepath = os.path.join(frame_dir, f'{layer}.png')
        bpy.ops.render.render(write_still=True)


def render_animations(out_dir, animations, rest_frame, anchor_names, views=None, body_scale=1.0):
    views = views or VIEWS
    scene = bpy.context.scene
    setup_render(scene)
    cam, sun = rig_camera(scene, body_scale)
    rest = {}
    for view_name in views:
        aim(cam, sun, views[view_name])
        scene.frame_set(rest_frame)
        rest[view_name] = anchor_pixels(scene, cam, anchor_names)
    frames = []
    tags = []
    for anim_name, anim in animations.items():
        for view_name in anim.get('views', list(views)):
            view = views[view_name]
            aim(cam, sun, view)
            uses_side_variant = anim.get('side_variant', True)
            show_group(view_group(view_name) if uses_side_variant else 'front')
            hidden_layers = HIDDEN_LAYERS[view_name] if uses_side_variant else ()
            view_frames = anim['frames'][view_name] if isinstance(anim['frames'], dict) else anim['frames']
            first = len(frames) + 1
            turns = anim.get('face_turns', [0] * len(view_frames))
            stages = anim.get('stages', ['full'] * len(view_frames))
            for frame, duration, face_turns, stage in zip(view_frames, anim['durations'], turns, stages):
                scene.frame_set(frame)
                pixels = anchor_pixels(scene, cam, anchor_names)
                mirror_sign = -1 if view.get('mirror') else 1
                offsets = {
                    name: [mirror_sign * round(pixels[name][0] - rest[view_name][name][0]), round(pixels[name][1] - rest[view_name][name][1])]
                    for name in anchor_names
                }
                index = len(frames) + 1
                render_layers(scene, hidden_layers, os.path.join(out_dir, f'f{index:02d}'))
                frames.append({'index': index, 'view': view_name, 'duration': duration, 'offsets': offsets, 'face_turns': face_turns, 'stage': stage, 'mirror': bool(view.get('mirror'))})
            tags.append([anim['tag'].format(view=view_name), first, len(frames), anim['direction']])
    restore_layers()
    with open(os.path.join(out_dir, 'meta.json'), 'w') as f:
        json.dump({'frames': frames, 'tags': tags}, f, indent=1)
    return len(frames)
