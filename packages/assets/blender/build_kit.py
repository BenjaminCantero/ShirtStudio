"""Construye un kit estático en metros con Blender 4.5.18 LTS (Linux).

Uso: blender -b --python packages/assets/blender/build_kit.py -- \
    --source /tmp/mint-football-jersey.glb --evidence /tmp/glb-capturas

Fuente: https://mint.gg/free-3d-models/football-jersey (CC0 1.0).
Descarga: https://mint.gg/free-3d-models/download/football-jersey
SHA256: 357b9f659858e7b57766edf3548e55cc775e0b8b4ffe29dc343edb93391ac312

La fuente es una prenda PLEGADA y cerrada: no basta separarla por normales.
Se retopologiza una silueta vestida y se transfiere un relieve suave muestreado
de su superficie con rayos BVH; no se conserva su topología ni sus texturas.
Los paneles se cortan por los costados (y las mangas por su línea media).
Front/Back usan proyección física X/Z, con U invertida SOLO para Back, para
que el texto se lea desde fuera en ambas vistas. Escala común: 0,60 UV/m.
Las tapas laterales tienen desarrollo propio en el atlas, sin superposición.
Las UV de glTF invierten V respecto de Blender; consultar README y atlas JSON.
No requiere módulos Python externos. --evidence crea renders y planos UV.
Las texturas de prueba se preparan con make_evidence_textures.py (Pillow).
"""

import argparse
import hashlib
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt


ROOT = Path(__file__).resolve().parents[3]
SCALE = 0.60
SOURCE_SHA = "357b9f659858e7b57766edf3548e55cc775e0b8b4ffe29dc343edb93391ac312"


def material(name, color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = 0.86
    # Una textura blanca mínima obliga al exportador a incluir TEXCOORD_0.
    # prune pliega el mapa blanco en el factor, conservando UV y materiales.
    white = bpy.data.images.get("BaseBlanca")
    if white is None:
        white = bpy.data.images.new("BaseBlanca", width=1, height=1)
        white.pixels = [1, 1, 1, 1]
        white.pack()
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = white
    mat.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    # glTF conserva el factor, aunque el mapa sea blanco.
    multiply = mat.node_tree.nodes.new("ShaderNodeMix")
    multiply.data_type = "RGBA"
    multiply.blend_type = "MULTIPLY"
    multiply.inputs[0].default_value = 1
    multiply.inputs[7].default_value = (*color, 1)
    mat.node_tree.links.new(node.outputs["Color"], multiply.inputs[6])
    mat.node_tree.links.new(multiply.outputs[2], shader.inputs["Base Color"])
    return mat


def triangulate(outline, spacing=0.022):
    """CDT restringida: cuadrícula interior + perímetro subdividido exacto."""
    boundary = []
    edge_ids = []
    for i, a in enumerate(outline):
        b = outline[(i + 1) % len(outline)]
        steps = max(1, math.ceil(math.dist(a, b) / spacing))
        for k in range(steps):
            boundary.append(Vector((a[0] + (b[0] - a[0]) * k / steps,
                                    a[1] + (b[1] - a[1]) * k / steps)))
            edge_ids.append(i)
    points = list(boundary)
    xmin, xmax = min(p[0] for p in outline), max(p[0] for p in outline)
    zmin, zmax = min(p[1] for p in outline), max(p[1] for p in outline)
    for iz in range(1, math.ceil((zmax - zmin) / spacing)):
        for ix in range(1, math.ceil((xmax - xmin) / spacing)):
            point = Vector((xmin + ix * spacing, zmin + iz * spacing))
            # Evitar astillas entre la cuadrícula y el contorno: meshopt las
            # colapsaría al cuantizar, dejando triángulos UV degenerados.
            distances = []
            for i, a in enumerate(outline):
                start = Vector(a)
                delta = Vector(outline[(i + 1) % len(outline)]) - start
                t = max(0, min(1, (point - start).dot(delta) / delta.length_squared))
                distances.append((point - start - t * delta).length)
            if min(distances) >= spacing * 0.25:
                points.append(point)
    result = delaunay_2d_cdt(points, [], [list(range(len(boundary)))], 1, 1e-5)
    return result[0], result[2], boundary, edge_ids


def create_piece(name, vertices, faces, coords, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    uv = mesh.uv_layers.new(name="UVMap")
    for polygon, face_uvs in zip(mesh.polygons, coords):
        polygon.use_smooth = True
        for loop, value in zip(polygon.loop_indices, face_uvs):
            uv.data[loop].uv = value
    # Normales exteriores consistentes, incluidas las tiras de costura.
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-6)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)
    return obj


