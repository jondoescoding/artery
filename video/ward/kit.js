// Materials and modelling helpers shared by the set, the cast and the artery.
import bpy from 'bpy';
import { Vector } from 'mathutils';
export const D = bpy.data, C = bpy.context;
export const V = (...a) => Vector(a.length === 1 ? [...a[0]] : a);
export const mat = (name, color, o = {}) => {
  const m = D.materials.get(name) ?? D.materials.new(name), b = m.node_tree.nodes.get('Principled BSDF').inputs;
  b.get('Base Color').default_value = [...color, 1];
  for (const [k, v] of Object.entries(o)) b.get(k).default_value = v;
  return m;
};
export const glow = (name, color, power) => mat(name, [0, 0, 0], { 'Emission Color': [...color, 1], 'Emission Strength': power, Roughness: 0.4 });
const finish = (o, m, parent, bevel) => {
  if (m) o.data.materials.append(m);
  if (parent) o.parent = parent;
  o.data.shade_smooth();
  if (bevel) {
    const b = o.modifiers.new('Bevel', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE';
    o.modifiers.new('Normals', 'WEIGHTED_NORMAL');
  }
  return o;
};
export const box = (name, size, at, m, { parent, bevel = 0.004, rot } = {}) => {
  bpy.ops.mesh.primitive_cube_add({ size: 1, location: at });
  const o = C.active_object; o.name = name; o.scale = size;
  bpy.ops.object.transform_apply({ location: false, rotation: false, scale: true });
  if (rot) o.rotation_euler = rot;
  return finish(o, m, parent, bevel);
};
export const cyl = (name, r, a, b, m, { parent, r2, verts = 40, bevel } = {}) => {
  const p = V(a), d = V(b).sub(p), len = d.length;
  bpy.ops.mesh.primitive_cone_add({ radius1: r, radius2: r2 ?? r, depth: len, vertices: verts });
  const o = C.active_object; o.name = name;
  o.location = p.add(d.mul(0.5)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y');
  return finish(o, m, parent, bevel ?? Math.min(r * 0.18, 0.004));
};
export const wire = (name, pts, r, m, { parent, cyclic = false, type = 'NURBS' } = {}) => {
  const c = D.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.resolution_u = 10;
  const s = c.splines.new(type); s.points.add(pts.length - 1);
  pts.forEach((p, i) => { s.points[i].co = [...p, 1]; });
  if (type === 'NURBS') { s.use_endpoint_u = true; s.order_u = 4; }
  s.use_cyclic_u = cyclic;
  c.materials.append(m);
  const o = D.objects.new(name, c); C.scene.collection.objects.link(o);
  if (parent) o.parent = parent;
  return o;
};
export const text = (name, body, size, at, m, { parent, rot = [0, 0, 0], align = 'LEFT' } = {}) => {
  const c = D.curves.new(name, 'FONT'); c.body = body; c.size = size; c.align_x = align; c.materials.append(m);
  const o = D.objects.new(name, c); C.scene.collection.objects.link(o);
  o.location = at; o.rotation_euler = rot; if (parent) o.parent = parent;
  return o;
};
export const area = (name, at, to, size, power, color, spread = 3.14) => {
  const l = D.lights.new(name, 'AREA'); l.shape = 'DISK'; l.size = size; l.energy = power; l.color = color; l.spread = spread;
  const o = D.objects.new(name, l); C.scene.collection.objects.link(o);
  o.location = at; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V(to).sub(V(at)).to_track_quat('-Z', 'Y');
  return o;
};
/** Cloth look: woven normal map plus soft creases. */
export const fabric = (m, dir, { crease = 0.35, scale = 9 } = {}) => {
  const t = m.node_tree, n = t.nodes, b = n.get('Principled BSDF');
  const uv = n.new('ShaderNodeTexCoord'), noise = n.new('ShaderNodeTexNoise'), map = n.new('ShaderNodeMapping'), bump = n.new('ShaderNodeBump');
  map.inputs.get('Scale').default_value = [1.0, 1.0, 0.32];
  noise.inputs.get('Scale').default_value = scale; noise.inputs.get('Detail').default_value = 3; noise.inputs.get('Distortion').default_value = 1.4;
  bump.inputs.get('Strength').default_value = crease; bump.inputs.get('Distance').default_value = 0.03;
  t.links.new(uv.outputs.get('Object'), map.inputs.get('Vector'));
  t.links.new(map.outputs.get('Vector'), noise.inputs.get('Vector'));
  t.links.new(noise.outputs.get('Fac') ?? noise.outputs[0], bump.inputs.get('Height'));
  t.links.new(bump.outputs.get('Normal'), b.inputs.get('Normal'));
  b.inputs.get('Sheen Weight').default_value = 0.06; b.inputs.get('Roughness').default_value = 0.9;
};
