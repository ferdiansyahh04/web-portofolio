"""Models the server-room kit in Blender and exports it for the site.

Run from the repository root (Python 3.13, `pip install bpy==5.3.1`):

    python blender/build.py blender
    npx @gltf-transform/cli meshopt blender/kit.glb src/assets/server-room.glb --level medium

The first command writes kit.glb and server-room-kit.blend. If you edit the
.blend by hand instead, export it to kit.glb with vertex colours and keep the
object names: src/scene/room.js looks the models up by name.

The front of every model faces -Y in Blender, which becomes +Z in three.js.
"""
import bpy, bmesh, math, random, sys, time
from mathutils import Vector, Matrix
OUT = sys.argv[-1]
random.seed(4)
def C(h): 
    f = lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in (1,3,5)) + (1,)
BLK, DRK, MID, LIT, PALE = C('#0b0d0a'), C('#1d211c'), C('#343a32'), C('#5c6457'), C('#e4ead6')
LIME, HOT, WOOD, STEEL = C('#c9f227'), C('#ff4318'), C('#f3f6ea'), C('#878f80')
U, W, CW, CD = .107, .98, 1.15, 1.15      # rack unit, unit width, cabinet width/depth

class Kit:
    def __init__(s, name): s.name, s.bm = name, bmesh.new(); s.col = s.bm.loops.layers.color.new('base'); s.leds = []
    def _merge(s, b, color, m):
        cl = b.loops.layers.color.new('base')
        for f in b.faces:
            f.smooth = True
            for l in f.loops: l[cl] = color
        b.transform(m); me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); s.bm.from_mesh(me); bpy.data.meshes.remove(me)
    def box(s, x, y, z, w, d, h, color, bev=.004, cuts=0, rot=None, seg=1):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); b.transform(Matrix.Diagonal((w, d, h, 1)))
        if cuts: bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=cuts, use_grid_fill=True)
        if bev:
            e = [e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 1]
            bmesh.ops.bevel(b, geom=e, offset=min(bev, w*.45, d*.45, h*.45), segments=seg, profile=.6, affect='EDGES')
        s._merge(b, color, Matrix.Translation((x, y, z)) @ (rot or Matrix()))
    def cyl(s, x, y, z, r, h, color, axis='Z', n=20, bev=.003):
        b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, segments=n, radius1=r, radius2=r, depth=h)
        if bev: bmesh.ops.bevel(b, geom=[e for e in b.edges if e.calc_face_angle(0) > 1], offset=bev, segments=1, affect='EDGES')
        R = {'Z': Matrix(), 'Y': Matrix.Rotation(math.pi/2, 4, 'X'), 'X': Matrix.Rotation(math.pi/2, 4, 'Y')}[axis]
        s._merge(b, color, Matrix.Translation((x, y, z)) @ R)
    def tube(s, pts, r, color, n=7):
        b = bmesh.new(); rings = []; P = [Vector(p) for p in pts]
        for i, p in enumerate(P):
            t = (P[min(i+1, len(P)-1)] - P[max(i-1, 0)]).normalized(); a = t.orthogonal().normalized() if i == 0 else (a - t*a.dot(t)).normalized(); c = t.cross(a)
            rings.append([b.verts.new(p + r*(a*math.cos(k*2*math.pi/n) + c*math.sin(k*2*math.pi/n))) for k in range(n)])
        for A, B in zip(rings, rings[1:]):
            for k in range(n): b.faces.new((A[k], A[(k+1) % n], B[(k+1) % n], B[k]))
        s._merge(b, color, Matrix())
    def led(s, x, y, z): s.leds.append((x, y, z))
    def ears(s, h, color=MID):
        for q in (-1, 1):
            s.box(q*(W/2-.028), -.012, h/2, .05, .024, h-.008, color)
            for zz in ([.03, h-.03] if h > .15 else [h/2]): s.cyl(q*(W/2-.028), -.027, zz, .009, .008, STEEL, 'Y', 8, 0)
    def done(s, ctx=None):
        me = bpy.data.meshes.new(s.name); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free(); o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o)
        me.materials.append(MAT); bake(o); 
        for i, p in enumerate(s.leds):
            e = bpy.data.objects.new(f'{s.name}_led{i}', None); e.location = p; e.empty_display_size = .01; e.parent = o; bpy.context.scene.collection.objects.link(e)
        ALL.append(o); print(f'{s.name}: {len(me.vertices)} verts, {len(s.leds)} leds', flush=True); return o

sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 40; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .35
MAT = bpy.data.materials.new('kit'); MAT.use_nodes = True; nt = MAT.node_tree
bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .45; bs.inputs['Metallic'].default_value = .2
ALL = []
def bake(o):
    me = o.data
    for x in ALL: x.hide_render = True
    ao = me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = ao
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    n = len(me.loops); a = [0.]*n*4; b = [0.]*n*4; me.color_attributes['ao'].data.foreach_get('color', a); me.color_attributes['base'].data.foreach_get('color', b)
    c = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); r = [0.]*n*4
    for i in range(n):
        k = .12 + .88*a[i*4]**.8
        r[i*4], r[i*4+1], r[i*4+2], r[i*4+3] = b[i*4]*k, b[i*4+1]*k, b[i*4+2]*k, 1
    c.data.foreach_set('color', r); me.color_attributes.remove(me.color_attributes['ao']); me.color_attributes.remove(me.color_attributes['base'])
    me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = 0
    m = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); m.keep_sharp = True

def chassis(k, h, color=DRK, d=.95): k.box(0, d/2, h/2, W-.1, d, h-.006, color, .003)

# --- 2U storage: twelve drive caddies
k = Kit('storage'); h = 2*U; chassis(k, h); k.ears(h)
cw, ch = .198, (h-.03)/3
for r in range(3):
    for c in range(4):
        x, z = -.305 + c*.2035, .015 + ch*(r+.5); k.box(x, -.012, z, cw-.008, .03, ch-.008, MID)
        for v in range(9): k.box(x-.058+v*.0135, -.028, z, .006, .008, ch*.55, BLK, 0)
        k.box(x+.077, -.032, z, .024, .014, ch*.62, LIME if (r*4+c) % 5 else HOT, .003); k.led(x-.083, -.03, z)
k.done()
# --- 1U server: small drives, vents, power button
k = Kit('server'); h = U; chassis(k, h); k.ears(h)
for c in range(8): x = -.36+c*.052; k.box(x, -.012, h/2, .046, .03, h-.022, MID); k.box(x, -.03, h*.72, .026, .01, .014, STEEL, .002); k.box(x, -.028, h*.36, .02, .006, .03, BLK, 0)
k.box(.2, -.004, h/2, .4, .014, h-.022, DRK)
for r in range(3):
    for c in range(20): k.box(.035+c*.0145, -.012, .03+r*.024, .009, .006, .015, BLK, 0)
k.cyl(.365, -.014, h/2, .018, .014, LIME, 'Y', 16); k.led(.325, -.014, h*.68); k.led(.325, -.014, h*.34)
k.done()
# --- 1U switch: 48 RJ45 ports
def switch(k, z0):
    h = U; k.box(0, .3, z0+h/2, W-.1, .6, h-.006, MID, .003)
    for q in range(4):
        bx = -.325+q*.183; k.box(bx, -.004, z0+h/2, .172, .02, h-.02, LIT, .003)
        for c in range(6):
            for r in range(2): k.box(bx-.0675+c*.027, -.0125, z0+.033+r*.041, .021, .008, .028, BLK, 0)
    k.box(.37, -.004, z0+h/2, .07, .02, h-.03, DRK)
    for i in range(3): k.led(.35+i*.02, -.02, z0+h*.68)
k = Kit('switch'); k.ears(U); switch(k, 0)
for q in range(4):
    for c in (0, 2, 3, 5): k.led(-.3925+q*.183+c*.027, -.018, U-.014)
k.done()
# --- 3U patch bay: patch panel, tidy, switch, with real cords
k = Kit('patch'); k.ears(3*U); switch(k, 0); k.box(0, .1, 2.5*U, W-.1, .2, U-.006, LIT, .003)
for c in range(24): k.box(-.415+c*.036, -.004, 2.5*U, .029, .02, .05, BLK, .002)
k.box(0, .04, 1.5*U, W-.1, .08, U-.01, DRK, .003)
for c in range(5): k.box(-.38+c*.19, -.05, 1.5*U, .016, .11, U-.03, MID, .003)
for i in range(15):
    a = Vector((-.415+random.randrange(24)*.036, -.02, 2.5*U)); q, c, r = random.randrange(4), random.randrange(6), random.randrange(2)
    b = Vector((-.3925+q*.183+c*.027, -.02, .033+r*.041)); o = -.07-random.random()*.09; col = [LIME, PALE, LIME, HOT, PALE][i % 5]
    ctl = [a, a+Vector((0, o, -.01)), Vector((a.x*.6+b.x*.4, o*1.15, 1.45*U)), b+Vector((0, o, .01)), b]; pts = []
    for t in range(13):
        t /= 12; q2 = [v.copy() for v in ctl]
        while len(q2) > 1: q2 = [q2[j].lerp(q2[j+1], t) for j in range(len(q2)-1)]
        pts.append(q2[0])
    k.tube(pts, .0085, col, 5); 
    for e in (a, b): k.box(e.x, e.y-.012, e.z, .017, .04, .02, col, .003)
