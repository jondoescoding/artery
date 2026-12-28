// Round 1: cast, syringe and grip at the instant of contact.
import { V, patient, doctor, site, empty, ik, handMatrix, syringeMatrix, curl, basis, BED } from './pose.js';
const s = C.scene;
const mat = (name, color, o = {}) => {
  const m = D.materials.get(name) ?? D.materials.new(name), b = m.node_tree.nodes.get('Principled BSDF').inputs;
  b.get('Base Color').default_value = [...color, 1];
  for (const [k, v] of Object.entries(o)) b.get(k).default_value = v;
  return m;
};
const add = (name, op, args, m, parent, bevel) => {
  bpy.ops.mesh[op](args);
  const o = C.active_object; o.name = name;
  o.data.materials.append(m);
  if (parent) { o.parent = parent; }
  if (bevel) { const b = o.modifiers.new('Bevel', 'BEVEL'); b.width = bevel; b.segments = 3; o.data.shade_smooth(); const w = o.modifiers.new('WN', 'WEIGHTED_NORMAL'); }
  return o;
};
const tube = (name, r, z0, z1, m, parent, verts = 48) => {
  const o = add(name, 'primitive_cylinder_add', { radius: r, depth: z1 - z0, location: [0, 0, (z0 + z1) / 2], vertices: verts }, m, parent);
  o.data.shade_smooth();
  const b = o.modifiers.new('Bevel', 'BEVEL'); b.width = Math.min(r * 0.18, 0.0012); b.segments = 2; b.limit_method = 'ANGLE';
  return o;
};

patient();
const hit = site();
doctor(1, hit.skin[0] + 0.30, hit.skin[1] + 0.60);

// Syringe (10 ml): tip 0, needle 36 mm, hub, barrel to 125 mm, flange.
const back = hit.distal.mul(Math.cos(0.60)).add(V(0, 0.10, Math.sin(0.60)));
const S = empty('Syringe', syringeMatrix(hit.skin, back, [0, -1, 0]));
const steel = mat('Steel', [0.75, 0.77, 0.80], { Metallic: 1, Roughness: 0.18 });
const clear = mat('Barrel', [0.9, 0.96, 1], { Roughness: 0.05, Alpha: 0.22, 'Coat Weight': 1 });
const dose = mat('Dose', [0.55, 0.0, 0.012], { Roughness: 0.08, 'Emission Color': [0.9, 0.0, 0.02, 1], 'Emission Strength': 0.45, 'Coat Weight': 1 });
const black = mat('Rubber', [0.012, 0.012, 0.014], { Roughness: 0.5 });
const white = mat('Plastic', [0.82, 0.86, 0.88], { Roughness: 0.35 });
const teal = mat('Hub', [0.02, 0.42, 0.46], { Roughness: 0.3 });
tube('S.needle', 0.00055, 0, 0.038, steel, S, 16);
tube('S.hub', 0.0036, 0.036, 0.050, teal, S);
tube('S.nozzle', 0.0030, 0.049, 0.056, white, S);
tube('S.barrel', 0.0088, 0.055, 0.125, clear, S);
tube('S.dose', 0.0078, 0.0562, 0.1120, dose, S);
const fl = tube('S.flange', 0.0165, 0.1245, 0.1270, white, S); fl.scale = [0.62, 1, 1];
for (let i = 0; i < 10; i++) tube('S.mark' + i, 0.00885, 0.060 + i * 0.0055, 0.0603 + i * 0.0055, black, S);
const P = empty('Plunger', basis([1, 0, 0], [0, 1, 0], [0, 0, 1]), S);
tube('S.stopper', 0.0079, 0.1115, 0.1185, black, P);
tube('S.rod', 0.0034, 0.118, 0.176, white, P);
tube('S.press', 0.0120, 0.175, 0.178, white, P);

// Right hand: index and middle hook the flange, thumb on the plunger.
const rig = D.objects.get('Doctor');
C.view_layer.update();
const sm = S.matrix_world.to_3x3();
const X = V(sm[0][0], sm[1][0], sm[2][0]), Z = V(sm[0][2], sm[1][2], sm[2][2]), Y = V(sm[0][1], sm[1][1], sm[2][1]);
const wr = V(S.matrix_world.matmul(V(-0.128, 0.004, 0.100)));
const HR = empty('Hand.R', handMatrix(rig, 'r', X.add(Z.mul(0.10)), Z.add(X.mul(-0.10)), wr));
HR.parent = S; HR.matrix_parent_inverse = S.matrix_world.inverted();
const PR = empty('Elbow.R', basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [hit.skin[0] - 0.25, hit.skin[1] + 0.75, 1.0]));
ik(rig, 'r', HR, PR, 0);
curl(rig, 'r', 'index', [0.30, 0.35, 0.30], 0); curl(rig, 'r', 'middle', [0.30, 0.35, 0.30], 0);
curl(rig, 'r', 'ring', [0.75, 0.8, 0.5]); curl(rig, 'r', 'pinky', [0.9, 0.8, 0.5]);
const T = empty('Thumb', basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [-0.002, 0, 0.186]), P);
const tb = rig.pose.bones.get('thumb_03_r'); for (const c of [...tb.constraints]) tb.constraints.remove(c);
const tk = tb.constraints.new('IK'); tk.target = T; tk.chain_count = 3;

// Left hand steadies the forearm.
const hold = hit.skin.add(hit.distal.mul(0.125));
const HL = empty('Hand.L', handMatrix(rig, 'l', [-0.35, -1, -0.12], [0.05, -0.12, -1], [hold[0] + 0.045, hold[1] + 0.085, hold[2] + 0.034]));
const PL = empty('Elbow.L', basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [hit.skin[0] + 0.95, hit.skin[1] + 0.75, 1.0]));
ik(rig, 'l', HL, PL, 0);
for (const [n, a] of [['index', 0.25], ['middle', 0.3], ['ring', 0.35], ['pinky', 0.4]]) curl(rig, 'l', n, [a, a * 1.3, a]);

add('Bed.block', 'primitive_cube_add', { size: 1, location: [0, 0, BED - 0.06], scale: [2.0, 0.72, 0.12] }, white, null, 0.03);
if (!s.world) { s.world = D.worlds.new('W'); s.world.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.5, 0.55, 0.6, 1]; }
if (!D.objects.get('K')) { const l = D.objects.new('K', D.lights.new('K', 'AREA')); s.collection.objects.link(l); l.data.energy = 90; l.data.size = 1.2; l.location = [0.8, -0.6, 3]; l.rotation_euler = V(0, 0.3, 1).sub(l.location).to_track_quat('-Z', 'Y').to_euler(); }
s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.cycles.use_denoising = true;
C.view_layer.update();
const w = (n) => [...rig.matrix_world.matmul(rig.pose.bones.get(n).head)].map((x) => +x.toFixed(3));
return { skin: [...hit.skin], normal: [...hit.normal], elbow: [...hit.elbow], wrist: [...hit.wrist], handR: w('hand_r'), wantR: [...wr], handL: w('hand_l'), index: w('index_02_r'), thumbTip: [...rig.matrix_world.matmul(rig.pose.bones.get('thumb_03_r').tail)] };
