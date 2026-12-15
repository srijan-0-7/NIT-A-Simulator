
// ---------- Lockdown: renderer ----------
// The building is drawn in its own three.js scene with one shader for every static surface. That shader
// adds pixel texture, floor patterns and the line-of-sight mask, so unseen parts of the building sink into
// darkness exactly like walls would hide them.
const lkv={scene:null,cam:null,M:null,avatars:new Map(),bodies:new Map(),fx:[],vis:null,uni:null,doorMesh:[],shake:0,camPos:new THREE.Vector3(),look:new THREE.Vector3()};
const LKH=1.75; // wall height
const LK_COL=[0xcafa46,0x43b3ff,0xff634e,0xb78aff,0xffc331,0x39efbb,0xff7fc8,0xf2f2f2,0x8a5a36,0x2c6e49],LK_CAP=[0x1e1615,0x844020,0xeeeef1,0xb3274a];
const LK_HEX=LK_COL.map(c=>'#'+c.toString(16).padStart(6,'0'));

// geometry builder with per-vertex colour and pattern id (0 plain, 1+ floor patterns), baked face shading
function lkGeo(){const P=[],C=[],A=[],I=[];const col=new THREE.Color();
 const quad=(a,b,c,d,hex,shade,pat=0)=>{col.setHex(hex);const k=P.length/3;P.push(...a,...b,...c,...d);for(let i=0;i<4;i++){C.push(col.r*shade,col.g*shade,col.b*shade);A.push(pat)}I.push(k,k+1,k+2,k,k+2,k+3)};
 const box=(x0,y0,z0,x1,y1,z1,hex,o={})=>{const s=o.s||[1,.5,.84,.84,.7,.7];
  if(!o.noTop)quad([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],o.top??hex,s[0],o.pat||0);
  if(o.bottom)quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],hex,s[1]);
  if(!o.f?.s)quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],hex,s[2]);
  if(!o.f?.n)quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],hex,s[3]);
  if(!o.f?.e)quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],hex,s[4]);
  if(!o.f?.w)quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],hex,s[5])};
 const cyl=(cx,y0,cz,r,h,hex,n=10)=>{for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2,sh=.7+.3*Math.cos(a0-.6);
   quad([cx+Math.cos(a0)*r,y0,cz+Math.sin(a0)*r],[cx+Math.cos(a1)*r,y0,cz+Math.sin(a1)*r],[cx+Math.cos(a1)*r,y0+h,cz+Math.sin(a1)*r],[cx+Math.cos(a0)*r,y0+h,cz+Math.sin(a0)*r],hex,sh);
   quad([cx,y0+h,cz],[cx+Math.cos(a1)*r,y0+h,cz+Math.sin(a1)*r],[cx+Math.cos(a0)*r,y0+h,cz+Math.sin(a0)*r],[cx,y0+h,cz],hex,1)}};
 const build=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  g.setAttribute('pat',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);g.computeBoundingSphere();return g};
 return{quad,box,cyl,build,get n(){return P.length}}}

function lkMaterial(extra={}){
 return new THREE.ShaderMaterial({uniforms:lkv.uni,vertexColors:true,transparent:!!extra.transparent,depthWrite:!extra.transparent,
  vertexShader:`attribute float pat;varying vec3 vC;varying vec3 vW;varying float vP;
   void main(){vC=color;vP=pat;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D uVis;uniform sampler2D uPool;uniform sampler2D uAO;uniform float uLights;uniform float uAlarm;uniform vec2 uSize;uniform float uAmb;uniform float uTime;uniform float uFlash;uniform float uAlpha;
   varying vec3 vC;varying vec3 vW;varying float vP;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   void main(){vec3 c=vC;vec2 q=floor(vW.xz*8.+vec2(vW.y*8.,0.));float n=h(q);
    c*=.93+.13*n;
    if(vP>.5){vec2 f=fract(vW.xz);float p=vP;
     if(p<1.5){float l=step(f.x,.035)+step(f.y,.035);c*=1.-.16*min(l,1.);}
     else if(p<2.5){float row=floor(vW.z*3.);float off=h(vec2(row,3.))*2.;float x=fract(vW.x*.5+off);c*=(.9+.18*h(vec2(floor(vW.x*.5+off),row)))*(1.-.22*step(fract(vW.z*3.),.06)-.18*step(x,.02));}
     else if(p<3.5){c*=.9+.2*h(floor(vW.xz*16.));}
     else if(p<4.5){c*=.95+.1*h(floor(vW.xz*3.));c*=1.-.08*step(.985,fract(vW.x))-.08*step(.985,fract(vW.z));}
     else if(p<5.5){float k=mod(floor(vW.x)+floor(vW.z),2.);c=mix(c,c*vec3(.55,.62,.75),k*.35);}
     else {c*=.96+.06*h(floor(vW.xz*4.));c*=1.-.1*step(fract(vW.x*.5),.03);}}
    vec2 uv=vec2(vW.x/uSize.x,vW.z/uSize.y);
    // ceiling light pools (warm or cool by room) and soft contact shadow where floors meet walls
    vec3 pool=texture2D(uPool,uv).rgb;float ao=vP>.5?texture2D(uAO,uv).r:1.;
    float hgt=clamp(vW.y/1.75,0.,1.);
    vec3 lit=mix(vec3(.55,.57,.66),pool*1.75,uLights)*(.66+.34*ao)*(.94+.14*hgt);
    c*=lit;
    c=mix(c,c*vec3(1.35,.45,.4),uAlarm*(.55+.45*sin(uTime*6.)));
    float v=texture2D(uVis,uv).r;
    vec3 dark=c*vec3(.16,.18,.26);
    c=mix(dark,c*uAmb,v)+uFlash*vec3(.6,.85,1.);
    gl_FragColor=vec4(c,uAlpha);}`})}

