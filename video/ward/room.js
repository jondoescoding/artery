// Operating theatre: table, arm board, lights, monitor, anaesthesia machine, IV, instruments, furniture.
import { D, C, V, mat, glow, box, cyl, wire, text, area } from './kit.js';
const PH = '/projects/artery/scratch/mh/ph/';
export function room(site) {
  const steel = mat('Steel', [0.72, 0.74, 0.77], { Metallic: 1, Roughness: 0.22 });
  const brushed = mat('Brushed', [0.52, 0.55, 0.58], { Metallic: 1, Roughness: 0.38 });
  const white = mat('Enamel', [0.74, 0.79, 0.80], { Roughness: 0.32 });
  const grey = mat('Grey', [0.16, 0.19, 0.21], { Roughness: 0.45 });
  const pad = mat('Pad', [0.018, 0.022, 0.028], { Roughness: 0.42 });
  const sheet = mat('Sheet', [0.62, 0.70, 0.72], { Roughness: 0.9 });
  const black = mat('Rubber', [0.012, 0.012, 0.014], { Roughness: 0.5 });
  const drape = mat('Drape', [0.012, 0.16, 0.20], { Roughness: 0.9 });
  const red = mat('Red', [0.55, 0.008, 0.012], { Roughness: 0.32 });
  const blood = mat('BagBlood', [0.30, 0.0, 0.006], { Roughness: 0.12, 'Coat Weight': 1 });
  const glass = mat('Glass', [0.9, 0.96, 1], { Roughness: 0.04, Alpha: 0.25, 'Coat Weight': 1 });
  const amber = mat('Amber', [0.45, 0.13, 0.01], { Roughness: 0.12 });

  // Floor and walls.
  const floor = mat('Floor', [0.17, 0.27, 0.28], { Roughness: 0.24 });
  const fb = floor.node_tree, im = fb.nodes.new('ShaderNodeTexImage'), tc = fb.nodes.new('ShaderNodeTexCoord'), nm = fb.nodes.new('ShaderNodeNormalMap'), mp = fb.nodes.new('ShaderNodeMapping');
  im.image = D.images.load(PH + 'large_grey_tiles_nor_gl.jpg'); im.image.colorspace_settings.name = 'Non-Color';
  mp.inputs.get('Scale').default_value = [0.55, 0.55, 0.55]; nm.inputs.get('Strength').default_value = 0.5;
  fb.links.new(tc.outputs.get('Object'), mp.inputs.get('Vector')); fb.links.new(mp.outputs.get('Vector'), im.inputs.get('Vector'));
  fb.links.new(im.outputs.get('Color'), nm.inputs.get('Color')); fb.links.new(nm.outputs.get('Normal'), fb.nodes.get('Principled BSDF').inputs.get('Normal'));
  bpy.ops.mesh.primitive_plane_add({ size: 1, location: [0, 0, 0] }); const fl = C.active_object; fl.name = 'Floor'; fl.scale = [7.4, 6.4, 1];
  bpy.ops.object.transform_apply({ scale: true }); fl.data.materials.append(floor);
  const wall = mat('Wall', [0.20, 0.40, 0.41], { Roughness: 0.35 }), band = mat('Band', [0.42, 0.01, 0.016], { Roughness: 0.4 });
  for (const [n, s, p] of [['N', [7.4, 0.1, 3], [0, 3.2, 1.5]], ['S', [7.4, 0.1, 3], [0, -3.2, 1.5]], ['W', [0.1, 6.4, 3], [-3.7, 0, 1.5]], ['E', [0.1, 6.4, 3], [3.7, 0, 1.5]]]) {
    box('Wall.' + n, s, p, wall, { bevel: 0 });
    const inn = V(p).mul(0.985); box('Band.' + n, [s[0] * 0.985, s[1] * 0.985, 0.10], [inn[0], inn[1], 1.25], band, { bevel: 0.002 });
    box('Skirt.' + n, [s[0] * 0.985, s[1] * 0.985, 0.14], [inn[0], inn[1], 0.07], grey, { bevel: 0.01 });
  }
  // Red ring on the floor around the table.
  wire('Floor.line', [[-1.75, -1.45], [1.75, -1.45], [1.75, 1.75], [-1.75, 1.75]].map((p) => [...p, 0.0]), 0.0, band, { cyclic: true, type: 'POLY' });
  for (const [s, p] of [[[3.9, 0.05, 0.002], [0, -1.62, 0.002]], [[3.9, 0.05, 0.002], [0, 1.95, 0.002]], [[0.05, 3.62, 0.002], [-1.95, 0.165, 0.002]], [[0.05, 3.62, 0.002], [1.95, 0.165, 0.002]]]) box('Floor.mark', s, p, band, { bevel: 0 });

  // Operating table.
  for (const [i, x, l] of [[0, -0.78, 0.40], [1, -0.17, 0.80], [2, 0.66, 0.84]]) {
    box('Table.pad' + i, [l - 0.012, 0.56, 0.075], [x, 0, 0.862], pad, { bevel: 0.022 });
    box('Table.deck' + i, [l - 0.02, 0.54, 0.03], [x, 0, 0.808], steel, { bevel: 0.006 });
  }
  for (const y of [-0.292, 0.292]) { box('Table.rail', [1.9, 0.012, 0.032], [0.05, y, 0.80], steel); for (const x of [-0.75, -0.2, 0.4, 0.95]) box('Table.stud', [0.03, 0.03, 0.022], [x, y * 0.95, 0.80], brushed); }
  box('Table.head', [0.62, 0.34, 0.12], [0.05, 0, 0.735], grey, { bevel: 0.02 });
  box('Table.column', [0.26, 0.24, 0.55], [0.05, 0, 0.42], brushed, { bevel: 0.03 }); box('Table.sleeve', [0.32, 0.30, 0.24], [0.05, 0, 0.24], white, { bevel: 0.03 });
  box('Table.base', [1.05, 0.50, 0.12], [0.12, 0, 0.09], white, { bevel: 0.04 });
  for (const x of [-0.32, 0.56]) for (const y of [-0.2, 0.2]) cyl('Table.wheel', 0.045, [x, y - 0.02, 0.045], [x, y + 0.02, 0.045], black);
  // Pillow: a squashed, pinched cube.
  bpy.ops.mesh.primitive_cube_add({ size: 1, location: [-0.80, 0, 0.925] }); const pil = C.active_object; pil.name = 'Pillow'; pil.scale = [0.34, 0.50, 0.10];
  bpy.ops.object.transform_apply({ scale: true }); const ss = pil.modifiers.new('S', 'SUBSURF'); ss.levels = 4; ss.render_levels = 4; pil.data.materials.append(sheet); pil.data.shade_smooth();

  // Arm board under the outstretched arm.
  const mid = V(site.elbow).lerp(V(site.wrist), 0.42), dir = V(site.wrist).sub(V(site.elbow)), a = Math.atan2(dir[1], dir[0]);
  const top = Math.min(site.elbow[2], site.wrist[2]) - 0.047;
  box('Board.pad', [0.60, 0.135, 0.045], [mid[0], mid[1], top - 0.0225], pad, { bevel: 0.018, rot: [0, 0, a] });
  box('Board.deck', [0.62, 0.115, 0.014], [mid[0], mid[1], top - 0.053], steel, { bevel: 0.004, rot: [0, 0, a] });
  cyl('Board.arm', 0.014, [mid[0] - 0.05, 0.29, 0.80], [mid[0], mid[1], top - 0.058], steel);
  for (const t of [0.93]) { const p = V(site.elbow).lerp(V(site.wrist), t); box('Board.strap', [0.035, 0.150, 0.004], [p[0], p[1], top + 0.001], sheet, { rot: [0, 0, a] }); }

  // Surgical lights: two heads on articulated arms.
  const led = glow('LED', [1, 0.93, 0.82], 9);
  const lamp = (tag, x, y, z, aimAt, hub) => {
    const n = V(aimAt).sub(V(x, y, z)).normalized(), p = V(x, y, z), up = p.sub(n.mul(0.09));
    cyl(tag + '.shell', 0.30, up, p, white, { r2: 0.33, verts: 72, bevel: 0.02 });
    cyl(tag + '.rim', 0.335, p.sub(n.mul(0.004)), p.add(n.mul(0.022)), steel, { verts: 72 });
    cyl(tag + '.dome', 0.12, up.sub(n.mul(0.06)), up, grey, { r2: 0.20, verts: 48, bevel: 0.01 });
    const q = n.to_track_quat('Z', 'Y');
    for (let i = 0; i < 19; i++) { const r = i === 0 ? 0 : i < 7 ? 0.12 : 0.235, t = i < 7 ? i * 1.0472 : (i - 7) * 0.5236; const c = p.add(q.matmul(V(r * Math.cos(t), r * Math.sin(t), 0))); cyl(tag + '.led', 0.036, c.add(n.mul(0.020)), c.add(n.mul(0.027)), led, { verts: 20 }); }
    cyl(tag + '.handle', 0.016, p, p.add(n.mul(0.13)), white);
    const j = up.sub(n.mul(0.10)); wire(tag + '.yoke', [up, j, V(j[0], j[1], j[2] + 0.12)], 0.02, white);
    cyl(tag + '.arm1', 0.028, [j[0], j[1], j[2] + 0.10], [hub[0], hub[1], hub[2]], white); cyl(tag + '.joint', 0.045, [hub[0], hub[1], hub[2] - 0.06], [hub[0], hub[1], hub[2] + 0.08], grey);
    area(tag + '.light', p.add(n.mul(0.03)), aimAt, 0.5, 6.5, [1, 0.94, 0.85], 0.9);
  };
  lamp('LampA', -0.95, -0.50, 2.25, [-0.20, 0.25, 1.0], [-1.55, -1.25, 2.55]);
  lamp('LampB', 0.92, -0.25, 2.30, [-0.05, 0.30, 1.0], [1.6, -1.15, 2.60]);

  // Patient monitor.
  const cart = V(-1.42, 1.02, 0), M = D.objects.new('Monitor', null); C.scene.collection.objects.link(M);
  M.location = [cart[0], cart[1], 1.32]; M.rotation_euler = [-0.95, 0, 0.0]; M.rotation_euler = [0.62, 0, 0.62 + Math.PI * 0.5 - 1.2];
  box('Mon.case', [0.56, 0.40, 0.055], [0, 0, -0.03], white, { parent: M, bevel: 0.016 }); box('Mon.bezel', [0.52, 0.36, 0.01], [0, 0, 0], black, { parent: M, bevel: 0.004 });
  const scr = mat('Screen', [0.002, 0.004, 0.006], { Roughness: 0.12, 'Emission Color': [0.0, 0.02, 0.03, 1], 'Emission Strength': 1 });
  box('Mon.screen', [0.49, 0.33, 0.002], [0, 0, 0.006], scr, { parent: M, bevel: 0 });
  const G = glow('Trace.ecg', [0.05, 1, 0.25], 7), B = glow('Trace.spo2', [0.05, 0.7, 1], 6), R = glow('Trace.art', [1, 0.04, 0.05], 8);
  const beat = (t) => { const p = t % 1, g = (c, w, h) => h * Math.exp(-(((p - c) / w) ** 2)); return g(0.18, 0.03, 0.12) - g(0.30, 0.012, 0.15) + g(0.335, 0.014, 1) - g(0.37, 0.014, 0.28) + g(0.60, 0.05, 0.22); };
  const pulse = (t) => { const p = t % 1; return 0.9 * Math.exp(-(((p - 0.45) / 0.12) ** 2)) + 0.35 * Math.exp(-(((p - 0.72) / 0.10) ** 2)); };
  const tr = (n, f, y, h, m) => { const o = wire(n, Array.from({ length: 420 }, (_, i) => [-0.235 + (i / 419) * 0.335, y + h * f((i / 419) * 4), 0.009]), 0.0011, m, { parent: M, type: 'POLY' }); o.data.use_fill_caps = false; return o; };
  tr('Trace.1', beat, 0.075, 0.062, G); tr('Trace.2', pulse, -0.035, 0.05, R); tr('Trace.3', pulse, -0.135, 0.045, B);
  for (const [t, s, y, m] of [['100', 0.072, 0.075, G], ['120/80', 0.034, -0.02, R], ['98', 0.060, -0.135, B]]) text('Mon.' + t, t, s, [0.118, y, 0.009], m, { parent: M });
  for (const [t, y, m] of [['HR', 0.135, G], ['ART', 0.018, R], ['SpO2', -0.082, B]]) text('Mon.' + t, t, 0.016, [0.118, y, 0.009], m, { parent: M });
  cyl('Mon.pole', 0.022, [cart[0], cart[1], 0.1], [cart[0], cart[1], 1.28], steel);
  for (let i = 0; i < 5; i++) { const t = i * 1.2566, e = [cart[0] + 0.27 * Math.cos(t), cart[1] + 0.27 * Math.sin(t)]; cyl('Mon.leg', 0.018, [cart[0], cart[1], 0.10], [...e, 0.08], steel); cyl('Mon.castor', 0.035, [e[0] - 0.012, e[1], 0.035], [e[0] + 0.012, e[1], 0.035], black); }
  box('Mon.basket', [0.30, 0.20, 0.10], [cart[0], cart[1], 0.86], white, { bevel: 0.01 });

  // IV stand with a blood bag and a saline bag.
  const iv = V(-0.98, -0.78, 0);
  cyl('IV.pole', 0.011, [iv[0], iv[1], 0.08], [iv[0], iv[1], 1.98], steel);
  for (let i = 0; i < 5; i++) { const t = i * 1.2566 + 0.3, e = [iv[0] + 0.26 * Math.cos(t), iv[1] + 0.26 * Math.sin(t)]; cyl('IV.leg', 0.012, [iv[0], iv[1], 0.09], [...e, 0.07], steel); cyl('IV.castor', 0.028, [e[0] - 0.01, e[1], 0.028], [e[0] + 0.01, e[1], 0.028], black); }
  wire('IV.hook', [[-0.15, 0, -0.03], [-0.15, 0, 0.03], [0, 0, 0], [0.15, 0, 0.03], [0.15, 0, -0.03]].map((p) => [iv[0] + p[0], iv[1] + p[1], 1.98 + p[2]]), 0.006, steel);
  const bag = (n, x, m) => { const o = box(n, [0.125, 0.045, 0.20], [iv[0] + x, iv[1], 1.80], m, { bevel: 0.02 }); box(n + '.label', [0.075, 0.002, 0.075], [iv[0] + x, iv[1] - 0.0235, 1.81], white, { bevel: 0 }); box(n + '.labelb', [0.075, 0.002, 0.075], [iv[0] + x, iv[1] + 0.0235, 1.81], white, { bevel: 0 }); cyl(n + '.port', 0.007, [iv[0] + x, iv[1], 1.70], [iv[0] + x, iv[1], 1.66], white); cyl(n + '.drip', 0.012, [iv[0] + x, iv[1], 1.66], [iv[0] + x, iv[1], 1.58], glass); return o; };
  bag('IV.blood', -0.15, blood); bag('IV.saline', 0.15, glass);
  const line = mat('Line', [0.42, 0.0, 0.008], { Roughness: 0.15 });
  const rh = V(D.objects.get('Patient').matrix_world.matmul(D.objects.get('Patient').pose.bones.get('hand_r').head));
  wire('IV.line', [[iv[0] - 0.15, iv[1], 1.58], [iv[0] - 0.15, iv[1], 1.15], [iv[0] + 0.05, iv[1] + 0.12, 0.72], [-0.55, -0.50, 0.70], [-0.35, -0.36, 0.93], [rh[0] - 0.16, rh[1] - 0.04, rh[2] + 0.05], [rh[0] - 0.02, rh[1], rh[2] + 0.034]], 0.0028, line);
  box('IV.pump', [0.11, 0.13, 0.20], [iv[0], iv[1] - 0.05, 1.22], white, { bevel: 0.014 }); box('IV.pumpscreen', [0.08, 0.002, 0.05], [iv[0], iv[1] - 0.116, 1.26], glow('Pump', [0.1, 0.8, 1], 2), { bevel: 0 });

  // Anaesthesia machine behind the patient's head.
  const am = V(-2.15, -0.45, 0);
  box('An.body', [0.52, 0.70, 0.80], [am[0], am[1], 0.52], white, { bevel: 0.02 }); box('An.top', [0.60, 0.80, 0.03], [am[0], am[1], 0.935], brushed);
  for (let i = 0; i < 3; i++) { box('An.drawer', [0.012, 0.62, 0.20], [am[0] + 0.262, am[1], 0.27 + i * 0.235], white, { bevel: 0.006 }); box('An.pull', [0.018, 0.22, 0.014], [am[0] + 0.275, am[1], 0.32 + i * 0.235], steel); }
  box('An.back', [0.12, 0.72, 0.62], [am[0] - 0.20, am[1], 1.26], white, { bevel: 0.02 });
  box('An.screen', [0.02, 0.36, 0.24], [am[0] - 0.12, am[1] + 0.14, 1.40], black, { bevel: 0.006 }); box('An.ui', [0.004, 0.33, 0.21], [am[0] - 0.108, am[1] + 0.14, 1.40], glow('AnUI', [0.02, 0.25, 0.4], 1.5), { bevel: 0 });
  cyl('An.bellows', 0.075, [am[0] + 0.05, am[1] - 0.24, 0.95], [am[0] + 0.05, am[1] - 0.24, 1.22], glass);
  for (let i = 0; i < 9; i++) cyl('An.ring', 0.062, [am[0] + 0.05, am[1] - 0.24, 0.97 + i * 0.022], [am[0] + 0.05, am[1] - 0.24, 0.984 + i * 0.022], black);
  for (const [i, m] of [[0, red], [1, amber], [2, drape]]) { cyl('An.vapor', 0.045, [am[0] - 0.08, am[1] - 0.29 + i * 0.12, 1.12], [am[0] - 0.08, am[1] - 0.29 + i * 0.12, 1.28], m); cyl('An.gauge', 0.032, [am[0] - 0.135, am[1] - 0.30 + i * 0.09, 1.47], [am[0] - 0.12, am[1] - 0.30 + i * 0.09, 1.47], white); }
  for (const s of [0, 1]) wire('An.hose' + s, [[am[0] + 0.1, am[1] + 0.1 + s * 0.05, 0.97], [am[0] + 0.35, am[1] + 0.15 + s * 0.05, 1.15], [-1.45, -0.32 + s * 0.05, 0.85], [-1.15, -0.27 + s * 0.04, 0.80], [-1.0, -0.25 + s * 0.03, 0.915], [-0.86, -0.225, 0.925]], 0.013, s ? mat('HoseB', [0.05, 0.3, 0.5]) : mat('HoseW', [0.6, 0.65, 0.66]));
  cyl('An.mask', 0.045, [-0.86, -0.225, 0.915], [-0.84, -0.225, 0.965], mat('MaskG', [0.10, 0.5, 0.42], { Alpha: 0.6, Roughness: 0.1 }), { r2: 0.018 });
  for (const [y, c] of [[-0.95, [0.02, 0.22, 0.10]], [-1.13, [0.06, 0.10, 0.35]]]) { const m = mat('Cyl' + y, c, { Roughness: 0.3 }); cyl('Gas', 0.075, [-2.2, y, 0.04], [-2.2, y, 0.95], m, { bevel: 0.05 }); cyl('Gas.valve', 0.02, [-2.2, y, 0.95], [-2.2, y, 1.05], steel); }

  // Mayo stand with instruments, at the clinician's left hand.
  const T = V(0.88, 0.80, 0.985);
  box('Mayo.tray', [0.52, 0.36, 0.008], [...T], steel, { bevel: 0.003 }); for (const s of [-1, 1]) { box('Mayo.lipx', [0.52, 0.008, 0.02], [T[0], T[1] + s * 0.18, T[2] + 0.008], steel); box('Mayo.lipy', [0.008, 0.36, 0.02], [T[0] + s * 0.26, T[1], T[2] + 0.008], steel); }
  box('Mayo.drape', [0.49, 0.33, 0.004], [T[0], T[1], T[2] + 0.006], drape); cyl('Mayo.pole', 0.014, [T[0] + 0.2, T[1] + 0.1, 0.06], [T[0] + 0.2, T[1] + 0.1, T[2]], steel); box('Mayo.foot', [0.5, 0.04, 0.03], [T[0], T[1] + 0.1, 0.04], steel); box('Mayo.foot2', [0.04, 0.40, 0.03], [T[0] + 0.2, T[1], 0.04], steel);
  const z = T[2] + 0.013;
  for (let i = 0; i < 4; i++) { // scissors and clamps
    const x = T[0] - 0.20 + i * 0.045, y = T[1] - 0.02;
    for (const s of [-1, 1]) { wire('Clamp.blade', [[x - s * 0.002, y + 0.10, z], [x, y + 0.045, z], [x + s * 0.010, y - 0.03, z], [x + s * 0.011, y - 0.055, z]], 0.0024, steel, { type: 'POLY' }); wire('Clamp.ring', Array.from({ length: 10 }, (_, k) => [x + s * 0.012 + 0.0095 * Math.cos(k * 0.628), y - 0.066 + 0.012 * Math.sin(k * 0.628), z]), 0.0022, steel, { cyclic: true, type: 'POLY' }); }
    cyl('Clamp.pin', 0.004, [x, y + 0.045, z - 0.003], [x, y + 0.045, z + 0.004], steel);
  }
  for (let i = 0; i < 2; i++) { const x = T[0] + 0.0 + i * 0.035; box('Scalpel.handle', [0.009, 0.115, 0.004], [x, T[1] - 0.04, z], steel, { bevel: 0.0015 }); box('Scalpel.blade', [0.007, 0.04, 0.0012], [x + 0.001, T[1] + 0.036, z], steel, { bevel: 0.0004, rot: [0, 0, -0.08] }); }
  for (const [i, m] of [[0, amber], [1, glass], [2, red]]) { const x = T[0] + 0.10 + i * 0.045, y = T[1] + 0.11; cyl('Vial', 0.014, [x, y, z - 0.002], [x, y, z + 0.036], m); cyl('Vial.neck', 0.008, [x, y, z + 0.036], [x, y, z + 0.044], m); cyl('Vial.cap', 0.0105, [x, y, z + 0.043], [x, y, z + 0.052], steel); }
  { const c = [T[0] + 0.15, T[1] - 0.05]; cyl('Bowl', 0.038, [...c, z], [...c, z + 0.035], steel, { r2: 0.060, verts: 56 }); cyl('Bowl.fill', 0.052, [...c, z + 0.0353], [...c, z + 0.0356], blood); for (let i = 0; i < 4; i++) box('Gauze', [0.055, 0.055, 0.004], [T[0] + 0.075, T[1] + 0.02 + i * 0.002, z + i * 0.004], sheet, { bevel: 0.0015, rot: [0, 0, i * 0.13] }); }

  // Red crash cart, supply table, cabinets, door.
  const cc = V(2.05, 2.25, 0); box('Crash.body', [0.70, 0.50, 0.80], [cc[0], cc[1], 0.55], red, { bevel: 0.02 }); box('Crash.top', [0.74, 0.54, 0.03], [cc[0], cc[1], 0.965], white, { bevel: 0.01 });
  for (let i = 0; i < 4; i++) { box('Crash.drawer', [0.64, 0.012, 0.165], [cc[0], cc[1] - 0.252, 0.25 + i * 0.185], red, { bevel: 0.006 }); box('Crash.pull', [0.24, 0.02, 0.014], [cc[0], cc[1] - 0.262, 0.29 + i * 0.185], steel); }
  box('Defib', [0.32, 0.28, 0.20], [cc[0] - 0.12, cc[1], 1.08], grey, { bevel: 0.02 }); box('Defib.ui', [0.18, 0.12, 0.004], [cc[0] - 0.14, cc[1] - 0.02, 1.182], glow('DefibUI', [0.05, 0.9, 0.3], 1.6), { bevel: 0 }); for (const s of [0, 1]) box('Paddle', [0.10, 0.075, 0.05], [cc[0] + 0.20, cc[1] - 0.09 + s * 0.17, 1.005], black, { bevel: 0.012 });
  box('Back.table', [1.5, 0.62, 0.03], [1.55, -2.35, 0.92], steel); box('Back.drape', [1.52, 0.64, 0.30], [1.55, -2.35, 0.79], drape, { bevel: 0.015 }); for (const x of [0.88, 2.22]) for (const y of [-2.6, -2.1]) cyl('Back.leg', 0.016, [x, y, 0], [x, y, 0.9], steel);
  for (let i = 0; i < 5; i++) { cyl('Bottle', 0.035, [1.0 + i * 0.10, -2.45, 0.94], [1.0 + i * 0.10, -2.45, 1.08], [amber, glass, white, amber, red][i]); cyl('Bottle.cap', 0.018, [1.0 + i * 0.10, -2.45, 1.08], [1.0 + i * 0.10, -2.45, 1.11], white); }
  for (let i = 0; i < 3; i++) box('Tray', [0.30, 0.22, 0.03], [1.65, -2.28, 0.955 + i * 0.032], i % 2 ? steel : drape, { bevel: 0.006, rot: [0, 0, i * 0.05] }); cyl('Basin', 0.10, [2.05, -2.32, 0.94], [2.05, -2.32, 1.02], steel, { r2: 0.15, verts: 56 });
  for (let i = 0; i < 4; i++) { const x = -2.6 + i * 0.82; box('Cab', [0.80, 0.45, 0.90], [x, -2.90, 0.45], white, { bevel: 0.01 }); box('Cab.top', [0.82, 0.48, 0.03], [x, -2.89, 0.915], brushed); box('Cab.up', [0.80, 0.32, 0.75], [x, -2.98, 1.95], white, { bevel: 0.01 }); box('Cab.glass', [0.66, 0.006, 0.60], [x, -2.815, 1.95], glass, { bevel: 0 }); for (let k = 0; k < 5; k++) box('Cab.item', [0.09, 0.10, 0.10 + 0.05 * ((k * 7 + i) % 3)], [x - 0.28 + k * 0.14, -2.86, 0.98 + 0.025 * ((k * 7 + i) % 3)], [red, white, drape, amber, sheet][(k + i) % 5], { bevel: 0.006 }); }
  for (const s of [-1, 1]) { box('Door', [0.78, 0.05, 2.15], [-0.6 + s * 0.40, 3.13, 1.08], white, { bevel: 0.008 }); cyl('Door.window', 0.17, [-0.6 + s * 0.40, 3.10, 1.62], [-0.6 + s * 0.40, 3.09, 1.62], glow('DoorGlow', [0.55, 0.85, 1], 1.4)); box('Door.kick', [0.70, 0.01, 0.30], [-0.6 + s * 0.40, 3.10, 0.22], steel); }
  cyl('Stool.seat', 0.17, [0.95, 1.62, 0.52], [0.95, 1.62, 0.59], black, { bevel: 0.02 }); cyl('Stool.pole', 0.025, [0.95, 1.62, 0.08], [0.95, 1.62, 0.52], steel); for (let i = 0; i < 5; i++) { const t = i * 1.2566; cyl('Stool.leg', 0.014, [0.95, 1.62, 0.10], [0.95 + 0.23 * Math.cos(t), 1.62 + 0.23 * Math.sin(t), 0.05], steel); }
  for (const [x, y, m] of [[1.35, -1.05, red], [1.72, -1.0, drape]]) { cyl('Bin', 0.15, [x, y, 0.02], [x, y, 0.46], m, { r2: 0.18, verts: 56 }); cyl('Bin.rim', 0.188, [x, y, 0.455], [x, y, 0.475], steel, { verts: 56 }); cyl('Bin.bag', 0.165, [x, y, 0.470], [x, y, 0.477], black, { verts: 56 }); }
  // Leads: chest electrodes to the monitor, mains cables on the floor.
  const gown = D.objects.get('Patient.gown'), g = gown.matrix_world, gi = g.inverted();
  // Read every electrode position before adding objects: that invalidates the evaluated mesh.
  const chest = [[-0.46, -0.09], [-0.46, 0.08], [-0.30, 0.05]].map(([x, y]) => {
    const [ok, loc] = gown.evaluated_get(C.evaluated_depsgraph_get()).ray_cast(gi.matmul(V(x, y, 2)), gi.to_3x3().matmul(V(0, 0, -1)));
    return ok ? [...g.matmul(loc)] : [x, y, 1.12];
  });
  [red, mat('Yel', [0.8, 0.5, 0.01]), mat('Grn', [0.02, 0.4, 0.1])].forEach((m, i) => { const p = V(chest[i]); cyl('Lead.pad', 0.019, p, p.add(V(0, 0, 0.005)), sheet); cyl('Lead.snap', 0.008, p, p.add(V(0, 0, 0.012)), m); wire('Lead', [p.add(V(0, 0, 0.010)), p.add(V(-0.06, 0.03, 0.03)), [-0.60, 0.16 + i * 0.012, 1.02], [-0.70, 0.36, 0.86 + i * 0.01], [-0.95, 0.62, 0.62], [-1.25, 0.86, 0.9], [-1.38, 0.99, 1.24]], 0.0022, m); });
  wire('Cable1', [[-1.42, 1.02, 0.1], [-1.5, 1.3, 0.01], [-1.9, 1.5, 0.008], [-2.3, 2.3, 0.008], [-2.6, 3.1, 0.008]], 0.007, black); wire('Cable2', [[-2.15, -0.1, 0.05], [-2.4, 0.4, 0.008], [-2.9, 0.5, 0.008], [-3.6, 0.9, 0.008]], 0.009, black); wire('Cable3', [[0.3, -0.2, 0.05], [0.5, -0.7, 0.008], [0.1, -1.3, 0.008], [0.6, -2.0, 0.008], [0.7, -3.1, 0.008]], 0.009, black);

  // Cool fill from the room, image reflections from a real theatre.
  const w = C.scene.world ?? D.worlds.new('World'); C.scene.world = w; const nt = w.node_tree, env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = D.images.load(PH + 'surgery_2k.hdr');
  nt.links.new(env.outputs.get('Color'), nt.nodes.get('Background').inputs.get('Color')); nt.nodes.get('Background').inputs.get('Strength').default_value = 0.13;
  area('Fill.cool', [0.5, 2.6, 3.2], [0, 0, 0.8], 2.5, 24, [0.45, 0.75, 1]); area('Fill.red', [-3.0, -1.6, 2.4], [-1, 0, 0.8], 1.2, 16, [1, 0.10, 0.08]);
}
