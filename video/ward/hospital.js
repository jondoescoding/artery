// Shot 1: the injection, seen from above, ending in a crash zoom down the needle. 30 fps.
import bpy from 'bpy';
import { Quaternion, Matrix } from 'mathutils';
import { D, C, V, mat, box, cyl, fabric, wire } from './kit.js';
import { patient, doctor, nurse, site, empty, ik, handMatrix, syringeMatrix, curl, basis, bend } from './pose.js';
import { room } from './room.js';
const s = C.scene;
s.render.fps = 30; s.frame_start = 1; s.frame_end = 252; s.frame_set(1);

patient(); const hit = site();
const DX = hit.skin[0] + 0.30, DY = hit.skin[1] + 0.60;
doctor(1, DX, DY); nurse();
for (const o of D.objects) if (/toigo_gloves/.test(o.name)) { o.data.materials.clear(); o.data.materials.append(mat('Nitrile', [0.03, 0.16, 0.42], { Roughness: 0.38 })); }
for (const n of ['Doctor.top', 'Doctor.trousers', 'Doctor.cap', 'Nurse.top', 'Nurse.trousers', 'Nurse.cap', 'Patient.gown']) {
  const o = D.objects.get(n), so = o.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0025; so.offset = -1;
  const ss = o.modifiers.new('Smooth', 'SUBSURF'); ss.levels = 1; ss.render_levels = 2;
  fabric(D.materials.get(n), 0, { crease: n.endsWith('cap') ? 0.25 : 0.55, scale: 7 });
}
for (const n of ['Doctor', 'Nurse', 'Patient']) { const b = D.objects.get(n + '.body'), ss = b.modifiers.new('Smooth', 'SUBSURF'); ss.levels = 0; ss.render_levels = 1; }
room(hit);

// Syringe: tip at the origin, +Z toward the plunger.
const back = hit.distal.mul(Math.cos(0.60)).add(V(0, 0.10, Math.sin(0.60))).normalized();
const S = empty('Syringe', syringeMatrix(hit.skin, back, [0, -1, 0])); S.empty_display_size = 0.01;
const steel = D.materials.get('Steel'), white = mat('Plastic', [0.82, 0.86, 0.88], { Roughness: 0.35 }), black = D.materials.get('Rubber');
const clear = mat('Barrel', [0.9, 0.96, 1], { Roughness: 0.04, Alpha: 0.09, 'Coat Weight': 1 });
const dose = mat('Dose', [0.36, 0.0, 0.004], { Roughness: 0.08, 'Emission Color': [1, 0.0, 0.01, 1], 'Emission Strength': 0.12, 'Coat Weight': 1 });
const t = (n, r, a, b, m, p, v = 48) => cyl(n, r, [0, 0, a], [0, 0, b], m, { parent: p, verts: v });
t('S.needle', 0.0006, 0, 0.038, steel, S, 16); t('S.hub', 0.0036, 0.036, 0.050, mat('Hub', [0.02, 0.42, 0.46], { Roughness: 0.3 }), S); t('S.nozzle', 0.0030, 0.049, 0.056, white, S);
t('S.barrel', 0.0088, 0.055, 0.125, clear, S); const fl = t('S.flange', 0.0165, 0.1245, 0.1270, white, S); fl.scale = [0.62, 1, 1];
for (let i = 0; i < 10; i++) wire('S.mark', Array.from({ length: i % 5 ? 5 : 9 }, (_, k) => [0.0089 * Math.cos(k * 0.18 + 2.6), 0.0089 * Math.sin(k * 0.18 + 2.6), 0.060 + i * 0.0055]), 0.00022, black, { parent: S, type: 'POLY' });
const FULL = 0.0558; // dose length
const DO = empty('DoseBase', basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.0562]), S); const dz = t('S.dose', 0.0078, 0, FULL, dose, DO);
const P = empty('Plunger', basis([1, 0, 0], [0, 1, 0], [0, 0, 1]), S);
t('S.stopper', 0.0079, 0.1115, 0.1185, black, P); t('S.rod', 0.0034, 0.118, 0.176, white, P); t('S.press', 0.0120, 0.175, 0.178, white, P);