function lkBuildView(M){
 lkDisposeView();
 const sc=lkv.scene=new THREE.Scene();sc.background=new THREE.Color(0x05070d);
 lkv.cam=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.5,160);lkv.M=M;
 // visibility mask canvas (the shader samples it in world space)
 const S=6,cv=document.createElement('canvas');cv.width=M.W*S;cv.height=M.H*S;const ctx=cv.getContext('2d');
 const raw=document.createElement('canvas');raw.width=cv.width;raw.height=cv.height;
 const tex=new THREE.CanvasTexture(cv);tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
 lkv.vis={cv,ctx,raw,rctx:raw.getContext('2d'),tex,S,t:0};
 lkv.uni={uPool:{value:null},uAO:{value:null},uLights:{value:1},uAlarm:{value:0},uVis:{value:tex},uSize:{value:new THREE.Vector2(M.W,M.H)},uAmb:{value:1},uTime:{value:0},uFlash:{value:0},uAlpha:{value:1}};
 lkLightmaps(M);
 const mat=lkv.mat=lkMaterial();
 // floors
 const G=lkGeo(),at=M.at;
 const patOf={0:1,1:2,2:3,3:4,4:5,5:6};
 for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){const c=at(x,y);if(M.cell[c]!==1)continue;
  const r=M.room[c],st=LK_STYLE[r>=0?M.rooms[r].style:'hall'],pat=patOf[st[0]],col=st[0]===4&&(x+y)%2?st[2]:st[1];
  G.quad([x,0,y],[x,0,y+1],[x+1,0,y+1],[x+1,0,y],M.door[c]>=0?0x8d8f93:col,1,pat)}
 // walls with a skirting band and a dark cap; faces only where they meet floor
 const isW=(x,y)=>M.inside(x,y)&&M.cell[at(x,y)]===2;
 for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){if(!isW(x,y))continue;
  const f={n:isW(x,y-1)||!M.inside(x,y-1)||M.cell[at(x,y-1)]===0,s:isW(x,y+1)||!M.inside(x,y+1)||M.cell[at(x,y+1)]===0,
   w:isW(x-1,y)||!M.inside(x-1,y)||M.cell[at(x-1,y)]===0,e:isW(x+1,y)||!M.inside(x+1,y)||M.cell[at(x+1,y)]===0};
  G.box(x,0,y,x+1,.16,y+1,0x5b6068,{noTop:true,f});
  G.box(x,.16,y,x+1,LKH,y+1,0xdad5cb,{top:0x30343d,f,s:[1,.5,.88,.8,.72,.66]});
 }
 // door frames
 for(const d of M.doors){for(const c of [d.cells[0],d.cells[d.cells.length-1]]){const x=c%M.W,y=c/M.W|0;
   if(d.horiz){G.box(x===d.x?x:x+.88,0,y,x===d.x?x+.12:x+1,LKH,y+1,0x6d7584)}else G.box(x,0,y===d.y?y:y+.88,x+1,LKH,y===d.y?y+.12:y+1,0x6d7584)}
  if(d.horiz)G.box(d.x,LKH-.25,d.y,d.x+d.w,LKH,d.y+1,0x6d7584);else G.box(d.x,LKH-.25,d.y,d.x+1,LKH,d.y+d.h,0x6d7584)}
 for(const p of M.props)lkProp(G,p,M);
 lkWallDecor(G,M);
 // task consoles, vents, switchboard, meltdown consoles
 for(const t of M.tasks)lkConsole(G,t.x,t.y,M,0x2a7fff);
 lkConsole(G,M.lights.x,M.lights.y,M,0xffc331,true);
 for(const c of M.meltdown)lkConsole(G,c.x,c.y,M,0xff4d4d,true);
 for(const v of M.vents){G.box(v.x-.45,0,v.y-.45,v.x+.45,.04,v.y+.45,0x2a2d33);for(let i=0;i<4;i++)G.box(v.x-.38,.04,v.y-.36+i*.2,v.x+.38,.06,v.y-.28+i*.2,0x5d636c)}
 const mesh=new THREE.Mesh(G.build(),mat);mesh.matrixAutoUpdate=false;sc.add(mesh);lkv.static=mesh;
 lkDust(M);
 // sliding door panels (shown while a room is locked)
 lkv.doorMesh=M.doors.map(d=>{const g=lkGeo();if(d.horiz)g.box(0,0,.42,d.w,LKH-.26,.58,0x9aa3b2,{s:[1,.5,.9,.9,.75,.75]});else g.box(.42,0,0,.58,LKH-.26,d.h,0x9aa3b2,{s:[1,.5,.9,.9,.75,.75]});
  for(let i=0;i<(d.horiz?d.w:d.h);i++){if(d.horiz)g.box(i+.45,.7,.40,i+.55,.9,.6,0xff4d4d);else g.box(.4,.7,i+.45,.6,.9,i+.55,0xff4d4d)}
  const m=new THREE.Mesh(g.build(),mat);m.position.set(d.x,LKH,d.y);m.visible=false;sc.add(m);return m});
 // markers for my tasks, pulsing rings
 const ringGeo=new THREE.RingGeometry(.42,.56,24);ringGeo.rotateX(-Math.PI/2);
 lkv.ringMat=new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.8,depthWrite:false});
 lkv.rings=M.tasks.map(t=>{const r=new THREE.Mesh(ringGeo,lkv.ringMat);r.position.set(t.x,.03,t.y);r.visible=false;sc.add(r);return r});
 lkv.alertMat=new THREE.MeshBasicMaterial({color:0xff4d4d,transparent:true,opacity:.8,depthWrite:false});
 lkv.alerts=[M.lights,...M.meltdown].map(t=>{const r=new THREE.Mesh(ringGeo,lkv.alertMat);r.position.set(t.x,.03,t.y);r.visible=false;sc.add(r);return r});
 lkv.ventLids=M.vents.map(v=>{const g=lkGeo();g.box(-.45,0,-.45,.45,.05,.45,0x7a818c);const m=new THREE.Mesh(g.build(),mat);m.position.set(v.x,.04,v.y);sc.add(m);return m});
 lkv.outline=new THREE.MeshBasicMaterial({color:0x07080c,side:THREE.BackSide});
 lkv.shadowMat=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false});lkv.shadowGeo=new THREE.CircleGeometry(.34,16);lkv.shadowGeo.rotateX(-Math.PI/2);
 lkv.iceMat=new THREE.MeshBasicMaterial({color:0x9fe6ff,transparent:true,opacity:.42,depthWrite:false});
 lkv.iceEdge=new THREE.LineBasicMaterial({color:0xe8fbff,transparent:true,opacity:.8});
}
// Ceiling lights per room: warm in canteens, offices and reading rooms, cool in labs and server rooms,
// strip lights down corridors. Plus a soft shadow where floors meet walls.
function lkLightmaps(M){const S=8,W=M.W*S,H=M.H*S,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
 const pc=mk(),p=pc.getContext('2d'),ac=mk(),a=ac.getContext('2d');
 p.fillStyle='rgb(112,116,130)';p.fillRect(0,0,W,H);p.globalCompositeOperation='lighter';
 const tone={canteen:[255,200,140],office:[255,205,150],reading:[255,196,130],conference:[255,214,170],drawing:[255,220,175],reception:[255,222,180],library:[255,206,150],
  lab:[180,210,255],server:[140,190,255],xerox:[205,225,255],electric:[200,215,235],class:[240,235,220],seminar:[255,215,170],store:[190,175,150],workshop:[225,225,215]};
 const lamp=(x,y,r,[R,G,B],k=1)=>{const g=p.createRadialGradient(x*S,y*S,0,x*S,y*S,r*S);g.addColorStop(0,`rgba(${R},${G},${B},${.95*k})`);g.addColorStop(.55,`rgba(${R},${G},${B},${.38*k})`);g.addColorStop(1,`rgba(${R},${G},${B},0)`);p.fillStyle=g;p.fillRect((x-r)*S,(y-r)*S,2*r*S,2*r*S)};
 for(const r of M.rooms){const t=tone[r.style]||[230,230,225],nx=Math.max(1,Math.round(r.w/6)),ny=Math.max(1,Math.round(r.h/6));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)lamp(r.x+(i+.5)*r.w/nx,r.y+(j+.5)*r.h/ny,Math.max(4,Math.min(r.w/nx,r.h/ny)*.85),t,r.style==='store'?.6:1)}
 for(const h of M.halls){const along=h.w>h.h,n=Math.max(1,Math.round((along?h.w:h.h)/7));for(let i=0;i<n;i++){const x=along?h.x+(i+.5)*h.w/n:h.x+h.w/2,y=along?h.y+h.h/2:h.y+(i+.5)*h.h/n;lamp(x,y,3.6,[225,235,255],.85)}}
 a.fillStyle='#000';a.fillRect(0,0,W,H);a.fillStyle='#fff';for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++)if(M.cell[M.at(x,y)]===1&&!M.solid[M.at(x,y)])a.fillRect(x*S,y*S,S,S);
 const ab=mk(),b=ab.getContext('2d');b.filter='blur(5px)';b.drawImage(ac,0,0);
 const tex=c=>{const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t};
 lkv.uni.uPool.value=tex(pc);lkv.uni.uAO.value=tex(ab)}
