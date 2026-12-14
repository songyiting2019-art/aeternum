"""Build the octagonal copper lantern. Run with Blender --background --factory-startup.
    --python tools/build_aeternum_crown.py
"""
import json
import math
from pathlib import Path
import traceback
import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/crown.js'
LOG = ROOT / 'output/crown.log'
# height, radius, material on the span below. Dimensions in town units.
PROFILE = [(0,4.31,0),(.21,4.36,2),(.35,4.22,1),(.41,4.18,2),(.62,3.63,0),
           (1.05,3.02,0),(1.68,2.42,0),(2.40,2.11,0),(3.2,1.94,0),
           (3.31,2.01,2),(3.63,1.79,1),(3.81,1.97,2),
           (4.08,1.85,1),(4.18,1.67,2),(4.36,1.60,0),(6.23,1.60,3),
           (6.33,1.76,2),(6.55,1.79,1),(6.63,2.06,2),(6.84,2.0,0),
           (7.29,1.28,0),(7.83,1.10,0),(8.04,1.24,2),(8.55,1.54,0),
           (9.19,1.64,0),(9.73,1.49,0),(10.42,1.05,0),(11.0,.55,0),
           (11.64,.30,0),(11.74,.44,2),(11.96,.34,2),(12.06,.19,1),
           (12.7,.14,2),(12.85,.41,2),(13.1,.50,2),(13.38,.39,2),
           (13.55,.15,2),(15.2,.032,2)]
COLORS = [0x308281, 0x193f50, 0xfbc268, 0xffdb89]

def main():
    print('BLENDER', bpy.app.version)
    verts, faces, colors = [], [], []
    for i, (height, radius, material) in enumerate(PROFILE):
        for j in range(32):
            section, step = divmod(j, 4)
            angle = (section + [0,.04,.50,.96][step])*math.pi/4 - math.pi/8
            window = i in (14,15)
            r = radius * ([1,.951,.924,.951][step] if window else [1.025,.976,.938,.976][step])
            verts.append((r*math.cos(angle),r*math.sin(angle),height))
            if i:
                a = i*32+j
                b = i*32+(j+1)%32
                faces.append((a-32,b-32,b,a))
                colors.append(2 if step in (0,3) and material in (0,3) else material)
    n = len(verts)
    faces += [tuple(reversed(range(32))),tuple(range(n-32,n))]
    colors.extend((1,2))
    mesh=bpy.data.meshes.new('Copper lantern')
    mesh.from_pydata(verts, [], faces)
    assert not mesh.validate()
    obj=bpy.data.objects.new('Aeternum • Belfry crown',mesh)
    bpy.context.collection.objects.link(obj)
    for color in COLORS:
        mat=bpy.data.materials.new(f'Enamel {color:06x}')
        mat.diffuse_color=(*[((color>>shift & 255)/255)**2.2 for shift in (16,8,0)],1)
        mesh.materials.append(mat)
    for face,tint in zip(mesh.polygons,colors):
        face.material_index=tint
    mesh.update()
    bpy.context.view_layer.update()
    mesh.calc_loop_triangles()
    assert len(mesh.loop_triangles)<2500
    # Indexed triangles grouped by enamel. Browser uses the town's shared materials.
    tris=[[] for _ in COLORS]
    for tri in mesh.loop_triangles:
        tris[tri.material_index].extend(tri.vertices)
    pos=[round(v,4) for x,y,z in verts for v in (x,z,-y)]
    data=dict(vertices=pos,indices=tris,colors=COLORS)
    OUT.write_text('// Generated in Blender by tools/build_aeternum_crown.py\nexport default '+
                   json.dumps(data,separators=(',',':'))+';\n')
    result={'version':bpy.app.version_string, 'triangles':len(mesh.loop_triangles)}
    LOG.write_text(json.dumps(result))
    print('RESULT',json.dumps(result))

if __name__=='__main__':
    LOG.parent.mkdir(exist_ok=True,parents=True)
    try:
        main()
    except Exception:
        LOG.write_text(traceback.format_exc())
        raise
