import os
import sys

import bpy
from mathutils import Vector

TOOLS_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

from palette import COLORS

LAYERS = ['corpo', 'arma', 'mao', 'secundario']


def srgb_to_linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def rgba(letter):
    hex_value = COLORS[letter].lstrip('#')
    channels = [int(hex_value[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [srgb_to_linear(c) for c in channels] + [1.0]


def toon_material(name, tones):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    diffuse = nodes.new('ShaderNodeBsdfDiffuse')
    diffuse.inputs['Color'].default_value = (1, 1, 1, 1)
    to_rgb = nodes.new('ShaderNodeShaderToRGB')
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    hi, mid, dark = tones
    elements = ramp.color_ramp.elements
    elements[0].position = 0.0
    elements[0].color = rgba(dark)
    elements[1].position = 0.3
    elements[1].color = rgba(mid)
    top = elements.new(0.62)
    top.color = rgba(hi)
    emission = nodes.new('ShaderNodeEmission')
    output = nodes.new('ShaderNodeOutputMaterial')
    links.new(diffuse.outputs[0], to_rgb.inputs[0])
    links.new(to_rgb.outputs['Color'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], emission.inputs['Color'])
    links.new(emission.outputs[0], output.inputs['Surface'])
    return mat


def create_materials(materials):
    for name, tones in materials.items():
        toon_material(name, tones)


def reset_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for coll in list(bpy.data.collections):
        bpy.data.collections.remove(coll)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh)
    for curve in list(bpy.data.curves):
        bpy.data.curves.remove(curve)
    scene = bpy.context.scene
    for name in LAYERS:
        coll = bpy.data.collections.new(name)
        scene.collection.children.link(coll)
    return {name: bpy.data.collections[name] for name in LAYERS}


def link(obj, coll):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    coll.objects.link(obj)
    return obj


def finish(obj, coll, material, smooth=True):
    obj.data.materials.clear()
    obj.data.materials.append(bpy.data.materials[material])
    if smooth and obj.type == 'MESH':
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return link(obj, coll)


def ellipsoid(name, center, radii, coll, material, segments=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=1, location=center)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = radii
    return finish(obj, coll, material)


def block(name, center, size, coll, material, bevel=0.0, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        mod.affect = 'EDGES'
    return finish(obj, coll, material, smooth=bool(bevel))


def capsule_between(name, start, end, radius, coll, material, radius_end=None):
    start, end = Vector(start), Vector(end)
    direction = end - start
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=radius, radius2=radius_end or radius, depth=direction.length, location=(start + end) / 2)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(direction.normalized())
    return finish(obj, coll, material)


def tapered(name, center, radius_top, radius_bottom, depth, coll, material, scale_y=1.0):
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=radius_bottom, radius2=radius_top, depth=depth, location=center)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (1, scale_y, 1)
    return finish(obj, coll, material)


def only_in(obj, view_group):
    obj['view_group'] = view_group
    return obj


def boolean_cut(target, cutter):
    mod = target.modifiers.new('cut', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cutter
    cutter.hide_render = True
    cutter.hide_viewport = True
