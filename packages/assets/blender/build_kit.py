"""Construye el kit de fútbol (camiseta + short) en metros con Blender 4.5 LTS.

Uso, desde la raíz del repositorio (ver packages/assets/README.md):

    blender -b --python packages/assets/blender/build_kit.py -- \
        --work /tmp/kit-trabajo [--evidence /tmp/kit-evidencia]

Todo es procedural y determinista; no se usa ninguna malla, textura ni patrón
de terceros. Etapas:

1. Geometría de baja resolución (la que se exporta a GLB): patrón plano de
   cada prenda -> triangulación restringida -> volumen. Camiseta con hombros
   inclinados, mangas con caída hacia delante, cuello redondo con tira de
   rib con espesor e interior visible, dobladillos y puños con espesor
   (borde doblado hacia dentro). Short con cintura elástica con espesor,
   perneras con vuelo y dobladillos con espesor.
2. Versión de alta resolución (subdivisión x16) esculpida de forma procedural
   (pliegues de axila, costados, cintura, dobladillo, mangas, cintura del
   short) sobre cada prenda "vestida" (sin maniquí visible).
3. Horneado (Cycles, CPU) a un mapa de normales en espacio tangente y a un
   mapa de oclusión ambiental por prenda, sobre las UV de baja resolución.
4. Textura de tejido deportivo (malla fina, tileable, 512 px).
5. Exportación GLB (sin texturas), máscaras SVG y kit-atlas.json.

Contrato que se conserva respecto de la versión anterior: nombres de piezas y
materiales (Front, Back, Sleeve_L, Sleeve_R, Collar, Short), zonas del atlas,
UV disjuntas con frente/espalda separados y sin reflejo, escala común
0,60 UV/m y rectángulos imprimibles del torso y del short.

Las texturas se guardan como PNG intermedios en --work; el codificador WebP
(encode_texturas.py) los convierte a WebP en apps/web/public/models.
Las UV de glTF invierten V respecto de Blender (ver README y kit-atlas.json).
"""

import argparse
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from mathutils.interpolate import poly_3d_calc


ROOT = Path(__file__).resolve().parents[3]
SCALE = 0.60
ATLAS_PX = 2048
WEAVE_PX = 512
WEAVE_TILE_M = 0.010  # lado físico de una repetición del tejido
CHECK_SEED = 20261216


# --------------------------------------------------------------------------
# Utilidades numéricas
# --------------------------------------------------------------------------

def clamp01(x):
    return np.clip(x, 0.0, 1.0)


def smoothstep(e0, e1, x):
    t = clamp01((np.asarray(x, dtype=float) - e0) / (e1 - e0))
    return t * t * (3 - 2 * t)


def interpolate(z, samples):
    """Hermite monótono-suave por tramos (igual que la versión anterior)."""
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


def _hash(ix, iz, seed):
    with np.errstate(over="ignore"):
        n = (ix.astype(np.uint32) * np.uint32(374761393)
             + iz.astype(np.uint32) * np.uint32(668265263)
             + np.uint32(seed * 2246822519 % 2**32))
        n = (n ^ (n >> np.uint32(13))) * np.uint32(1274126177)
        n = n ^ (n >> np.uint32(16))
    return (n & np.uint32(0xFFFFFF)).astype(float) / 0xFFFFFF


def vnoise(x, z, seed=0):
    """Ruido de valor 2D determinista en [-1, 1]."""
    x = np.asarray(x, dtype=float)
    z = np.asarray(z, dtype=float)
    ix, iz = np.floor(x).astype(np.int64), np.floor(z).astype(np.int64)
    fx, fz = x - ix, z - iz
    fx, fz = fx * fx * (3 - 2 * fx), fz * fz * (3 - 2 * fz)
    a, b = _hash(ix, iz, seed), _hash(ix + 1, iz, seed)
    c, d = _hash(ix, iz + 1, seed), _hash(ix + 1, iz + 1, seed)
    return (a * (1 - fx) * (1 - fz) + b * fx * (1 - fz) + c * (1 - fx) * fz + d * fx * fz) * 2 - 1


def fbm(x, z, octaves=3, seed=0):
    total, amp, norm = 0.0, 1.0, 0.0
    for k in range(octaves):
        total = total + amp * vnoise(x * 2**k, z * 2**k, seed + 31 * k)
        norm += amp
        amp *= 0.5
    return total / norm


# --------------------------------------------------------------------------
# Materiales y objetos Blender
# --------------------------------------------------------------------------

COLORS = {"Front": (0.12, 0.26, 0.52), "Back": (0.121, 0.26, 0.52),
          "Sleeve_L": (0.10, 0.22, 0.45), "Sleeve_R": (0.101, 0.22, 0.45),
          "Collar": (0.85, 0.90, 0.96), "Short": (0.04, 0.08, 0.16)}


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


def triangulate(outline, spacing, tags=None, fine_tags=("neck", "legh"), split_x=None):
    """CDT restringida: cuadrícula interior + perímetro subdividido exacto.

    Las aristas con etiqueta en fine_tags (cuello, bajos de las perneras) se subdividen a la mitad para que
    el borde redondo no se vea facetado. Con split_x se añade una arista restringida recta en
    x = ±split_x (límite torso/manga): así ningún triángulo cruza la línea y el borde entre
    paneles no queda en dientes de sierra.
    """
    boundary = []
    edge_ids = []
    for i, a in enumerate(outline):
        b = outline[(i + 1) % len(outline)]
        local = spacing * (0.5 if tags and tags[i] in fine_tags else 1.0)
        steps = max(1, math.ceil(math.dist(a, b) / local - 1e-9))
        for k in range(steps):
            boundary.append(Vector((a[0] + (b[0] - a[0]) * k / steps,
                                    a[1] + (b[1] - a[1]) * k / steps)))
            edge_ids.append(i)
    crossings = {-split_x: [], split_x: []} if split_x else {}
    if split_x:
        nb, ne = [], []
        for i, pt in enumerate(boundary):
            nb.append(pt)
            ne.append(edge_ids[i])
            nxt = boundary[(i + 1) % len(boundary)]
            for sx in crossings:
                if (pt.x - sx) * (nxt.x - sx) < 0:
                    cp = Vector((sx, pt.y + (nxt.y - pt.y) * (sx - pt.x) / (nxt.x - pt.x)))
                    # Si el cruce cae casi sobre un vértice del contorno, se usa ese vértice.
                    if (cp - pt).length <= 0.25 * spacing:
                        crossings[sx].append(pt)
                    elif (cp - nxt).length <= 0.25 * spacing:
                        crossings[sx].append(nxt)
                    else:
                        crossings[sx].append(cp)
                        nb.append(cp)
                        ne.append(edge_ids[i])
        boundary, edge_ids = nb, ne
    points = list(boundary)
    constraints = []
    for sx, idx in crossings.items():
        assert len(idx) % 2 == 0, "la línea de división debe cruzar el contorno un número par de veces"
        idx = [next(k for k, q in enumerate(boundary) if q is v) for v in idx]
        idx.sort(key=lambda k: boundary[k].y)
        for a, b in zip(idx[0::2], idx[1::2]):
            za, zb = boundary[a].y, boundary[b].y
            steps = max(1, round((zb - za) / spacing))
            chain = [a]
            for k in range(1, steps):
                points.append(Vector((sx, za + (zb - za) * k / steps)))
                chain.append(len(points) - 1)
            chain.append(b)
            constraints += [[u, v] for u, v in zip(chain[:-1], chain[1:])]
    xmin, xmax = min(p[0] for p in outline), max(p[0] for p in outline)
    zmin, zmax = min(p[1] for p in outline), max(p[1] for p in outline)
    segs = np.array([(a[0], a[1], outline[(i + 1) % len(outline)][0], outline[(i + 1) % len(outline)][1])
                     for i, a in enumerate(outline)])
    for iz in range(1, math.ceil((zmax - zmin) / spacing)):
        for ix in range(1, math.ceil((xmax - xmin) / spacing)):
            p = np.array([xmin + ix * spacing, zmin + iz * spacing])
            # Evitar astillas entre la cuadrícula y el contorno: meshopt las
            # colapsaría al cuantizar, dejando triángulos UV degenerados.
            d = segs[:, 2:] - segs[:, :2]
            t = np.clip(((p - segs[:, :2]) * d).sum(1) / (d * d).sum(1), 0, 1)
            dist = np.linalg.norm(p - segs[:, :2] - t[:, None] * d, axis=1).min()
            near_split = any(abs(p[0] - sx) < 0.4 * spacing for sx in crossings)
            if dist >= spacing * 0.25 and not near_split:
                points.append(Vector(p))
    result = delaunay_2d_cdt(points, constraints, [list(range(len(boundary)))], 1, 1e-5)
    return result[0], result[2], boundary, edge_ids


