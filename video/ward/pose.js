// Cast on their marks. World: metres, Z up, bed along X, patient's head at -X, clinician at +Y facing -Y.
import bpy from 'bpy';
import { Vector, Matrix } from 'mathutils';
const D = bpy.data, C = bpy.context;
export const V = (...a) => Vector(a.length === 1 ? [...a[0]] : a);
export const BED = 0.90;

export function basis(x, y, z, at = [0, 0, 0]) {
  return Matrix([[x[0], y[0], z[0], at[0]], [x[1], y[1], z[1], at[1]], [x[2], y[2], z[2], at[2]], [0, 0, 0, 1]]);
}
/** Orthonormal frame with Y on `dir` and Z as near `up` as it can be. */
export function frame(dir, up, at) {
  const y = V(dir).normalized(), z = V(up).sub(y.mul(V(up).dot(y))).normalized();
  return basis(y.cross(z), y, z, at);
}
export const empty = (name, m, parent) => {
  const e = D.objects.get(name) ?? D.objects.new(name, null);
  if (!e.users_collection?.length) C.scene.collection.objects.link(e);
  e.empty_display_size = 0.03;
  if (parent) e.parent = parent;
  e.matrix_local = m;
  return e;
};

/** Turn a bone so that it points along `dir` and its rest vector `ref` faces `up` (all in armature space). */
export function aim(rig, name, dir, ref, up) {
  C.view_layer.update();
  const pb = rig.pose.bones.get(name), rest = pb.bone.matrix_local.to_3x3().to_4x4();
  const from = frame([0, 1, 2].map((i) => rest[i][1]), ref), to = frame(dir, up);
  const m = to.matmul(from.inverted()).matmul(rest);
  const at = pb.matrix.translation;
  for (let i = 0; i < 3; i++) m[i][3] = at[i];
  pb.matrix = m;
}
const at = (rig, b) => V(rig.data.bones.get(b).head_local);
/** Palm normal and finger direction of a hand at rest. */
export function hand(rig, side) {
  const w = at(rig, 'hand_' + side), f = at(rig, 'middle_01_' + side).sub(w).normalized();
  const t = at(rig, 'index_01_' + side).sub(at(rig, 'pinky_01_' + side));
  const n = side === 'l' ? f.cross(t) : t.cross(f);
  return { f, n: n.normalized() };
}
/** World rotation for a hand bone whose fingers point along `f` and whose palm faces `n`. */
export function handMatrix(rig, side, f, n, pos) {
  const h = hand(rig, side), rest = rig.data.bones.get('hand_' + side).matrix_local.to_3x3().to_4x4();
  const m = frame(f, n).matmul(frame(h.f, h.n).inverted()).matmul(rest);
  for (let i = 0; i < 3; i++) m[i][3] = pos[i];
  return m;
}
export function curl(rig, side, finger, angles, spread = 0) {
  angles.forEach((a, i) => {
    const pb = rig.pose.bones.get(`${finger}_0${i + 1}_${side}`);
    pb.rotation_mode = 'XYZ';
    pb.rotation_euler = [a, 0, i === 0 ? spread : 0];
  });
}
function bend(rig, name, x, y = 0, z = 0) {
  // Rotation about armature axes, kept in the bone's own frame.
  const pb = rig.pose.bones.get(name), r = pb.bone.matrix_local.to_3x3();
  const e = Matrix.Rotation(x, 3, 'X').matmul(Matrix.Rotation(y, 3, 'Y')).matmul(Matrix.Rotation(z, 3, 'Z'));
  pb.rotation_mode = 'QUATERNION';
  pb.rotation_quaternion = r.inverted().matmul(e).matmul(r).to_quaternion();
}

