// ---------- Christmas on campus: snow, coloured lights, the KP tree, glow ----------
let festive=true;try{if(localStorage.getItem('nita-festive')==='0')festive=false}catch(e){}
const xmas=new THREE.Group();scene.add(xmas);
const XU={time:{value:0},cam:{value:new THREE.Vector3()},op:{value:1},fogn:U.fogn,fogf:U.fogf};
// gentle snow in a box that follows the camera
const snow=(()=>{const N=isTouch?1400:2600,P=new Float32Array(N*3),S=new Float32Array(N);for(let i=0;i<N*3;i++)P[i]=Math.random();for(let i=0;i<N;i++)S[i]=.6+Math.random()*.8;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('sz',new THREE.BufferAttribute(S,1));
  const m=new THREE.ShaderMaterial({uniforms:XU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float time;uniform vec3 cam;attribute float sz;varying float a;
void main(){vec3 B=vec3(90.,60.,90.);vec3 p=position;p.y=fract(p.y-time*.018*sz);p.x=fract(p.x+sin(time*.4+position.z*30.)*.004+time*.002);
vec3 w=cam+(fract(p-cam/B)-.5)*B;vec4 mv=viewMatrix*vec4(w,1.);float d=-mv.z;a=smoothstep(60.,8.,d)*smoothstep(.5,3.,d);gl_PointSize=min(sz*120./max(d,1.),9.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float op;varying float a;void main(){vec2 c=gl_PointCoord-.5;float r=length(c);if(r>.5)discard;gl_FragColor=vec4(vec3(1.,.97,.93)*smoothstep(.5,.1,r)*a*.75*op,1.);}`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=6;return p})();
xmas.add(snow);
// twinkling fairy lights: points with a colour and a phase
const fairyMat=new THREE.ShaderMaterial({uniforms:XU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`uniform float time,fogn,fogf;attribute vec3 col;attribute float ph;varying vec3 c;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float tw=.65+.35*sin(time*2.2+ph*6.283);c=col*tw*(1.-smoothstep(fogn*.8,fogf,-mv.z));gl_PointSize=clamp(130./-mv.z,2.5,30.)*(.8+.4*tw);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec3 c;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);if(r>.5)discard;float k=smoothstep(.5,0.,r);gl_FragColor=vec4(c*(k*k*1.4+smoothstep(.12,0.,r)),1.);}`});
const FAIRY=[[1,.25,.2],[1,.8,.3],[.3,.9,.4],[.35,.6,1],[1,.95,.85]];
function fairyPoints(pts,pal){const P=[],C=[],F=[];pts.forEach((p,i)=>{P.push(...p);const c=(pal||FAIRY)[(i*7+3)%(pal||FAIRY).length];C.push(...c);F.push(Math.random())});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('col',new THREE.Float32BufferAttribute(C,3));g.setAttribute('ph',new THREE.Float32BufferAttribute(F,1));
  const m=new THREE.Points(g,fairyMat);m.renderOrder=5;m.frustumCulled=false;return m}
function sag(a,b,n,drop){const out=[];for(let i=0;i<=n;i++){const t=i/n;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-drop*4*t*(1-t),a[2]+(b[2]-a[2])*t])}return out}
// a blocky Christmas tree with lights, ornaments, a star and presents
function xmasTree(x,y,z,H,big,keep){const g=new THREE.Group(),b=MB(),lights=[],tiers=Math.round(H/1.6),R=H*.34;
  b.box(x-.35,y,z-.35,x+.35,y+1.1,z+.35,0x5b3a22);
  for(let i=0;i<tiers;i++){const t=i/tiers,r=R*(1-t)+.35,y0=y+.9+i*(H-1.6)/tiers,h=(H-1.6)/tiers*1.15,c=i%2?0x1f6b3a:0x175a30;
    b.box(x-r,y0,z-r*.55,x+r,y0+h,z+r*.55,c);b.box(x-r*.55,y0,z-r,x+r*.55,y0+h,z+r,c);b.box(x-r*.82,y0+h*.35,z-r*.82,x+r*.82,y0+h,z+r*.82,i%2?0x1a6233:0x22733e);
    for(const sn of[[1,0],[-1,0],[0,1],[0,-1]])b.box(x+sn[0]*(r-.3)-.3*Math.abs(sn[1])-.2,y0+h-.08,z+sn[1]*(r-.3)-.3*Math.abs(sn[0])-.2,x+sn[0]*(r-.3)+.3*Math.abs(sn[1])+.2,y0+h+.04,z+sn[1]*(r-.3)+.3*Math.abs(sn[0])+.2,0xf4f7fb);
    const n=Math.round(10+r*9);for(let k=0;k<n;k++){const a=k/n*Math.PI*2+i,rr=r*(.85+.12*Math.random());lights.push([x+Math.cos(a)*rr,y0+h*(.25+.6*Math.random()),z+Math.sin(a)*rr*.95])}
  }
  const top=y+.9+H-1.6+.2;
  const st=MB();const s=H*.045;st.box(x-s*3,top+s,z-s*.6,x+s*3,top+s*3,z+s*.6,0xffd34d);st.box(x-s,top-s,z-s*.6,x+s,top+s*5,z+s*.6,0xffd34d);st.box(x-s*2,top,z-s*.6,x+s*2,top+s*4,z+s*.6,0xffe27a);
  const sm=st.mesh(glowMatB);g.add(sm);
  if(big){const cols=[0xd6312b,0x2a6fd6,0xf2b705,0x1f9e55,0xe8e8e8,0x7b3fd0];for(let k=0;k<14;k++){const a=k/14*Math.PI*2+.3,rr=R*.6+1.1+Math.random()*1.2,gx=x+Math.cos(a)*rr,gz=z+Math.sin(a)*rr,w=.35+Math.random()*.35,h=.3+Math.random()*.45,c=cols[k%6];
      b.box(gx-w,y,gz-w,gx+w,y+h,gz+w,c);b.box(gx-w-.01,y,gz-.06,gx+w+.01,y+h+.01,gz+.06,0xffd34d);b.box(gx-.06,y,gz-w-.01,gx+.06,y+h+.01,gz+w+.01,0xffd34d)}}
  const tm=b.mesh(litMat());g.add(tm);g.add(fairyPoints(lights));
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffd060,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));halo.position.set(x,top+s*2.5,z);halo.scale.setScalar(H*.55);g.add(halo);
  // the Knowledge Park tree is the Tree of NITA: it stays up even with the festive layer off
  (keep?scene:xmas).add(g);decor(g);return{top:[x,top+s*2.5,z]}}
function xmasSign(lines,x,y,z,yaw,w=7,h=1.6,gy=y-h/2-2.2){const q=textPlane(lines,{w,h,bg:'#7a1414',fg:'#ffe7a3',font:'48px Silkscreen, monospace',px:768});q.position.set(x,y,z);q.rotation.y=yaw;
  const g=new THREE.Group();g.add(q);const b=MB(),c=Math.cos(yaw),s=Math.sin(yaw);for(const k of[-1,1]){const px=x+c*k*(w/2-.3),pz=z-s*k*(w/2-.3);b.box(px-.08,gy,pz-.08,px+.08,y-h/2,pz+.08,0x3a2414)}
  g.add(b.mesh(litMat()));const pts=[];for(let i=0;i<=40;i++){const t=i/40-.5;pts.push([x+c*t*w,y+h/2+.08,z-s*t*w],[x+c*t*w,y-h/2-.08,z-s*t*w])}
  for(let i=0;i<=10;i++){const t=i/10-.5;pts.push([x+c*(-w/2-.04),y+t*h,z+s*(w/2+.04)],[x+c*(w/2+.04),y+t*h,z-s*(w/2+.04)])}
  g.add(fairyPoints(pts,[[1,.3,.25],[1,.85,.35],[.35,.95,.45]]));xmas.add(g);decor(g)}
// small trees by landmarks, placed once their area has loaded, on open flat ground near the spot
const XSPOTS=[[648,1636,66],[880,1236,75],[602,1262,75],[934,800,80],[1124,368,76],[1220,1236,80],[548,1228,76],[666,1204,78],[905,1094,76]];
function placeSmallTrees(){for(let i=XSPOTS.length-1;i>=0;i--){const[x0,z0,yh]=XSPOTS[i],k=tileKey(x0,z0);if(!k||!tiles.has(k))continue;XSPOTS.splice(i,1);
    let best=null;for(let r=0;r<=14&&!best;r+=2)for(let a=0;a<16&&!best;a++){const x=Math.round(x0+Math.cos(a/16*Math.PI*2)*r),z=Math.round(z0+Math.sin(a/16*Math.PI*2)*r),y=groundAt(x,z);
      if(y==null||Math.abs(y-yh)>3)continue;let ok=true;for(let dx=-1;dx<=1&&ok;dx++)for(let dz=-1;dz<=1&&ok;dz++){if(groundAt(x+dx,z+dz)!==y)ok=false;for(let h=0;h<7&&ok;h++)if(SOLID[getB(x+dx,y+h,z+dz)])ok=false}
      if(ok)best=[x+.5,y,z+.5]}
    if(best)xmasTree(best[0],best[1],best[2],5.5,false)}}
function buildXmas(){
  // Knowledge Park: the big tree, light strands from the star, a sign, lights on the fountain
  const T=xmasTree(578.5,74,1202.5,15,true,true);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,p=[578.5+Math.cos(a)*11,74.15,1202.5+Math.sin(a)*11];xmas.add(fairyPoints(sag(T.top,p,46,.8)))}
  const ring=[];for(let i=0;i<120;i++){const a=i/120*Math.PI*2;ring.push([571.5+Math.cos(a)*5.2,74.6,1233.5+Math.sin(a)*5.2])}xmas.add(fairyPoints(ring,[[1,.85,.4],[1,.95,.8]]));
  xmasSign(['MERRY CHRISTMAS','NIT AGARTALA'],571,77.2,1192,0,8,1.9,74);
  // the main gate gets a banner over the road
  xmasSign(['MERRY CHRISTMAS','& A HAPPY NEW YEAR'],656,70.5,1648,0,10,2.2,65);
  // the arena and the hall
  const v=VENUES.find(q=>q.k==='hoops');xmasTree(v.cx-17,v.y,v.cz+17,4.6,false);xmasTree(v.cx+17,v.y,v.cz+17,4.6,false);
  xmasTree(1168.5,75,309,4.5,false);xmasTree(1048.5,75,270,4.5,false);
  // strands of lights across the RNT ground stand and the pool
  const s=[];for(const z of[842,852,862])s.push(...sag([949,86,z],[958,86,z],24,.6));xmas.add(fairyPoints(s));
  const sp=[];for(let i=0;i<5;i++)sp.push(...sag([1058.5+i*5,80.5,280],[1058.5+i*5,80.5,333],70,1.2));const gl=[];gl.push(...sag([1101,77.8,350],[1163,77.8,350],80,.15));xmas.add(fairyPoints(gl));xmas.add(fairyPoints(sp,[[.35,.75,1],[.8,.95,1],[1,.85,.35]]));
  for(const c of xmas.children)if(c!==snow)decor(c);
  setFestive(festive)}
function setFestive(on){festive=on;xmas.visible=on;try{localStorage.setItem('nita-festive',on?'1':'0')}catch(e){}
  for(const c of chunks.values())if(c.g)c.g.material=on?glowMatF:glowMat;
  document.body.classList.toggle('festive',on);const b=$('bFest');if(b){b.classList.toggle('on',on)}
  if(bloom)bloom.enabled=on;applyTime()}
// lantern halos in festive colours: red, green, gold and warm white
const glowMatF=new THREE.PointsMaterial({map:glowTex,size:3.8,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,vertexColors:true});
function glowColours(arr){const n=arr.length/3,C=new Float32Array(n*3),pal=[[1,.35,.3],[.45,1,.5],[1,.85,.4],[1,.9,.75],[.55,.7,1]];
  for(let i=0;i<n;i++){const h=Math.abs(Math.floor(arr[i*3])*73856093^Math.floor(arr[i*3+2])*19349663)%5;C.set(pal[h],i*3)}return C}
// soft bloom on desktop: loaded from the three.js examples, skipped if anything fails
let composer=null,bloom=null;
async function setupBloom(){if(isTouch)return;
  const base='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
  const load=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=base+src;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
  try{for(const f of['shaders/CopyShader.js','shaders/LuminosityHighPassShader.js','postprocessing/EffectComposer.js','postprocessing/RenderPass.js','postprocessing/ShaderPass.js','postprocessing/UnrealBloomPass.js'])await load(f);
    const sz=renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt=renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget?new THREE.WebGLMultisampleRenderTarget(sz.x,sz.y,{format:THREE.RGBAFormat}):undefined;
    const c=new THREE.EffectComposer(renderer,rt);c.addPass(new THREE.RenderPass(scene,camera));
    bloom=new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.36,.35,.88);c.addPass(bloom);bloom.enabled=festive;
    c.setPixelRatio(renderer.getPixelRatio());c.setSize(innerWidth,innerHeight);composer=c;syncComposer=()=>{c.setPixelRatio(renderer.getPixelRatio());c.setSize(innerWidth,innerHeight)}}
  catch(e){composer=null;bloom=null}}
let indoor=0,indoorT=0;
function stepXmas(now){XU.time.value=now/1000;XU.cam.value.copy(camera.position);
  if(now-indoorT>400){indoorT=now;const p=camera.position;let roof=false;for(let y=Math.ceil(p.y)+1;y<p.y+40&&!roof;y++)if(getB(Math.floor(p.x),y,Math.floor(p.z)))roof=true;indoor=roof?1:0}
  XU.op.value+=(([.85,1,1.1][tod])*(1-indoor)-XU.op.value)*.08;
  if(arenaRibbon)arenaRibbon.offset.x=(now/1000*.02)%1;if(poolWater&&poolWater.material.map)poolWater.material.map.offset.x=(now/1000*.01)%1}