def create_piece(name, vertices, faces, coords, mat, strips, sharp_angle=math.radians(55)):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    # Caras de espesor (bordes doblados, tira de rib): no se esculpen al hornear.
    flags = mesh.attributes.new("tira", "INT", "FACE")
    flags.data.foreach_set("value", strips)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    uv = mesh.uv_layers.new(name="UVMap")
    for polygon, face_uvs in zip(mesh.polygons, coords):
        polygon.use_smooth = True
        for loop, value in zip(polygon.loop_indices, face_uvs):
            assert all(0 <= c <= 1 for c in value), f"UV fuera de atlas: {name} {value}"
            uv.data[loop].uv = value
    # Normales exteriores consistentes, incluidas las tiras de espesor.
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-6)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)
    # Aristas vivas en los dobleces de espesor (borde doblado, tira de rib).
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for edge in bm.edges:
        if len(edge.link_faces) == 2:
            edge.smooth = edge.calc_face_angle(0.0) < sharp_angle
    bm.to_mesh(mesh)
    bm.free()
    return obj


# --------------------------------------------------------------------------
# Camiseta: perfiles y patrón plano
# --------------------------------------------------------------------------

HEM_Z = 0.52
SHIRT_SPACING = 0.0105


def torso_profile(z):
    width = interpolate(z, [(0.52, 0.245), (0.62, 0.237), (0.74, 0.222),
                            (0.86, 0.231), (0.97, 0.253), (1.04, 0.265), (1.215, 0.29)])
    depth = interpolate(z, [(0.52, 0.105), (0.74, 0.095), (0.94, 0.133),
                            (1.07, 0.125), (1.215, 0.07)])
    return width, depth


XW = torso_profile(HEM_Z + 0.024)[0]


def hem_z(x):
    """Bajo tipo faldón: el centro queda en 0,52 m y los costados suben 24 mm."""
    return HEM_Z + 0.024 * min(abs(x) / XW, 1.0) ** 3


SLEEVE_ANGLE = math.radians(36)      # caída respecto de la horizontal
SLEEVE_R0, SLEEVE_R1, SLEEVE_LEN = 0.093, 0.081, 0.205
SLEEVE_FWD = 0.022                   # el brazo cae ligeramente hacia delante
SHOULDER_TIP = Vector((0.268, 1.14))
SLEEVE_DIR = Vector((math.cos(SLEEVE_ANGLE), -math.sin(SLEEVE_ANGLE)))
SLEEVE_ACROSS = Vector((math.sin(SLEEVE_ANGLE), math.cos(SLEEVE_ANGLE)))
SLEEVE_ROOT = SHOULDER_TIP - SLEEVE_ACROSS * SLEEVE_R0
NECK_HALF, NECK_TOP = 0.094, 1.215
NECK_DROP_FRONT, NECK_DROP_BACK = 0.088, 0.024
SLEEVE_SPLIT = 0.275                 # |x| a partir del cual las caras son manga


def sleeve_state(ax, z):
    """Coordenadas del eje de la manga (t, q), mezcla con el torso y desvío Y."""
    dx, dz = ax - SLEEVE_ROOT.x, z - SLEEVE_ROOT.y
    t = dx * SLEEVE_DIR.x + dz * SLEEVE_DIR.y
    q = dx * SLEEVE_ACROSS.x + dz * SLEEVE_ACROSS.y
    radius = SLEEVE_R0 + (SLEEVE_R1 - SLEEVE_R0) * clamp01(t / SLEEVE_LEN)
    blend = smoothstep(0.225, 0.300, ax)
    yc = -SLEEVE_FWD * blend * clamp01(t / SLEEVE_LEN)
    return t, q, radius, blend, yc


def sleeve_point(t, side):
    r = SLEEVE_R0 + (SLEEVE_R1 - SLEEVE_R0) * min(max(t / SLEEVE_LEN, 0), 1)
    return SLEEVE_ROOT + SLEEVE_DIR * t + SLEEVE_ACROSS * side * r


def armpit():
    lo, hi = 0.0, SLEEVE_LEN
    for _ in range(60):
        mid = (lo + hi) / 2
        p = sleeve_point(mid, -1)
        if p.x - torso_profile(p.y)[0] < 0:
            lo = mid
        else:
            hi = mid
    return sleeve_point(hi, -1)


def shirt_outline(neck_drop):
    """Patrón plano (x, z) y etiqueta de cada arista que sale de cada punto.

    Etiquetas: hem (bajo), cuff (puño), neck (cuello), seam (costura cerrada).
    """
    points, tags = [], []

    def add(x, z, tag):
        points.append((float(x), float(z)))
        tags.append(tag)

    armpit_point = armpit()
    sides = []
    z = hem_z(XW) + 0.014
    while z < armpit_point.y - 0.012:
        sides.append((torso_profile(z)[0], z))
        z += 0.015
    tip_under = sleeve_point(SLEEVE_LEN, -1)
    tip_top = sleeve_point(SLEEVE_LEN, +1)
    right = sides + [(armpit_point.x, armpit_point.y), (tip_under.x, tip_under.y)]
    cuff_index = len(right) - 1
    right += [(tip_top.x, tip_top.y), (SHOULDER_TIP.x, SHOULDER_TIP.y)]

    n_hem = 52
    for i in range(n_hem):
        x = -XW + 2 * XW * i / n_hem
        add(x, hem_z(x), "hem")
    add(XW, hem_z(XW), "seam")
    for k, (x, z) in enumerate(right):
        add(x, z, "cuff" if k == cuff_index else "seam")
    n_neck = 40
    for k in range(n_neck + 1):
        phi = math.pi * k / n_neck
        add(NECK_HALF * math.cos(phi), NECK_TOP - neck_drop * math.sin(phi),
            "neck" if k < n_neck else "seam")
    for k, (x, z) in enumerate(reversed(right)):
        add(-x, z, "cuff" if k == len(right) - 2 - cuff_index else "seam")
    return points, tags


# --------------------------------------------------------------------------
# Short: perfiles
# --------------------------------------------------------------------------

SHORT_SPACING = 0.010