// windows in outside walls and posters on inside walls
function lkWallDecor(G,M){const wall=(x,y)=>M.inside(x,y)&&M.cell[M.at(x,y)]===2,out=(x,y)=>!M.inside(x,y)||M.cell[M.at(x,y)]===0,floor=(x,y)=>M.inside(x,y)&&M.cell[M.at(x,y)]===1;
 const posters=[0xc62828,0x1e63c9,0xf2b705,0x2e7d32,0x8e44ad,0xf57c00,0xe0e0e0];let k=0;
 for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){if(!wall(x,y))continue;
  for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){if(!floor(x+dx,y+dy))continue;k++;
   const outside=out(x-dx,y-dy);const fx=x+.5+dx*.51,fy=y+.5+dy*.51,sx=dy?.36:.02,sy=dx?.36:.02;
   if(outside&&k%3!==0){G.box(fx-(dy?.4:.02),.55,fy-(dx?.4:.02),fx+(dy?.4:.02),1.45,fy+(dx?.4:.02),0x2b4a7a,{s:[1.2,1,1.25,1.25,1.25,1.25]});
    G.box(fx-(dy?.42:.03),.98,fy-(dx?.42:.03),fx+(dy?.42:.03),1.02,fy+(dx?.42:.03),0x8a95a6)}
   else if(!outside&&M.room[M.at(x+dx,y+dy)]>=0&&(x*7+y*13)%9===0){const c=posters[(x+y)%posters.length];G.box(fx-sx,.75,fy-sy,fx+sx,1.25,fy+sy,c);G.box(fx-sx*.7,1.05,fy-sy*.7,fx+sx*.7,1.12,fy+sy*.7,0xf4f4ef)}}}}
