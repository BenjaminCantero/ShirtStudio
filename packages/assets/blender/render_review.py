"""Capturas de revisión del kit (Blender 4.5 LTS, Cycles, iluminación de estudio).

Importa los GLB sin comprimir que deja build_kit.py en --work (mismo UV y mismas
normales que los GLB finales), aplica los mapas de normales y de oclusión y la
textura de tejido, y renderiza vistas en rojo sólido y con la cuadrícula de prueba.

    blender -b --python packages/assets/blender/render_review.py -- \
        --work /tmp/kit-trabajo --out /tmp/capturas [--grid /tmp/kit-evidencia] [--quick]

--grid apunta a la carpeta con prueba-camiseta.png / prueba-short.png
(make_evidence_textures.py). --quick baja las muestras para iterar.
"""

import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


WEAVE_REPEAT = 1 / (0.010 * 0.60)   # repeticiones por unidad UV (tile de 10 mm)


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in list(bpy.data.materials):
        bpy.data.materials.remove(block)


def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    return [o for o in bpy.data.objects if o not in before and o.type == "MESH"]


def load(path, colorspace="Non-Color"):
    image = bpy.data.images.load(str(path), check_existing=True)
    image.colorspace_settings.name = colorspace
    return image


def fabric_material(name, work, prefix, mode, grid_png, color):
    mat = bpy.data.materials.new(f"{name}-{mode}")
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Roughness"].default_value = 0.68
    bsdf.inputs["Specular IOR Level"].default_value = 0.25
    bsdf.inputs["Sheen Weight"].default_value = 0.12
    bsdf.inputs["Sheen Roughness"].default_value = 0.5

    if mode == "cuadricula" and grid_png is not None:
        base = nodes.new("ShaderNodeTexImage")
        base.image = load(grid_png, "sRGB")
        color_out = base.outputs["Color"]
    else:
        base = nodes.new("ShaderNodeRGB")
        base.outputs[0].default_value = (*color, 1)
        color_out = base.outputs[0]

    ao = nodes.new("ShaderNodeTexImage")
    ao.image = load(work / f"{prefix}-ao.png")
    ao.interpolation = "Linear"
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1.0
    links.new(color_out, mix.inputs[6])
    links.new(ao.outputs["Color"], mix.inputs[7])
    links.new(mix.outputs[2], bsdf.inputs["Base Color"])

    fold = nodes.new("ShaderNodeTexImage")
    fold.image = load(work / f"{prefix}-normal.png")
    fold_n = nodes.new("ShaderNodeNormalMap")
    fold_n.inputs["Strength"].default_value = 1.0
    links.new(fold.outputs["Color"], fold_n.inputs["Color"])

    uv = nodes.new("ShaderNodeUVMap")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (WEAVE_REPEAT, WEAVE_REPEAT, 1)
    links.new(uv.outputs["UV"], mapping.inputs["Vector"])
    weave = nodes.new("ShaderNodeTexImage")
    weave.image = load(work / "tejido-malla-normal.png")
    weave.extension = "REPEAT"
    weave.interpolation = "Cubic"
    links.new(mapping.outputs["Vector"], weave.inputs["Vector"])
    weave_n = nodes.new("ShaderNodeNormalMap")
    weave_n.inputs["Strength"].default_value = 0.7
    links.new(weave.outputs["Color"], weave_n.inputs["Color"])

    geo = nodes.new("ShaderNodeNewGeometry")
    add = nodes.new("ShaderNodeVectorMath")
    add.operation = "ADD"
    sub = nodes.new("ShaderNodeVectorMath")
    sub.operation = "SUBTRACT"
    norm = nodes.new("ShaderNodeVectorMath")
    norm.operation = "NORMALIZE"
    links.new(fold_n.outputs["Normal"], add.inputs[0])
    links.new(weave_n.outputs["Normal"], add.inputs[1])
    links.new(add.outputs["Vector"], sub.inputs[0])
    links.new(geo.outputs["Normal"], sub.inputs[1])
    links.new(sub.outputs["Vector"], norm.inputs[0])
    links.new(norm.outputs["Vector"], bsdf.inputs["Normal"])
    return mat


def studio(scene, quick):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24 if quick else 96
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.render.resolution_x, scene.render.resolution_y = 1000, 1250
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = -0.1
    world = bpy.data.worlds.new("Estudio")
    scene.world = world
    world.use_nodes = True
    # Fondo claro a la vista de la cámara, iluminación ambiental suave y baja.
    nodes, links = world.node_tree.nodes, world.node_tree.links
    amb = nodes["Background"]
    amb.inputs[0].default_value = (0.86, 0.88, 0.92, 1)
    amb.inputs[1].default_value = 0.22
    vis = nodes.new("ShaderNodeBackground")
    vis.inputs[0].default_value = (0.95, 0.955, 0.965, 1)
    vis.inputs[1].default_value = 1.0
    path = nodes.new("ShaderNodeLightPath")
    mix = nodes.new("ShaderNodeMixShader")
    links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
    links.new(amb.outputs[0], mix.inputs[1])
    links.new(vis.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], nodes["World Output"].inputs["Surface"])


