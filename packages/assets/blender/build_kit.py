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
Front/Back desarrollan el arco de sus secciones, con U invertida para Back,
para leer texto desde fuera. Escala común: 0,60 UV/m. Los perfiles curvos
cierran los costados sin tapas planas; cuello en V con ribete Collar.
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


def triangulate(outline, spacing=0.010):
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
            assert all(0 <= coordinate <= 1 for coordinate in value), f"UV fuera de atlas: {name} {value}"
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


def interpolate(z, samples):
    for i, ((a, x), (b, y)) in enumerate(zip(samples, samples[1:])):
        if z <= b:
            t = max(0, min(1, (z - a) / (b - a)))
            slope_a = (y-x)/(b-a) if i == 0 else (y-samples[i-1][1])/(b-samples[i-1][0])
            slope_b = (y-x)/(b-a) if i+2 == len(samples) else (samples[i+2][1]-x)/(samples[i+2][0]-a)
            return ((2*t**3-3*t*t+1)*x + (t**3-2*t*t+t)*(b-a)*slope_a +
                    (-2*t**3+3*t*t)*y + (t**3-t*t)*(b-a)*slope_b)
    return samples[-1][1]


def ellipse_arc(x, width, depth):
    """Longitud física del semiperímetro desde el centro del panel."""
    angle = math.asin(min(abs(x) / width, 1))
    steps = 24
    h = angle / steps
    value = sum((1 if i in (0, steps) else 4 if i % 2 else 2) *
                math.hypot(width * math.cos(i * h), depth * math.sin(i * h))
                for i in range(steps + 1)) * h / 3
    return math.copysign(value + max(0, abs(x) - width), x)


def torso_profile(z):
    width = interpolate(z, [(0.52, 0.245), (0.62, 0.237), (0.74, 0.222),
                            (0.86, 0.231), (0.97, 0.253), (1.04, 0.265), (1.21, 0.29)])
    depth = interpolate(z, [(0.52, 0.105), (0.74, 0.095), (0.94, 0.133),
                            (1.07, 0.125), (1.21, 0.07)])
    return width, depth


def short_width(z):
    return interpolate(z, [(0.06, 0.255), (0.18, 0.265), (0.30, 0.260),
                            (0.43, 0.239), (0.49, 0.225)])


