# Scroll Site. Makes a heavy model light enough for a website. Never changes the original.
# blender -b -P shrink.py -- big.glb small.glb 250000 1024      (triangles, picture size)
# Animated model? Add the frame you want as a fifth value: that pose is frozen.
import bpy, sys, os
src, out, tris, px, frame = (sys.argv[sys.argv.index("--") + 1:] + ["0"])[:5]
tris, px = int(tris), int(px)
assert os.path.abspath(src) != os.path.abspath(out), "give the small file another name"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(src))
bpy.context.scene.frame_set(int(frame))
dg, meshes = bpy.context.evaluated_depsgraph_get(), []
for o in [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.hide_render]:  # freeze rigs and animation
    e = o.evaluated_get(dg); m = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
    m.transform(e.matrix_world)
    if e.matrix_world.determinant() < 0: m.flip_normals()
    n = bpy.data.objects.new(o.name + ".", m); meshes.append((n, o.name))
for o in list(bpy.data.objects):
    if o not in [n for n, _ in meshes]: bpy.data.objects.remove(o)
for n, name in meshes: bpy.context.scene.collection.objects.link(n); n.name = name
meshes = [n for n, _ in meshes]
count = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
total = sum(map(count, meshes))
for o in meshes:
    if total > tris and count(o) > 300:
        m = o.modifiers.new("thin", "DECIMATE"); m.ratio = max(.02, tris / total)
for i in bpy.data.images:
    if i.size[0] and max(i.size) > px:
        k = px / max(i.size); i.scale(max(1, int(i.size[0] * k)), max(1, int(i.size[1] * k)))
bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format="GLB", export_apply=True, export_animations=False, export_image_format="WEBP")
print("before", total, "triangles, after about", min(total, tris), "|", round(os.path.getsize(out) / 1e6, 1), "MB")
