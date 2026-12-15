import json, gzip, numpy as np
from PIL import Image
w = json.load(open("out/world.json")); T,H = w["tile"], w["h"]
pal = w["palette"]; col = np.array([p[2][:3] for p in pal]+[[0,0,0]]*(256-len(pal)), np.float32)
vis = np.array([p[1] not in (0,) for p in pal]+[True]*(256-len(pal)))
col[255] = (120,120,120)
W, D = w["x1"]-w["x0"]+1, w["z1"]-w["z0"]+1
img = np.zeros((8*T, 8*T, 3), np.float32); hg = np.zeros((8*T, 8*T), np.float32)
for tx in range(8):
  for tz in range(8):
    a = np.frombuffer(gzip.decompress(open(f"out/tiles/t_{tx}_{tz}.bin","rb").read()), np.uint8).reshape(T,T,H)  # z,x,y
    v = vis[a]; top = H-1-np.argmax(v[:,:,::-1], axis=2)
    ids = np.take_along_axis(a, top[...,None], 2)[...,0]
    img[tz*T:(tz+1)*T, tx*T:(tx+1)*T] = col[ids]; hg[tz*T:(tz+1)*T, tx*T:(tx+1)*T] = top
img, hg = img[:D,:W], hg[:D,:W]
s = np.clip(1-0.15*np.gradient(hg,axis=1)-0.15*np.gradient(hg,axis=0),0.6,1.3)
img = np.clip(img*s[...,None],0,255).astype(np.uint8)
Image.fromarray(img).resize((W//2, D//2), Image.LANCZOS).save("out/map.jpg", quality=82)
