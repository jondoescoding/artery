// Performance and camera for shot 1. Frames at 30 fps; a heartbeat lands every 18 frames.
import bpy from 'bpy';
import { Matrix, Quaternion } from 'mathutils';
import { D, C, V, mat } from './kit.js';
import { bend, syringeMatrix, handMatrix, curl, basis } from './pose.js';
import { grip } from './grip.js';
const s = C.scene, END = 252;
s.frame_start = 1; s.frame_end = END; s.frame_set(1);
const ob = (n) => D.objects.get(n), S = ob('Syringe'), P = ob('Plunger'), rig = ob('Doctor'), nr = ob('Nurse'), pr = ob('Patient');
for (const o of [S, P, ob('DoseBase'), ob('Hand.L'), rig, nr, pr]) o.animation_data_clear();
const P_ = JSON.parse(s['site']), { skin, back } = P_;
grip(skin, V(P_.proximal).mul(-1)); // start from the same hold on every run

const place = (o, m, f) => {
  const q = m.to_quaternion(); o.rotation_mode = 'QUATERNION';
  const prev = place[o.name]; if (prev && prev.dot(q) < 0) q.negate(); place[o.name] = q.copy();
  o.location = m.translation; o.rotation_quaternion = q; o.scale = [1, 1, 1];
  o.keyframe_insert('location', { frame: f }); o.keyframe_insert('rotation_quaternion', { frame: f });
};
const bones = (r, names, f) => names.forEach((n) => { const b = r.pose.bones.get(n); b.keyframe_insert(b.rotation_mode === 'QUATERNION' ? 'rotation_quaternion' : 'rotation_euler', { frame: f }); });
const SK = V(skin), B = V(back), at = (d) => SK.add(B.mul(d));

// Syringe: primed point-up, flicked, carried down, aligned, in.
const up = (dx, dz, tilt) => syringeMatrix(V(-0.06 + dx, 0.55, 1.46 + dz), V(0.10 + tilt, 0.22, -1), [0.75, -0.65, 0]);
place(S, up(0, 0, 0), 1); place(S, up(0.004, 0.012, 0.02), 44); place(S, up(0.0, 0.016, -0.02), 62); place(S, up(0, 0.01, 0.02), 84);
place(S, syringeMatrix(at(0.075).add(V(0.01, 0.01, 0.05)), B.add(V(0, 0, 0.30)), [0.15, -1, 0]), 134);
place(S, syringeMatrix(at(0.022), B, [0, -1, 0]), 158); place(S, syringeMatrix(at(0.016), B, [0, -1, 0]), 170);
place(S, syringeMatrix(at(-0.013), B, [0, -1, 0]), 181); place(S, syringeMatrix(at(-0.013), B, [0, -1, 0]), END);

// Plunger and dose. z = travel toward the needle.
const DO = ob('DoseBase');
const push = (z, f) => { P.location = [0, 0, -z]; P.keyframe_insert('location', { frame: f }); DO.scale = [1, 1, 1 - z / 0.0558]; DO.keyframe_insert('scale', { frame: f }); };
P.rotation_mode = 'QUATERNION'; push(0, 1); push(0, 46); push(0.004, 56); push(0.004, 190); push(0.046, 238); push(0.047, END);

// Squirt from the primed needle.
const drop = mat('Drop', [0.55, 0, 0.01], { Roughness: 0.05, 'Emission Color': [1, 0, 0.01, 1], 'Emission Strength': 0.5 });
const tip = V(-0.058, 0.55, 1.474);
for (let i = 0; i < 16; i++) {
  const n = 'Drop.' + i; if (ob(n)) D.objects.remove(ob(n));
  bpy.ops.mesh.primitive_uv_sphere_add({ radius: 0.0014 + 0.0012 * ((i * 7) % 5) / 4, segments: 16, ring_count: 10 }); const o = C.active_object; o.name = n; o.data.materials.append(drop); o.data.shade_smooth();
  const a = i * 2.4, v = [0.10 * Math.cos(a) * ((i % 4) + 1) / 4, 0.10 * Math.sin(a) * ((i % 3) + 1) / 3, 1.55 + 0.35 * ((i * 5) % 7) / 6], t0 = 47 + i * 0.6;
  o.hide_render = true; o.keyframe_insert('hide_render', { frame: 1 }); o.hide_render = false; o.keyframe_insert('hide_render', { frame: Math.ceil(t0) }); o.hide_render = true; o.keyframe_insert('hide_render', { frame: Math.ceil(t0) + 22 });
  for (let f = Math.ceil(t0) - 1; f < t0 + 23; f += 1) { const t = Math.max(0, (f - t0) / 30); o.location = tip.add(V(v[0] * t, v[1] * t, v[2] * t - 4.9 * t * t)); o.keyframe_insert('location', { frame: f }); }
}

