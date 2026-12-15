import sys, os, struct, zlib, json, collections
sys.path.insert(0, sys.argv[1])
from readworld import R
D = sys.argv[2]
out = []; kinds = collections.Counter(); sample = None
for f in os.listdir(D):
    data = open(os.path.join(D, f), "rb").read()
    if not data: continue
    for i in range(1024):
        off = int.from_bytes(data[i*4:i*4+3], "big")
        if not off: continue
        p = off*4096; ln = struct.unpack(">i", data[p:p+4])[0]; raw = zlib.decompress(data[p+5:p+4+ln])
        r = R(raw); t = r.take(1)[0]; r.take(struct.unpack(">H", r.take(2))[0]); ch = r.tag(t)
        for e in ch.get("Entities", []):
            kinds[e.get("id")] += 1
            if sample is None and e.get("id") == "minecraft:armor_stand": sample = e
            out.append(e)
print(kinds)
def show(e, d=0):
    for k, v in e.items():
        if isinstance(v, dict): print("  "*d+k); show(v, d+1)
        elif isinstance(v, list) and v and isinstance(v[0], dict): print("  "*d+k, "[list]"); [show(x, d+1) for x in v[:4]]
        else: print("  "*d+k, repr(v)[:100])
show(sample)

people = []; signs = []
for e in out:
    if e.get("id") == "minecraft:armor_stand":
        eq = e.get("equipment", {}); col = lambda s: (eq.get(s, {}).get("components", {}) or {}).get("minecraft:dyed_color")
        pose = e.get("Pose", {}); sit = (pose.get("LeftLeg") or [0])[0] <= -60
        x, y, z = e["Pos"]; people.append([round(float(x),2), round(float(y),2), round(float(z),2), round(float(e["Rotation"][0])), col("chest"), col("legs"), col("feet"), 1 if sit else 0, 1 if e.get("Small") else 0])
    elif e.get("id") == "minecraft:text_display":
        signs.append(e)
print(len(people), "people; sitting", sum(p[7] for p in people))
for s in signs[:3]:
    show(s)
    print("-----")
for s in signs:
    print(s.get("Pos"), s.get("Rotation"), repr(s.get("text"))[:120])
json.dump(people, open("work/people.json","w"), separators=(",",":"))
print("ALL", len(signs))
S=[]
def txt(t):
    if isinstance(t, dict): return (t.get("text","") + "".join(txt(x) for x in t.get("extra",[]))), t.get("color")
    if isinstance(t, list): return "".join(txt(x)[0] for x in t), None
    return str(t), None
for s in signs:
    t, c = txt(s.get("text")); tr = s.get("transformation", {})
    sc = tr.get("scale", [1,1,1]) if isinstance(tr, dict) else [1,1,1]
    S.append({"t": t, "c": c or "#FFFFFF", "p": [float(v) for v in s["Pos"]], "yaw": float(s["Rotation"][0]), "s": float(sc[0]), "bg": int(s.get("background", 0))})
    print(S[-1])
json.dump(S, open("work/signs.json","w"))