export function patient() {
  const rig = D.objects.get('Patient');
  rig.matrix_world = basis([0, 1, 0], [0, 0, -1], [-1, 0, 0], [0.86, 0, BED + 0.118]);
  // Armature space: world (x, y, z) = (0.86 - Z, X, z0 - Y).
  const local = (x, y, z) => V(y, -z, -x);
  const u = V([0, 1, 2].map((i) => rig.data.bones.get('upperarm_l').matrix_local[i][1]));
  const f = V([0, 1, 2].map((i) => rig.data.bones.get('lowerarm_l').matrix_local[i][1]));
  const arm = (a, dz) => local(Math.cos(a), Math.sin(a), dz);
  aim(rig, 'upperarm_l', arm(0.52, -0.06), f, local(0.1, 0, 1));
  aim(rig, 'lowerarm_l', arm(0.40, 0.0), u.mul(-1), local(0, -0.35, 1));
  const h = hand(rig, 'l');
  aim(rig, 'hand_l', arm(0.36, -0.05), h.n, local(-0.1, -0.35, 1));
  for (const [n, a] of [['index', 0.25], ['middle', 0.32], ['ring', 0.38], ['pinky', 0.42]]) curl(rig, 'l', n, [a, a, a * 0.7]);
  // The other arm lies along the body, palm down.
  const u2 = V([0, 1, 2].map((i) => rig.data.bones.get('upperarm_r').matrix_local[i][1]));
  const f2 = V([0, 1, 2].map((i) => rig.data.bones.get('lowerarm_r').matrix_local[i][1]));
  aim(rig, 'upperarm_r', local(1, -0.30, -0.08), f2, local(0, 0.5, 1));
  aim(rig, 'lowerarm_r', local(1, 0.02, 0.10), u2.mul(-1), local(0, 0.9, 0.5));
  const h2 = hand(rig, 'r');
  aim(rig, 'hand_r', local(1, 0.12, -0.1), h2.n, local(0, 0.5, -1));
  for (const s of 'lr') { bend(rig, 'thigh_' + s, 0, 0, 0); }
  // Head turned toward the needle.
  bend(rig, 'neck_01', 0.10, 0, 0.14);
  bend(rig, 'head', 0.12, 0, 0.30);
  C.view_layer.update();
  return rig;
}

/** The injection: skin point and the direction the needle travels, from the posed arm. */
export function site() {
  const rig = D.objects.get('Patient'), body = D.objects.get('Patient.body');
  const mw = rig.matrix_world, e = mw.matmul(rig.pose.bones.get('lowerarm_l').head), w = mw.matmul(rig.pose.bones.get('hand_l').head);
  const p = V(e).lerp(V(w), 0.13);
  const dg = C.evaluated_depsgraph_get(), inv = body.matrix_world.inverted();
  const [hit, loc, nor] = body.evaluated_get(dg).ray_cast(inv.matmul(V(p[0], p[1], 2)), inv.to_3x3().matmul(V(0, 0, -1)));
  if (!hit) throw new Error('no skin under the needle');
  return { skin: V(body.matrix_world.matmul(loc)), normal: V(body.matrix_world.to_3x3().matmul(nor)), proximal: V(e).sub(V(w)).normalized(), distal: V(w).sub(V(e)).normalized(), elbow: V(e), wrist: V(w) };
}

export function doctor(lean = 1, x = 0.10, y = 0.93) {
  const rig = D.objects.get('Doctor');
  rig.matrix_world = Matrix.Translation(V(x, y, 0));
  bend(rig, 'pelvis', 0.13 * lean);
  bend(rig, 'thigh_l', -0.13 * lean); bend(rig, 'thigh_r', -0.13 * lean);
  bend(rig, 'spine_01', 0.16 * lean); bend(rig, 'spine_02', 0.15 * lean); bend(rig, 'spine_03', 0.10 * lean, 0, -0.10);
  bend(rig, 'neck_01', 0.16 * lean, 0, -0.10); bend(rig, 'head', 0.30 * lean, 0, -0.22);
  C.view_layer.update();
  return rig;
}

/** The assistant, opposite the clinician, eyes on the patient. */
export function nurse(x = -0.30, y = -0.74) {
  const rig = D.objects.get('Nurse');
  rig.matrix_world = Matrix.Translation(V(x, y, 0)).matmul(Matrix.Rotation(Math.PI - 0.12, 4, 'Z'));
  bend(rig, 'pelvis', 0.06); bend(rig, 'thigh_l', -0.06); bend(rig, 'thigh_r', -0.06);
  bend(rig, 'spine_01', 0.10); bend(rig, 'spine_02', 0.08); bend(rig, 'spine_03', 0.05, 0, 0.08);
  bend(rig, 'neck_01', 0.12, 0, 0.12); bend(rig, 'head', 0.26, 0, 0.20);
  C.view_layer.update();
  return rig;
}
export { bend };

export function ik(rig, side, wrist, pole, angle) {
  const low = rig.pose.bones.get('lowerarm_' + side), h = rig.pose.bones.get('hand_' + side);
  for (const pb of [low, h]) for (const c of [...pb.constraints]) pb.constraints.remove(c);
  const c = low.constraints.new('IK');
  c.target = wrist; c.chain_count = 2; c.pole_target = pole; c.pole_angle = angle;
  const r = h.constraints.new('COPY_ROTATION');
  r.target = wrist;
}

/** Syringe frame: tip at the origin, +Z toward the plunger, +X along the clinician's fingers. */
export function syringeMatrix(tip, back, across) {
  const z = V(back).normalized(), x = V(across).sub(z.mul(V(across).dot(z))).normalized();
  return basis(x, z.cross(x), z, tip);
}