// A bead of blood wells up around the needle.
if (ob('Bead')) D.objects.remove(ob('Bead'));
bpy.ops.mesh.primitive_uv_sphere_add({ radius: 0.0022, segments: 40, ring_count: 24 }); const bead = C.active_object; bead.name = 'Bead'; bead.data.materials.append(mat('Bead', [0.30, 0, 0.004], { Roughness: 0.04, 'Coat Weight': 1 })); bead.data.shade_smooth();
bead.location = V(skin); bead.rotation_mode = 'QUATERNION'; bead.rotation_quaternion = V(P_.normal).to_track_quat('Z', 'Y');
for (const [f, k] of [[1, 0.001], [180, 0.001], [196, 0.55], [234, 1], [END, 1.05]]) { bead.scale = [k, k, k * 0.42]; bead.keyframe_insert('scale', { frame: f }); }

// Clinician: upright while priming, leaning in for the needle.
const lean = (k, look, f) => {
  bend(rig, 'pelvis', 0.13 * k); bend(rig, 'thigh_l', -0.13 * k); bend(rig, 'thigh_r', -0.13 * k);
  bend(rig, 'spine_01', 0.16 * k); bend(rig, 'spine_02', 0.15 * k); bend(rig, 'spine_03', 0.10 * k);
  bend(rig, 'neck_01', 0.16 * k, 0, -0.03 + look * 0.4); bend(rig, 'head', 0.30 * k, 0, -0.06 + look);
  bones(rig, ['pelvis', 'thigh_l', 'thigh_r', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'], f);
};
lean(0.12, -0.05, 1); lean(0.05, -0.15, 50); lean(0.18, -0.1, 84); lean(0.95, 0, 138); lean(1.0, 0.02, 172); lean(1.04, 0, 184); lean(1.0, 0, END);
const HL = ob('Hand.L'), rest = HL.matrix_local.copy();
place(HL, handMatrix(rig, 'l', [-0.75, -0.55, 0.25], [-0.25, 0.35, -0.9], [0.16, 0.36, 1.16]), 1); place(HL, handMatrix(rig, 'l', [-0.70, -0.55, 0.35], [-0.35, 0.40, -0.8], [0.13, 0.36, 1.24]), 60);
{ const m = rest.copy(); m[2][3] += 0.08; m[0][3] += 0.04; m[1][3] += 0.03; place(HL, m, 100); } place(HL, rest, 122); place(HL, rest, END);

// Assistant looks at the monitor, then at the arm.
const look = (x, z, f) => { bend(nr, 'neck_01', 0.12 * x, 0, 0.35 * z); bend(nr, 'head', 0.26 * x, 0, 0.6 * z); bones(nr, ['neck_01', 'head'], f); };
look(0.1, -0.75, 1); look(0.1, -0.8, 58); look(1.0, 0.2, 84); look(1.15, -0.1, 170); look(1.1, -0.15, END);
// Patient turns to the needle; the fist tightens as it goes in; the chest rises and falls.
const turn = (x, z, f) => { bend(pr, 'neck_01', 0.10 * x, 0, 0.14 * z); bend(pr, 'head', 0.12 * x, 0, 0.30 * z); bones(pr, ['neck_01', 'head'], f); };
turn(0.2, -0.3, 1); turn(0.3, -0.2, 90); turn(1, 1, 126); turn(1, 1.05, 172); turn(1.4, 0.7, 186); turn(1.2, 0.9, END);
const fist = (k, f) => { for (const [n, a] of [['index', 0.25], ['middle', 0.32], ['ring', 0.38], ['pinky', 0.42]]) { curl(pr, 'l', n, [a + k, a + k * 1.2, a * 0.7 + k * 0.8]); bones(pr, [1, 2, 3].map((i) => `${n}_0${i}_l`), f); } };
fist(0, 1); fist(0.1, 150); fist(0.1, 173); fist(0.75, 184); fist(0.6, 215); fist(0.45, END);
const chest = pr.pose.bones.get('spine_03'); for (let f = 1; f <= END; f += 9) { const k = 1 + 0.012 * Math.sin(f / 30 * 2 * Math.PI / 3.6); chest.scale = [1, 1, k]; chest.keyframe_insert('scale', { frame: f }); }

// Monitor sweep: four beats every 72 frames.
for (const n of ['Trace.1', 'Trace.2', 'Trace.3']) { const c = ob(n).data; c.animation_data_clear?.(); for (let k = 0; k < 4; k++) { c.bevel_factor_end = 0.0; c.keyframe_insert('bevel_factor_end', { frame: 1.6 + k * 72 }); c.bevel_factor_end = 1; c.keyframe_insert('bevel_factor_end', { frame: 1.5 + (k + 1) * 72 }); } }

// Camera: overhead, spiralling down, then a crash zoom onto the needle.
let cam = ob('Cam'); if (!cam) { cam = D.objects.new('Cam', D.cameras.new('Cam')); s.collection.objects.link(cam); }
cam.animation_data_clear(); cam.data.animation_data_clear(); s.camera = cam; cam.rotation_mode = 'QUATERNION'; cam.data.clip_start = 0.002; cam.data.sensor_width = 36;
const K = [ // frame, position, target, lens, roll (degrees, direction of screen up in plan)
  [1, [0.35, 0.02, 5.7], [0.0, 0.12, 0.9], 25, 152], [60, [0.22, 0.10, 3.9], [-0.02, 0.24, 1.0], 27, 128], [100, [0.05, 0.02, 3.0], [-0.06, 0.32, 1.05], 30, 108],
  [140, [-0.30, -0.06, 2.10], [-0.14, 0.36, 1.08], 35, 94], [180, [-0.50, 0.02, 1.62], [-0.125, 0.385, 1.085], 40, 84], [226, [-0.44, 0.10, 1.42], [-0.140, 0.375, 1.080], 44, 78],
  [234, [-0.43, 0.11, 1.40], [-0.145, 0.372, 1.078], 44, 76]];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
const sample = (f) => {
  let i = 0; while (i < K.length - 2 && f >= K[i + 1][0]) i++;
  const [a, b, c, d] = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]], t = Math.min(1, (f - b[0]) / (c[0] - b[0])), m = (g) => cr(g(a), g(b), g(c), g(d), t);
  return { p: [0, 1, 2].map((j) => m((k) => k[1][j])), q: [0, 1, 2].map((j) => m((k) => k[2][j])), lens: m((k) => k[3]), roll: m((k) => k[4]) };
};
const last = sample(234), entry = SK.add(V(0, 0, 0.002)), stop = V(P_.normal).mul(0.010).add(SK).add(V(P_.proximal).mul(0.011));
let pq = null;
for (let f = 1; f <= END; f++) {
  let { p, q, lens, roll } = sample(Math.min(f, 234)); p = V(p); q = V(q);
  if (f > 234) { const t = (f - 234) / (END - 234), e = t ** 2.6; p = V(last.p).lerp(stop, 1 - (1 - e) ** 1.6); q = V(last.q).lerp(entry, Math.min(1, t * 2.2)); lens = 44 - 18 * e; roll = 76 - 70 * e; }
  const w = 0.0016 * Math.max(0, 1 - Math.abs(f - 183) / 9); p = p.add(V(w * Math.sin(f * 2.1), w * Math.cos(f * 2.7), 0)); // a jolt as the needle lands
  const z = p.sub(q).normalized(), u = V(Math.cos(roll * Math.PI / 180), Math.sin(roll * Math.PI / 180), 0), y = u.sub(z.mul(u.dot(z))).normalized();
  const m = basis(y.cross(z), y, z, [0, 0, 0]).to_quaternion(); if (pq && pq.dot(m) < 0) m.negate(); pq = m.copy();
  cam.location = p; cam.rotation_quaternion = m; cam.data.lens = lens; cam.data.dof.focus_distance = p.sub(V(f > 100 ? SK : q)).length;
  cam.keyframe_insert('location', { frame: f }); cam.keyframe_insert('rotation_quaternion', { frame: f }); cam.data.keyframe_insert('lens', { frame: f }); cam.data.dof.keyframe_insert('focus_distance', { frame: f });
}
cam.data.dof.use_dof = true; cam.data.dof.aperture_fstop = 5.6;

s.render.engine = 'CYCLES'; const cy = s.cycles;
cy.samples = 12; cy.use_adaptive_sampling = true; cy.adaptive_threshold = 0.04; cy.use_denoising = true; cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 3; cy.transparent_max_bounces = 8; cy.caustics_reflective = false; cy.caustics_refractive = false;
s.render.use_motion_blur = true; s.render.motion_blur_shutter = 0.5; s.render.use_persistent_data = true; s.render.resolution_x = 1280; s.render.resolution_y = 720; s.render.resolution_percentage = 100;
s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = -0.3; for (const o of D.objects) for (const m of o.modifiers ?? []) if (m.type === 'SUBSURF' && o.name !== 'Pillow') m.render_levels = 1; try { s.view_settings.look = 'AgX - Medium High Contrast'; } catch (e) {}
s.frame_set(1);
bpy.ops.wm.save_as_mainfile({ filepath: '/projects/artery/scratch/mh/ward_anim.blend', compress: true });
return { end: END };