// Grip.
const rig = D.objects.get('Doctor'); C.view_layer.update();
const HR = empty('Hand.R', handMatrix(rig, 'r', V(1, 0, 0.10), V(-0.10, 0, 1), [-0.128, 0.004, 0.100]), S);
const PR = empty('Elbow.R', Matrix.Translation(V(hit.skin[0] - 0.25, hit.skin[1] + 0.75, 1.0)));
ik(rig, 'r', HR, PR, 0);
for (const f of ['index', 'middle']) curl(rig, 'r', f, [0.30, 0.35, 0.30]); curl(rig, 'r', 'ring', [0.75, 0.8, 0.5]); curl(rig, 'r', 'pinky', [0.9, 0.8, 0.5]);
const T = empty('Thumb', Matrix.Translation(V(-0.002, 0, 0.186)), P); const tk = rig.pose.bones.get('thumb_03_r').constraints.new('IK'); tk.target = T; tk.chain_count = 3;
const hold = hit.skin.add(hit.distal.mul(0.165));
const HL = empty('Hand.L', handMatrix(rig, 'l', [-0.35, -1, -0.12], [0.05, -0.12, -1], [hold[0] + 0.045, hold[1] + 0.085, hold[2] + 0.034]));
const PL = empty('Elbow.L', Matrix.Translation(V(hit.skin[0] + 0.95, hit.skin[1] + 0.75, 1.0))); ik(rig, 'l', HL, PL, 0);
for (const [n, a] of [['index', 0.25], ['middle', 0.3], ['ring', 0.35], ['pinky', 0.4]]) curl(rig, 'l', n, [a, a * 1.3, a]);

// Assistant's hands: one on the patient's shoulder, one on the forearm.
const nr = D.objects.get('Nurse'), pr = D.objects.get('Patient'), pw = (b) => V(pr.matrix_world.matmul(pr.pose.bones.get(b).head));
const sh = pw('upperarm_r'), fo = pw('lowerarm_r').lerp(pw('hand_r'), 0.45);
const NL = empty('NHand.L', handMatrix(nr, 'l', [-0.25, 1, -0.10], [0, 0.10, -1], [sh[0] + 0.05, sh[1] - 0.115, sh[2] + 0.095]));
const NR = empty('NHand.R', handMatrix(nr, 'r', [0.20, 1, -0.10], [0, 0.10, -1], [fo[0] - 0.02, fo[1] - 0.105, fo[2] + 0.075]));
// The assistant faces +Y, so their left is -X.
ik(nr, 'l', NL, empty('NElbow.L', Matrix.Translation(V(sh[0] - 0.45, -1.0, 0.95))), 0); ik(nr, 'r', NR, empty('NElbow.R', Matrix.Translation(V(fo[0] + 0.40, -1.0, 0.95))), 0);
for (const k of 'lr') for (const [n, a] of [['index', 0.18], ['middle', 0.22], ['ring', 0.26], ['pinky', 0.3]]) curl(nr, k, n, [a, a * 1.2, a]);

// Blanket: real cloth, dropped over the legs, then frozen.
const nx = 108, ny = 108, ix = [], pts = [], faces = [];
for (let i = 0; i <= nx; i++) for (let k = 0; k <= ny; k++) { // notched beside the arm board
  const x = -0.13 + 1.08 * i / nx, y = -0.61 + 1.22 * k / ny; ix.push(x < 0.24 && y > 0.235 ? -1 : pts.push([x, y, 1.16]) - 1);
}
for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) { const f = [ix[i * (ny + 1) + k], ix[(i + 1) * (ny + 1) + k], ix[(i + 1) * (ny + 1) + k + 1], ix[i * (ny + 1) + k + 1]]; if (Math.min(...f) >= 0) faces.push(f); }
const bm = D.meshes.new('Blanket'); bm.from_pydata(pts, [], faces); bm.update();
const bl = D.objects.new('Blanket', bm); s.collection.objects.link(bl);
const cl = bl.modifiers.new('Cloth', 'CLOTH'); cl.settings.quality = 8; cl.settings.mass = 0.35; cl.settings.tension_stiffness = 18; cl.settings.compression_stiffness = 18; cl.settings.bending_stiffness = 0.25; cl.settings.air_damping = 1.5;
cl.collision_settings.distance_min = 0.006; cl.collision_settings.use_self_collision = true; cl.collision_settings.self_distance_min = 0.004; cl.point_cache.frame_start = 1; cl.point_cache.frame_end = 60;
const solids = []; const solid = (o, th = 0.012) => { const c = o.modifiers.new('Collision', 'COLLISION'); o.collision.thickness_outer = th; o.collision.cloth_friction = 80; solids.push(o); };
bpy.ops.mesh.primitive_cube_add({ size: 1, location: [0.05, 0, 0.845] }); const bc = C.active_object; bc.name = 'Collider.table'; bc.scale = [2.0, 0.58, 0.11]; solid(bc); solid(D.objects.get('Patient.body'), 0.010);
s['site'] = JSON.stringify({ skin: [...hit.skin], back: [...back], normal: [...hit.normal], proximal: [...hit.proximal] });
return { skin: [...hit.skin], elbow: [...hit.elbow], wrist: [...hit.wrist], back: [...back], DX, DY, objects: D.objects.length };