def short_width(z):
    return interpolate(z, [(0.06, 0.262), (0.18, 0.268), (0.30, 0.260),
                           (0.43, 0.239), (0.49, 0.225)])


def leg_depth(z):
    """Perneras con vuelo: la sección se ensancha hacia el dobladillo."""
    return 0.100 + 0.014 * float(smoothstep(0.105, 0.06, z))


def short_outline():
    points, tags = [], []

    def add(x, z, tag):
        points.append((float(x), float(z)))
        tags.append(tag)

    side = [(short_width(z), z) for z in [0.49 - i * 0.01 for i in range(1, 44)]]
    add(-0.225, 0.49, "waist")
    add(0.225, 0.49, "seam")
    for k, (x, z) in enumerate(side):
        add(x, z, "seam" if k < len(side) - 1 else "legh")
    add(0.035, 0.06, "seam")
    add(0, 0.265, "seam")
    add(-0.035, 0.06, "legh")
    for k, (x, z) in enumerate(reversed(side)):
        add(-x, z, "seam")
    return points, tags


# --------------------------------------------------------------------------
# Construcción de las dos prendas de baja resolución
# --------------------------------------------------------------------------

HEM_T, HEM_H = 0.0035, 0.018      # espesor y vuelta del dobladillo / puño
WAIST_T, WAIST_H = 0.004, 0.032   # cintura elástica
LEGH_T, LEGH_H = 0.004, 0.020
COLLAR_H, COLLAR_T = 0.020, 0.004
COLLAR_UV = {"u0": (0.04, 0.54), "v0": 0.36}


def build_garment(shirt):
    """Devuelve ({pieza: (verts, caras, uv)}, bucles_de_cuello)."""
    buckets = {}

    def add(name, xyz, uv, strip=0, mask_uv=None):
        v, f, u, flags, mu = buckets.setdefault(name, ([], [], [], [], []))
        start = len(v)
        v.extend(xyz)
        f.append(list(range(start, start + len(xyz))))
        u.append(uv)
        flags.append(int(strip))
        mu.append(mask_uv or uv)

    neck_edges = []
    if shirt:
        outlines = [shirt_outline(NECK_DROP_FRONT), shirt_outline(NECK_DROP_BACK)]
    else:
        outlines = [short_outline(), short_outline()]

    for back, (outline, tags) in enumerate(outlines):
        spacing = SHIRT_SPACING if shirt else SHORT_SPACING
        points, faces, boundary, ids = triangulate(outline, spacing, tags,
                                                   split_x=SLEEVE_SPLIT if shirt else None)
        sign = 1 if back else -1
        closed = []
        for i, a in enumerate(outline):
            if tags[i] == "seam":
                closed.append((Vector(a), Vector(outline[(i + 1) % len(outline)])))
        cache = {}

        def edge_distance(p):
            best = 1e9
            for a, b in closed:
                delta = b - a
                t = max(0, min(1, (p - a).dot(delta) / delta.length_squared))
                best = min(best, (p - a - t * delta).length)
            return best

        def position(p):
            key = (round(p[0], 7), round(p[1], 7))
            if key in cache:
                return cache[key]
            p = Vector(p)
            x, z = p
            edge = edge_distance(p)
            yc = 0.0
            if shirt:
                width, depth = torso_profile(z)
                depth *= 0.92 if back else 1
                body = depth * math.sqrt(max(0, 1 - (x / width) ** 2))
                t, q, radius, blend, yc = (float(v) for v in sleeve_state(abs(x), z))
                sleeve = math.sqrt(max(0, radius ** 2 - q ** 2))
                d = body * (1 - blend) + sleeve * blend
                # Sección redondeada y costura común exacta entre ambos paneles.
                d *= math.sqrt(min(1, edge / 0.035))
            else:
                width = short_width(z)
                inner = 0.035 * (0.265 - z) / 0.205 if z < 0.265 else 0
                center, radius = (width + inner) / 2, (width - inner) / 2
                leg = leg_depth(z) * math.sqrt(max(0, 1 - ((abs(x) - center) / radius) ** 2))
                hip = 0.119 * math.sqrt(max(0, 1 - (x / width) ** 2))
                blend = float(smoothstep(0.265, 0.365, z))
                d = leg * (1 - blend) + hip * blend
                if z > 0.455:
                    d *= 0.94 + 0.06 * (z - 0.455) / 0.035
            if edge < 1e-6:
                d = 0
            result = Vector((x, yc + sign * d, z))
            cache[key] = result
            return result

        def uv_of(p, name):
            x, z = p
            if not shirt:
                width = short_width(z)
                inner = max(0, 0.035 * (0.265 - z) / 0.205)
                center, radius = (width + inner) / 2, (width - inner) / 2
                ld = leg_depth(z)
                arc = ellipse_arc(abs(x) - center, radius, ld)
                arc += ellipse_arc(radius, radius, ld) + 0.012
                leg_uv = math.copysign(arc, x) if abs(x) > 1e-6 else 0
                hip_uv = ellipse_arc(x, width, 0.119)
                blend = float(smoothstep(0.265, 0.365, z))
                developed = leg_uv * (1 - blend) + hip_uv * blend
                # Un mismo límite U para todo el cosido lateral (ver README).
                outer_leg = 2 * ellipse_arc(radius, radius, ld) + 0.012
                outer_hip = ellipse_arc(width, width, 0.119)
                outer_arc = outer_leg * (1 - blend) + outer_hip * blend
                developed *= 0.360 / outer_arc
                if abs(abs(x) - width) < 0.0002:
                    developed = math.copysign(0.360, x)
                return ((0.75 if back else 0.25) - sign * developed * SCALE,
                        0.12 + (z - 0.05) * SCALE)
            if name.startswith("Sleeve"):
                centerx = 0.36 if name == "Sleeve_L" else -0.36
                ox = ({"Sleeve_L": (0.20, 0.42), "Sleeve_R": (0.64, 0.86)})[name][back]
                return (ox + sign * -1 * (x - centerx) * SCALE, 0.12 + (z - 1.04) * SCALE)
            width, depth = torso_profile(z)
            return ((0.75 if back else 0.23)
                    - sign * ellipse_arc(x, width, depth * (0.92 if back else 1)) * SCALE,
                    0.52 + (z - 0.50) * SCALE)

        for face in faces:
            pp = [points[i] for i in face]
            cx = sum(p.x for p in pp) / len(pp)
            if shirt and abs(cx) > SLEEVE_SPLIT:
                name = "Sleeve_L" if cx > 0 else "Sleeve_R"
            elif shirt:
                name = "Back" if back else "Front"
            else:
                name = "Short"
            add(name, [position(p) for p in pp], [uv_of(p, name) for p in pp])

        # Bordes abiertos con espesor: lengüeta doblada hacia dentro.
        def rows(p, tag):
            P = position(p)
            x, z = p
            if tag == "cuff":
                sx = 1 if x > 0 else -1
                t, q, radius, blend, yc = (float(v) for v in sleeve_state(abs(x), z))
                inward = Vector((-sx * SLEEVE_ACROSS.x * q, -(P.y - yc), -SLEEVE_ACROSS.y * q))
                ret = Vector((-sx * SLEEVE_DIR.x, 0, -SLEEVE_DIR.y))
                out = Vector((sx * SLEEVE_DIR.x, SLEEVE_DIR.y))
                thick, height = HEM_T, HEM_H
                name = "Sleeve_L" if x > 0 else "Sleeve_R"
            elif tag == "hem":
                thick, height, name = HEM_T, HEM_H, "Back" if back else "Front"
                return fold_tab(p, P, tag, +1, thick, height, name)
            elif tag == "waist":
                return fold_tab(p, P, tag, -1, WAIST_T, WAIST_H, "Short")
            else:  # legh
                return fold_tab(p, P, tag, +1, LEGH_T, LEGH_H, "Short")
            inward.normalize()
            Q = P + inward * thick
            R = Q + ret * height
            pq = (x + out.x * thick, z + out.y * thick)
            pr = (x + out.x * (thick + height), z + out.y * (thick + height))
            return name, [P, Q, R], [uv_of(p, name), uv_of(pq, name), uv_of(pr, name)], None

        def inward_at(x, z, py, tag):
            if tag == "legh":
                width = short_width(z)
                inner = max(0, 0.035 * (0.265 - z) / 0.205)
                center = (width + inner) / 2
                sx = 1 if x > 0 else -1
                v = Vector((sx * center - x, -py, 0))
            else:
                v = Vector((-x, -py, 0))
            return v.normalized()

        def fold_tab(p, P, tag, direction, thick, height, name):
            """Borde doblado hacia dentro; la fila R sigue el contorno real de la prenda."""
            x, z = p
            out = Vector((0, -direction))
            Q = P + inward_at(x, z, P.y, tag) * thick
            pR = (x, z + direction * height)
            PR = position(pR)
            R = PR + inward_at(x, pR[1], PR.y, tag) * thick
            pq = (x + out.x * thick, z + out.y * thick)
            pr = (x + out.x * (thick + height), z + out.y * (thick + height))
            return (name, [P, Q, R], [uv_of(p, name), uv_of(pq, name), uv_of(pr, name)],
                    [uv_of(p, name), uv_of(p, name), uv_of(pR, name)])

        for i in range(len(boundary)):
            tag = tags[ids[i]]
            a, b = boundary[i], boundary[(i + 1) % len(boundary)]
            if tag in ("hem", "cuff", "waist", "legh"):
                name, ra, ua, ma = rows(a, tag)
                _, rb, ub, mb = rows(b, tag)
                for k in range(2):
                    # 2 = borde doblado que acompaña los pliegues de la prenda; 1 = cuff, rib.
                    add(name, [ra[k], rb[k], rb[k + 1], ra[k + 1]], [ua[k], ub[k], ub[k + 1], ua[k + 1]],
                        1 if tag == "cuff" else 2,
                        None if ma is None else [ma[k], mb[k], mb[k + 1], ma[k + 1]])
            elif tag == "neck":
                neck_edges.append((position(a), position(b), back))

    if shirt:
        for xyz, uv in collar_faces(neck_edges):
            add("Collar", xyz, uv, True)
    return apply_large_folds(buckets, shirt)


