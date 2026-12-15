import sys, os, json, gzip, re, numpy as np
sys.path.insert(0, sys.argv[1])
from vox import colour
WORK, OUT = sys.argv[2], sys.argv[3]
names = json.load(open(f"{WORK}/names.json"))
X0,Z0,X1,Z1 = 32,64,1887,2047
SY0 = 40              # y of index 0 in scan arrays
Y0, H = 46, 80        # exported y range 46..125
T = 256

def st(n):
    m = re.search(r"\[(.*)\]", n); d = {}
    if m:
        for kv in m.group(1).split(","):
            k, v = kv.split("="); d[k] = v
    return n.split("[")[0], d

FACE = {"south":14, "north":15, "east":16, "west":17}   # facing -> box against opposite side
CROSS = {"short_grass","fern","bush","firefly_bush","azure_bluet","cornflower","dandelion","lily_of_the_valley",
         "orange_tulip","oxeye_daisy","poppy","red_tulip","sugar_cane","flowering_azalea"}
SMALL_PRE = ("potted_",)
SMALL = {"lantern","flower_pot","cake","decorated_pot","brewing_stand","lightning_rod"}
def shape(n):
    b, d = st(n)
    if b in ("air","light","cave_air"): return 0
    if b == "water": return 18
    if b.endswith("_slab"):
        t = d.get("type","bottom"); return 1 if t=="double" else 3 if t=="top" else 2
    if b.endswith("_carpet") or b in ("lily_pad","wildflowers"): return 4
    if b == "daylight_detector": return 5
    if b.endswith("_trapdoor"):
        if d.get("open")=="true": return FACE[d.get("facing","north")]
        return 6 if d.get("half")=="top" else 5
    if b in CROSS: return 7
    if b.startswith(SMALL_PRE) or b in SMALL: return 13
    if b.endswith(("_fence","_wall","_pane")) or b == "iron_bars":
        on = lambda k: d.get(k,"false") not in ("false","none")
        ew = on("east") or on("west"); ns = on("north") or on("south")
        return 11 if ew and ns else 9 if ew else 10 if ns else 8
    if b == "ladder" or b.endswith("_door"): return FACE[d.get("facing","north")]
    if b == "vine":
        for k,c in (("north",14),("south",15),("west",16),("east",17)):
            if d.get(k)=="true": return c
        return 0
    return 1

pal = [("air",0,(0,0,0,0))]; key2i = {("air",0):0}
lut = np.zeros(len(names), np.uint8); magenta=set()
for i,n in enumerate(names):
    s = shape(n); b = n.split("[")[0]
    if s == 0: continue
    k = (b, s)
    if k not in key2i:
        c = colour(b) if b != "water" else (50, 100, 200, 0.6)
        if c[:3] == (255,0,255): magenta.add(b)
        if b.endswith("_leaves"): c = {"birch_leaves":(96,140,62,1),"cherry_leaves":(228,170,200,1),"flowering_azalea_leaves":(110,135,60,1)}.get(b,(62,112,44,1.0))
        if b in CROSS or b == "wildflowers": c = (c[0],c[1],c[2],1.0)
        if b == "grass_block": c = (92,140,58,1.0)
        if b == "short_grass" or b=="fern": c = (86,132,52,1.0)
        key2i[k] = len(pal); pal.append((b, s, tuple(c)))
    lut[i] = key2i[k]
assert len(pal) < 255, len(pal)
print("palette", len(pal), "magenta", magenta)
shp = np.array([p[1] for p in pal]); alpha = np.array([p[2][3] for p in pal])
opaque = (shp == 1) & (alpha >= 0.99)
opaque_lut = opaque[lut]

nt = 0
for tx in range(8):
    for tz in range(8):
        f = f"{WORK}/t_{tx}_{tz}.npy"
        a = np.load(f)                              # x, y, z  (y from SY0)
        a = a[:, Y0-SY0:Y0-SY0+H, :]
        p = lut[a]                                  # uint8 palette ids
        o = opaque[p]
        # hidden: opaque and all 6 neighbours opaque (outside treated as opaque below, open elsewhere)
        pad = np.pad(o, 1, constant_values=False); pad[:, 0, :] = True   # below is solid, tile edges open
        hid = o.copy()
        for ax in range(3):
            for sh in (1, -1):
                hid &= np.roll(pad, sh, axis=ax)[1:-1,1:-1,1:-1]
        p[hid] = 255
        full = np.zeros((T, T, H), np.uint8)        # x, z, y
        full[:p.shape[0], :p.shape[2], :] = p.transpose(0, 2, 1)
        # index = (z*T + x)*H + y
        raw = full.transpose(1, 0, 2).tobytes()
        open(f"{OUT}/tiles/t_{tx}_{tz}.bin", "wb").write(gzip.compress(raw, 9))
        nt += 1
json.dump({"x0":X0,"z0":Z0,"x1":X1,"z1":Z1,"y0":Y0,"h":H,"tile":T,"nt":8,
           "palette":[[p[0],p[1],[round(v,3) if j==3 else int(v) for j,v in enumerate(p[2])]] for p in pal]},
          open(f"{OUT}/world.json","w"), separators=(",",":"))
print("tiles", nt)
