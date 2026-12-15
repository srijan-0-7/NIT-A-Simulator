
// ---------- sky, sun, moon, stars, clouds, time of day ----------
const skyMat=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,
vertexShader:`varying vec3 vd3;void main(){vd3=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform vec3 skyTop,skyHor,sunDir,sunCol;uniform float stars,moon;varying vec3 vd3;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 d=normalize(vd3);float y=d.y;
vec3 c=mix(skyHor,skyTop,pow(clamp(y,0.,1.),.5));if(y<0.)c=skyHor*mix(1.,.85,clamp(-y*4.,0.,1.));
vec3 s=normalize(sunDir);float dd=dot(d,s);
if(dd>0.){vec3 rt=normalize(cross(vec3(0.,1.,0.),s));vec3 up=cross(s,rt);vec2 q=vec2(dot(d,rt),dot(d,up))/dd;float m=max(abs(q.x),abs(q.y));
 if(moon>.5){c+=vec3(.25,.3,.45)*pow(dd,60.)*.6;if(m<.04){vec2 g=floor((q+.04)/.08*8.);c=vec3(.86,.89,.97)*(h(vec3(g,3.))>.72?.78:1.);}}
 else{c+=sunCol*(.30*pow(dd,48.)+.10*pow(dd,5.));if(m<.05)c=mix(vec3(1.,.97,.82),sunCol,.25)*1.15;}}
if(stars>0.&&y>0.){vec3 g=floor(d*260.);if(h(g)>.9965)c+=vec3(.95)*stars*smoothstep(0.,.2,y);}
gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),skyMat);sky.renderOrder=-2;sky.frustumCulled=false;scene.add(sky);

// blocky clouds: a 128 x 128 grid of 12-block cells that tiles, drifting east
const CS=12,CN=128,SPAN=CS*CN,CLOUDY=172;
const cloudMeshes=(()=>{
  const R2=rng(1234),g=Array.from({length:1024},()=>R2());
  const smp=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,at=(a,b)=>g[(b&31)*32+(a&31)];
    const a=at(xi,yi),b=at(xi+1,yi),c=at(xi,yi+1),d=at(xi+1,yi+1),sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy};
  const on=new Uint8Array(CN*CN);for(let y=0;y<CN;y++)for(let x=0;x<CN;x++)on[y*CN+x]=smp(x/4,y/4)*.65+smp(x/2+11,y/2+5)*.35>.6?1:0;
  const isOn=(x,y)=>on[((y+CN)%CN)*CN+((x+CN)%CN)];
  const P=[],S=[],I=[];const TH=4;
  const q=(v,s)=>{const b=P.length/3;for(const p of v)P.push(...p),S.push(s);I.push(b,b+1,b+2,b,b+2,b+3)};
  for(let y=0;y<CN;y++)for(let x=0;x<CN;x++){if(!on[y*CN+x])continue;const x0=x*CS,x1=x0+CS,z0=y*CS,z1=z0+CS;
    q([[x0,TH,z0],[x0,TH,z1],[x1,TH,z1],[x1,TH,z0]],1);q([[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]],.72);
    if(!isOn(x-1,y))q([[x0,0,z0],[x0,0,z1],[x0,TH,z1],[x0,TH,z0]],.86);if(!isOn(x+1,y))q([[x1,0,z0],[x1,TH,z0],[x1,TH,z1],[x1,0,z1]],.86);
    if(!isOn(x,y-1))q([[x0,0,z0],[x0,TH,z0],[x1,TH,z0],[x1,0,z0]],.92);if(!isOn(x,y+1))q([[x0,0,z1],[x1,0,z1],[x1,TH,z1],[x0,TH,z1]],.92)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('sh',new THREE.Float32BufferAttribute(S,1));geo.setIndex(I);
  const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,
    vertexShader:`attribute float sh;varying float v2,vdist;void main(){v2=sh;vec4 wp=modelMatrix*vec4(position,1.);vdist=length(wp.xz-cameraPosition.xz);gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader:`uniform vec3 cloudCol;varying float v2,vdist;void main(){float a=.86*(1.-smoothstep(550.,1150.,vdist));if(a<.01)discard;gl_FragColor=vec4(cloudCol*v2,a);}`});
  const ms=[];for(let i=0;i<9;i++){const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=3;scene.add(m);ms.push(m)}
  return ms;
})();
function placeClouds(t){
  const drift=t*1.3,cx=camera.position.x-drift,cz=camera.position.z;
  const ox=Math.floor(cx/SPAN)*SPAN+drift-SPAN/2,oz=Math.floor(cz/SPAN)*SPAN-SPAN/2;
  let i=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)cloudMeshes[i++].position.set(ox+a*SPAN,CLOUDY,oz+b*SPAN);
}