def panel_outlines(shirt):
    if shirt:
        return [shirt_outline(NECK_DROP_FRONT), shirt_outline(NECK_DROP_BACK)]
    return [short_outline(), short_outline()]


def apply_large_folds(buckets, shirt):
    """Pliegues grandes en la propia malla (silueta con caída), fuera de las áreas imprimibles."""
    outlines = panel_outlines(shirt)
    folds = shirt_folds if shirt else short_folds
    for name, (verts, faces, uvs, flags, mask_uvs) in buckets.items():
        # Las pestañas del borde doblado (flag 2) acompañan el relieve de la prenda para no
        # atravesarla; el resto de tiras (cuff, rib) conservan su geometría.
        touched = sorted({i for face, strip in zip(faces, flags) if strip != 1 for i in face})
        if not touched:
            continue
        co = np.array([verts[i] for i in touched])
        loop_uv = {}
        for face, uvf, strip in zip(faces, mask_uvs, flags):
            if strip != 1:
                for i, value in zip(face, uvf):
                    loop_uv.setdefault(i, value)
        uv = np.array([loop_uv[i] for i in touched])
        x, y, z = co[:, 0], co[:, 1], co[:, 2]
        large, _ = folds(x, z, y)
        mask = geometry_mask(uv[:, 0], uv[:, 1], shirt)
        # El panel delantero está en -Y y el trasero en +Y: el relieve sale hacia fuera.
        _, _, _, _, yc = sleeve_state(np.abs(x), z) if shirt else (0, 0, 0, 0, 0)
        side = np.where(y - yc >= 0, 1.0, -1.0)
        fade = panel_fade(x, z, side, outlines)
        for k, i in enumerate(touched):
            verts[i] = Vector((co[k, 0], co[k, 1] + side[k] * large[k] * fade[k] * mask[k], co[k, 2]))
    return buckets


def collar_faces(neck_edges):
    """Tira de rib redonda con espesor: cara exterior, canto y cara interior."""
    pts = [p for a, b, _ in neck_edges for p in (a, b)]
    cx = sum(p.x for p in pts) / len(pts)
    cy = sum(p.y for p in pts) / len(pts)
    faces = []
    run = [0.0, 0.0]
    v0 = COLLAR_UV["v0"]
    heights = [0.0, COLLAR_H * SCALE, COLLAR_H * SCALE + COLLAR_T * SCALE,
               COLLAR_H * SCALE + COLLAR_T * SCALE + (COLLAR_H - 0.003) * SCALE]

    def rows(P):
        inward = Vector((cx - P.x, cy - P.y, 0))
        inward.normalize()
        # La altura baja hacia los hombros (el rib se apoya sobre la costura inclinada en lugar
        # de dejar un escalón vertical) y el borde se inclina algo más hacia el cuello.
        taper = 0.45 + 0.55 * float(smoothstep(NECK_HALF, 0.5 * NECK_HALF, abs(P.x)))
        height = COLLAR_H * taper
        up = Vector((0, 0, height))
        O = P + up + inward * (0.009 + 0.006 * (1 - taper))
        I = O + inward * COLLAR_T
        J = I - Vector((0, 0, height - 0.003))
        return [P, O, I, J]

    for a, b, back in neck_edges:
        ra, rb = rows(a), rows(b)
        length = (b - a).length
        u0 = COLLAR_UV["u0"][back] + run[back] * SCALE
        u1 = u0 + length * SCALE
        run[back] += length
        for k in range(3):
            faces.append(([ra[k], rb[k], rb[k + 1], ra[k + 1]],
                          [(u0, v0 + heights[k]), (u1, v0 + heights[k]),
                           (u1, v0 + heights[k + 1]), (u0, v0 + heights[k + 1])]))
    return faces


def make_pieces(buckets, shirt):
    objects = []
    for name, (v, f, uv, flags, _) in buckets.items():
        objects.append(create_piece(name, v, f, uv, material(name, COLORS[name]), flags))
    if shirt:
        fix_collar_orientation(next(o for o in objects if o.name == "Collar"))
    return objects


def fix_collar_orientation(obj):
    """El canto superior de la tira debe mirar hacia arriba."""
    mesh = obj.data
    total = sum(p.normal.z * p.area for p in mesh.polygons)
    if total < 0:
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.flip_normals()
        bpy.ops.object.mode_set(mode="OBJECT")
        obj.select_set(False)


# --------------------------------------------------------------------------
# Esculpido procedural de alta resolución (pliegues de tela)
# --------------------------------------------------------------------------

def tagged_segments(outline, tags, wanted):
    return np.array([(a[0], a[1], outline[(i + 1) % len(outline)][0], outline[(i + 1) % len(outline)][1])
                     for i, a in enumerate(outline) if (tags[i] == "seam") == wanted])