function lkConsole(G,x,y,M,glow,wall){
 // put the console against the nearest wall so the player can stand at the marked spot
 let best=[0,-1],bd=9;for(const[dx,dy]of[[0,-1],[-1,0],[1,0],[0,1]]){for(let k=1;k<3;k++){const c=M.at((x+dx*k)|0,(y+dy*k)|0);if(M.cell[c]===2&&k<bd){bd=k;best=[dx,dy]}}}
 const cx=x+best[0]*(bd-.62),cy=y+best[1]*(bd-.62);
 G.box(cx-.32,0,cy-.32,cx+.32,.9,cy+.32,0x3b4350);G.box(cx-.36,.9,cy-.36,cx+.36,1.02,cy+.36,0x232830);
 G.box(cx-.26,1.02,cy-.26,cx+.26,1.08,cy+.26,glow,{s:[1.4,1,1.2,1.2,1.2,1.2]})}
function lkProp(G,p,M){const{k,x,y,w,h}=p,X=x+w,Y=y+h,wood=0x8b5a33,dk=0x2b2f36,mt=0x8d949e;
 const leg=(a,b,top)=>G.box(a,0,b,a+.08,top,b+.08,dk);
 switch(k){
  case 'mtable':{G.box(x+.1,.72,y+.1,X-.1,.84,Y-.1,0x6b3f24);for(const[a,b]of[[x+.2,y+.2],[X-.3,y+.2],[x+.2,Y-.3],[X-.3,Y-.3]])leg(a,b,.72);
   G.cyl(x+w/2,.84,y+h/2,.32,.12,0xd9d9d9,14);G.cyl(x+w/2,.96,y+h/2,.22,.1,0xe02b2b,14);break}
  case 'pcdesk':{G.box(x+.05,.74,y+.15,X-.05,.82,Y-.25,0xb9c1c9);leg(x+.1,y+.2,.74);leg(X-.18,y+.2,.74);
   for(let i=0;i<2;i++){const cx=x+.5+i;G.box(cx-.28,.82,y+.2,cx+.28,1.22,y+.26,dk);G.box(cx-.24,.86,y+.265,cx+.24,1.18,y+.27,0x5ab8ff,{s:[1.3,1,1.3,1.3,1.3,1.3]});G.box(cx-.2,.82,y+.4,cx+.2,.85,y+.55,0x40454d);
    G.box(cx-.2,.4,Y-.05,cx+.2,.46,Y+.3,0x2f5aa8);G.box(cx-.2,.46,Y+.22,cx+.2,.95,Y+.3,0x2f5aa8)}break}
  case 'rack':{G.box(x+.08,0,y+.08,X-.08,1.95,Y-.08,0x1d2128);for(let i=0;i<9;i++){G.box(X-.1,.2+i*.19,y+.2,X-.07,.26+i*.19,Y-.2,i%3?0x3ce07a:0x4aa3ff,{s:[1.4,1.4,1.4,1.4,1.4,1.4]})}break}
  case 'counter':{G.box(x,0,y+.05,X,.95,Y-.05,0xa38a6b);G.box(x-.03,.95,y,X+.03,1.02,Y,0xe9e2d4);break}
  case 'ctable':{G.box(x+.3,.7,y+.3,X-.3,.78,Y-.3,0xefe8da);G.box(x+.9,0,y+.9,X-.9,.7,Y-.9,dk);
   for(const[a,b]of[[x+.05,y+.85],[X-.45,y+.85],[x+.85,y+.05],[x+.85,Y-.45]])G.box(a,0,b,a+.4,.46,b+.4,0xd2482f);break}
  case 'bigdesk':{G.box(x,.74,y+.1,X,.84,Y-.1,wood);G.box(x+.05,0,y+.15,x+.6,.74,Y-.15,0x6b4426);G.box(X-.6,0,y+.15,X-.05,.74,Y-.15,0x6b4426);
   G.box(x+1.1,.84,y+.2,x+1.8,.88,y+.65,0x30343c);G.box(x+1.15,.88,y+.2,x+1.75,1.2,y+.24,0x30343c);G.box(x+.3,.84,y+.3,x+.8,.86,y+.7,0xf2f2ee);
   G.box(x+1.15,0,Y+.05,x+1.85,.5,Y+.6,0x1f2228);G.box(x+1.15,.5,Y+.45,x+1.85,1.15,Y+.6,0x1f2228);break}
  case 'cabinet':{G.box(x+.1,0,y+.1,X-.1,1.5,Y-.1,0x8f98a3);for(let i=0;i<3;i++)G.box(x+.12,.3+i*.45,Y-.11,X-.12,.33+i*.45,Y-.09,0x5d646d);break}
  case 'plant':{G.box(x+.3,0,y+.3,X-.3,.42,Y-.3,0xb5532f);G.box(x+.18,.42,y+.18,X-.18,.95,Y-.18,0x2f8a3e);G.box(x+.28,.95,y+.28,X-.28,1.25,Y-.28,0x3fa34d);break}
  case 'sofa':{G.box(x+.05,0,y+.15,X-.05,.45,Y-.05,0x47607c);G.box(x+.05,.45,Y-.3,X-.05,.95,Y-.05,0x3d5470);break}
  case 'bench':{G.box(x+.05,.7,y+.05,X-.05,.78,y+.6,0xa77a4e);leg(x+.1,y+.1,.7);leg(X-.18,y+.1,.7);G.box(x+.05,.4,y+.75,X-.05,.46,Y+.05,0x8c6340);break}
  case 'board':{G.box(x,.7,y-.06,X,1.55,y+.02,0xf6f6f2);G.box(x-.05,.65,y-.08,X+.05,.7,y+.06,0x9aa0a8);break}
  case 'stage':{G.box(x,0,y,X,.1,Y,0x6b4a2e,{pat:2});break}
  case 'seats':{for(let i=x;i<X;i++){G.box(i+.12,0,y+.15,i+.88,.42,Y-.1,0x8e2b35);G.box(i+.12,.42,Y-.28,i+.88,.95,Y-.1,0x8e2b35)}break}
  case 'crate':{const s=.4+((x*7+y*3)%3)*.15;G.box(x+.08,0,y+.08,X-.08,s+.4,Y-.08,0xb88a55);G.box(x+.08,s+.38,y+.08,X-.08,s+.42,Y-.08,0x8a6238);break}
  case 'panel':{G.box(x+.15,.5,y-.1,X-.15,1.4,y+.18,0x7f8994);G.box(x+.3,1.1,y+.18,X-.3,1.25,y+.2,0xffcf33);break}
  case 'generator':{G.box(x+.1,0,y+.1,X-.1,1.1,Y-.1,0x4e6a4f);G.box(x+.3,1.1,y+.3,x+.7,1.5,y+.7,0x2f3238);G.box(X-.6,.3,Y-.12,X-.2,.8,Y-.08,0xffcf33);break}
  case 'shelf':{G.box(x+.05,0,y,X-.05,1.9,Y,0x5c3a20);
   for(let r=0;r<4;r++)for(let i=0;i<h*4;i++){const c=[0xb03a2e,0x2e6db0,0x2e8b57,0xd4a017,0x6c3483,0xe67e22][(i*7+r*3+x)%6];
    G.box(x-.02,.15+r*.45,y+i*.25+.02,X+.02,.15+r*.45+.32+((i+r)%3)*.03,y+i*.25+.22,c,{s:[1,.5,.85,.85,.95,.95]})}break}
  case 'rtable':{G.box(x+.1,.72,y+.1,X-.1,.8,Y-.1,0x7a4a2a);leg(x+.2,y+.2,.72);leg(X-.28,y+.2,.72);leg(x+.2,Y-.28,.72);leg(X-.28,Y-.28,.72);
   G.box(x+.6,.8,y+.6,x+.72,1.1,y+.72,0x2f6e3a);G.box(x+.5,1.1,y+.5,x+.85,1.2,y+.85,0xffe08a,{s:[1.5,1,1.3,1.3,1.3,1.3]});break}
  case 'copier':{G.box(x+.08,0,y+.1,X-.08,1.0,Y-.05,0xd6d8db);G.box(x+.15,1.0,y+.15,X-.15,1.08,Y-.15,0x6b7380);G.box(x+.2,.6,Y-.06,X-.2,.66,Y+.12,0xf5f5f5);break}
  case 'paper':{G.box(x+.25,0,y+.25,X-.25,.55,Y-.25,0xf2f1ea);break}
  case 'draft':{G.box(x+.05,.82,y+.05,X-.05,.9,Y-.05,0xe9e4d6);leg(x+.1,y+.1,.82);leg(X-.18,y+.1,.82);leg(x+.1,Y-.18,.82);leg(X-.18,Y-.18,.82);G.box(x+.4,.9,y+.3,x+1.2,.92,y+.7,0xffffff);break}
  case 'machine':{G.box(x+.1,0,y+.1,X-.1,.5,Y-.1,0x3f5f8a);G.box(x+.2,.5,y+.2,x+.4,2.0,y+.4,mt);G.box(X-.4,.5,Y-.4,X-.2,2.0,Y-.2,mt);G.box(x+.15,1.6,y+.15,X-.15,1.8,Y-.15,0x3f5f8a);G.box(x+.8,.5,y+.8,X-.8,1.0,Y-.8,0xffcf33);break}
  case 'tank':{G.cyl(x+w/2,0,y+h/2,.8,1.3,0x7fa7c9,14);G.cyl(x+w/2,1.3,y+h/2,.6,.08,0x3d6f9e,14);break}
  case 'tripod':{for(const a of[0,2.1,4.2])G.box(x+.5+Math.cos(a)*.25-.03,0,y+.5+Math.sin(a)*.25-.03,x+.5+Math.cos(a)*.25+.03,1.0,y+.5+Math.sin(a)*.25+.03,0xc9a24a);G.box(x+.35,1.0,y+.35,x+.65,1.25,y+.65,0xe8c64a);break}
 }}