for c in range(3): k.led(.35+c*.02, -.022, U*.4)
k.done()
# --- 2U bezel: fins with a lime light bar
k = Kit('bezel'); h = 2*U; chassis(k, h); k.box(0, -.014, h/2, W-.02, .03, h-.01, DRK, .012, seg=3)
for c in range(34): k.box(-.385+c*.0203, -.032, h/2, .008, .018, h-.06, MID, .002)
k.box(.385, -.034, h/2, .07, .014, h-.06, BLK, .006); k.box(.385, -.043, h/2, .012, .008, h-.1, LIME, .003); k.led(.36, -.045, h/2)
k.done()
# --- 3U UPS: display and grille
k = Kit('ups'); h = 3*U; chassis(k, h); k.ears(h); k.box(0, -.008, h/2, W-.1, .03, h-.01, DRK, .01, seg=3)
for r in range(11): k.box(-.18, -.026, .045+r*.0235, .46, .012, .01, BLK, .003)
k.box(.24, -.026, h*.62, .24, .016, .13, BLK, .006); k.box(.24, -.036, h*.62, .2, .004, .09, LIME, 0)
for i in range(4): k.cyl(.155+i*.057, -.028, h*.24, .019, .018, LIT, 'Y', 14); k.led(.155+i*.057, -.03, h*.37)
k.done()
# --- 1U blank
k = Kit('blank'); k.box(0, .02, U/2, W-.02, .05, U-.008, DRK, .004)
for q in (-1, 1): k.cyl(q*.46, -.008, U/2, .009, .008, STEEL, 'Y', 8, 0); k.tube([(q*.3, 0, .028), (q*.3, -.03, .034), (q*.3, -.035, U/2), (q*.3, -.03, U-.034), (q*.3, 0, U-.028)], .007, STEEL)
k.done()

# --- cabinets
def cabinet(units):
    k = Kit(f'cab{units}'); H = units*U; b = .1; T = b+H
    k.box(0, CD/2, b/2+.02, CW+.06, CD+.06, .06, MID, .012, 3)
    for x in (-1, 1):
        for y in (.09, CD-.09): k.cyl(x*(CW/2-.09), y, .012, .045, .03, BLK, n=14)
    for x in (-1, 1):
        k.box(x*(CW/2-.02), CD/2, b+H/2, .035, CD-.06, H, DRK, .006, 5)
        for i in range(3):
            z = b+H*(i+.5)/3; k.box(x*(CW/2+.001), CD/2, z, .012, CD-.24, H/3-.1, MID, .006, 2)
            for v in range(9): k.box(x*(CW/2+.008), .3+v*.07, z, .008, .03, H/3-.24, BLK, .003)
        k.box(x*(CW/2-.03), .02, b+H/2, .07, .07, H, LIT, .008, 6); k.box(x*(W/2-.028), .034, b+H/2, .045, .01, H, STEEL, 0)
        for u in range(units): k.box(x*(W/2-.028), .028, b+(u+.5)*U, .014, .004, .014, BLK, 0)
        k.box(x*(CW/2-.03), CD-.04, b+H/2, .07, .07, H, MID, .008, 6)
    k.box(0, CD-.03, b+H/2, CW-.1, .03, H, BLK, .004, 3)
    k.box(0, CD/2, T+.03, CW+.06, CD+.06, .06, MID, .012, 5)
    for x in (-1, 1):
        fx, fy = x*.27, CD*.72; k.cyl(fx, fy, T+.066, .19, .018, BLK, n=22)
        for r in (.17, .12, .07): k.tube([(fx+r*math.cos(a*math.pi/14), fy+r*math.sin(a*math.pi/14), T+.08) for a in range(0, 29, 2)], .006, STEEL, 4)
        k.cyl(fx, fy, T+.08, .035, .014, LIT, n=14)
    k.cyl(0, CD/2-.0, T+.09, .1, .08, LIT, n=26, bev=.012); k.cyl(0, CD/2, T+.133, .072, .012, BLK, n=22, bev=0)      # cable gland, centre top
    k.box(0, -.004, b-.03, .3, .03, .04, LIME, .006)
    fl = Kit.__new__(Kit); me = bpy.data.meshes.new('fl'); f = bmesh.new(); bmesh.ops.create_grid(f, x_segments=1, y_segments=1, size=4); f.to_mesh(me); f.free(); fo = bpy.data.objects.new('fl', me); sc.collection.objects.link(fo)
    k.done(); bpy.data.objects.remove(fo)
