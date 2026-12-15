import sys
f = sys.argv[1]; tg = sys.argv[2]
s = open(f, encoding="utf8").read()
i = s.index("const U={"); j = s.index("// target outline")
new = open(tg, encoding="utf8").read() + r"""
const U={fogc:{value:new THREE.Color(0x9cc8f0)},fogn:{value:150},fogf:{value:256},light:{value:new THREE.Color(1,1,1)},night:{value:0},atlas:{value:null},tex:{value:TEX2?1:0}};
const vs=`attribute vec4 acol;attribute vec4 at;varying vec4 vc;varying vec3 vt;varying float vl,vd;
void main(){vc=acol;vt=vec3(at.x/16.,1.-at.y/16.,at.z);vl=at.w/1000.;vec4 mv=modelViewMatrix*vec4(position,1.);vd=length(mv.xyz);gl_Position=projectionMatrix*mv;}`;
const fsHead=`uniform vec3 fogc,light;uniform float fogn,fogf,night,tex;varying vec4 vc;varying vec3 vt;varying float vl,vd;`+(TEX2?`uniform highp sampler2DArray atlas;vec4 T(){return texture(atlas,vt);}`:`vec4 T(){return vec4(1.);}`);
const matO=new THREE.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fsHead+`
void main(){vec4 tx=T();if(tex>.5&&tx.a<.5)discard;vec3 b=tex>.5?tx.rgb*vl:vc.rgb;
vec3 c=b*(vc.a>.5?mix(vec3(1.),vec3(1.6,1.4,1.1),night):light);gl_FragColor=vec4(mix(c,fogc,smoothstep(fogn,fogf,vd)),1.);}`});
const matT=new THREE.ShaderMaterial({uniforms:U,vertexShader:vs,transparent:true,depthWrite:false,fragmentShader:fsHead+`
void main(){vec4 tx=T();float a8=floor(vc.a*255.+.5);bool g=mod(a8,2.)>.5;vec3 c=(tex>.5?tx.rgb*vl:vc.rgb)*light;float al=tex>.5?tx.a:vc.a;
if(al<.02)discard;if(g&&night>.5){c=mix(c,vec3(1.,.8,.45),.75);al=max(al,.8);}gl_FragColor=vec4(mix(c,fogc,smoothstep(fogn,fogf,vd)),al);}`});

"""
s = s[:i] + new + s[j:]
R = [
("  hot=HOT.map(nm=>ids[nm+'/1']).filter(x=>x!==undefined);drawBar();",
 "  if(TEX2){const A=buildAtlas();U.atlas.value=A.t;atlasData=A.data}else $('bTex').hidden=true;\n  hot=HOT.map(nm=>ids[nm+'/1']).filter(x=>x!==undefined);drawBar();"),
("style=\"background:rgb(${COL[id*4]},${COL[id*4+1]},${COL[id*4+2]})\"",
 "style=\"background:rgb(${COL[id*4]},${COL[id*4+1]},${COL[id*4+2]})${atlasData&&U.tex.value?` url(${swatch(id)}) center/cover`:''};image-rendering:pixelated\""),
('  <button id="bNight" title="N">Day</button>', '  <button id="bNight" title="N">Day</button>\n  <button id="bTex" class="on" title="T">Textures</button>'),
("  else if(e.code==='KeyN')toggleNight();", "  else if(e.code==='KeyN')toggleNight();\n  else if(e.code==='KeyT')toggleTex();"),
("for(const[id,f]of[['bFly',toggleFly],", "function toggleTex(){U.tex.value=U.tex.value?0:1;$('bTex').classList.toggle('on',!!U.tex.value);drawBar()}\nfor(const[id,f]of[['bFly',toggleFly],['bTex',toggleTex],"),
("<kbd>M / P / N</kbd><span>Map, list of places, day or night</span>", "<kbd>M / P / N / T</kbd><span>Map, list of places, day or night, textures on or off</span>"),
]
for a, b in R:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
open(f, "w", encoding="utf8").write(s)
print("ok")
