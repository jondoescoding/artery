"""Generate the clinician and the patient (MPFB / MakeHuman, CC0 assets) for Baku.

usage: BLENDER_USER_RESOURCES=<mh dir>/user uv run --python 3.13 --with bpy==5.3.0 python people.py <mh dir> <out.blend>
<mh dir> holds user/extensions/user_default/mpfb (the unpacked add-on) and data/ (the unpacked CC0 packs).
"""
import os, sys, bpy, bmesh, addon_utils
from mathutils import Vector

MH, OUT = map(os.path.abspath, sys.argv[1:3])
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as HS

data = lambda *p: os.path.join(MH, "data", *p)


def one(folder, ext):
    return next(os.path.join(folder, f) for f in sorted(os.listdir(folder)) if f.endswith(ext))


def person(tag, macro, skin, hair, eyebrows, extras, x):
    base = HS.create_human(macro_detail_dict=macro)
    base.name = tag + ".body"
    rig = HS.add_builtin_rig(base, "game_engine")
    rig.name = tag
    HS.set_character_skin(one(data("skins", skin), ".mhmat"), base, skin_type="ENHANCED_SSS")
    parts = [("eyes", "high-poly", "Eyes"), ("eyebrows", eyebrows, "Eyebrows"), ("eyelashes", "eyelashes02", "Eyelashes")]
    if hair:
        parts.append(("hair", hair, "Hair"))
    for kind, name, label in parts + [("clothes", e, "Clothes") for e in extras]:
        ob = HS.add_mhclo_asset(one(data(kind, name), ".mhclo"), base, asset_type=label, subdiv_levels=0)
        ob.name = f"{tag}.{name if kind == 'clothes' else kind}"
    return base, rig


ARM_L, ARM_R, TORSO, HEAD, LEGS, HAND = 1, 2, 3, 4, 5, 6


def zone_of(bone):
    if bone.startswith(("upperarm", "lowerarm")):
        return ARM_L if bone.endswith("_l") else ARM_R
    if bone.startswith(("spine", "clavicle", "breast", "neck")):
        return TORSO
    if bone.startswith(("pelvis", "thigh", "calf")):
        return LEGS
    return HEAD if bone == "head" else HAND


def cut(base, tag, name, zones, planes, puff, color, relax=6, rough=0.85):
    """A garment: the body inside `planes` (point, outward normal, zones it cuts), pushed out along the normals."""
    ob = base.copy()
    ob.data = base.data.copy()
    ob.name = f"{tag}.{name}"
    bpy.context.collection.objects.link(ob)
    if ob.data.shape_keys:  # bake the macro shape
        ob.shape_key_add(name="mix", from_mix=True)
        co = [c for k in ob.data.shape_keys.key_blocks[-1].data for c in k.co]
        ob.shape_key_clear()
        ob.data.vertices.foreach_set("co", co)
    for m in list(ob.modifiers):
        if m.type != "ARMATURE":
            ob.modifiers.remove(m)
    names = {g.index: g.name for g in ob.vertex_groups}
    where = []
    for v in ob.data.vertices:
        w = {names[g.group]: g.weight for g in v.groups}
        bones = {k: x for k, x in w.items() if k in BONES}
        where.append(zone_of(max(bones, key=bones.get)) if bones and "body" in w else 0)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    tag_of = bm.faces.layers.int.new("zone")
    for f in bm.faces:
        z = [where[v.index] for v in f.verts]
        f[tag_of] = 0 if 0 in z else max(set(z), key=z.count)
    drop = lambda faces: bmesh.ops.delete(bm, geom=faces, context="FACES")
    drop([f for f in bm.faces if f[tag_of] not in zones])
    for point, normal, hit in planes:
        part = [f for f in bm.faces if f[tag_of] in hit]
        geom = list({e for f in part for e in (*f.verts, *f.edges)}) + part
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=point, plane_no=normal, dist=1e-5)
        drop([f for f in bm.faces if f[tag_of] in hit and (f.calc_center_median() - point).dot(normal) > 0])
    # Keep the largest island only (drops lips, ears and other leftovers).
    left, best = set(bm.verts), []
    while left:
        stack, isle = [left.pop()], []
        while stack:
            v = stack.pop()
            isle.append(v)
            for e in v.link_edges:
                o = e.other_vert(v)
                if o in left:
                    left.discard(o)
                    stack.append(o)
        best = max(best, isle, key=len)
    keep = set(best)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context="VERTS")
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0015)
    for _ in range(relax):
        bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    for v, n in [(v, v.normal.copy()) for v in bm.verts]:
        v.co += n * puff
    bm.to_mesh(ob.data)
    bm.free()
    mat = bpy.data.materials.new(ob.name)
    b = mat.node_tree.nodes["Principled BSDF"].inputs
    b["Base Color"].default_value = (*color, 1)
    b["Roughness"].default_value = rough
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    for q in ob.data.polygons:
        q.material_index = 0
        q.use_smooth = True
    return ob


