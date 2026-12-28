// Shot 4: the patient as an X-ray. The dose runs from the needle through the whole arterial tree. Opens ward_final.blend.
import bpy from 'bpy';
import { D, C, V, mat } from './kit.js';
import { basis } from './pose.js';
const s = C.scene, END = 150, P_ = JSON.parse(s['site']); s.frame_set(252);
const rnd = ((a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(3);
const rig = D.objects.get('Patient'), src = D.objects.get('Patient.body'), mw = src.matrix_world.copy();
const bone = (b, t = 'head') => [...rig.matrix_world.matmul(rig.pose.bones.get(b)[t])];
// Skeleton of the tree, read from the posed rig before the scene is cleared.
const H = V(bone('spine_03')).add(V(-0.04, 0.03, 0.03)), J = {}; for (const b of rig.pose.bones) J[b.name] = bone(b.name);
const tips = {}; for (const b of rig.pose.bones) tips[b.name] = bone(b.name, 'tail');
const body = D.meshes.new_from_object(src.evaluated_get(C.evaluated_depsgraph_get())); body.name = 'Ghost'; body.transform(mw);
const vs = [...body.vertices].map((v) => ({ p: [...v.co], n: [...v.normal] }));
const frames = { skin: P_.skin };
for (const o of [...D.objects]) D.objects.remove(o);
const nodes = []; const node = (p, up) => nodes.push({ p, up, kids: 0, w: 0 }) - 1; const root = node([...H], -1);
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
// A vessel leaves its parent along the flow and bends toward its target.
const run = (from, to, wob = 0.004, bow = 0) => {
  const a = nodes[from].p, D0 = Math.sqrt(d2(a, to)), n = Math.max(2, Math.round(D0 / 0.009)), u = nodes[from].up, ph = rnd() * 6; let last = from;
  const b = u >= 0 ? nodes[u].p : a, bl = Math.sqrt(d2(a, b)) || 1, c = [0, 1, 2].map((k) => a[k] + (to[k] - a[k]) * 0.35 + (a[k] - b[k]) / bl * D0 * bow);
  for (let i = 1; i <= n; i++) { const t = i / n, w = wob * Math.sin(t * Math.PI); last = node([0, 1, 2].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * (bow ? c[k] : (a[k] + to[k]) / 2) + t * t * to[k] + w * Math.sin(ph + t * 5 + k * 2)), last); }
  return last;
};
const neck = run(root, J.neck_01), pel = run(run(root, J.spine_02), J.pelvis);
for (const c of 'lr') {
  let a = run(run(run(root, J['clavicle_' + c]), J['upperarm_' + c]), J['lowerarm_' + c]); a = run(a, J['hand_' + c]);
  for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) run(run(run(a, J[`${f}_01_${c}`], 0.002), J[`${f}_02_${c}`], 0.001), tips[`${f}_03_${c}`], 0.001);
  let l = run(run(run(pel, J['thigh_' + c]), J['calf_' + c]), J['foot_' + c]); run(l, tips['ball_' + c]);
  const nk = run(neck, [0, 1, 2].map((k) => J.head[k] + (k === 1 ? (c === 'l' ? 0.03 : -0.03) : 0))); run(nk, [J.head[0] - 0.13, J.head[1] + (c === 'l' ? 0.05 : -0.05), J.head[2] + 0.02]);
}
// Grow branches toward points under the skin, always from the nearest existing vessel.
const grid = new Map(), G = 0.05, gk = (p) => p.map((x) => Math.floor(x / G)).join(); let seen = 0; const index = () => { for (; seen < nodes.length; seen++) { const k = gk(nodes[seen].p); (grid.get(k) ?? grid.set(k, []).get(k)).push(seen); } };
const near = (p, R) => { let b = -1, bd = R * R; const c = p.map((x) => Math.floor(x / G)), r = Math.ceil(R / G); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) for (const i of grid.get([c[0] + x, c[1] + y, c[2] + z].join()) ?? []) { const d = d2(nodes[i].p, p); if (d < bd) { bd = d; b = i; } } return [b, Math.sqrt(bd)]; };
index(); const targets = []; for (let i = 0; i < 7000; i++) { const v = vs[Math.floor(rnd() * vs.length)], dep = 0.006 + 0.03 * rnd() * rnd(); targets.push([0, 1, 2].map((k) => v.p[k] - v.n[k] * dep)); }
for (const R of [0.06, 0.09, 0.13, 0.17]) for (const t of targets) { if (t.done) continue; const [i, d] = near(t, R); if (i < 0) continue; t.done = true; if (d < 0.012) continue; run(i, t, 0.003, 0.55); index(); }
// Murray's law radii and the distance from the injection along the vessels.
const kids = nodes.map(() => []); nodes.forEach((n, i) => { if (n.up >= 0) kids[n.up].push(i); }); for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; if (!kids[i].length) n.w = 1; if (n.up >= 0) nodes[n.up].w += n.w; }
const rad = (n) => Math.min(0.0085, 0.00062 * Math.cbrt(n.w)); let st = 0; nodes.forEach((n, i) => { if (d2(n.p, frames.skin) < d2(nodes[st].p, frames.skin)) st = i; });
const dist = nodes.map(() => Infinity), q = [st]; dist[st] = 0; for (let h = 0; h < q.length; h++) { const i = q[h], n = nodes[i]; for (const j of [...kids[i], ...(n.up >= 0 ? [n.up] : [])]) { const d = dist[i] + Math.sqrt(d2(n.p, nodes[j].p)); if (d < dist[j]) { dist[j] = d; q.push(j); } } }
const far = Math.max(...dist), BINS = 44, bin = (i) => Math.min(BINS - 1, Math.floor(dist[i] / far * BINS));
const beat = (f) => { const p = ((f / 30) % 0.6 + 0.6) % 0.6; return Math.exp(-p * 6); };
const curve = D.curves.new('Tree', 'CURVE'); curve.dimensions = '3D'; curve.bevel_depth = 1; curve.bevel_resolution = 2; const tree = D.objects.new('Tree', curve); s.collection.objects.link(tree);
for (let b = 0; b < BINS; b++) { const m = mat('Vessel' + b, [0.35, 0.0, 0.006], { Roughness: 0.3 }), i = m.node_tree.nodes.get('Principled BSDF').inputs, col = i.get('Emission Color'), pow = i.get('Emission Strength'); curve.materials.append(m); const hit = 14 + 88 * (b / BINS) ** 0.85;
  for (let f = 1; f <= END; f += 2) { const t = f - hit, front = Math.exp(-((t / 5) ** 2)), after = 1 / (1 + Math.exp(-t / 2.5)), k = Math.min(1, front * 1.4); col.default_value = [1 - 0.85 * k, 0.03 + 0.92 * k, 0.03 + 0.85 * k, 1]; pow.default_value = 0.16 + 9 * front + after * (1.5 + 2.4 * beat(f - b * 0.22)); col.keyframe_insert('default_value', { frame: f }); pow.keyframe_insert('default_value', { frame: f }); } }