def panel_fade(x, z, side, outlines):
    """Desvanecimiento hacia 0 en costuras cerradas y bordes abiertos; side<0 = frente, >0 = espalda."""
    fades = []
    for outline, tags in outlines:
        closed = tagged_segments(outline, tags, True)
        opened = tagged_segments(outline, tags, False)
        fades.append(smoothstep(0.0, 0.020, segment_distance(x, z, closed))
                     * smoothstep(0.0, 0.008, segment_distance(x, z, opened)))
    return np.where(side > 0, fades[1], fades[0])


def segment_distance(x, z, segments):
    best = np.full(x.shape, 1e9)
    for ax_, az_, bx_, bz_ in segments:
        dx, dz = bx_ - ax_, bz_ - az_
        t = np.clip(((x - ax_) * dx + (z - az_) * dz) / (dx * dx + dz * dz), 0, 1)
        best = np.minimum(best, np.hypot(x - ax_ - t * dx, z - az_ - t * dz))
    return best


def shirt_folds(x, z, y):
    """(grandes, finos): altura de pliegue (m) a lo largo de la normal, del patrón plano."""
    ax = np.abs(x)
    sx = np.where(x >= 0, 1.0, -1.0)
    _, _, _, _, yc = sleeve_state(ax, z)
    s = np.where(y - yc >= 0, 1.0, -1.0)       # +1 espalda, -1 frente
    amp_side = np.where(s > 0, 0.80, 1.0)
    seed = np.where(s > 0, 40, 0) + np.where(x < 0, 7, 0)
    a_pt = armpit()
    h = np.zeros_like(x)

    # 1. Pliegues radiales desde la axila hacia el pecho y la cintura.
    for side in (1.0, -1.0):
        dx = (x - side * a_pt.x) * (-side)
        dz = z - a_pt.y
        r = np.hypot(dx, dz)
        th = np.arctan2(dz, dx)
        warp = 0.45 * fbm(x * 8 + 3 * side, z * 8, 2, 11) + 0.0
        th_w = th + warp
        window = smoothstep(-1.95, -1.55, th) * (1 - smoothstep(-0.30, 0.20, th))
        radial = np.exp(-(r / 0.19) ** 2) * smoothstep(0.012, 0.075, r)
        ridge = np.sin(th_w * 14.0 + 0.8 * side) + 0.35 * np.sin(th_w * 31.0 + 1.3)
        h += 0.0052 * ridge * window * radial * amp_side
    # Pliegue de tracción desde la axila hacia la manga (sobre el hombro/pecho).
    for side in (1.0, -1.0):
        dx = (x - side * a_pt.x) * side
        dz = z - a_pt.y
        r = np.hypot(dx, dz)
        th = np.arctan2(dz, dx)
        window = smoothstep(0.1, 0.5, th) * (1 - smoothstep(1.0, 1.4, th))
        h += 0.0030 * np.sin((th + 0.4 * fbm(x * 9, z * 9, 2, 13)) * 12.0) * window * np.exp(-(r / 0.16) ** 2) \
            * smoothstep(0.012, 0.06, r) * amp_side

    # 2. Caída vertical de la tela desde el pecho, hacia los costados.
    drift = fbm(z * 5 + 2 * s, ax * 3, 2, 17 + int(0)) * 0.9
    drape = np.sin(2 * np.pi * (ax * 10.5 + drift + 0.15 * s))
    h += 0.0026 * drape * smoothstep(0.07, 0.19, ax) * smoothstep(0.98, 0.80, z) * smoothstep(0.50, 0.62, z)

    # 3. Ondas diagonales suaves en la cintura (tela suelta del torso).
    ripple = np.sin(2 * np.pi * (z * 12.0 + ax * 4.5 * sx * s + 0.8 * fbm(x * 6, z * 6, 2, 19)))
    h += 0.0021 * ripple * smoothstep(0.52, 0.60, z) * smoothstep(0.88, 0.72, z) * smoothstep(0.04, 0.16, ax)

    # 4. Pliegues del dobladillo: ondas y tirones verticales.
    wave = np.sin(2 * np.pi * (x / 0.066 + 0.35 * fbm(x * 12, z * 3, 2, 23 + int(0))) + 1.7 * s)
    h += 0.0036 * wave * smoothstep(0.68, 0.545, z)
    h += 0.0020 * smoothstep(0.60, 0.50, z)                      # el bajo vuela hacia fuera
    h += 0.0016 * np.sin(2 * np.pi * (x / 0.030 + 0.2 * fbm(x * 9, z * 9, 2, 27))) * smoothstep(0.62, 0.53, z)

    # 5. Hombro / raíz de la manga: arrugas concéntricas.
    for side in (1.0, -1.0):
        r = np.hypot(ax * side * side - SHOULDER_TIP.x, z - SHOULDER_TIP.y)
        mask = ((sx * side) > 0).astype(float)
        h += 0.0024 * np.sin(2 * np.pi * (r / 0.032 + 0.2 * fbm(x * 10, z * 10, 2, 29))) \
            * np.exp(-(r / 0.10) ** 2) * smoothstep(0.015, 0.04, r) * mask

    # 6. Mangas: ondulaciones largas, pliegues bajo el brazo y vuelo del puño.
    t, q, radius, blend, _ = sleeve_state(ax, z)
    wsl = smoothstep(0.24, 0.30, ax)
    long_ripple = np.sin(2 * np.pi * (q / 0.052 + 0.45 * fbm(t * 9 + 5 * sx, q * 4, 2, 31) + 0.2 * s))
    h += 0.0026 * long_ripple * wsl * smoothstep(0.0, 0.07, t) * (1 - 0.5 * smoothstep(0.1, 0.2, t))
    cross = np.sin(2 * np.pi * (t / 0.040 + 0.35 * fbm(t * 5, q * 8, 2, 33 + int(0)) + 0.5 * s))
    h += 0.0030 * cross * wsl * smoothstep(0.02, 0.09, t) * smoothstep(0.015, -0.06, q) * (1 - smoothstep(0.17, 0.21, t) * 0.4)
    h += 0.0016 * wsl * smoothstep(SLEEVE_LEN - 0.07, SLEEVE_LEN, t)

    # 7. Ruido medio y fino: arrugas de uso (solo en el mapa de normales).
    fine = 0.0012 * fbm(x * 21 + 9 * s, z * 21, 3, 41 + int(0)) + 0.00040 * fbm(x * 70 + 5 * s, z * 70, 2, 43)
    return h, fine