def volume_panels(outlines, relief, shirt=True):
    """Dos paneles curvos cosidos; solo cabeza/puños/bajo quedan abiertos.

    No hay tapas rectangulares: cada perfil lateral converge en una costura
    continua. Las UV del torso desarrollan la longitud de arco de su sección,
    manteniendo la densidad al dar volumen al pecho y una cintura suave.
    """
    buckets = {}
    def add(name, xyz, uv):
        v, f, u = buckets.setdefault(name, ([], [], []))
        start = len(v)
        v.extend(xyz)
        f.append(list(range(start, start + len(xyz))))
        u.append(uv)

    axis = Vector((0.17, -0.07)).normalized()
    across = Vector((-axis.y, axis.x))
    root = Vector((0.255, 1.085))
    length = math.hypot(0.17, 0.07)
    for back, outline in enumerate(outlines):
        points, faces, boundary, ids = triangulate(outline)
        sign = 1 if back else -1
        def neck_edge(a, b):
            return shirt and max(abs(a[0]), abs(b[0])) <= 0.096 and min(a[1], b[1]) > 1.10
        closed = []
        for i, a in enumerate(outline):
            b = outline[(i + 1) % len(outline)]
            cuff = shirt and min(abs(a[0]), abs(b[0])) > 0.37
            hem = abs(a[1] - b[1]) < 1e-6 and min(a[1], b[1]) < (0.53 if shirt else 0.07)
            waist = not shirt and min(a[1], b[1]) > 0.48
            if not (neck_edge(a, b) or cuff or hem or waist):
                closed.append((Vector(a), Vector(b)))

        def position(p):
            x, z = p
            distances = []
            for a, b in closed:
                delta = b - a
                t = max(0, min(1, (p - a).dot(delta) / delta.length_squared))
                distances.append((p - a - t * delta).length)
            edge_distance = min(distances)
            if shirt:
                width, depth = torso_profile(z)
                depth *= 0.92 if back else 1
                body = depth * math.sqrt(max(0, 1 - (x / width) ** 2))
                delta = Vector((abs(x), z)) - root
                t, q = delta.dot(axis), delta.dot(across)
                radius = 0.085 - 0.010 * max(0, min(1, t / length))
                sleeve = math.sqrt(max(0, radius ** 2 - q ** 2))
                blend = max(0, min(1, (abs(x) - 0.225) / 0.075))
                blend = blend * blend * (3 - 2 * blend)
                d = body * (1 - blend) + sleeve * blend
                # Sección redondeada y costura común exacta entre ambos paneles.
                d *= math.sqrt(min(1, edge_distance / 0.035))
                d += relief(x, z) * 0.25 * min(1, edge_distance / 0.025)
            else:
                width = short_width(z)
                if z < 0.265:
                    inner = 0.035 * (0.265 - z) / 0.205
                else:
                    inner = 0
                center, radius = (width + inner) / 2, (width - inner) / 2
                leg = 0.100 * math.sqrt(max(0, 1 - ((abs(x) - center) / radius) ** 2))
                hip = 0.119 * math.sqrt(max(0, 1 - (x / width) ** 2))
                blend = max(0, min(1, (z - 0.265) / 0.10))
                blend = blend * blend * (3 - 2 * blend)
                d = leg * (1 - blend) + hip * blend
                if z > 0.455:
                    d *= 0.94 + 0.06 * (z - 0.455) / 0.035
            if edge_distance < 1e-6:
                d = 0
            return (x, sign * d, z)

        for face in faces:
            pp = [points[i] for i in face]
            cx = sum(p.x for p in pp) / len(pp)
            sleeve = shirt and abs(cx) > 0.275
            name = ("Sleeve_L" if cx > 0 else "Sleeve_R") if sleeve else ("Back" if back else "Front")
            uv = []
            for p in pp:
                x, z = p
                if sleeve:
                    centerx = 0.36 if cx > 0 else -0.36
                    ox = ({"Sleeve_L": (0.20, 0.42), "Sleeve_R": (0.64, 0.86)})[name][back]
                    u, v = ox + sign * -1 * (x - centerx) * SCALE, 0.10 + (z - 1.04) * SCALE
                elif shirt:
                    width, depth = torso_profile(z)
                    u = (0.75 if back else 0.23) - sign * ellipse_arc(x, width, depth * (0.92 if back else 1)) * SCALE
                    v = 0.52 + (z - 0.50) * SCALE
                else:
                    # Caras de ambas perneras separadas; no se repite un mapa.
                    width = short_width(z)
                    inner = max(0, 0.035 * (0.265 - z) / 0.205)
                    center, radius = (width + inner) / 2, (width - inner) / 2
                    arc = ellipse_arc(abs(x) - center, radius, 0.100)
                    arc += ellipse_arc(radius, radius, 0.100) + 0.012
                    leg_uv = math.copysign(arc, x) if abs(x) > 1e-6 else 0
                    hip_uv = ellipse_arc(x, width, 0.119)
                    blend = max(0, min(1, (z - 0.265) / 0.10))
                    blend = blend * blend * (3 - 2 * blend)
                    developed = leg_uv * (1 - blend) + hip_uv * blend
                    # Un mismo límite U para todo el cosido lateral. Sin esta
                    # normalización, el perímetro variable hacía regresar líneas
                    # de la cuadrícula sobre la costura, aparentando una ranura
                    # aunque la malla ya estuviese cerrada. No cambia posiciones.
                    outer_leg = 2 * ellipse_arc(radius, radius, 0.100) + 0.012
                    outer_hip = ellipse_arc(width, width, 0.119)
                    outer_arc = outer_leg * (1 - blend) + outer_hip * blend
                    developed *= 0.360 / outer_arc
                    # El contorno CDT interpola segmentos de 10 mm; cerrar la
                    # diferencia submilimétrica respecto del perfil cúbico.
                    if abs(abs(x) - width) < 0.0002:
                        developed = math.copysign(0.360, x)
                    u, v = (0.75 if back else 0.25) - sign * developed * SCALE, 0.12 + (z - 0.05) * SCALE
                    name = "Short"
                uv.append((u, v))
            add(name, [position(p) for p in pp], uv)

        if shirt:
            # Ribete continuo en V: comparte su borde exterior con el torso y
            # deja una única abertura anatómica de cabeza, sin pared cuadrada.
            distance = 0
            for i, edge in enumerate(ids):
                if not neck_edge(outline[edge], outline[(edge + 1) % len(outline)]):
                    continue
                a, b = position(boundary[i]), position(boundary[(i + 1) % len(boundary)])
                ai = (a[0] * 0.91, a[1] * 0.90, a[2] + 0.008)
                bi = (b[0] * 0.91, b[1] * 0.90, b[2] + 0.008)
                edge_length = math.dist(a, b)
                u = (0.54 if back else 0.04) + distance * SCALE
                end = u + edge_length * SCALE
                add("Collar", [a, b, bi, ai], [(u, 0.36), (end, 0.36), (end, 0.37), (u, 0.37)])
                distance += edge_length

    objects = []
    for name, (v, f, uv) in buckets.items():
        color = {"Front": (0.12, 0.26, 0.52), "Back": (0.121, 0.26, 0.52),
                 "Sleeve_L": (0.10, 0.22, 0.45), "Sleeve_R": (0.101, 0.22, 0.45),
                 "Collar": (0.85, 0.90, 0.96), "Short": (0.04, 0.08, 0.16)}[name]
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