let splines = 0; const strand = (from, first) => { let a = from, b = first; for (;;) { const pts = [a, b], bn = bin(b); while (kids[b].length && pts.length < 40) { const nx = kids[b].reduce((m, j) => nodes[j].w > nodes[m].w ? j : m, kids[b][0]); for (const j of kids[b]) if (j !== nx) queue.push([b, j]); pts.push(nx); b = nx; if (bin(nx) !== bn) break; }
    const sp = curve.splines.new('POLY'); sp.points.add(pts.length - 1); pts.forEach((i, k) => { sp.points[k].co = [...nodes[i].p, 1]; sp.points[k].radius = k === 0 ? Math.min(rad(nodes[i]), rad(nodes[pts[1]]) * 1.3) : rad(nodes[i]); }); sp.material_index = bn; splines++; if (!kids[b].length) break; const nx = kids[b].reduce((m, j) => nodes[j].w > nodes[m].w ? j : m, kids[b][0]); if (pts.length >= 2 && bin(b) !== bn) { for (const j of kids[b]) if (j !== nx) queue.push([b, j]); a = b; b = nx; } else { a = b; b = nx; } } };
const queue = kids[root].map((j) => [root, j]); while (queue.length) { const [a, b] = queue.pop(); strand(a, b); }
// The body: a cold rim of light, nothing else.
const gm = D.materials.new('Ghost'), t = gm.node_tree; for (const n of [...t.nodes]) if (n.bl_idname !== 'ShaderNodeOutputMaterial') t.nodes.remove(n); const out = [...t.nodes][0], lw = t.nodes.new('ShaderNodeLayerWeight'), pw = t.nodes.new('ShaderNodeMath'), em = t.nodes.new('ShaderNodeEmission'), tr = t.nodes.new('ShaderNodeBsdfTransparent'), ad = t.nodes.new('ShaderNodeAddShader');
lw.inputs.get('Blend').default_value = 0.30; pw.operation = 'POWER'; pw.inputs[1].default_value = 2.2; em.inputs.get('Color').default_value = [0.10, 0.62, 0.78, 1]; t.links.new(lw.outputs.get('Facing'), pw.inputs[0]); t.links.new(pw.outputs[0], em.inputs.get('Strength')); t.links.new(em.outputs[0], ad.inputs[0]); t.links.new(tr.outputs[0], ad.inputs[1]); t.links.new(ad.outputs[0], out.inputs.get('Surface'));
body.materials.clear(); body.materials.append(gm); for (const p of body.polygons) p.material_index = 0; body.shade_smooth(); const go = D.objects.new('Ghost', body); s.collection.objects.link(go);
// Camera: out from the needle site to the whole body.
const cam = D.objects.new('Cam', D.cameras.new('Cam')); s.collection.objects.link(cam); s.camera = cam; cam.rotation_mode = 'QUATERNION'; cam.data.lens = 40; cam.data.clip_start = 0.005; const S = V(P_.skin);
for (let f = 1; f <= END; f++) { const k = Math.min(1, (f - 1) / 118), e = 1 - (1 - k) ** 3.2, h = 0.16 + (2.15 - 0.16) * e + 0.10 * (f / END), T = S.lerp(V(0.02, 0.08, 0.98), e), roll = (76 + 14 * e) * Math.PI / 180, p = T.add(V(-0.10 * (1 - e), -0.22 * (1 - e) - 0.10, h)), z = p.sub(T).normalized(), u = V(Math.cos(roll), Math.sin(roll), 0), y = u.sub(z.mul(u.dot(z))).normalized(); cam.location = p; cam.rotation_quaternion = basis(y.cross(z), y, z).to_quaternion(); cam.keyframe_insert('location', { frame: f }); cam.keyframe_insert('rotation_quaternion', { frame: f }); }
const nt = s.world.node_tree, bg = nt.nodes.get('Background'); for (const l of [...nt.links]) if (l.to_node.name === 'Background') nt.links.remove(l); bg.inputs.get('Color').default_value = [0.003, 0.0015, 0.003, 1]; bg.inputs.get('Strength').default_value = 1;
s.frame_start = 1; s.frame_end = END; s.cycles.samples = 16; s.cycles.max_bounces = 2; s.cycles.transparent_max_bounces = 12; s.view_settings.exposure = 0; s.frame_set(1);
bpy.ops.wm.save_as_mainfile({ filepath: '/projects/artery/scratch/mh/xray.blend', compress: true });
return { nodes: nodes.length, splines, far, start: nodes[st].p };