def place_rig(scene, target, azimuth, elevation, distance, lens, key_scale=1.0):
    az, el = math.radians(azimuth), math.radians(elevation)
    # azimuth 0 = cámara en -Y mirando hacia +Y (vista frontal)
    direction = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    location = target + direction * distance
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = lens
    cam_data.clip_start, cam_data.clip_end = 0.02, 20
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = location
    cam.rotation_euler = (target - location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    right = Vector((math.cos(az), math.sin(az), 0))
    up = Vector((0, 0, 1))
    lights = []
    # Softboxes enormes relativos a la cámara: llave a la izquierda y arriba, relleno a la derecha, contraluz.
    for name, offset, energy, size in [
        ("Llave", (-1.4 * right + 1.0 * up) * 1.0 + direction * 1.6, 170 * key_scale, 2.4),
        ("Relleno", (1.8 * right + 0.2 * up) + direction * 1.4, 60 * key_scale, 3.0),
        ("Contraluz", (0.6 * right + 1.9 * up) - direction * 1.4, 70 * key_scale, 1.8),
        ("Suelo", Vector((0, 0, -1.4)) + direction * 0.6, 25 * key_scale, 2.5),
    ]:
        data = bpy.data.lights.new(name, "AREA")
        data.energy, data.size, data.shape = energy, size, "DISK"
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        obj.location = target + Vector(offset)
        obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()
        lights.append(obj)
    return cam, lights


def teardown(cam, lights):
    for obj in [cam, *lights]:
        bpy.data.objects.remove(obj, do_unlink=True)


SHIRT_C = Vector((0, 0, 0.88))
SHORT_C = Vector((0, 0, 0.27))
SHOTS = [
    # nombre, prenda, objetivo, azimut, elevación, distancia, focal
    ("frente", "camiseta", SHIRT_C, 0, 9, 3.0, 85),
    ("espalda", "camiseta", SHIRT_C, 180, 9, 3.0, 85),
    ("tres-cuartos", "camiseta", SHIRT_C, 38, 10, 3.0, 85),
    ("perfil", "camiseta", SHIRT_C, 90, 6, 3.0, 85),
    ("cuello", "camiseta", Vector((0, -0.03, 1.14)), 14, 28, 0.62, 85),
    ("manga", "camiseta", Vector((0.32, -0.02, 1.0)), 52, 8, 0.85, 85),
    ("dobladillo", "camiseta", Vector((0.05, -0.1, 0.6)), 22, 14, 0.7, 85),
    ("tejido-macro", "camiseta", Vector((0.05, -0.12, 0.82)), 18, 6, 0.18, 85),
    ("frente", "short", SHORT_C, 0, 5, 1.55, 85),
    ("espalda", "short", SHORT_C, 180, 5, 1.55, 85),
    ("tres-cuartos", "short", SHORT_C, 38, 8, 1.55, 85),
    ("perfil", "short", SHORT_C, 90, 5, 1.55, 85),
    ("cintura", "short", Vector((0.0, -0.1, 0.45)), 20, 22, 0.55, 85),
    ("tejido-macro", "short", Vector((0.12, -0.11, 0.3)), 18, 6, 0.18, 85),
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--grid", type=Path)
    parser.add_argument("--quick", action="store_true")
    parser.add_argument("--only", default="", help="Filtro por subcadena de nombre de captura")
    parser.add_argument("--color", default="0.30,0.004,0.015")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    args.out.mkdir(parents=True, exist_ok=True)
    color = tuple(float(c) for c in args.color.split(","))

    clear()
    scene = bpy.context.scene
    studio(scene, args.quick)
    prefixes = {"camiseta": "tshirt", "short": "short"}
    garments = {"camiseta": import_glb(args.work / "tshirt.glb"),
                "short": import_glb(args.work / "short.glb")}
    for garment, objects in garments.items():
        for obj in objects:
            for poly in obj.data.polygons:
                poly.use_smooth = True
    for mode in ("rojo", "cuadricula"):
        if mode == "cuadricula" and not args.grid:
            continue
        for garment, objects in garments.items():
            grid = args.grid / f"prueba-{garment}.png" if args.grid else None
            mat = fabric_material(garment, args.work, prefixes[garment], mode, grid, color)
            for obj in objects:
                obj.data.materials.clear()
                obj.data.materials.append(mat)
        for name, garment, target, azimuth, elevation, distance, lens in SHOTS:
            if args.only and args.only not in f"{garment}-{name}":
                continue
            if mode == "cuadricula" and name.endswith("macro"):
                continue
            for other, objects in garments.items():
                for obj in objects:
                    obj.hide_render = other != garment
            cam, lights = place_rig(scene, target, azimuth, elevation, distance, lens)
            scene.render.filepath = str(args.out / f"{garment}-{name}-{mode}.png")
            bpy.ops.render.render(write_still=True)
            teardown(cam, lights)


if __name__ == "__main__":
    main()