def source_relief(source):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SOURCE_SHA:
        raise ValueError("La base Mint no coincide con el SHA256 documentado")
    bpy.ops.import_scene.gltf(filepath=str(source))
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    vertices, polygons = [], []
    for obj in meshes:
        offset = len(vertices)
        vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        polygons.extend([offset + i for i in p.vertices] for p in obj.data.polygons)
    tree = BVHTree.FromPolygons(vertices, polygons)
    lo = Vector(tuple(min(v[i] for v in vertices) for i in range(3)))
    hi = Vector(tuple(max(v[i] for v in vertices) for i in range(3)))
    for obj in meshes:
        bpy.data.objects.remove(obj, do_unlink=True)

    def sample(x, z):
        # El eje vertical original glTF es Z en Blender: relieve del pliegue.
        sx = lo.x + (x / 0.9 + 0.5) * (hi.x - lo.x)
        sy = lo.y + (z - 0.50) / 0.70 * (hi.y - lo.y)
        hit, _, _, _ = tree.ray_cast(Vector((sx, sy, hi.z + 1)), Vector((0, 0, -1)))
        value = (hit.z - lo.z) / (hi.z - lo.z) - 0.5 if hit else 0
        return value * 0.003

    return sample


def panels(outlines, depth, open_edges, relief, shirt=True):
    """Paneles exterior frente/espalda y cierres laterales desarrollados."""
    buckets = {}
    bases = {"Front": (0.20, 0.52), "Back": (0.72, 0.52),
             "Sleeve_L_F": (0.20, 0.10), "Sleeve_L_B": (0.42, 0.10),
             "Sleeve_R_F": (0.64, 0.10), "Sleeve_R_B": (0.86, 0.10)}
    # Las mangas se dividen en caras F/B dentro de cada malla estable.
    def add(name, xyz, uv):
        v, f, u = buckets.setdefault(name, ([], [], []))
        start = len(v)
        v.extend(xyz)
        f.append(list(range(start, start + len(xyz))))
        u.append(uv)

    boundaries = []
    for back, outline in enumerate(outlines):
        points, faces, boundary, ids = triangulate(outline)
        sign = 1 if back else -1

        def position(p):
            x, z = p
            return (x, sign * (depth(x, z) + relief(x, z)), z)

        boundaries.append(([position(p) for p in boundary], ids))
        for face in faces:
            pp = [points[i] for i in face]
            cx = sum(p.x for p in pp) / len(pp)
            sleeve = shirt and abs(cx) > 0.275
            name = ("Sleeve_L" if cx > 0 else "Sleeve_R") if sleeve else ("Back" if back else "Front")
            key = name + ("_B" if back else "_F") if sleeve else name
            if shirt:
                ox, oy = bases[key]
                centerx = (0.36 if cx > 0 else -0.36) if sleeve else 0
                centerz = 1.04 if sleeve else 0.50
            else:
                ox, oy = (0.25 if not back else 0.75), 0.12
                centerx, centerz = 0, 0.05
                name = "Short"
            uv = [(ox + (-1 if back else 1) * (p.x - centerx) * SCALE,
                   oy + (p.y - centerz) * SCALE) for p in pp]
            add(name, [position(p) for p in pp], uv)

    front, ids = boundaries[0]
    back, back_ids = boundaries[1]
    assert ids == back_ids, "Los contornos deben tener la misma subdivisión"
    # Atlas de tiras con densidad 0,60 UV/m. Cada costura ocupa una banda.
    strip_offsets = {}
    cursor, shelf, shelf_height = 0, 0, 0
    for edge in range(len(outlines[0])):
        if edge in open_edges:
            continue
        segments = [i for i, e in enumerate(ids) if e == edge]
        length = sum(math.dist(front[i], front[(i + 1) % len(front)]) for i in segments)
        thickness = max(math.dist(front[i], back[i]) for i in segments) * SCALE / 2
        if cursor + length * SCALE > 0.45:
            cursor = 0
            shelf += shelf_height + 0.012
            shelf_height = 0
        strip_offsets[edge] = (cursor, shelf)
        cursor += length * SCALE + 0.012
        shelf_height = max(shelf_height, thickness)
    assert shelf + shelf_height < (0.26 if shirt else 0.40), "Atlas de costuras lleno"
    progress = {}
    for i, edge in enumerate(ids):
        if edge in open_edges:
            continue
        j = (i + 1) % len(front)
        start, shelf = strip_offsets[edge]
        advance = progress.get(edge, 0)
        length = math.dist(front[i], front[j])
        u0 = 0.04 + start % 0.90 + advance * SCALE
        u1 = u0 + length * SCALE
        v0 = (0.24 if shirt else 0.55) + shelf
        half = math.dist(front[i], back[i]) * SCALE / 2
        for is_back in (False, True):
            a = back if is_back else front
            mid_i = tuple((front[i][k] + back[i][k]) / 2 for k in range(3))
            mid_j = tuple((front[j][k] + back[j][k]) / 2 for k in range(3))
            cx = (a[i][0] + a[j][0]) / 2
            name = ("Sleeve_L" if cx > 0 else "Sleeve_R") if shirt and abs(cx) > 0.275 else ("Back" if is_back else "Front")
            if not shirt:
                name = "Short"
            offset = 0.50 if is_back else 0
            add(name, [a[i], a[j], mid_j, mid_i],
                [(u0 + offset, v0), (u1 + offset, v0),
                 (u1 + offset, v0 + half), (u0 + offset, v0 + half)])
        progress[edge] = advance + length
    objects = []
    for name, (v, f, uv) in buckets.items():
        color = {"Front": (0.12, 0.26, 0.52), "Back": (0.121, 0.26, 0.52),
                 "Sleeve_L": (0.10, 0.22, 0.45), "Sleeve_R": (0.101, 0.22, 0.45),
                 "Short": (0.04, 0.08, 0.16)}[name]
        objects.append(create_piece(name, v, f, uv, material(name, color)))
    return objects


