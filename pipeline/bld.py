"""Find a building as the connected structure around a seed point, in the scanned world arrays."""
import json, numpy as np, collections
from scipy import ndimage
W = "work"; X0, Z0, SY0, T = 32, 64, 40, 256
names = json.load(open(f"{W}/names.json")); base = np.array([n.split("[")[0] for n in names])
NATURE = {"air","cave_air","light","grass_block","dirt","stone","andesite","diorite","granite","gravel","water","short_grass","fern","bush","poppy","dandelion",
          "oak_leaves","birch_leaves","jungle_leaves","dark_oak_leaves","cherry_leaves","mangrove_leaves","azalea_leaves","flowering_azalea_leaves","oak_log","birch_log",
          "jungle_log","dark_oak_log","cherry_log","mangrove_log","coal_ore","iron_ore","copper_ore","lapis_ore","mud","moss_block","dirt_path","sugar_cane","vine",
          "azure_bluet","cornflower","lily_of_the_valley","orange_tulip","oxeye_daisy","red_tulip","wildflowers","lily_pad","firefly_bush","flowering_azalea"}
struct_lut = np.array([b not in NATURE for b in base])
def box(x0, z0, x1, z1):
    """ids[x, y, z] for world box (y from SY0)"""
    out = None
    for tx in range((x0-X0)//T, (x1-X0)//T+1):
        for tz in range((z0-Z0)//T, (z1-Z0)//T+1):
            a = np.load(f"{W}/t_{tx}_{tz}.npy")
            if out is None: out = np.zeros((x1-x0+1, a.shape[1], z1-z0+1), np.uint16)
            ax0, az0 = X0+tx*T, Z0+tz*T
            sx0, sx1 = max(x0, ax0), min(x1, ax0+a.shape[0]-1); sz0, sz1 = max(z0, az0), min(z1, az0+a.shape[2]-1)
            if sx0 > sx1 or sz0 > sz1: continue
            out[sx0-x0:sx1-x0+1, :, sz0-z0:sz1-z0+1] = a[sx0-ax0:sx1-ax0+1, :, sz0-az0:sz1-az0+1]
    return out
def component(x, z, r=110, ymin=None):
    x0, z0 = x-r, z-r; ids = box(x0, z0, x+r, z+r)
    s = struct_lut[ids]
    gy = np.load("repo/data/model/gy.npy")  # ground height, [z?, x?]
    # ignore everything at or below local ground + 1 (paths, kerbs, plinths) so separate buildings do not join up
    ground = np.zeros((ids.shape[0], ids.shape[2]), int)
    for i in range(ids.shape[0]):
        for k in range(ids.shape[2]):
            col = s[i, :, k]
            ground[i, k] = 0
    top_nature = np.argmax(np.cumsum(~struct_lut[ids][:, ::-1, :], axis=1) == 0, axis=1)
    lab, n = ndimage.label(s)
    # seed: nearest structural voxel to (x, z) above y 76 in the centre column area
    c = r
    best = None
    for d in range(0, 30):
        sub = lab[max(c-d,0):c+d+1, (ymin or 0)-SY0 if ymin else 0:, max(c-d,0):c+d+1]
        v = sub[sub > 0]
        if v.size: best = np.bincount(v).argmax(); break
    m = lab == best
    return x0, z0, ids, m
if __name__ == "__main__":
    import sys
    x, y, z = map(int, sys.argv[1:4])
    x0, z0, ids, m = component(x, z, ymin=y)
    xs, ys, zs = np.nonzero(m)
    print("extent x", xs.min()+x0, xs.max()+x0, "y", ys.min()+SY0, ys.max()+SY0, "z", zs.min()+z0, zs.max()+z0, "voxels", m.sum())
    c = collections.Counter(base[ids[m]])
    print(c.most_common(25))