def short_folds(x, z, y):
    """(grandes, finos) para el short."""
    ax = np.abs(x)
    sx = np.where(x >= 0, 1.0, -1.0)
    s = np.where(y >= 0, 1.0, -1.0)
    h = np.zeros_like(x)
    fine = np.zeros_like(x)
    # Cintura elástica: reborde inferior, costuras de pespunte y fruncido (solo normales).
    band = smoothstep(0.445, 0.455, z)
    fine += 0.0020 * np.exp(-((z - 0.446) / 0.0035) ** 2)
    fine -= 0.00055 * (np.exp(-((z - 0.463) / 0.0016) ** 2) + np.exp(-((z - 0.479) / 0.0016) ** 2))
    fine += 0.0012 * np.sin(2 * np.pi * (x / 0.019 + 0.05 * s)) * band * smoothstep(0.495, 0.485, z) \
        * (0.6 + 0.4 * np.abs(fbm(x * 5, z * 5, 2, 51)))
    # Pliegues radiales desde la entrepierna hacia la cadera.
    dx, dz = ax, z - 0.265
    r = np.hypot(dx, dz)
    th = np.arctan2(dz, dx)
    wobble = 0.35 * fbm(x * 7, z * 7, 2, 53)
    window = smoothstep(-0.2, 0.25, th) * (1 - smoothstep(1.15, 1.45, th))
    h += 0.0045 * np.sin((th + wobble) * 13.0 + 0.7 * s) * window * np.exp(-(r / 0.20) ** 2) \
        * smoothstep(0.015, 0.07, r)
    # Caída vertical de las perneras: ondas que crecen hacia el dobladillo.
    center = np.where(z < 0.265, (short_width_np(z) + 0.035 * (0.265 - z) / 0.205) / 2, 0.0)
    local = (ax - center) * sx
    drape = np.sin(2 * np.pi * (local / 0.062 + 0.30 * fbm(x * 6, z * 5, 2, 57) + 0.18 * s))
    h += 0.0042 * drape * smoothstep(0.38, 0.12, z) * smoothstep(0.0, 0.05, np.abs(local) + 0.05)
    h += 0.0022 * np.sin(2 * np.pi * (x / 0.026 + 0.2 * fbm(x * 8, z * 8, 2, 59))) * smoothstep(0.17, 0.065, z)
    h += 0.0015 * smoothstep(0.12, 0.06, z)                       # el bajo vuela
    fine += 0.0012 * fbm(x * 20 + 7 * s, z * 20, 3, 61) + 0.00040 * fbm(x * 70 + 5 * s, z * 70, 2, 63)
    return h, fine


def short_width_np(z):
    return np.array([short_width(float(v)) for v in np.atleast_1d(z)]).reshape(np.shape(z))


# --------------------------------------------------------------------------
# Horneado
# --------------------------------------------------------------------------

def new_image(name, size, color_space="Non-Color"):
    image = bpy.data.images.new(name, size, size, alpha=True)
    image.colorspace_settings.name = color_space
    return image


def save_png(image, path):
    image.file_format = "PNG"
    image.filepath_raw = str(path)
    image.save()


def duplicate_joined(objects, name):
    """Copia unida de las piezas (mallas independientes) como un único objeto."""
    copies = []
    for obj in objects:
        copy = obj.copy()
        copy.data = obj.data.copy()
        bpy.context.collection.objects.link(copy)
        copies.append(copy)
    bpy.ops.object.select_all(action="DESELECT")
    for copy in copies:
        copy.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = name
    joined.select_set(False)
    return joined


def joined_subset(objects, name, strips):
    """Copia unida con solo las caras de espesor (strips=True) o solo las demás."""
    joined = duplicate_joined(objects, name)
    bm = bmesh.new()
    bm.from_mesh(joined.data)
    layer = bm.faces.layers.int.get("tira")
    doomed = [f for f in bm.faces if bool(f[layer]) != strips]
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    bm.to_mesh(joined.data)
    bm.free()
    return joined


def subdivide(obj, cuts):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.subdivide(number_cuts=cuts)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def _extreme(a, size, func, direction, axes=(0, 1)):
    """Filtro de máximo/mínimo separable de ventana `size` por duplicación de desplazamientos."""
    for axis in axes:
        m, w = a, 1
        while w * 2 <= size:
            m = func(m, np.roll(m, direction * w, axis=axis))
            w *= 2
        a = func(m, np.roll(m, direction * (size - w), axis=axis))
    return a


def fill_from_neighbors(values, hole, iterations=400):
    """Rellena los texels `hole` copiando el valor del vecino válido más cercano (propagación 4-vecinos)."""
    values = values.copy()
    ok = ~hole
    hole = hole.copy()
    for _ in range(iterations):
        if not hole.any():
            break
        for axis in (0, 1):
            for sh in (1, -1):
                nv, nok = np.roll(values, sh, axis), np.roll(ok, sh, axis)
                take = hole & nok
                values[take] = nv[take]
                ok |= take
                hole &= ~take
    return values


def box_blur(a, radius, passes=3):
    """Desenfoque de caja separable (varias pasadas ≈ gaussiana) con bordes envolventes."""
    w = 2 * radius + 1
    for _ in range(passes):
        for axis in (0, 1):
            c = np.cumsum(np.concatenate([np.take(a, range(a.shape[axis] - radius, a.shape[axis]), axis),
                                          a,
                                          np.take(a, range(radius + 1), axis)], axis), axis, dtype=np.float64)
            hi = np.take(c, range(w, w + a.shape[axis]), axis)
            lo = np.take(c, range(0, a.shape[axis]), axis)
            a = ((hi - lo) / w).astype(np.float32)
    return a


def clean_normal(image, coverage):
    """Texels sin impacto válido del rayo (z de la normal < ~0,2): dentro de las islas se rellenan
    con el vecino válido más cercano (evita escalones); fuera vuelven a la normal neutra."""
    px = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(ATLAS_PX, ATLAS_PX, 4)
    bad = px[..., 2] < 0.6
    valid = ~bad
    inside = bad & coverage
    px[..., 0:3] = np.where(inside[..., None], fill_from_neighbors(px[..., 0:3], bad), px[..., 0:3])
    outside = bad & ~inside
    # Suaviza los escalones del esculpido (≈ 16 px) conservando los pliegues anchos.
    vec = px[..., 0:3] * 2 - 1
    vec = box_blur(vec, 4)
    vec /= np.maximum(np.linalg.norm(vec, axis=2, keepdims=True), 1e-6)
    px[..., 0:3] = np.where(coverage[..., None], vec * 0.5 + 0.5, px[..., 0:3])
    px[outside, 0:3] = (0.5, 0.5, 1.0)
    image.pixels.foreach_set(px.ravel())
    return valid


def dilate(mask, radius):
    """Dilatación cuadrada simétrica de una máscara booleana."""
    m = mask.astype(np.float32)
    up = _extreme(m, radius + 1, np.maximum, 1)
    down = _extreme(m, radius + 1, np.maximum, -1)
    return (np.maximum(up, down) > 0) | mask


def uv_coverage(obj):
    """Máscara de texels cubiertos por las caras de la malla (rasterizado de sus UV, solo numpy)."""
    mask = np.zeros((ATLAS_PX, ATLAS_PX), dtype=bool)
    uv = obj.data.uv_layers.active.data
    for poly in obj.data.polygons:
        pts = np.array([(uv[i].uv[0] * ATLAS_PX, uv[i].uv[1] * ATLAS_PX) for i in poly.loop_indices])
        for k in range(1, len(pts) - 1):
            tri = np.array([pts[0], pts[k], pts[k + 1]])
            x0, y0 = np.floor(tri.min(0)).astype(int)
            x1, y1 = np.ceil(tri.max(0)).astype(int)
            x0, y0 = max(x0, 0), max(y0, 0)
            x1, y1 = min(x1, ATLAS_PX - 1), min(y1, ATLAS_PX - 1)
            if x1 < x0 or y1 < y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            (ax, ay), (bx, by), (cx, cy) = tri
            det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(det) < 1e-12:
                continue
            w0 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / det
            w1 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / det
            inside = (w0 >= -0.02) & (w1 >= -0.02) & (1 - w0 - w1 >= -0.02)
            mask[y0 : y1 + 1, x0 : x1 + 1] |= inside
    return mask


