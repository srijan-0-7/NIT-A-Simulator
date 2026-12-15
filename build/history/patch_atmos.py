import sys
f, atmos = sys.argv[1], sys.argv[2]
s = open(f, encoding="utf8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:80])
    s = s.replace(a, b)

# --- mesher: shade where something is overhead (roofs, porches, trees), and lantern positions for halos
rep("const O={p:[],c:[],i:[],t:[]},R={p:[],c:[],i:[],t:[]};",
"""const O={p:[],c:[],i:[],t:[]},R={p:[],c:[],i:[],t:[]},E=[];
    const TOPH=new Int16Array(34*34);
    for(let dz=0;dz<34;dz++)for(let dx=0;dx<34;dx++){let t=-1;const gx=X0+cx*32-1+dx,gz=Z0+cz*32-1+dz;for(let yy=H-1;yy>=0;yy--){if(OPQ[get(gx,yy,gz)]){t=yy;break}}TOPH[dz*34+dx]=t}
    const cov=(x,y,z)=>{const dx=x-X0-cx*32+1,dz=z-Z0-cz*32+1;if(dx<0||dz<0||dx>33||dz>33)return 1;return y<TOPH[dz*34+dx]?0.6:1};""")
rep("      const wy=y+Y0;\n", "      const wy=y+Y0;\n      if(EMI[id])E.push(x+.5,wy+.5,z+.5);\n")
rep("for(const v of[v1,v2]){quad(B,v,cr*.9,cg*.9,cb*.9,alpha,null,id*3,-1,x,wy,z,.92*tn);quad(B,[v[1],v[0],v[3],v[2]],cr*.9,cg*.9,cb*.9,alpha,null,id*3,-1,x,wy,z,.92*tn)}",
    "const cv=cov(x,y,z)*.9;for(const v of[v1,v2]){quad(B,v,cr*cv,cg*cv,cb*cv,alpha,null,id*3,-1,x,wy,z,cv*tn);quad(B,[v[1],v[0],v[3],v[2]],cr*cv,cg*cv,cb*cv,alpha,null,id*3,-1,x,wy,z,cv*tn)}")
rep("const u=(a+1)%3,v=(a+2)%3, sh=SHADE[a][sg>0?1:0];", "const u=(a+1)%3,v=(a+2)%3, sh=SHADE[a][sg>0?1:0]*cov(n[0],n[1],n[2]);")
rep("const u=(a+1)%3,v=(a+2)%3,sh=SHADE[a][sg>0?1:0];",
    "const u=(a+1)%3,v=(a+2)%3,sh=SHADE[a][sg>0?1:0]*(edge?cov(x+(a===0?sg:0),y+(a===1?sg:0),z+(a===2?sg:0)):cov(x,y,z));")
rep("return{o:pack(O),t:pack(R)};", "return{o:pack(O),t:pack(R),e:new Float32Array(E)};")
rep("r.t.p.buffer,r.t.c.buffer,r.t.i.buffer,r.t.t.buffer]", "r.t.p.buffer,r.t.c.buffer,r.t.i.buffer,r.t.t.buffer,r.e.buffer]")

# --- shaders: warm sun and cool shade by face direction, reflective water, lamps by time of day
i = s.index("const U={"); j = s.index("// target outline")
s = s[:i] + r"""const U={fogc:{value:new THREE.Color(0x9cc8f0)},fogn:{value:150},fogf:{value:256},light:{value:new THREE.Color(1,1,1)},atlas:{value:null},tex:{value:TEX2?1:0},
  sunDir:{value:new THREE.Vector3(.35,.8,.45).normalize()},sunCol:{value:new THREE.Color(1,1,1)},ambCol:{value:new THREE.Color(.8,.8,.9)},skyTop:{value:new THREE.Color(0x3f7fdc)},skyHor:{value:new THREE.Color(0xbcdcf4)},
  time:{value:0},wl:{value:-99},lamp:{value:0},stars:{value:0},moon:{value:0},cloudCol:{value:new THREE.Color(1,1,1)}};
const vs=`attribute vec4 acol;attribute vec4 at;varying vec4 vc;varying vec3 vt,vw;varying float vl,vd;
void main(){vc=acol;vt=vec3(at.x/16.,1.-at.y/16.,at.z);vl=at.w/1000.;vw=position;vec4 mv=modelViewMatrix*vec4(position,1.);vd=length(mv.xyz);gl_Position=projectionMatrix*mv;}`;
const fsHead=`uniform vec3 fogc,light,sunDir,sunCol,ambCol,skyTop,skyHor;uniform float fogn,fogf,tex,time,wl,lamp;varying vec4 vc;varying vec3 vt,vw;varying float vl,vd;
vec3 N(){return normalize(cross(dFdx(vw),dFdy(vw)));}vec3 L(vec3 n){return mix(ambCol,sunCol,max(dot(n,sunDir),0.));}`+(TEX2?`uniform highp sampler2DArray atlas;vec4 T(){return texture(atlas,vt);}`:`vec4 T(){return vec4(1.);}`);
const matO=new THREE.ShaderMaterial({uniforms:U,extensions:{derivatives:true},vertexShader:vs,fragmentShader:fsHead+`
void main(){vec4 tx=T();if(tex>.5&&tx.a<.5)discard;vec3 b=tex>.5?tx.rgb*vl:vc.rgb;
vec3 c=vc.a>.5?b*mix(vec3(1.05),vec3(1.7,1.45,1.1),lamp):b*L(N())*light;gl_FragColor=vec4(mix(c,fogc,smoothstep(fogn,fogf,vd)),1.);}`});
const matT=new THREE.ShaderMaterial({uniforms:U,extensions:{derivatives:true},vertexShader:vs,transparent:true,depthWrite:false,fragmentShader:fsHead+`
void main(){vec4 tx=T();float a8=floor(vc.a*255.+.5);bool g=mod(a8,2.)>.5;vec3 b=tex>.5?tx.rgb*vl:vc.rgb;float al=tex>.5?tx.a:vc.a;
vec3 n=N();vec3 c=b*L(n)*light;
if(abs(vt.z-wl-1.)<1.6){vec3 v=normalize(vw-cameraPosition);vec3 nn=normalize(n+vec3(sin(vw.x*1.7+time*1.3)*.05,0.,cos(vw.z*1.9+time*1.1)*.05));
 vec3 r=reflect(v,nn);vec3 sk=mix(skyHor,skyTop,clamp(r.y*2.,0.,1.));float fr=.3+.6*pow(1.-abs(dot(v,nn)),3.);
 c=mix(c,sk,fr);c+=sunCol*pow(max(dot(r,sunDir),0.),90.)*1.6;al=max(al,.78);}
if(al<.02)discard;if(g&&lamp>.01){c=mix(c,vec3(1.,.8,.45),.75*lamp);al=max(al,.8*lamp);}
gl_FragColor=vec4(mix(c,fogc,smoothstep(fogn,fogf,vd)),al);}`});
""" + open(atmos, encoding="utf8").read() + "\n" + s[j:]

# --- halos per chunk
rep("function drop(c){for(const m of[c.o,c.t])if(m){scene.remove(m);m.geometry.dispose()}}",
    "function drop(c){for(const m of[c.o,c.t,c.g])if(m){scene.remove(m);m.geometry.dispose()}}")
rep("const c={o:mkMesh(d.r.o,matO),t:mkMesh(d.r.t,matT)};if(c.t)c.t.renderOrder=1;",
    "const c={o:mkMesh(d.r.o,matO),t:mkMesh(d.r.t,matT)};if(c.t)c.t.renderOrder=1;\n  if(d.r.e&&d.r.e.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.r.e,3));c.g=new THREE.Points(g,glowMat);c.g.renderOrder=4;scene.add(c.g)}")

# --- camera reaches the clouds; time of day replaces day/night
rep("const camera=new THREE.PerspectiveCamera(72,1,0.08,1200);", "const camera=new THREE.PerspectiveCamera(72,1,0.1,1700);")
rep("U.fogf.value=R;camera.far=R+200;camera.updateProjectionMatrix();", "U.fogf.value=R;")
rep("function toggleNight(){night=!night;const sky=night?0x0b1426:0x9cc8f0;U.fogc.value.set(sky);renderer.setClearColor(sky);U.light.value.setRGB(...(night?[0.2,0.24,0.38]:[1,1,1]));U.night.value=night?1:0;$('bNight').textContent=night?'Night':'Day';$('bNight').classList.toggle('on',night)}",
    "function toggleNight(){tod=(tod+1)%TIMES.length;applyTime()}")
rep("let night=false;\n", "")
rep("  hot=HOT.map(nm=>ids[nm+'/1']).filter(x=>x!==undefined);drawBar();",
    "  hot=HOT.map(nm=>ids[nm+'/1']).filter(x=>x!==undefined);drawBar();\n  const wi=PAL.findIndex(p=>p[0]==='water');if(wi>=0)U.wl.value=wi*3;\n  buildPeople(W.people||[]);buildSigns(W.signs||[]);applyTime();")
rep("  renderer.render(scene,camera);\n  requestAnimationFrame(loop);",
    "  U.time.value=now/1000;sky.position.copy(camera.position);sky.scale.setScalar(1500);placeClouds(now/1000);\n  renderer.render(scene,camera);\n  requestAnimationFrame(loop);")
rep("family=Archivo:wght@500;700;800&display=swap", "family=Archivo:wght@500;700;800&family=Silkscreen&display=swap")
rep("<kbd>M / P / N / T</kbd><span>Map, list of places, day or night, textures on or off</span>",
    "<kbd>M / P / N / T</kbd><span>Map, list of places, day, sunset or night, textures on or off</span>")
open(f, "w", encoding="utf8").write(s)
print("ok")
