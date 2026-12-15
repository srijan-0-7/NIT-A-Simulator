import sys, os, json, numpy as np
sys.path.insert(0, sys.argv[1])
import fastworld as fw
W = sys.argv[2]; OUT = sys.argv[3]
X0,Z0,X1,Z1 = 32,64,1887,2047
Y0,Y1 = 40,200
names, lut = ["air"], {"air":0,"cave_air":0,"void_air":0}
ymax=0; ymin=999
for tx,x0 in enumerate(range(X0, X1+1, 256)):
  for tz,z0 in enumerate(range(Z0, Z1+1, 256)):
    x1,z1 = min(x0+255,X1), min(z0+255,Z1)
    ids,names,lut = fw.load(W, x0,Y0,z0, x1,Y1,z1, names, lut)
    nz = (ids!=0).any(axis=(0,2)); ys=np.nonzero(nz)[0]
    ymax=max(ymax,ys.max()+Y0)
    np.save(f"{OUT}/t_{tx}_{tz}.npy", ids.astype(np.uint16))
    print(tx,tz,ids.shape,len(names),ys.max()+Y0,flush=True)
json.dump(names, open(f"{OUT}/names.json","w"))
print("ymax",ymax,"names",len(names))
