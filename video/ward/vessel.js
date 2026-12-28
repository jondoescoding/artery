// Shot 2: out of the needle bore and down a living artery. 30 fps.
import bpy from 'bpy';
import { Matrix } from 'mathutils';
import { D, C, V, mat, area } from './kit.js';
import { basis } from './pose.js';
const s = C.scene, END = 300; s.render.fps = 30; s.frame_start = 1; s.frame_end = END; s.frame_set(1);
const rnd = ((a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(11);

// Centreline: a slow, wandering curve. One unit is one vessel radius.
const path = (u) => V(u, 1.5 * Math.sin(u * 0.115) + 0.5 * Math.sin(u * 0.29 + 1), 1.0 * Math.sin(u * 0.095 + 0.6) + 0.35 * Math.sin(u * 0.33));
const frameAt = (u) => { const p = path(u), t = path(u + 0.05).sub(p).normalized(), y = V(0, 0, 1).cross(t).normalized(), z = t.cross(y); return { p, t, y, z }; };
const beat = (f) => { const p = (((f / 30 - 0.222) % 0.6) + 0.6) % 0.6; return Math.exp(-p * 7) * Math.min(1, p * 25); };

// Vessel wall: rings with folds, ridges of endothelium and a pulse travelling along it.
const N = 420, M = 72, U0 = -3, U1 = 66, verts = [], faces = [];
for (let i = 0; i <= N; i++) {
  const u = U0 + (U1 - U0) * i / N, F = frameAt(u);
  for (let k = 0; k < M; k++) {
    const a = k / M * 2 * Math.PI, r = 1.06 + 0.045 * Math.sin(a * 9 + 1.3 * Math.sin(u * 0.7)) + 0.05 * Math.sin(u * 2.1 + Math.sin(a * 2)) + 0.06 * Math.sin(a * 3 + u * 0.4);
    verts.push([...F.p.add(F.y.mul(r * Math.cos(a))).add(F.z.mul(r * Math.sin(a)))]);
  }
}
for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) faces.push([i * M + k, i * M + (k + 1) % M, (i + 1) * M + (k + 1) % M, (i + 1) * M + k]);
const wm = D.meshes.new('Wall'); wm.from_pydata(verts, [], faces); wm.update();
const wall = D.objects.new('Wall', wm); s.collection.objects.link(wall); wm.shade_smooth();
const flesh = mat('Flesh', [0.42, 0.018, 0.016], { Roughness: 0.30, 'Subsurface Weight': 0.35, 'Subsurface Radius': [0.5, 0.08, 0.05], 'Subsurface Scale': 0.25, 'Coat Weight': 0.7, 'Coat Roughness': 0.12 }); wm.materials.append(flesh);
{ const t = flesh.node_tree, n = t.nodes, b = n.get('Principled BSDF'), tc = n.new('ShaderNodeTexCoord'), v = n.new('ShaderNodeTexVoronoi'), no = n.new('ShaderNodeTexNoise'), bu = n.new('ShaderNodeBump'), bu2 = n.new('ShaderNodeBump'), cr = n.new('ShaderNodeValToRGB');
  v.inputs.get('Scale').default_value = 5.5; no.inputs.get('Scale').default_value = 2.2; no.inputs.get('Detail').default_value = 6; no.inputs.get('Distortion').default_value = 1.6;
  bu.inputs.get('Strength').default_value = 0.45; bu.inputs.get('Distance').default_value = 0.05; bu2.inputs.get('Strength').default_value = 0.7; bu2.inputs.get('Distance').default_value = 0.09;
  t.links.new(tc.outputs.get('Object'), v.inputs.get('Vector')); t.links.new(tc.outputs.get('Object'), no.inputs.get('Vector'));
  t.links.new(v.outputs.get('Distance'), bu.inputs.get('Height')); t.links.new(no.outputs[0], bu2.inputs.get('Height')); t.links.new(bu.outputs.get('Normal'), bu2.inputs.get('Normal')); t.links.new(bu2.outputs.get('Normal'), b.inputs.get('Normal'));
  cr.color_ramp.elements[0].position = 0.32; cr.color_ramp.elements[0].color = [0.10, 0.003, 0.006, 1]; cr.color_ramp.elements[1].position = 0.70; cr.color_ramp.elements[1].color = [0.62, 0.045, 0.030, 1];
  t.links.new(no.outputs[0], cr.inputs.get('Fac')); t.links.new(cr.outputs.get('Color'), b.inputs.get('Base Color')); }

// Red cell: the measured biconcave profile (Evans and Fung), lathed.
const lathe = (name, prof, seg, m) => {
  const v = [], f = []; prof.forEach(([r, z]) => { for (let k = 0; k < seg; k++) v.push([r * Math.cos(k / seg * 6.28318), r * Math.sin(k / seg * 6.28318), z]); });
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < seg; k++) f.push([i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k]);
  const me = D.meshes.new(name); me.from_pydata(v, [], f); me.update(); me.shade_smooth(); me.materials.append(m); return me;
};
const RC = 0.115, prof = []; const th = (q) => 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.21 + 2.0 * q * q - 1.12 * q ** 4) * 0.55 * 1.0;
for (let i = 0; i <= 14; i++) { const q = Math.sin(i / 14 * Math.PI / 2); prof.push([Math.max(q, 0.002) * RC, th(q) * RC * 1.25]); } for (let i = 13; i >= 0; i--) { const q = Math.sin(i / 14 * Math.PI / 2); prof.push([Math.max(q, 0.002) * RC, -th(q) * RC * 1.25]); }
const cellM = mat('Cell', [0.82, 0.014, 0.016], { Roughness: 0.24, 'Subsurface Weight': 0.5, 'Subsurface Radius': [0.6, 0.06, 0.04], 'Subsurface Scale': 0.06, 'Coat Weight': 0.6, 'Coat Roughness': 0.1 });
const cell = lathe('Cell', prof, 40, cellM);
// White cells, platelets, and the drug: glowing teal capsules pushed from the needle.
const blob = (name, r, amp, m, sub) => { bpy.ops.mesh.primitive_ico_sphere_add({ radius: r, subdivisions: sub }); const o = C.active_object, me = o.data; me.name = name; for (const v of me.vertices) { const c = v.co, h = Math.sin(c[0] * 34 / r * 0.12) * Math.sin(c[1] * 41 / r * 0.12 + 1) * Math.sin(c[2] * 37 / r * 0.12 + 2); v.co = c.mul(1 + amp * h); } me.materials.append(m); me.shade_smooth(); D.objects.remove(o); return me; };
const white = blob('White', 0.17, 0.16, mat('WhiteCell', [0.80, 0.66, 0.60], { Roughness: 0.4, 'Subsurface Weight': 0.6, 'Subsurface Radius': [0.4, 0.2, 0.15], 'Subsurface Scale': 0.1 }), 5);
const plate = blob('Plate', 0.035, 0.25, mat('Platelet', [0.75, 0.42, 0.22], { Roughness: 0.4 }), 3);
const drug = blob('Drug', 0.028, 0.0, mat('Drug', [0.02, 0.6, 0.6], { Roughness: 0.15, 'Emission Color': [0.05, 0.95, 0.85, 1], 'Emission Strength': 5 }), 3);