// warm halo around lanterns and lamps at dusk and night
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,225,160,1)');g.addColorStop(.2,'rgba(255,195,115,.6)');g.addColorStop(1,'rgba(255,150,70,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const glowMat=new THREE.PointsMaterial({map:glowTex,size:3.4,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0});

// people: the world's armour-stand students, drawn as blocky figures
const peopleMat=new THREE.ShaderMaterial({uniforms:U,extensions:{derivatives:true},
  vertexShader:`attribute float part;attribute vec3 iShirt,iPants,iShoe,iSkin;varying vec3 vcol,vw;varying float vd;
void main(){vcol=part<.5?iSkin:part<1.5?vec3(.1,.08,.07):part<2.5?iShirt:part<3.5?iPants:part<4.5?iShoe:vec3(.06);
vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);vw=wp.xyz;vec4 mv=viewMatrix*wp;vd=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform vec3 fogc,light,sunDir,sunCol,ambCol;uniform float fogn,fogf;varying vec3 vcol,vw;varying float vd;
void main(){vec3 n=normalize(cross(dFdx(vw),dFdy(vw)));vec3 c=vcol*mix(ambCol,sunCol,max(dot(n,sunDir),0.))*light*(.82+.18*n.y);
gl_FragColor=vec4(mix(c,fogc,smoothstep(fogn,fogf,vd)),1.);}`});
function figure(sit){
  const B=[[-4,24,-4,4,32,4,0],[-4.3,29.5,-4.3,4.3,32.4,4.3,1],[-4.3,24,-4.3,4.3,32.4,-3.2,1],[-3,27,4,-1,28,4.25,5],[1,27,4,3,28,4.25,5],
    [-4,12,-2,4,24,2,2],[-8,12,-2,-4,24,2,2],[4,12,-2,8,24,2,2],[-8,12,-2,-4,13.5,2,0],[4,12,-2,8,13.5,2,0]];
  if(sit)B.push([-4,8,-2,0,12,8,3],[0,8,-2,4,12,8,3],[-4,0,6,0,8,10,3],[0,0,6,4,8,10,3],[-4,0,6,0,2,10.3,4],[0,0,6,4,2,10.3,4]);
  else B.push([-4,2,-2,0,12,2,3],[0,2,-2,4,12,2,3],[-4,0,-2.1,0,2,2.6,4],[0,0,-2.1,4,2,2.6,4]);
  const P=[],A=[],I=[];
  for(const b of B){const[x0,y0,z0,x1,y1,z1,pt]=b.map((v,i)=>i<6?v/16:v);
    const F=[[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],
      [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]];
    for(const f of F){const k=P.length/3;for(const p of f){P.push(...p);A.push(pt)}I.push(k,k+1,k+2,k,k+2,k+3)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('part',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);return g;
}
function buildPeople(list){
  const SK=[[.78,.53,.38],[.67,.44,.3],[.55,.35,.23],[.86,.66,.5]],rgbOf=(v,d)=>v==null?d:[(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];
  for(const sit of[0,1]){
    const L=list.filter(p=>p[7]===sit);if(!L.length)continue;
    const g=figure(sit),m=new THREE.InstancedMesh(g,peopleMat,L.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S=new THREE.Vector3();
    const cols={iShirt:[],iPants:[],iShoe:[],iSkin:[]};
    L.forEach((p,i)=>{E.set(0,-p[3]*Math.PI/180,0);Q.setFromEuler(E);const sc=p[8]?.5:.94;S.set(sc,sc,sc);V.set(p[0],p[1],p[2]);M.compose(V,Q,S);m.setMatrixAt(i,M);
      cols.iShirt.push(...rgbOf(p[4],[.92,.92,.9]));cols.iPants.push(...rgbOf(p[5],[.15,.18,.3]));cols.iShoe.push(...rgbOf(p[6],[.12,.1,.1]));cols.iSkin.push(...SK[(i*7+sit)%4])});
    for(const k in cols)g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(cols[k]),3));
    m.frustumCulled=false;scene.add(m);
  }
}

// signs: the world's text displays, drawn as lettering on the walls
const signMats=[];
async function buildSigns(list){
  try{await document.fonts.load('48px Silkscreen')}catch(e){}
  for(const s of list){
    const lines=s.t.split('\n'),fs=48,lh=58,cv=document.createElement('canvas'),x=cv.getContext('2d'),font=`${fs}px Silkscreen, "Courier New", monospace`;
    x.font=font;const w=Math.ceil(Math.max(...lines.map(l=>x.measureText(l).width)))+12;cv.width=w;cv.height=lines.length*lh+10;
    x.font=font;x.textAlign='center';x.textBaseline='top';x.fillStyle=s.c;lines.forEach((l,i)=>x.fillText(l,w/2,6+i*lh));
    const tex=new THREE.CanvasTexture(cv);tex.anisotropy=4;const k=0.25*s.s/lh;
    const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(cv.width*k,cv.height*k),m);
    mesh.position.set(s.p[0],s.p[1]+cv.height*k/2,s.p[2]);mesh.rotation.y=-s.yaw*Math.PI/180;mesh.renderOrder=2;scene.add(mesh);signMats.push(m);
  }
  applyTime();
}

const TIMES=[
  {name:'Day',sun:[.35,.8,.45],sunCol:[1.12,1.05,.92],amb:[.74,.8,.95],light:[1,1,1],top:0x3f7fdc,hor:0xbcdcf4,lamp:0,stars:0,moon:0,cloud:[1,1,1],sign:1},
  {name:'Sunset',sun:[-.88,.17,.32],sunCol:[1.45,.92,.6],amb:[.55,.56,.8],light:[.95,.88,.86],top:0x33407e,hor:0xf29a5c,lamp:.7,stars:.15,moon:0,cloud:[1.06,.72,.62],sign:.9},
  {name:'Night',sun:[.35,.75,-.45],sunCol:[.42,.5,.8],amb:[.19,.23,.4],light:[1,1,1],top:0x030714,hor:0x16244a,lamp:1,stars:1,moon:1,cloud:[.22,.25,.38],sign:.75},
];
let tod=0;
function applyTime(){
  const t=TIMES[tod];U.sunDir.value.set(...t.sun).normalize();U.sunCol.value.setRGB(...t.sunCol);U.ambCol.value.setRGB(...t.amb);U.light.value.setRGB(...t.light);
  U.skyTop.value.set(t.top);U.skyHor.value.set(t.hor);U.fogc.value.set(t.hor);renderer.setClearColor(t.hor);
  U.lamp.value=t.lamp;U.stars.value=t.stars;U.moon.value=t.moon;U.cloudCol.value.setRGB(...t.cloud);
  glowMat.opacity=t.lamp;glowMat.visible=t.lamp>0;for(const m of signMats)m.color.setScalar(t.sign);
  $('bNight').textContent=t.name;$('bNight').classList.toggle('on',tod>0);
}