// ---------- avatars ----------
function lkAvatar(p){const obj=mkPlayer(LK_COL[p.c%LK_COL.length],0x18203c,'none',{cap:LK_CAP[p.h%4]});scene.remove(obj);obj.scale.setScalar(1.05);
 const label=textPlane(p.n,{w:2.6,h:.48,bg:'rgba(8,11,20,.55)',font:'700 46px Px, Arial',bg:null});label.position.y=2.45;label.renderOrder=8;label.material.depthTest=false;obj.add(label);
 const sh=new THREE.Mesh(lkv.shadowGeo,lkv.shadowMat);sh.position.y=.02;obj.add(sh);
 // a dark outline: each body part's geometry again, slightly larger about its own centre, inside out
 const parts=[];obj.traverse(q=>{if(q.isMesh&&q!==label&&q!==sh)parts.push(q)});
 for(const q of parts){q.geometry.computeBoundingBox();const c=new THREE.Vector3();q.geometry.boundingBox.getCenter(c);const o=new THREE.Mesh(q.geometry,lkv.outline);o.scale.setScalar(1.09);o.position.copy(c).multiplyScalar(-.09);o.userData.outline=1;q.add(o)}
 lkv.scene.add(obj);return{obj,label,x:p.x,y:p.y,d:p.d,phase:Math.random()*6,ghost:null,alpha:1,venting:0}}