// Flow: laminar, faster at the centre, surging on every beat.
const surge = [0]; for (let f = 1; f <= END; f++) surge[f] = surge[f - 1] + (0.055 + 0.16 * beat(f)); // distance travelled by the centre stream
const camU = (f) => -0.2 + (f < 10 ? 0 : 0) + surge[f] * 1.22 + 0.02 * f;
const span = camU(END) + 12;
const add = (n, me, u0, r, a, sp, scale = 1) => {
  const o = D.objects.new(n, me); s.collection.objects.link(o); o.scale = [scale, scale, scale]; o.rotation_mode = 'XYZ';
  const w = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], dw = [(rnd() - 0.5) * 2.6, (rnd() - 0.5) * 2.6, (rnd() - 0.5) * 1.6];
  const prevKeys = 5; // cells are keyed every few frames along the curve
  for (let f = 1; f <= END + prevKeys; f += prevKeys) { const g = Math.min(f, END), u = u0 + surge[g] * sp, F = frameAt(u), an = a + 0.004 * g * (sp - 0.6); o.location = F.p.add(F.y.mul(r * Math.cos(an))).add(F.z.mul(r * Math.sin(an))); o.rotation_euler = [0, 1, 2].map((i) => w[i] + dw[i] * (g / 30)); o.keyframe_insert('location', { frame: f }); o.keyframe_insert('rotation_euler', { frame: f }); }
  return o;
};
let count = 0;
for (let i = 0; i < 1500; i++) {
  const r = 0.93 * Math.sqrt(rnd()), sp = 1.0 - 0.62 * r * r, u = 0.6 + rnd() * (span - 0.6), size = 0.88 + rnd() * 0.24; if (r < 0.17) continue; // leave a lane for the camera
  add('RBC', cell, u, Math.min(r, 0.90), rnd() * 6.283, sp, size); count++;
}
for (let i = 0; i < 16; i++) add('WBC', white, 2 + i * span / 16 + rnd(), 0.55 + rnd() * 0.25, rnd() * 6.283, 0.55, 0.9 + rnd() * 0.3);
for (let i = 0; i < 90; i++) add('PLT', plate, rnd() * span, 0.3 + rnd() * 0.6, rnd() * 6.283, 0.8);
for (let i = 0; i < 170; i++) { const r = 0.05 + 0.50 * Math.sqrt(rnd()); add('DRUG', drug, 0.4 + rnd() * 17, r, rnd() * 6.283, 1.35 + 0.35 * rnd(), 0.6 + rnd() * 0.8); }

