// Shot 3: two opened arteries. Flow speeds are in the measured ratio (health route, paired gain 13.25x). 30 fps.
import bpy from 'bpy';
import { D, C, V, mat, area } from './kit.js';
import { basis } from './pose.js';
const s = C.scene, END = 126, GAIN = 13.25, SLOW = 0.064; s.render.fps = 30; s.frame_start = 1; s.frame_end = END; s.frame_set(1);
const rnd = ((a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(5);
const flesh = mat('Flesh', [0.42, 0.018, 0.016], { Roughness: 0.28, 'Subsurface Weight': 0.3, 'Subsurface Radius': [0.5, 0.08, 0.05], 'Subsurface Scale': 0.2, 'Coat Weight': 0.8, 'Coat Roughness': 0.1 });
const outer = mat('Outer', [0.62, 0.10, 0.075], { Roughness: 0.35, 'Subsurface Weight': 0.4, 'Subsurface Radius': [0.5, 0.15, 0.1], 'Subsurface Scale': 0.2, 'Coat Weight': 0.5 });
for (const m of [flesh, outer]) { const t = m.node_tree, n = t.nodes, tc = n.new('ShaderNodeTexCoord'), no = n.new('ShaderNodeTexNoise'), bu = n.new('ShaderNodeBump'), mp = n.new('ShaderNodeMapping'); mp.inputs.get('Scale').default_value = [0.5, 1.6, 1.6]; no.inputs.get('Scale').default_value = 2.4; no.inputs.get('Detail').default_value = 6; no.inputs.get('Distortion').default_value = 1.3; bu.inputs.get('Strength').default_value = 0.6; bu.inputs.get('Distance').default_value = 0.10; t.links.new(tc.outputs.get('Object'), mp.inputs.get('Vector')); t.links.new(mp.outputs.get('Vector'), no.inputs.get('Vector')); t.links.new(no.outputs[0], bu.inputs.get('Height')); t.links.new(bu.outputs.get('Normal'), n.get('Principled BSDF').inputs.get('Normal')); }
// A trough: the front of the vessel is cut away so the lumen shows.
const trough = (name, z0) => {
  const N = 220, M = 60, L = 9, A0 = -0.62 * Math.PI, A1 = 0.62 * Math.PI, v = [], f = [], mi = [];
  const ring = (r, k, x, wob) => { const a = A0 + (A1 - A0) * k / M, q = r + wob * (0.035 * Math.sin(x * 2.3 + 2 * Math.sin(a * 2)) + 0.03 * Math.sin(a * 7 + x * 0.8)); return [x, q * Math.cos(a), z0 + q * Math.sin(a)]; };
  for (let i = 0; i <= N; i++) { const x = -L + 2 * L * i / N; for (let k = 0; k <= M; k++) v.push(ring(1.0, k, x, 1)); for (let k = 0; k <= M; k++) v.push(ring(1.17, k, x, 0.8)); }
  const W = 2 * (M + 1);
  for (let i = 0; i < N; i++) { const a = i * W, b = a + W; for (let k = 0; k < M; k++) { f.push([a + k, b + k, b + k + 1, a + k + 1]); mi.push(0); f.push([a + M + 1 + k, a + M + 2 + k, b + M + 2 + k, b + M + 1 + k]); mi.push(1); } for (const k of [0, M]) { f.push([a + k, a + M + 1 + k, b + M + 1 + k, b + k]); mi.push(1); } }
  const me = D.meshes.new(name); me.from_pydata(v, [], f); me.update(); me.materials.append(flesh); me.materials.append(outer); mi.forEach((m, i) => { if (m) me.polygons[i].material_index = 1; }); me.shade_smooth();
  const o = D.objects.new(name, me); s.collection.objects.link(o); const e = o.modifiers.new('E', 'EDGE_SPLIT'); e.split_angle = 0.9; return o;
};
trough('Slow', 1.32); trough('Fast', -1.32);
const RC = 0.20, prof = [], th = (q) => 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.21 + 2.0 * q * q - 1.12 * q ** 4) * 0.69;
for (let i = 0; i <= 14; i++) { const q = Math.sin(i / 14 * Math.PI / 2); prof.push([Math.max(q, 0.002) * RC, th(q) * RC]); } for (let i = 13; i >= 0; i--) { const q = Math.sin(i / 14 * Math.PI / 2); prof.push([Math.max(q, 0.002) * RC, -th(q) * RC]); }
const cv = [], cf = [], seg = 40; prof.forEach(([r, z]) => { for (let k = 0; k < seg; k++) cv.push([r * Math.cos(k / seg * 6.28318), r * Math.sin(k / seg * 6.28318), z]); }); for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < seg; k++) cf.push([i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k]);
const cell = D.meshes.new('Cell'); cell.from_pydata(cv, [], cf); cell.update(); cell.shade_smooth(); cell.materials.append(mat('Cell', [0.82, 0.014, 0.016], { Roughness: 0.22, 'Subsurface Weight': 0.4, 'Subsurface Radius': [0.6, 0.06, 0.04], 'Subsurface Scale': 0.08, 'Coat Weight': 0.6 }));
bpy.ops.mesh.primitive_ico_sphere_add({ radius: 0.05, subdivisions: 3 }); const dm = C.active_object.data; D.objects.remove(C.active_object); dm.shade_smooth(); dm.materials.append(mat('Drug', [0.02, 0.6, 0.6], { 'Emission Color': [0.05, 0.95, 0.85, 1], 'Emission Strength': 5 }));
// Equal density in both; only the speed differs. Every cell rides its stream in a straight line.
const linear = (o) => { for (const fc of o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves) for (const k of fc.keyframe_points) k.interpolation = 'LINEAR'; };
const stream = (name, z0, speed, me, density, spin, rmax) => {
  const e = D.objects.new(name, null); s.collection.objects.link(e); e.location = [0, 0, z0]; e.keyframe_insert('location', { frame: 1 }); e.location = [speed * (END - 1), 0, z0]; e.keyframe_insert('location', { frame: END }); linear(e);
  const len = 15 + speed * END, n = Math.round(len * density);
  for (let i = 0; i < n; i++) { const o = D.objects.new(name + '.c', me); s.collection.objects.link(o); o.parent = e; const r = rmax * Math.sqrt(rnd()), a = rnd() * 6.283; o.location = [7.5 - len * (i + rnd()) / n, r * Math.cos(a) * 0.9 + 0.05, r * Math.sin(a)]; const w = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3]; o.rotation_euler = w; o.keyframe_insert('rotation_euler', { frame: 1 }); o.rotation_euler = w.map((q) => q + (rnd() - 0.5) * spin); o.keyframe_insert('rotation_euler', { frame: END }); linear(o); }
  return n;
};
const n1 = stream('S', 1.32, SLOW, cell, 5.2, 4, 0.74), n2 = stream('F', -1.32, SLOW * GAIN, cell, 5.2, 22, 0.74); stream('D', -1.32, SLOW * GAIN, dm, 2.0, 0, 0.6);
const cam = D.objects.new('Cam', D.cameras.new('Cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 40; cam.rotation_mode = 'QUATERNION'; cam.data.dof.use_dof = true; cam.data.dof.aperture_fstop = 0.5;
for (const [f, p] of [[1, [-1.5, -9.6, 0.9]], [END, [1.3, -8.7, 0.35]]]) { const P = V(p), z = P.sub(V(p[0] * 0.25, 0, 0)).normalized(), x = V(0, 0, 1).cross(z).normalized(); cam.location = P; cam.rotation_quaternion = basis(x, z.cross(x), z).to_quaternion(); cam.data.dof.focus_distance = P.length - 0.2; cam.keyframe_insert('location', { frame: f }); cam.keyframe_insert('rotation_quaternion', { frame: f }); }
area('Key', [-3, -6, 5.5], [0, 0, 0], 3.5, 900, [1, 0.88, 0.78]); area('Rim', [5, 3.5, 4.5], [0, 0, 0], 2.5, 700, [1, 0.25, 0.16]); area('Cool', [3, -6, -5], [0, 0, -1], 3, 260, [0.35, 0.8, 1]);
const w = s.world ?? D.worlds.new('W'); s.world = w; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.012, 0.001, 0.002, 1];
s.render.engine = 'CYCLES'; const cy = s.cycles; cy.samples = 12; cy.use_adaptive_sampling = true; cy.adaptive_threshold = 0.04; cy.use_denoising = true; cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.caustics_reflective = false; cy.caustics_refractive = false;
s.render.use_motion_blur = true; s.render.motion_blur_shutter = 0.35; s.render.use_persistent_data = true; s.render.resolution_x = 1280; s.render.resolution_y = 720; s.view_settings.view_transform = 'AgX'; try { s.view_settings.look = 'AgX - Medium High Contrast'; } catch (e) {}
s.frame_set(1); bpy.ops.wm.save_as_mainfile({ filepath: '/projects/artery/scratch/mh/race.blend', compress: true });
return { n1, n2 };