macro = lambda gender, age, muscle, weight, height, race: dict(
    gender=gender, age=age, muscle=muscle, weight=weight, proportions=0.6, height=height, cupsize=0.4, firmness=0.6,
    race=dict(african=race[0], asian=race[1], caucasian=race[2]))

doc, docrig = person("Doctor", macro(1.0, 0.56, 0.62, 0.52, 0.56, (1, 0, 0)), "mindfront_skin_male_african_middleage",
                     None, "eyebrow006", ["joepal_medical_mouth_protection", "toigo_gloves_short", "shoes02"], 0)
pat, patrig = person("Patient", macro(1.0, 0.45, 0.5, 0.46, 0.5, (0, 0.15, 0.85)), "young_caucasian_male",
                     "short02", "eyebrow001", [], 3)
nur, nurrig = person("Nurse", macro(0.0, 0.42, 0.5, 0.46, 0.5, (0, 0.9, 0.1)), "young_asian_female",
                     None, "eyebrow010", ["joepal_medical_mouth_protection", "toigo_gloves_short", "shoes02"], 1.5)
BONES = {b.name for b in docrig.data.bones}

J = lambda rig, b, end="head": getattr(rig.data.bones[b], end + "_local").copy()


def sleeve(rig, t, side):
    a, z = J(rig, "upperarm_" + side), J(rig, "lowerarm_" + side)
    return (a.lerp(z, t), (z - a).normalized(), {ARM_L if side == "l" else ARM_R})


def shirt(base, rig, tag, name, t, hem, slope, puff, color):
    cut(base, tag, name, {TORSO, ARM_L, ARM_R, LEGS}, [
        sleeve(rig, t, "l"), sleeve(rig, t, "r"),
        (Vector((0, 0, J(rig, "thigh_l").z - hem)), Vector((0, 0, -1)), {LEGS, TORSO}),
        (J(rig, "neck_01") + Vector((0, 0, 0.012)), Vector((0, -slope, 1)).normalized(), {TORSO}),
    ], puff, color)


def scrubs(base, rig, tag, color):
    shirt(base, rig, tag, "top", 0.78, 0.02, 0.75, 0.018, color)
    cut(base, tag, "trousers", {LEGS, TORSO}, [
        (J(rig, "thigh_l") + Vector((0, 0, 0.08)), Vector((0, 0, 1)), {LEGS, TORSO}),
        (Vector((0, 0, 0.12)), Vector((0, 0, -1)), {LEGS})], 0.014, color)
    top = max(v.co.z for v in base.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices)
    # The cap: a plane from above the brows to the nape.
    cut(base, tag, "cap", {HEAD}, [(Vector((0, -0.02, top - 0.108)), Vector((0, -0.45, -1)).normalized(), {HEAD})], 0.013, color, relax=2)


scrubs(doc, docrig, "Doctor", (0.010, 0.150, 0.175))
scrubs(nur, nurrig, "Nurse", (0.030, 0.075, 0.230))
shirt(pat, patrig, "Patient", "gown", 0.7, 0.26, 0.35, 0.016, (0.30, 0.47, 0.66))

for ob in bpy.data.objects:
    print(ob.name, ob.type, len(ob.data.vertices) if ob.type == "MESH" else len(ob.data.bones), [round(x, 2) for x in ob.dimensions])
print(sorted(BONES))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