def clean_ao(image, island=None, size=75):
    """Cierra motas oscuras aisladas del horneado (cierre morfológico, solo si la diferencia es grande)."""
    px = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(ATLAS_PX, ATLAS_PX, 4)
    gray = px[..., 0]
    closed = _extreme(_extreme(gray, size, np.maximum, 1), size, np.minimum, -1)
    fix = (closed - gray) > 0.30
    px[fix, 0:3] = closed[fix][:, None]
    # Texels sin rayo válido dentro de las islas (negros): se rellenan desde sus vecinos.
    if island is not None:
        gray = px[..., 0]
        hole = (gray < 0.15) & island
        val = fill_from_neighbors(gray, hole)
        fixed = (gray < 0.15) & island
        px[fixed, 0:3] = val[fixed][:, None]
    image.pixels.foreach_set(px.ravel())


def printable_rects(shirt):
    """Rectángulos imprimibles en UV de Blender (V hacia arriba) del contrato."""
    if shirt:
        return [(c - 0.102, 0.604, c + 0.102, 0.82) for c in (0.23, 0.75)]
    return [(a, 0.15, b, 0.228) for a, b in [(0.13, 0.202), (0.298, 0.37), (0.63, 0.702), (0.798, 0.87)]]


def geometry_mask(u, v, shirt, margin=0.07):
    """0 dentro de las áreas imprimibles (geometría intacta, densidad UV uniforme) y 1 fuera."""
    u, v = np.asarray(u, dtype=float), np.asarray(v, dtype=float)
    best = np.full(u.shape, 1e9)
    for u0, v0, u1, v1 in printable_rects(shirt):
        best = np.minimum(best, np.hypot(np.maximum(np.maximum(u0 - u, u - u1), 0),
                                         np.maximum(np.maximum(v0 - v, v - v1), 0)))
    return smoothstep(0.0, margin, best)


