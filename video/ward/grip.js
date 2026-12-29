// Where the clinician stands and how both gloved hands hold. The clinician stands at the patient's hand and faces up the
// arm, so the needle points forward: each palm faces what it holds and each wrist stays almost straight.
import { Matrix } from 'mathutils';
import { D, C, V } from './kit.js';
import { doctor, empty, ik, handMatrix, curl } from './pose.js';
export const YAW = -0.80, FACE = [Math.sin(YAW), -Math.cos(YAW)], RIGHT = [-Math.cos(YAW), -Math.sin(YAW)];
/** A point `fwd` ahead of and `right` beside the clinician's feet, at height z. */
export const spot = (o, fwd, right, z) => V(o[0] + FACE[0] * fwd + RIGHT[0] * right, o[1] + FACE[1] * fwd + RIGHT[1] * right, z);
export const stand = (skin) => [skin[0] - FACE[0] * 0.60 - RIGHT[0] * 0.10, skin[1] - FACE[1] * 0.60 - RIGHT[1] * 0.10];
export function grip(skin, distal) {
  const [x, y] = stand(skin), o = [x, y], rig = doctor(1, x, y);
  rig.matrix_world = Matrix.Translation(V(x, y, 0)).matmul(Matrix.Rotation(YAW, 4, 'Z')); C.view_layer.update();
  const S = D.objects.get('Syringe'), P = D.objects.get('Plunger');
  // Syringe frame: -Z is the needle, +X the clinician's left, +Y down.
  const f = V(0.50, 0.10, -0.86).normalized(), k = V(-0.034, -0.026, 0.126);
  const HR = empty('Hand.R', handMatrix(rig, 'r', f, V(0.62, 0.75, 0.40), [...k.sub(f.mul(0.119))]), S);
  ik(rig, 'r', HR, empty('Elbow.R', Matrix.Translation(spot(o, -0.10, 0.55, 0.95))), 0);
  curl(rig, 'r', 'index', [0.55, 0.65, 0.35]); curl(rig, 'r', 'middle', [0.60, 0.70, 0.40]); curl(rig, 'r', 'ring', [0.80, 0.85, 0.5]); curl(rig, 'r', 'pinky', [0.9, 0.9, 0.5]);
  const T = empty('Thumb', Matrix.Translation(V(-0.004, 0, 0.187)), P), th = rig.pose.bones.get('thumb_03_r');
  for (const c of [...th.constraints]) th.constraints.remove(c);
  const tk = th.constraints.new('IK'); tk.target = T; tk.chain_count = 3;
  const hold = V(skin).add(V(distal).mul(0.215)), lf = V(-0.80, -0.58, -0.10).normalized();
  const HL = empty('Hand.L', handMatrix(rig, 'l', lf, V(0.05, -0.12, -1), [...hold.sub(lf.mul(0.105)).add(V(0, 0, 0.040))]));
  ik(rig, 'l', HL, empty('Elbow.L', Matrix.Translation(spot(o, -0.05, -0.60, 0.95))), 0);
  for (const [n, a] of [['index', 0.25], ['middle', 0.3], ['ring', 0.35], ['pinky', 0.4]]) curl(rig, 'l', n, [a, a * 1.3, a]);
  C.view_layer.update();
  return { x, y };
}