def export(objects, destination):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(destination), export_format="GLB",
                              use_selection=True, export_yup=True,
                              export_texcoords=True, export_normals=True,
                              export_materials="EXPORT", export_extras=True)


def uv_layout(objects, destination):
    """SVG vectorial del atlas; PNG mediante make_evidence_textures.py."""
    lines = ['<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">',
             '<rect width="1024" height="1024" fill="#fafafa"/>']
    palette = ["#1769aa", "#cc6633", "#559944", "#9944aa"]
    for index, obj in enumerate(objects):
        layer = obj.data.uv_layers.active.data
        for poly in obj.data.polygons:
            points = " ".join(f"{layer[i].uv.x * 1024:.2f},{(1-layer[i].uv.y)*1024:.2f}" for i in poly.loop_indices)
            lines.append(f'<polygon points="{points}" fill="none" stroke="{palette[index % 4]}" stroke-width="0.5"/>')
        lines.append(f'<text x="20" y="{24 + index * 22}" fill="{palette[index % 4]}" font-size="18">{obj.name}</text>')
    lines.append('</svg>')
    destination.write_text("\n".join(lines))


def write_metadata(shirt, shorts, folder):
    """Máscaras SVG por zona, con las mismas UV que los GLB sin cuantizar."""
    zones = []
    stable = {"Front": "camiseta.frente", "Back": "camiseta.espalda",
              "Sleeve_L": "camiseta.manga_izquierda", "Sleeve_R": "camiseta.manga_derecha",
              "Short": "short"}
    for objects, piece in [(shirt, "camiseta"), (shorts, "short")]:
        svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 2048">']
        for obj in objects:
            layer = obj.data.uv_layers.active.data
            # Cancelar aristas interiores del atlas para obtener sus contornos.
            edges = {}
            for poly in obj.data.polygons:
                points = [tuple(round(float(v), 6) for v in layer[i].uv) for i in poly.loop_indices]
                for i, a in enumerate(points):
                    b = points[(i + 1) % len(points)]
                    key = tuple(sorted((a, b)))
                    if key in edges:
                        del edges[key]
                    else:
                        edges[key] = (a, b)
            adjacency = {}
            for a, b in edges.values():
                adjacency.setdefault(a, []).append(b)
                adjacency.setdefault(b, []).append(a)
            paths = []
            while adjacency:
                start = next(iter(adjacency))
                contour = [start]
                current = start
                while True:
                    following = adjacency[current].pop()
                    adjacency[following].remove(current)
                    if not adjacency[current]:
                        del adjacency[current]
                    if not adjacency.get(following):
                        adjacency.pop(following, None)
                    current = following
                    if current == start:
                        break
                    contour.append(current)
                paths.append("M " + " L ".join(f"{u*2048:.3f},{(1-v)*2048:.3f}" for u, v in contour) + " Z")
            svg.append(f'<path id="{obj.name}" fill="white" fill-rule="evenodd" d="{" ".join(paths)}"/>')
            zone = {"id": stable[obj.name], "malla": obj.name, "material": obj.name,
                    "mascara": f"{piece}-mascara.svg#{obj.name}", "imprimible": []}
            if obj.name in ("Front", "Back"):
                center = 0.72 if obj.name == "Back" else 0.20
                zone["imprimible"] = [{"rectangulo_uv": [round(center-0.102, 3), 0.18, round(center+0.102, 3), 0.396],
                                        "dimensiones_mm": [340, 360]}]
            elif obj.name == "Short":
                zone["imprimible"] = [{"cara": cara, "pierna": pierna,
                                        "rectangulo_uv": [a, 0.694, b, 0.814], "dimensiones_mm": [120, 200]}
                                        for a, b, cara, pierna in [(0.13, 0.202, "frente", "derecha"),
                                                                  (0.298, 0.37, "frente", "izquierda"),
                                                                  (0.63, 0.702, "espalda", "izquierda"),
                                                                  (0.798, 0.87, "espalda", "derecha")]]
            zones.append(zone)
        svg.append("</svg>")
        (folder / f"{piece}-mascara.svg").write_text("\n".join(svg) + "\n")
    metadata = {"version": 1, "unidad": "metros", "eje_vertical": "Y", "frente": "+Z",
                "canvas_px": [2048, 2048], "coordenadas_uv": "glTF: (0,0) arriba izquierda",
                "escala_uv_por_metro": SCALE, "montaje": "Ambas piezas: transformación identidad",
                "zonas": zones,
                "nota": "Áreas conservadoras de esta geometría; pendientes de aceptación visual del catálogo. Mangas: solo color/patrón. Sin zona de cuello independiente."}
    (folder / "kit-atlas.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n")