for n in (16, 18, 20, 22): cabinet(n)

# --- KVM console: tray + hinged screen. Origin at the front lip.
TW = W-.02
k = Kit('tray'); k.box(0, .36, 0, TW-.04, .72, .03, DRK, .008, 4, seg=3); k.box(0, -.012, .012, TW, .03, U-.012, PALE, .008, seg=3)
k.box(.44, -.03, .012, .03, .02, .03, HOT, .004)
for x in (-1, 1): k.box(x*(TW/2-.008), .42, -.004, .016, .8, .036, STEEL, .003)
for r in range(5):
    n = 14 if r else 14
    for c in range(n):
        if r == 0 and 3 <= c <= 8:
            if c == 3: k.box(-.36+5.5*.0515, .235, .024, 6*.0515-.007, .044, .022, LIT, .006)
            continue
        k.box(-.36+c*.0515, .235+r*.05, .024, .0445, .043, .022, HOT if (r, c) == (4, 0) else LIME if (r, c) == (2, 13) else LIT, .006)
k.box(-.03, .12, .018, .26, .13, .008, MID, .006); k.box(.2, .12, .018, .1, .05, .012, LIT, .005)
for x in (-1, 1): k.cyl(x*.33, .5, .03, .02, .16, STEEL, 'X', 14)
k.done()
k = Kit('screen'); sw, sh = TW-.06, (TW-.06)/2+.03; k.box(0, .012, sh/2, sw, .03, sh, DRK, .01, 4, seg=3); k.box(0, .03, sh/2, sw*.6, .014, sh*.6, MID, .008); k.box(0, -.005, .022, .1, .006, .01, LIT, .002); k.done()

# --- visitor's desk
k = Kit('desk'); k.box(0, 0, .77, 1.8, 1, .055, WOOD, .014, 5, seg=3)
for x in (-1, 1):
    k.box(x*.78, 0, .72, .05, .84, .04, DRK, .006)
    for y in (-1, 1): k.tube([(x*.78, y*.38, .72), (x*.8, y*.4, .36), (x*.82, y*.42, .01)], .026, DRK, 10)
k.box(.02, 0, .81, .78, .52, .028, STEEL, .012, seg=3)                          # laptop
for r in range(5):
    for c in range(12): k.box(-.27+c*.053, .13-r*.052, .827, .045, .043, .008, BLK, .003)
k.box(.02, -.19, .8255, .24, .11, .004, LIT, .003)
R = Matrix.Rotation(-.24, 4, 'X'); k.box(.02, .33, 1.075, .78, .024, .52, STEEL, .012, rot=R, seg=3); k.box(.02, .3145, 1.0715, .73, .004, .46, BLK, .003, rot=R)
k.cyl(-.62, -.12, .85, .062, .13, HOT, n=26, bev=.008); k.cyl(-.62, -.12, .913, .05, .006, BLK, n=22, bev=0); k.tube([(-.62-.055-.05*math.sin(a*math.pi/8), -.12, .85+.04*math.cos(a*math.pi/8)) for a in range(9)], .011, HOT, 8)
k.box(.64, .08, .815, .24, .32, .035, LIME, .006, rot=Matrix.Rotation(.2, 4, 'Z')); k.box(.65, .07, .846, .2, .27, .024, DRK, .005, rot=Matrix.Rotation(-.12, 4, 'Z'))
k.done()

for o in ALL: o.hide_render = False
x = 0
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+'/kit.glb', export_format='GLB', use_selection=True, export_apply=True, export_vertex_color='ACTIVE', export_materials='EXPORT', export_animations=False, export_extras=False)
for i, o in enumerate(ALL): o.location = ((i % 6)*1.7, (i//6)*3, 0)                     # lay the kit out for browsing in Blender
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/server-room-kit.blend')