def bake_garment(objects, kind, folds, outlines, work):
    """Hornea normales (alta -> baja) y AO (sobre la alta) a las UV del atlas."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = False
    scene.cycles.seed = 7
    scene.render.bake.margin = 10
    scene.render.bake.margin_type = "EXTEND"

    # Superficie suave soldada: normales de desplazamiento continuas entre piezas.
    welded = joined_subset(objects, "SoldadaTmp", False)
    bm = bmesh.new()
    bm.from_mesh(welded.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.normal_update()
    bm.to_mesh(welded.data)
    bm.free()
    for poly in welded.data.polygons:
        poly.use_smooth = True
    welded.data.update()
    tree = BVHTree.FromObject(welded, bpy.context.evaluated_depsgraph_get())
    normals = [v.normal.copy() for v in welded.data.vertices]
    wverts = welded.data.vertices
    wpolys = welded.data.polygons

    # Alta resolución: subdivisión lineal x16 y desplazamiento a lo largo de la normal suave.
    high = joined_subset(objects, "AltaTmp", False)
    ribs = joined_subset(objects, "CantosTmp", True)
    subdivide(high, 3)
    subdivide(ribs, 2)
    mesh = high.data
    n = len(mesh.vertices)
    co = np.empty(n * 3)
    mesh.vertices.foreach_get("co", co)
    co = co.reshape(n, 3)
    nrm = np.empty((n, 3))
    for i in range(n):
        location, _, index, _ = tree.find_nearest(Vector(co[i]))
        verts = [wverts[k].co for k in wpolys[index].vertices]
        weights = poly_3d_calc(verts, location)
        vec = sum((normals[k] * w for k, w in zip(wpolys[index].vertices, weights)), Vector())
        nrm[i] = vec.normalized()
    x, y, z = co[:, 0], co[:, 1], co[:, 2]
    large, fine = folds(x, z, y)
    uvs = np.empty((len(mesh.loops), 2))
    mesh.uv_layers.active.data.foreach_get("uv", uvs.ravel())
    loop_vertex = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", loop_vertex)
    vertex_uv = np.zeros((n, 2))
    vertex_uv[loop_vertex] = uvs
    # Los pliegues grandes ya están en la malla de baja resolución salvo dentro de las
    # áreas imprimibles, donde solo viven en el mapa de normales.
    height = fine + large * (1 - geometry_mask(vertex_uv[:, 0], vertex_uv[:, 1], kind == "tshirt"))
    # Cero en las costuras (cierre exacto entre paneles) y junto a los bordes abiertos
    # (donde empieza el canto de espesor, que no se esculpe).
    _, _, _, _, yc = sleeve_state(np.abs(x), z) if kind == "tshirt" else (0, 0, 0, 0, 0)
    fade = panel_fade(x, z, np.where(y - yc >= 0, 1.0, -1.0), outlines)
    co += nrm * (height * fade)[:, None]
    mesh.vertices.foreach_set("co", co.ravel())
    mesh.update()
    for poly in mesh.polygons:
        poly.use_smooth = True
    bpy.ops.object.select_all(action="DESELECT")
    high.select_set(True)
    ribs.select_set(True)
    bpy.context.view_layer.objects.active = high
    bpy.ops.object.join()
    high = bpy.context.view_layer.objects.active
    mesh = high.data
    print("DEBUG alta+cantos", len(mesh.polygons), [len([p for p in mesh.polygons if p.material_index == k]) for k in range(7)])

    # Imagen de destino compartida por todas las islas del atlas.
    normal_img = new_image(f"{kind}_normal", ATLAS_PX)
    ao_img = new_image(f"{kind}_ao", ATLAS_PX)
    low = duplicate_joined(objects, "BajaTmp")
    for slot in low.material_slots:
        tree_nodes = slot.material.node_tree
        node = tree_nodes.nodes.new("ShaderNodeTexImage")
        node.name = "BakeTarget"
        node.image = normal_img
        tree_nodes.nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    high.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    scene.cycles.samples = 16
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.cage_extrusion = 0.012
    scene.render.bake.max_ray_distance = 0.03
    scene.render.bake.normal_space = "TANGENT"
    bpy.ops.object.bake(type="NORMAL")
    coverage = dilate(uv_coverage(low), 20)
    island = clean_normal(normal_img, coverage)
    save_png(normal_img, work / f"{kind}-normal.png")
    for slot in low.material_slots:
        tree_nodes = slot.material.node_tree
        tree_nodes.nodes.remove(tree_nodes.nodes["BakeTarget"])

    # AO sobre la alta resolución, que comparte UV con la baja.
    bake_mat = bpy.data.materials.new("BakeAO")
    bake_mat.use_nodes = True
    node = bake_mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = ao_img
    bake_mat.node_tree.nodes.active = node
    mesh.materials.clear()
    mesh.materials.append(bake_mat)
    hidden = [o for o in bpy.context.scene.objects if o is not high]
    for obj in hidden:
        bpy.context.collection.objects.unlink(obj)
    world = scene.world or bpy.data.worlds.new("Mundo")
    scene.world = world
    world.light_settings.distance = 0.085
    world.light_settings.ao_factor = 1.0
    scene.cycles.samples = 96
    scene.render.bake.use_selected_to_active = False
    bpy.ops.object.select_all(action="DESELECT")
    high.select_set(True)
    bpy.context.view_layer.objects.active = high
    bpy.ops.object.bake(type="AO")
    clean_ao(ao_img, coverage)
    save_png(ao_img, work / f"{kind}-ao.png")
    for obj in hidden:
        bpy.context.collection.objects.link(obj)
    stats = {"triangulos_alta": len(mesh.polygons)}
    for obj in (high, low, welded):
        bpy.data.objects.remove(obj, do_unlink=True)
    return stats


# --------------------------------------------------------------------------
# Textura de tejido deportivo (malla fina, tileable)
# --------------------------------------------------------------------------

def weave_normal(size=WEAVE_PX, cells=16):
    """Malla deportiva tipo "ojo de perdiz": orificios en red hexagonal escalonada
    sobre un punto jersey con hilos diagonales. Tileable: nº par de celdas.
    """
    v, u = np.mgrid[0:size, 0:size] / size
    gx, gz = u * cells, v * cells
    row = np.floor(gz).astype(int)
    fx = gx - (row % 2) * 0.5                       # filas alternas desplazadas
    cell_x = fx - np.floor(fx) - 0.5
    cell_z = gz - np.floor(gz) - 0.5
    # Los orificios son elipses ligeramente más anchas que altas.
    dist = np.hypot(cell_x / 1.15, cell_z * 1.05)
    hole = 1 - smoothstep(0.17, 0.30, dist)
    bridge = np.exp(-(dist / 0.46) ** 2)            # cresta de hilo alrededor del orificio
    thread_a = 0.5 + 0.5 * np.cos(2 * np.pi * (gx * 3.0 + gz * 3.0))
    thread_b = 0.5 + 0.5 * np.cos(2 * np.pi * (gx * 3.0 - gz * 3.0))
    height = 0.55 * bridge * (0.7 + 0.15 * thread_a + 0.15 * thread_b) - 0.9 * hole
    # Gradiente periódico (envuelve en los bordes).
    dhx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * size
    dhz = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * size
    strength = 0.020
    nx, nz = -dhx * strength, -dhz * strength
    ny = np.ones_like(nx)
    norm = np.sqrt(nx * nx + nz * nz + ny * ny)
    rgb = np.stack([nx / norm, nz / norm, ny / norm], axis=-1) * 0.5 + 0.5
    return rgb


def save_weave(work):
    rgb = weave_normal()
    rgba = np.ones((WEAVE_PX, WEAVE_PX, 4), dtype=np.float32)
    rgba[..., :3] = rgb
    image = bpy.data.images.new("tejido", WEAVE_PX, WEAVE_PX, alpha=True)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(rgba.ravel())
    save_png(image, work / "tejido-malla-normal.png")


# --------------------------------------------------------------------------
# Verificación topológica, exportación y metadatos
# --------------------------------------------------------------------------

def export(objects, destination):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(destination), export_format="GLB",
                              use_selection=True, export_yup=True,
                              export_texcoords=True, export_normals=True,
                              export_tangents=True,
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
    """SVG vectorial del atlas."""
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


TEXTURES = {
    "camiseta": {"normal": "tshirt-normal.webp", "ao": "tshirt-ao.webp"},
    "short": {"normal": "short-normal.webp", "ao": "short-ao.webp"},
}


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
    textures = {
        "version": 1,
        "nota": ("Texturas estáticas fuera del GLB (cuentan aparte del presupuesto de 2 MB). "
                 "Un mapa por prenda: comparten el mismo atlas UV que los GLB, así que sirven a "
                 "todas las piezas de esa prenda (Front, Back, Sleeve_L, Sleeve_R, Collar / Short)."),
        "formato": "WebP",
        "prendas": {
            "camiseta": {"normal": TEXTURES["camiseta"]["normal"], "oclusion": TEXTURES["camiseta"]["ao"],
                         "tamano_px": [ATLAS_PX, ATLAS_PX]},
            "short": {"normal": TEXTURES["short"]["normal"], "oclusion": TEXTURES["short"]["ao"],
                      "tamano_px": [ATLAS_PX, ATLAS_PX]},
        },
        "normal": {"espacio": "tangente", "convencion": "glTF / OpenGL (Y+)", "espacio_color": "lineal (no color)",
                   "uso": "material.normalMap con el mismo UV (TEXCOORD_0) del GLB"},
        "oclusion": {"canal": "R (escala de grises)", "espacio_color": "lineal (no color)",
                     "uso": "material.aoMap con el mismo UV; intensidad recomendada 0,9-1,0"},
        "tejido": {"normal": "tejido-malla-normal.webp", "tamano_px": [WEAVE_PX, WEAVE_PX],
                   "descripcion": "Malla deportiva fina, procedural, tileable (orificios en red escalonada sobre punto jersey)",
                   "lado_repeticion_mm": WEAVE_TILE_M * 1000,
                   "repeticiones_por_unidad_uv": round(1 / (WEAVE_TILE_M * SCALE), 2),
                   "wrap": "RepeatWrapping en S y T",
                   "uso": "segundo normalMap (detalle): compone con el de pliegues; "
                          "en three.js, clonar la textura y fijar texture.repeat y wrap, "
                          "o aplicarla con un onBeforeCompile / material de detalle. "
                          "Mismo UV (TEXCOORD_0) con repeat = repeticiones_por_unidad_uv."},
    }
    metadata = {"version": 4, "unidad": "metros", "eje_vertical": "Y", "frente": "+Z",
                "canvas_px": [2048, 2048], "coordenadas_uv": "glTF: (0,0) arriba izquierda",
                "escala_uv_por_metro": SCALE, "montaje": "Ambas piezas: transformación identidad",
                "mapas": {
                    "normal": {"camiseta": TEXTURES["camiseta"]["normal"], "short": TEXTURES["short"]["normal"]},
                    "ao": {"camiseta": TEXTURES["camiseta"]["ao"], "short": TEXTURES["short"]["ao"]},
                    "malla": {"archivo": "tejido-malla-normal.webp",
                              "repeticion": round(1 / (WEAVE_TILE_M * SCALE), 2)},
                },
                "texturas": textures,
                "zonas": zones,
                "nota": "Áreas conservadoras de esta geometría; pendientes de aceptación visual del catálogo. Mangas: color/patrón; cuello: solo color. U del torso usa desarrollo por arco de sección."}
    (folder / "kit-atlas.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "apps/web/public/models")
    parser.add_argument("--work", type=Path, required=True,
                        help="Carpeta de trabajo (PNG intermedios, GLB sin comprimir)")
    parser.add_argument("--evidence", type=Path)
    parser.add_argument("--no-bake", action="store_true", help="Solo geometría (iteración rápida)")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    args.work.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    shirt = make_pieces(build_garment(True), True)
    shorts = make_pieces(build_garment(False), False)
    for obj in shirt + shorts:
        obj["unidad"] = "metros"
        obj["zona"] = "short" if obj.name == "Short" else obj.name
    args.output.mkdir(parents=True, exist_ok=True)
    topology = {"camiseta": check_openings(shirt, 4), "short": check_openings(shorts, 3)}

    export(shirt, args.work / "tshirt.glb")
    export(shorts, args.work / "short.glb")
    write_metadata(shirt, shorts, args.output)
    bake_stats = {}
    if not args.no_bake:
        bake_stats["camiseta"] = bake_garment(shirt, "tshirt", shirt_folds, panel_outlines(True), args.work)
        bake_stats["short"] = bake_garment(shorts, "short", short_folds, panel_outlines(False), args.work)
        save_weave(args.work)
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)
        (args.evidence / "topologia.json").write_text(
            json.dumps({**topology, "horneado": bake_stats}, indent=2) + "\n")
        uv_layout(shirt, args.evidence / "uv-camiseta.svg")
        uv_layout(shorts, args.evidence / "uv-short.svg")


if __name__ == "__main__":
    main()