function lkGhostOf(a,p){if(a.ghost)return a.ghost;const o=mkPlayer(LK_COL[p.c%LK_COL.length],0x18203c,'none',{cap:LK_CAP[p.h%4],ghost:true});scene.remove(o);o.scale.setScalar(1.05);lkv.scene.add(o);a.ghost=o;return o}
function lkIce(b){const g=new THREE.Group();const o=mkPlayer(LK_COL[b.c%LK_COL.length],0x18203c,'none',{cap:LK_CAP[b.h%4]});scene.remove(o);o.scale.setScalar(.86);
 o.rotation.z=.08;o.userData.arm.rotation.x=2.4;o.userData.armL.rotation.x=1.2;g.add(o);
 const box=new THREE.BoxGeometry(1.05,1.85,.95);const ice=new THREE.Mesh(box,lkv.iceMat);ice.position.y=.92;ice.renderOrder=6;g.add(ice);
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(box),lkv.iceEdge);edge.position.y=.92;g.add(edge);
 for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(.12,.06,.12),lkv.iceMat);s.position.set(Math.cos(i*1.3)*.8,.03,Math.sin(i*1.3)*.7);g.add(s)}
 g.position.set(b.x,0,b.y);lkv.scene.add(g);return g}
function lkBurst(x,y,color=0xbff2ff,n=26){const geo=new THREE.BoxGeometry(.1,.1,.1),mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:1});
 const parts=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(geo,mat);m.position.set(x,1,y);m.userData.v=new THREE.Vector3((Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*5);lkv.scene.add(m);parts.push(m)}
 lkv.fx.push({parts,mat,geo,t:0,life:1.1})}

// line-of-sight mask: cast rays on the grid, fill the polygon with a soft edge, blur
function lkDrawVision(px,py,r,all){lkv.visP={px,py,r,all};const V=lkv.vis,M=lkv.M,S=V.S,c=V.rctx,W=V.raw.width,H=V.raw.height;
 c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,W,H);
 if(all){c.fillStyle='#fff';c.fillRect(0,0,W,H)}
 else{const locked=lkClient.view?.dl||{},T=lkClient.view?.t||0;
  const block=(x,y)=>{if(!M.inside(x,y))return true;const k=M.at(x,y);if(M.cell[k]!==1)return true;const d=M.door[k];return d>=0&&locked[d]>T};
  const pts=[],N=300;
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);let x=px,y=py,dist=0;
   let cx=Math.floor(x),cy=Math.floor(y);const sx=dx>0?1:-1,sy=dy>0?1:-1,tdx=Math.abs(1/dx),tdy=Math.abs(1/dy);
   let tx=(dx>0?cx+1-x:x-cx)*tdx,ty=(dy>0?cy+1-y:y-cy)*tdy;
   while(dist<r){if(tx<ty){dist=tx;tx+=tdx;cx+=sx}else{dist=ty;ty+=tdy;cy+=sy}if(block(cx,cy)){dist+=.55;break}}
   dist=Math.min(dist,r);pts.push(px+dx*dist,py+dy*dist)}
  const gr=c.createRadialGradient(px*S,py*S,r*S*.55,px*S,py*S,r*S);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#000');
  c.fillStyle=gr;c.beginPath();c.moveTo(pts[0]*S,pts[1]*S);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i]*S,pts[i+1]*S);c.closePath();c.fill()}
 const o=V.ctx;o.clearRect(0,0,W,H);o.filter='blur(2.5px)';o.drawImage(V.raw,0,0);o.filter='none';V.tex.needsUpdate=true}