// The needle: a bevelled steel tube the camera leaves through.
{ const seg = 72, v = [], f = [], L = -5, ro = 0.40, ri = 0.31, F = frameAt(-0.1); const tip = (c) => 0.30 + 0.55 * c; // slanted opening
  const P = (x, r, a) => [...path(0).add(F.t.mul(x)).add(F.y.mul(r * Math.cos(a))).add(F.z.mul(r * Math.sin(a)))];
  for (let k = 0; k < seg; k++) { const a = k / seg * 6.28318, c = Math.cos(a - 0.9); v.push(P(L, ro, a), P(tip(c), ro, a), P(tip(c) - 0.03, ri, a), P(L, ri, a)); }
  for (let k = 0; k < seg; k++) { const a = k * 4, b = ((k + 1) % seg) * 4; for (let j = 0; j < 3; j++) f.push([a + j, b + j, b + j + 1, a + j + 1]); }
  const me = D.meshes.new('Needle'); me.from_pydata(v, [], f); me.update(); me.shade_smooth(); me.materials.append(mat('NeedleSteel', [0.62, 0.65, 0.68], { Metallic: 1, Roughness: 0.26, Anisotropic: 0.6 })); const o = D.objects.new('Needle', me); s.collection.objects.link(o); const ed = o.modifiers.new('Edge', 'EDGE_SPLIT'); ed.split_angle = 0.6; }

// Camera with a travelling key light and a warm glow far ahead.
const cam = D.objects.new('Cam', D.cameras.new('Cam')); s.collection.objects.link(cam); s.camera = cam; cam.rotation_mode = 'QUATERNION'; cam.data.lens = 21; cam.data.clip_start = 0.01; cam.data.dof.use_dof = true; cam.data.dof.aperture_fstop = 0.6; cam.data.dof.focus_distance = 1.6;
const pt = (n, e, c, r) => { const l = D.lights.new(n, 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; const o = D.objects.new(n, l); s.collection.objects.link(o); return o; };
const key = pt('Key', 11, [1, 0.80, 0.68], 0.22), rim = pt('Rim', 60, [1, 0.22, 0.12], 0.4), teal = pt('Teal', 2.6, [0.15, 0.9, 1], 0.2);
let pq = null;
for (let f = 1; f <= END; f++) {
  const u = f < 14 ? -2.6 + 2.4 * (f / 14) ** 1.5 : camU(f) - camU(14) - 0.2 + 0.0, F = frameAt(u), T = path(u + 1.9), off = f < 20 ? 0 : 0.10 * Math.min(1, (f - 20) / 60);
  const p = F.p.add(F.y.mul(off * Math.sin(f * 0.021))).add(F.z.mul(off * Math.cos(f * 0.027))), z = p.sub(T).normalized(), roll = 0.22 * Math.sin(f * 0.016), up = V(0, Math.sin(roll), Math.cos(roll)), y = up.sub(z.mul(up.dot(z))).normalized();
  const q = basis(y.cross(z), y, z).to_quaternion(); if (pq && pq.dot(q) < 0) q.negate(); pq = q.copy();
  cam.location = p; cam.rotation_quaternion = q; cam.keyframe_insert('location', { frame: f }); cam.keyframe_insert('rotation_quaternion', { frame: f });
  key.location = path(u + 0.35).add(F.z.mul(0.42)).add(F.y.mul(-0.25)); key.keyframe_insert('location', { frame: f }); key.data.energy = 17 + 20 * beat(f); key.data.keyframe_insert('energy', { frame: f });
  rim.location = path(u + 6.5); rim.keyframe_insert('location', { frame: f }); rim.data.energy = 70 + 130 * beat(f - 3); rim.data.keyframe_insert('energy', { frame: f });
  teal.location = path(u + 3.2).add(F.z.mul(-0.5)).add(F.y.mul(0.45)); teal.keyframe_insert('location', { frame: f });
}
const w = s.world ?? D.worlds.new('W'); s.world = w; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.05, 0.0, 0.002, 1];
s.render.engine = 'CYCLES'; const cy = s.cycles; cy.samples = 12; cy.use_adaptive_sampling = true; cy.adaptive_threshold = 0.04; cy.use_denoising = true; cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.caustics_reflective = false; cy.caustics_refractive = false;
s.render.use_motion_blur = true; s.render.motion_blur_shutter = 0.5; s.render.use_persistent_data = true; s.render.resolution_x = 1280; s.render.resolution_y = 720;
s.view_settings.view_transform = 'AgX'; try { s.view_settings.look = 'AgX - Medium High Contrast'; } catch (e) {}
s.frame_set(1); bpy.ops.wm.save_as_mainfile({ filepath: '/projects/artery/scratch/mh/vessel.blend', compress: true });
return { count, span, camEnd: camU(END) };