def check_openings(objects, expected):
    """Cuenta bucles físicos tras soldar las costuras entre materiales."""
    vertices, edges = {}, {}
    for obj in objects:
        local = []
        for vertex in obj.data.vertices:
            key = tuple(round(float(v), 5) for v in vertex.co)
            local.append(vertices.setdefault(key, len(vertices)))
        for face in obj.data.polygons:
            indices = [local[i] for i in face.vertices]
            assert len(set(indices)) == len(indices), "Cara física degenerada"
            for i, a in enumerate(indices):
                key = tuple(sorted((a, indices[(i+1) % len(indices)])))
                edges[key] = edges.get(key, 0) + 1
    assert all(count <= 2 for count in edges.values()), "Arista no manifold"
    adjacency = {}
    for (a, b), count in edges.items():
        if count == 1:
            adjacency.setdefault(a, set()).add(b)
            adjacency.setdefault(b, set()).add(a)
    assert all(len(neighbors) == 2 for neighbors in adjacency.values()), "Borde abierto o costura rota"
    loops = []
    while adjacency:
        stack = [next(iter(adjacency))]
        loop = set()
        while stack:
            current = stack.pop()
            if current in loop:
                continue
            loop.add(current)
            stack.extend(adjacency.pop(current, set()) - loop)
        loops.append(len(loop))
    assert len(loops) == expected, f"Aberturas inesperadas: {loops}, esperadas {expected}"
    return {"bucles": len(loops), "vertices_por_bucle": loops, "aristas_no_manifold": 0}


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
              "Collar": "camiseta.cuello", "Short": "short"}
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
                center = 0.75 if obj.name == "Back" else 0.23
                zone["imprimible"] = [{"rectangulo_uv": [round(center-0.102, 3), 0.18, round(center+0.102, 3), 0.396],
                                        "dimensiones_mm": [340, 360]}]
            elif obj.name == "Short":
                zone["imprimible"] = [{"cara": cara, "pierna": pierna,
                                        "rectangulo_uv": [a, 0.772, b, 0.85], "dimensiones_mm": [120, 130]}
                                        for a, b, cara, pierna in [(0.13, 0.202, "frente", "derecha"),
                                                                  (0.298, 0.37, "frente", "izquierda"),
                                                                  (0.63, 0.702, "espalda", "izquierda"),
                                                                  (0.798, 0.87, "espalda", "derecha")]]
            zones.append(zone)
        svg.append("</svg>")
        (folder / f"{piece}-mascara.svg").write_text("\n".join(svg) + "\n")
    metadata = {"version": 3, "unidad": "metros", "eje_vertical": "Y", "frente": "+Z",
                "canvas_px": [2048, 2048], "coordenadas_uv": "glTF: (0,0) arriba izquierda",
                "escala_uv_por_metro": SCALE, "montaje": "Ambas piezas: transformación identidad",
                "zonas": zones,
                "nota": "Áreas conservadoras de esta geometría; pendientes de aceptación visual del catálogo. Mangas: color/patrón; cuello: solo color. U del torso usa desarrollo por arco de sección."}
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
    for name, position in [("frente", (0, -3, 0.65)), ("espalda", (0, 3, 0.65)), ("perfil", (3, 0, 0.65)),
                           ("tres-cuartos", (2.4, -3, 1.30))]:
        camera.location = position
        camera.rotation_euler = (Vector((0, 0, 0.63)) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"kit-{name}.png")
        bpy.ops.render.render(write_still=True)
    camera.location = (0.55, -0.85, 1.65)
    camera.data.ortho_scale = 0.65
    camera.rotation_euler = (Vector((0, 0, 1.13)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(folder / "kit-cuello.png")
    bpy.ops.render.render(write_still=True)
    camera.location = (3, 0, 0.205)
    camera.data.ortho_scale = 0.34
    camera.rotation_euler = (Vector((0, 0, 0.205)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(folder / "short-costado.png")
    bpy.ops.render.render(write_still=True)
    for obj in shirt + shorts:
        mat = obj.data.materials[0]
        mix = next(node for node in mat.node_tree.nodes if node.type == "MIX")
        mat.node_tree.links.new(mix.outputs[2], mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
    scene.render.filepath = str(folder / "short-costado-solido.png")
    bpy.ops.render.render(write_still=True)
    camera.location = (2.4, -3, 1.30)
    camera.data.ortho_scale = 1.42
    camera.rotation_euler = (Vector((0, 0, 0.63)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(folder / "kit-solido-tres-cuartos.png")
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
    axis = Vector((0.17, -0.07)).normalized()
    across = Vector((-axis.y, axis.x))
    root, tip = Vector((0.255, 1.085)), Vector((0.425, 1.015))
    right = [(torso_profile(z)[0], z) for z in [0.52 + i*0.015 for i in range(1, 31)]]
    right += [tuple(root - across * 0.085), tuple(tip - across * 0.075),
              tuple(tip + across * 0.075), tuple(root + across * 0.085), (0.22, 1.19)]
    neck = [(0.095, 1.205), (0.07, 1.155), (0.035, 1.13), (0, 1.12),
            (-0.035, 1.13), (-0.07, 1.155), (-0.095, 1.205)]
    outline = [(-0.245, 0.52), (0.245, 0.52)] + right + neck + [(-x, z) for x, z in reversed(right)]
    back_outline = [(x, 1.205 - (1.205-z)*0.24) if abs(x) < 0.096 and z > 1.10 else (x, z) for x, z in outline]
    shirt = volume_panels([outline, back_outline], relief)
    side = [(short_width(z), z) for z in [0.49 - i*0.01 for i in range(1, 44)]]
    short_outline = [(-0.225, 0.49), (0.225, 0.49)] + side + [(0.035, 0.06), (0, 0.265),
                     (-0.035, 0.06)] + [(-x, z) for x, z in reversed(side)]
    shorts = volume_panels([short_outline, short_outline], lambda x, z: 0, shirt=False)
    for obj in shirt + shorts:
        obj["unidad"] = "metros"
        obj["zona"] = "short" if obj.name == "Short" else obj.name
    args.output.mkdir(parents=True, exist_ok=True)
    topology = {"camiseta": check_openings(shirt, 4), "short": check_openings(shorts, 3)}
    export(shirt, args.output / "tshirt.glb")
    export(shorts, args.output / "short.glb")
    write_metadata(shirt, shorts, args.output)
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)
        (args.evidence / "topologia.json").write_text(json.dumps(topology, indent=2) + "\n")
        evidence(shirt, shorts, args.evidence)


if __name__ == "__main__":
    main()
