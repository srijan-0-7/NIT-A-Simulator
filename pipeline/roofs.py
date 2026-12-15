import sys, numpy as np, collections
sys.path.insert(0, "tools"); from bld import box, base, struct_lut, SY0
for nm, (x, z, r) in {"guest": (1220, 1225, 50), "abv": (1131, 340, 60), "rnt": (926, 735, 90), "arya": (540, 870, 80), "ece": (772, 1430, 60)}.items():
    ids = box(x-r, z-r, x+r, z+r)
    s = struct_lut[ids] | np.isin(base[ids], ["oak_leaves","jungle_leaves","cherry_leaves","birch_leaves","dark_oak_leaves"])
    # exposed: no blocking voxel anywhere above
    above = np.flip(np.cumsum(np.flip(s, 1), 1), 1) - s
    exp = (above == 0) & struct_lut[ids]
    c = collections.Counter(base[ids[exp]]); 
    print(nm, [(k, v) for k, v in c.most_common(10)])