function lkDust(M){const N=500,P=new Float32Array(N*3);for(let i=0;i<N;i++){const r=M.rooms[i%M.rooms.length];P[i*3]=r.x+Math.random()*r.w;P[i*3+1]=.3+Math.random()*1.6;P[i*3+2]=r.y+Math.random()*r.h}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
 const m=new THREE.ShaderMaterial({uniforms:{uT:lkv.uni.uTime,uMe:{value:new THREE.Vector3()},uL:lkv.uni.uLights},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`uniform float uT;uniform vec3 uMe;varying float a;void main(){vec3 p=position;p.y+=sin(uT*.6+position.x*1.7)*.18;p.x+=sin(uT*.3+position.z)*.25;
   vec4 mv=modelViewMatrix*vec4(p,1.);a=smoothstep(7.,2.,distance(p.xz,uMe.xz));gl_PointSize=3.;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uL;varying float a;void main(){vec2 q=gl_PointCoord-.5;if(length(q)>.5)discard;gl_FragColor=vec4(vec3(1.,.95,.85)*a*.35*uL,1.);}`});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;lkv.scene.add(pts);lkv.dust=m}
function lkDisposeView(){if(!lkv.scene)return;lkv.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==lkv.mat){const m=o.material;if(m.map)m.map.dispose();m.dispose?.()}});
 lkv.mat?.dispose();lkv.vis?.tex.dispose();lkv.scene=null;lkv.avatars.clear();lkv.bodies.clear();lkv.fx=[];lkv.M=null}