def evidence(shirt, shorts, folder):
    folder.mkdir(parents=True, exist_ok=True)
    uv_layout(shirt, folder / "uv-camiseta.svg")
    uv_layout(shorts, folder / "uv-short.svg")
    for objects, filename in [(shirt, "prueba-camiseta.png"), (shorts, "prueba-short.png")]:
        path = folder / filename
        if not path.exists():
            raise FileNotFoundError(f"Ejecutar primero make_evidence_textures.py: falta {path}")
        texture = bpy.data.images.load(str(path))
        for obj in objects:
            mat = obj.data.materials[0]
            node = mat.node_tree.nodes.new("ShaderNodeTexImage")
            node.image = texture
            mat.node_tree.links.new(node.outputs["Color"], mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world.color = (0.5, 0.5, 0.5)
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 1200
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    for location, energy, size in [((2, -3, 4), 260, 4), ((-2, 1, 3), 200, 3)]:
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.data.energy, light.data.shape, light.data.size = energy, "DISK", size
        light.rotation_euler = (Vector((0, 0, 0.65)) - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 1.42
    scene.camera = camera
    for name, position in [("frente", (0, -3, 0.65)), ("espalda", (0, 3, 0.65)), ("perfil", (3, 0, 0.65))]:
        camera.location = position
        camera.rotation_euler = (Vector((0, 0, 0.63)) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"kit-{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "apps/web/public/models")
    parser.add_argument("--evidence", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    relief = source_relief(args.source)
    outline = [(-0.25, 0.52), (0.25, 0.52), (0.255, 0.98), (0.39, 0.91),
               (0.45, 1.04), (0.29, 1.17), (0.095, 1.19), (0.075, 1.145),
               (0, 1.11), (-0.075, 1.145), (-0.095, 1.19), (-0.29, 1.17),
               (-0.45, 1.04), (-0.39, 0.91), (-0.255, 0.98)]
    shirt = panels([outline, outline],
                   lambda x, z: 0.045 + 0.055 * max(0, 1 - (x / 0.29) ** 2),
                   {0, 3, 6, 7, 8, 9, 12}, relief)
    short_outline = [(-0.23, 0.49), (0.23, 0.49), (0.27, 0.06), (0.035, 0.06),
                     (0, 0.25), (-0.035, 0.06), (-0.27, 0.06)]
    shorts = panels([short_outline, short_outline],
                    lambda x, z: 0.09 + 0.025 * math.sin((z - 0.06) / 0.43 * math.pi),
                    {0, 2, 5}, lambda x, z: 0, shirt=False)
    for obj in shirt + shorts:
        obj["unidad"] = "metros"
        obj["zona"] = "short" if obj.name == "Short" else obj.name
    args.output.mkdir(parents=True, exist_ok=True)
    export(shirt, args.output / "tshirt.glb")
    export(shorts, args.output / "short.glb")
    write_metadata(shirt, shorts, args.output)
    if args.evidence:
        evidence(shirt, shorts, args.evidence)


if __name__ == "__main__":
    main()
