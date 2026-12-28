// Keep the settled blanket as plain geometry and drop the colliders.
import bpy from 'bpy';
import { D, C, mat, fabric } from './kit.js';
const s = C.scene; s.frame_set(60);
const o = D.objects.get('Blanket'), dg = C.evaluated_depsgraph_get(), me = D.meshes.new_from_object(o.evaluated_get(dg));
o.modifiers.clear(); o.data = me; o.data.shade_smooth();
const so = o.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.006; so.offset = 1; const ss = o.modifiers.new('Smooth', 'SUBSURF'); ss.levels = 1; ss.render_levels = 1;
const m = mat('Blanket', [0.012, 0.17, 0.21]); fabric(m, 0, { crease: 0.25, scale: 14 }); o.data.materials.clear(); o.data.materials.append(m);
D.objects.remove(D.objects.get('Collider.table')); const b = D.objects.get('Patient.body'); b.modifiers.remove(b.modifiers.get('Collision'));
s.frame_set(1);
s.render.engine = 'CYCLES'; s.cycles.samples = 16; s.cycles.use_denoising = true;
const z = [...me.vertices].map((v) => v.co[2]);
bpy.ops.wm.save_as_mainfile({ filepath: '/projects/artery/scratch/mh/ward.blend', compress: true });
return { zmin: Math.min(...z), zmax: Math.max(...z) };