// one frame: sync objects with the latest view, animate, position the camera, render
function lkRender(now,dt){const V=lkClient.view,M=lkv.M;if(!V||!M)return;
 const me=V.pl.find(p=>p.id===lkClient.me),dead=me&&!me.a,meeting=V.ph==='meeting'||V.ph==='eject';
 lkv.uni.uTime.value=now/1000;
 // avatars
 const seen=new Set();
 for(const p of V.pl){if(p.l)continue;let a=lkv.avatars.get(p.id);if(!a){a=lkAvatar(p);lkv.avatars.set(p.id,a)}seen.add(p.id);
  const mine=p.id===lkClient.me,tx=mine&&lkClient.local?lkClient.local.x:p.x,ty=mine&&lkClient.local?lkClient.local.y:p.y;
  const far=Math.hypot(tx-a.x,ty-a.y)>3;
  if(far||meeting){a.x=tx;a.y=ty}else{const k=1-Math.exp(-dt*(mine?30:12));a.x+=(tx-a.x)*k;a.y+=(ty-a.y)*k}
  const dir=mine&&lkClient.local?lkClient.local.d:p.d;let dd=dir-a.d;dd=Math.atan2(Math.sin(dd),Math.cos(dd));a.d+=dd*Math.min(1,dt*14);
  const moving=(mine&&lkClient.local?lkClient.local.m:p.m)&&!meeting;
  // who can I see? ghosts are only visible to ghosts; living players only inside my line of sight
  const ghostP=!p.a&&!p.ej,visibleLOS=mine||dead||lkVisibleAt(a.x,a.y);
  const inDuct=mine&&(V.me?.vent??-1)>=0,showAlive=p.a&&!p.hid&&!inDuct&&visibleLOS,showGhost=ghostP&&dead&&!mine?true:(mine&&ghostP);
  a.obj.visible=showAlive||(meeting&&p.a);
  if(ghostP){const go=lkGhostOf(a,p);go.visible=showGhost&&!meeting;go.position.set(a.x,.25+Math.sin(now/400+a.phase)*.12,a.y);go.rotation.y=Math.PI/2-a.d;}
  else if(a.ghost)a.ghost.visible=false;
  if(a.venting>0){a.venting-=dt;a.obj.scale.setScalar(1.05*Math.max(.05,Math.min(1,Math.abs(a.venting-.2)/.2)))}else a.obj.scale.setScalar(1.05);
  a.obj.position.set(a.x,0,a.y);a.obj.rotation.y=Math.PI/2-a.d;
  if(moving){a.phase+=dt*11;a.obj.userData.arm.rotation.x=Math.sin(a.phase)*.7;a.obj.userData.armL.rotation.x=-Math.sin(a.phase)*.7;a.obj.position.y=Math.abs(Math.sin(a.phase))*.06}
  else{a.obj.userData.arm.rotation.x*=.8;a.obj.userData.armL.rotation.x*=.8}
  a.label.visible=a.obj.visible;a.label.quaternion.copy(a.obj.quaternion).invert().multiply(lkv.cam.quaternion);
  if(a.ghost&&a.ghost.visible){a.ghost.userData.arm.rotation.x=-.4;a.ghost.userData.armL.rotation.x=-.4}
  // impostors see each other's names in red
  const red=p.r==='impostor'&&me?.r==='impostor';if(a.red!==red){a.red=red;const t=textPlane(p.n,{w:2.2,h:.4,font:'700 46px Px, Arial',bg:null,fg:red?'#ff5a4e':'#ffffff'});a.label.material.map.dispose();a.label.material.map=t.material.map;a.label.material.needsUpdate=true}
 }
 for(const[id,a]of lkv.avatars)if(!seen.has(id)){a.obj.visible=false;if(a.ghost)a.ghost.visible=false}
 // ice blocks
 const bodyIds=new Set(V.bo.map(b=>b.id));
 for(const b of V.bo){let o=lkv.bodies.get(b.id);if(!o){o=lkIce(b);lkv.bodies.set(b.id,o)}o.visible=dead||lkVisibleAt(b.x,b.y)}
 for(const[id,o]of lkv.bodies)if(!bodyIds.has(id)){lkv.scene.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose()});lkv.bodies.delete(id)}
 // doors, task rings, alerts
 M.doors.forEach((d,i)=>{const m=lkv.doorMesh[i],shut=(V.dl[i]||0)>V.t;const target=shut?0:LKH;m.position.y+=(target-m.position.y)*Math.min(1,dt*10);m.visible=m.position.y<LKH-.02});
 const mine=new Set();if(V.me&&me?.r==='student')for(const it of V.me.items)if(it.k<it.s.length)mine.add(it.s[it.k]);
 lkv.rings.forEach((r,i)=>{r.visible=mine.has(i)&&!meeting;r.scale.setScalar(1+Math.sin(now/260)*.08)});
 lkv.ringMat.opacity=.55+Math.sin(now/260)*.25;
 const sab=V.sab;lkv.alerts[0].visible=sab?.k==='lights';lkv.alerts[1].visible=lkv.alerts[2].visible=sab?.k==='meltdown';lkv.alertMat.opacity=.5+Math.sin(now/150)*.4;
 // lighting: dim during Lights Out, red pulse during a meltdown
 const dark=sab?.k==='lights'&&me?.r!=='impostor'&&!dead;lkv.uni.uAmb.value+=((dark?.55:1)-lkv.uni.uAmb.value)*Math.min(1,dt*3);
 lkv.uni.uFlash.value=Math.max(0,lkv.uni.uFlash.value-dt*1.8);
 lkv.uni.uLights.value+=((sab?.k==='lights'?0:1)-lkv.uni.uLights.value)*Math.min(1,dt*(sab?.k==='lights'?6:2));
 lkv.uni.uAlarm.value+=((sab?.k==='meltdown'?.5:0)-lkv.uni.uAlarm.value)*Math.min(1,dt*3);
 if(lkv.dust)lkv.dust.uniforms.uMe.value.set(lkClient.local?.x??M.table.x,0,lkClient.local?.y??M.table.y);
 // vision mask at 30 Hz
 lkv.vis.t-=dt;if(lkv.vis.t<=0){lkv.vis.t=1/30;const px=lkClient.local?.x??me?.x??M.table.x,py=lkClient.local?.y??me?.y??M.table.y;
  const r=!me?99:me.r==='impostor'?LK.SEE_IMP:dark?LK.SEE_DARK:LK.SEE;lkDrawVision(px,py,r,dead||meeting||!me||V.ph==='over')}
 // effects
 for(let i=lkv.fx.length-1;i>=0;i--){const f=lkv.fx[i];f.t+=dt;for(const m of f.parts){m.userData.v.y-=9.8*dt;m.position.addScaledVector(m.userData.v,dt);if(m.position.y<.05){m.position.y=.05;m.userData.v.multiplyScalar(.5)}}
  f.mat.opacity=Math.max(0,1-f.t/f.life);if(f.t>f.life){for(const m of f.parts)lkv.scene.remove(m);f.geo.dispose();f.mat.dispose();lkv.fx.splice(i,1)}}
 // camera: follow me; meetings frame the table
 const fx=meeting?M.table.x:(lkClient.local?.x??me?.x??M.table.x),fy=meeting?M.table.y:(lkClient.local?.y??me?.y??M.table.y);
 const zoom=(meeting?1.25:1)*(innerWidth<innerHeight?.72:1),tgt=new THREE.Vector3(fx,0,fy+.6);
 lkv.look.lerp(tgt,1-Math.exp(-dt*(meeting?3:9)));
 lkv.shake=Math.max(0,lkv.shake-dt*2);const sx=(Math.random()-.5)*lkv.shake*.6,sy=(Math.random()-.5)*lkv.shake*.6;
 lkv.cam.position.set(lkv.look.x+sx,16*zoom,lkv.look.z+10.5*zoom+sy);lkv.cam.lookAt(lkv.look.x+sx,0,lkv.look.z-.4+sy);
 lkv.cam.aspect=innerWidth/innerHeight;lkv.cam.fov=innerWidth<innerHeight?58:40;lkv.cam.updateProjectionMatrix();
 renderer.render(lkv.scene,lkv.cam);
}
// is a world point inside my current vision? Same rule as the mask: within range and not behind a wall.
function lkVisibleAt(x,y){const q=lkv.visP;if(!q||q.all)return true;if(Math.hypot(x-q.px,y-q.py)>q.r)return false;
 const M=lkv.M,locked=lkClient.view?.dl||{},T=lkClient.view?.t||0,d=Math.hypot(x-q.px,y-q.py),n=Math.ceil(d*3);
 for(let i=1;i<n;i++){const X=q.px+(x-q.px)*i/n,Y=q.py+(y-q.py)*i/n,k=M.at(X|0,Y|0);if(M.cell[k]!==1)return false;const dr=M.door[k];if(dr>=0&&locked[dr]>T)return false}
 return true}
