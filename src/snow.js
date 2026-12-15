
// ---------- Snow Park: snowball fights around the Tree of NITA ----------
// Inside the park anyone can throw unlimited snowballs (T, or the button on phones): solo and online.
// The thrower's client decides hits; the server relays throws and hits to the room.
const snowPark=(()=>{
 const C={x:578.5,z:1202.5},R=42,G=14,SPEED=21;
 let built=false,hits=0,lastThrow=0;const balls=[],bits=[],men=[];
 const ballGeo=new THREE.SphereGeometry(.17,10,8),ballMat=new THREE.MeshBasicMaterial({color:0xf6f9ff});
 const bitGeo=new THREE.BoxGeometry(.09,.09,.09),bitMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true});
 const hud=document.createElement('div');hud.id='snowHud';hud.hidden=true;hud.innerHTML='<b>❄ Snowballs</b><span>T throws one, anywhere</span><em>0 hits</em><button>Throw</button>';document.body.appendChild(hud);
 const splat=document.createElement('div');splat.id='snowSplat';document.body.appendChild(splat);
 hud.querySelector('button').onclick=()=>toss();
 const inPark=()=>Math.hypot(player.p.x-C.x,player.p.z-C.z)<R;
 // snowballs fly anywhere on campus; the park just has the snow, the snowmen and the sign
 const can=()=>!SV.on&&started&&!panelOpen()&&!game&&!current&&!lkClient.active&&!kp.opened();
 let shownUntil=0;
 // campus student figures, bucketed by 8-block cells, so snowballs can hit them too
 let crowd=null;function people(){if(crowd)return crowd;crowd=new Map();for(const p of W.people||[]){const k=Math.floor(p[0]/8)+','+Math.floor(p[2]/8);if(!crowd.has(k))crowd.set(k,[]);crowd.get(k).push(p)}return crowd}
 // snow, drifts, forts, snowmen and the sign are meshes, not blocks: Survival and Creative edit the ground, so they leave
 const parts=[];let cleared=false;
 function build(){
  if(built||groundAt(C.x,C.z+20)==null||groundAt(C.x-25,C.z)==null||groundAt(C.x+25,C.z)==null||groundAt(C.x,C.z-30)==null)return;built=true;C.y0=groundAt(C.x|0,C.z+20|0);
  const b=MB(),hash=(x,z)=>{const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h)};
  // smooth value noise, so snow lies in natural patches instead of a uniform sheet
  const noise=(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
   const a=hash(xi,zi),c=hash(xi+1,zi),d=hash(xi,zi+1),e=hash(xi+1,zi+1);return a+(c-a)*sx+(d-a)*sz+(a-c-d+e)*sx*sz};
  const W1=0xf7fbff,W2=0xe9f1fa,W3=0xdde8f4;
  for(let z=Math.floor(C.z-R);z<C.z+R;z++)for(let x=Math.floor(C.x-R);x<C.x+R;x++){
   const dist=Math.hypot(x+.5-C.x,z+.5-C.z);if(dist>R)continue;
   // the top of this column: ground, or a hedge, bench or wall that catches snow
   let top=null;for(let y=Math.floor(C.y0+14);y>C.y0-8;y--){if(SOLID[getB(x,y,z)]){top=y+1;break}}if(top==null)continue;
   const ground=groundAt(x,z),raised=ground!=null&&top>ground+.5;
   const n=noise(x*.18,z*.18)*.7+noise(x*.6,z*.6)*.3,edge=Math.min(1,(R-dist)/6);
   if(raised){// a cap on anything raised, slightly overhanging
    if(n*edge<.25)continue;const t=.1+n*.12;b.box(x-.04,top,z-.04,x+1.04,top+t,z+1.04,W1);continue}
   if(dist<7.5)continue;// keep the tree's base clear
   const cover=n*edge;if(cover<.42)continue;
   const t=.03+(cover-.42)*.35+hash(x,z)*.03;b.box(x,top,z,x+1,top+t,z+1,cover>.6?W1:W2)}
  // drifts: rounded mounds built from shrinking layers, heaped against edges and around the park
  for(let i=0;i<46;i++){const a=hash(i,7)*Math.PI*2,r=12+hash(i,3)*(R-15),x0=C.x+Math.cos(a)*r,z0=C.z+Math.sin(a)*r,y0=groundAt(x0|0,z0|0);
   if(y0==null||SOLID[getB(x0|0,y0,z0|0)])continue;
   const rx=1+hash(i,11)*1.8,rz=.8+hash(i,13)*1.4,layers=3+Math.floor(hash(i,17)*3);
   for(let l=0;l<layers;l++){const k=1-l/layers,h=.14+hash(i,l)*.06,yy=y0+l*h*.9;
    b.box(x0-rx*k,yy,z0-rz*k,x0+rx*k,yy+h,z0+rz*k,l===layers-1?W1:l?W2:W3)}}
  // snowmen and two little forts
  for(const[dx,dz,yaw]of[[-14,10,.4],[13,15,-.5],[-4,22,0]]){const x=C.x+dx,z=C.z+dz,y=groundAt(x|0,z|0);if(y==null)continue;const m=MB();
   m.box(-.55,0,-.55,.55,1,.55,0xf6f9ff);m.box(-.42,1,-.42,.42,1.75,.42,0xf2f6fc);m.box(-.32,1.75,-.32,.32,2.35,.32,0xf6f9ff);
   m.box(-.36,2.35,-.36,.36,2.42,.36,0x222222);m.box(-.25,2.42,-.25,.25,2.8,.25,0x222222);m.box(-.12,2.05,.32,-.04,2.13,.36,0x111111);m.box(.04,2.05,.32,.12,2.13,.36,0x111111);
   m.box(-.04,1.9,.32,.04,1.98,.62,0xf07a1a);m.box(-.4,1.6,.42,.4,1.7,.46,0xc62828);m.box(.42,1.3,-.03,1.1,1.36,.03,0x6b4423);m.box(-1.1,1.3,-.03,-.42,1.36,.03,0x6b4423);
   const g=new THREE.Group();g.add(m.mesh(litMat()));g.position.set(x,y,z);g.rotation.y=yaw;scene.add(g);decor(g);parts.push(g);men.push({g,x,y,z,wob:0})}
  for(const[dx,dz,len,rot]of[[-20,-4,7,0],[20,2,7,Math.PI/2]]){const x0=C.x+dx,z0=C.z+dz,y=groundAt(x0|0,z0|0);if(y==null)continue;
   for(let i=0;i<len;i++){const x=x0+(rot?0:i-len/2),z=z0+(rot?i-len/2:0);b.box(x,y,z,x+1,y+(i%2?1.1:1.3),z+1,0xeef4fb)}}
  const g=new THREE.Group();g.add(b.mesh(litMat()));scene.add(g);decor(g);parts.push(g);
  kpDecor();
  const sign=textPlane(['SNOW PARK','press T to throw'],{w:4.4,h:1.5,bg:'#1d3557',fg:'#f1faee',font:'48px Silkscreen, monospace',px:640});
  const sy=groundAt(C.x+4|0,C.z+30|0);if(sy!=null){sign.position.set(C.x+4,sy+2.4,C.z+30);scene.add(sign);decor(sign);parts.push(sign)}}
 // ---- Christmas in Knowledge Park: arches of lights, candy canes, giant baubles, a reindeer sleigh,
 // lantern posts with light strings, wreaths and snowflakes. Part of the festive layer (X toggles it).
 function kpDecor(){
  const lit=MB(),glow=MB(),lights=[],warm=[[1,.78,.38],[1,.86,.55],[1,.93,.75]],G=new THREE.Group(),hash=(x,z)=>{const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h)};
  const gy=(x,z)=>{const y=groundAt(x|0,z|0);if(y==null)return null;for(let h=0;h<3;h++)if(SOLID[getB(x|0,y+h,z|0)])return null;return y};
  const at=(r,a)=>[C.x+Math.cos(a)*r,C.z+Math.sin(a)*r];
  // candy canes ringing the tree
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,[x,z]=at(10.6,a),y=gy(x,z);if(y==null)continue;
   for(let k=0;k<8;k++)lit.box(x-.11,y+k*.3,z-.11,x+.11,y+k*.3+.3,z+.11,k%2?0xf5f5f5:0xd42a2a);
   const dx=-Math.cos(a)*.18,dz=-Math.sin(a)*.18;for(let k=0;k<4;k++){const t=k/3,hx=x+dx*(1+t*2),hz=z+dz*(1+t*2),hy=y+2.4+Math.sin(t*Math.PI)*.35;lit.box(hx-.11,hy,hz-.11,hx+.11,hy+.22,hz+.11,k%2?0xd42a2a:0xf5f5f5)}}
  // giant baubles lying in the snow
  const bcol=[0xc62828,0xf2b705,0x1e63c9,0xd7dde6,0x1f9e55,0x8e44ad,0xff7a1a];
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.35,[x,z]=at(14.5+(i%3)*1.6,a),y=gy(x,z);if(y==null)continue;const r=.55+(i%3)*.18,c=bcol[i%bcol.length];
   lit.box(x-r,y,z-r*.75,x+r,y+r*1.9,z+r*.75,c);lit.box(x-r*.75,y,z-r,x+r*.75,y+r*1.9,z+r,c);lit.box(x-r*.85,y+r*.25,z-r*.85,x+r*.85,y+r*1.65,z+r*.85,c);
   lit.box(x-r*.3,y+r*1.9,z-r*.3,x+r*.3,y+r*2.15,z+r*.3,0xd8b14a);glow.box(x-r*.55,y+r*1.3,z+r*.86,x-r*.25,y+r*1.55,z+r*.88,0xffffff)}
  // arches of lights over the four ways in, with wreaths on the posts
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,[cx,cz]=at(22,a),tx=-Math.sin(a),tz=Math.cos(a),y=gy(cx,cz);if(y==null)continue;
   const pts=[];for(let k=0;k<=40;k++){const t=k/40,ang=Math.PI*t,px=cx+tx*Math.cos(ang)*2.8,pz=cz+tz*Math.cos(ang)*2.8,py=y+3+Math.sin(ang)*1.6;pts.push([px,py,pz]);
    if(k%2===0)lit.box(px-.16,py-.16,pz-.16,px+.16,py+.16,pz+.16,k%4?0x1f6b3a:0x2a8048)}
   lights.push(...pts);
   for(const sgn of[-1,1]){const px=cx+tx*2.8*sgn,pz=cz+tz*2.8*sgn;lit.box(px-.13,y,pz-.13,px+.13,y+3,pz+.13,0xe9e9e9);
    for(let k=0;k<10;k++){const t=k/10*Math.PI*2,wy=y+2.1+Math.sin(t)*.42;lit.box(px+Math.cos(t)*.42*tz-.12,wy-.12,pz-Math.cos(t)*.42*tx-.12,px+Math.cos(t)*.42*tz+.12,wy+.12,pz-Math.cos(t)*.42*tx+.12,0x1d6b35)}
    lit.box(px-.14,y+1.55,pz-.14,px+.14,y+1.75,pz+.14,0xd42a2a)}}
  // lantern posts around the park with sagging strings between them
  const posts=[];for(let i=0;i<18;i++){const a=i/18*Math.PI*2,[x,z]=at(31,a),y=gy(x,z);if(y==null){posts.push(null);continue}
   lit.box(x-.1,y,z-.1,x+.1,y+2.9,z+.1,0x2b2b2b);lit.box(x-.24,y+2.9,z-.24,x+.24,y+3.45,z+.24,0x2b2b2b);glow.box(x-.18,y+2.95,z-.18,x+.18,y+3.4,z+.18,0xffc766);lit.box(x-.3,y+3.45,z-.3,x+.3,y+3.55,z+.3,0x2b2b2b);
   posts.push([x,y+3.2,z]);const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffb04a,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.75}));halo.position.set(x,y+3.2,z);halo.scale.setScalar(3.2);G.add(halo)}
  for(let i=0;i<posts.length;i++){const p=posts[i],q=posts[(i+1)%posts.length];if(p&&q)lights.push(...sag(p,q,26,.9))}
  // a sleigh with two reindeer, east of the tree
  {const x0=C.x+15,z0=C.z-3,y=gy(x0,z0);if(y!=null){
   lit.box(x0-.9,y+.15,z0-1.5,x0+.9,y+.9,z0+1.3,0xb3121b);lit.box(x0-.9,y+.9,z0+.7,x0+.9,y+1.7,z0+1.3,0xb3121b);lit.box(x0-.95,y+1.7,z0+.65,x0+.95,y+1.82,z0+1.35,0xd8b14a);
   lit.box(x0-1,y+.85,z0-1.6,x0+1,y+.95,z0+1.35,0xd8b14a);for(const s of[-1,1])lit.box(x0+s*.75-.06,y,z0-1.9,x0+s*.75+.06,y+.12,z0+1.5,0xd8b14a);
   lit.box(x0-.55,y+.9,z0-.9,x0+.55,y+1.9,z0+.3,0x7a1f1f);lit.box(x0-.25,y+1.9,z0-.45,x0+.25,y+2.1,z0-.15,0x5a1515);
   for(const[gx,gz,c]of[[-.45,-1.2,0x2a6fd6],[.4,-1.15,0x1f9e55]])lit.box(x0+gx-.25,y+.9,z0+gz-.25,x0+gx+.25,y+1.4,z0+gz+.25,c);
   for(const[dx,dz]of[[-.7,-4],[.7,-4],[-.7,-6.4],[.7,-6.4]]){const rx=x0+dx,rz=z0+dz;
    lit.box(rx-.32,y+.75,rz-.75,rx+.32,y+1.35,rz+.75,0x8b5a2b);for(const[lx,lz]of[[-.2,-.55],[.2,-.55],[-.2,.55],[.2,.55]])lit.box(rx+lx-.07,y,rz+lz-.07,rx+lx+.07,y+.78,rz+lz+.07,0x5c3a1c);
    lit.box(rx-.15,y+1.2,rz-1,rx+.15,y+1.9,rz-.65,0x8b5a2b);lit.box(rx-.2,y+1.75,rz-1.35,rx+.2,y+2.1,rz-.85,0x9c6a3a);glow.box(rx-.07,y+1.82,rz-1.42,rx+.07,y+1.96,rz-1.34,dx<0&&dz<-5?0xff2020:0x3a2416);
    for(const s of[-1,1]){lit.box(rx+s*.12-.03,y+2.1,rz-1.05,rx+s*.12+.03,y+2.6,rz-.99,0xd9c29a);lit.box(rx+s*.12-.03+s*.15,y+2.45,rz-1.05,rx+s*.12+.03+s*.15,y+2.5,rz-.99,0xd9c29a)}
    lit.box(rx-.34,y+1.05,rz-.1,rx+.34,y+1.18,rz+.1,0xc62828)}
   lights.push(...sag([x0-.75,y+1.15,z0-1.6],[x0-.7,y+1.2,z0-6.4],20,.05),...sag([x0+.75,y+1.15,z0-1.6],[x0+.7,y+1.2,z0-6.4],20,.05))}}
  // three big glowing snowflakes on tall poles
  for(let i=0;i<3;i++){const a=i/3*Math.PI*2+1.1,[x,z]=at(26,a),y=gy(x,z);if(y==null)continue;lit.box(x-.08,y,z-.08,x+.08,y+4.2,z+.08,0xdfe7ef);
   const cy=y+5,pts=[];for(let k=0;k<6;k++){const t=k*Math.PI/3;for(let j=1;j<=10;j++){const r=j*.12;pts.push([x+Math.cos(t)*r,cy+Math.sin(t)*r,z]);if(j===6)for(const e of[-1,1])for(let m=1;m<=3;m++)pts.push([x+Math.cos(t)*r+Math.cos(t+e*.8)*m*.1,cy+Math.sin(t)*r+Math.sin(t+e*.8)*m*.1,z])}}
   G.add(fairyPoints(pts,[[.75,.9,1],[1,1,1]]))}
  // ---- from the reference photos: wreaths with big red bows and berry swags on the Admin Block front,
  // giant gold jingle bells, nutcracker guards, little potted trees, and a lot more warm lights
  const RED=0xc8102e,RED2=0x9e0b22,GREEN=0x1d5e32,GREEN2=0x2a7a44,BERRY=0xd81e3a,GOLD=0xd4a017,GOLD2=0xf0c64a;
  const wreath=(x,y,z,R)=>{// faces -z, hung on a wall at plane z
   for(let k=0;k<28;k++){const t=k/28*Math.PI*2,px=x+Math.cos(t)*R,py=y+Math.sin(t)*R,w=.26+(k%3)*.04;lit.box(px-w,py-w,z-.32,px+w,py+w,z,k%2?GREEN:GREEN2);
    if(k%3===0)glow.box(px-.08+Math.cos(t)*.12,py-.08+Math.sin(t)*.12,z-.4,px+.08+Math.cos(t)*.12,py+.08+Math.sin(t)*.12,z-.3,BERRY);lights.push([px+Math.cos(t)*.1,py+Math.sin(t)*.1,z-.45])}
   const by=y+R*.92;lit.box(x-.22,by-.22,z-.5,x+.22,by+.22,z-.2,RED);// knot
   for(const s of[-1,1]){lit.box(x+s*.22,by-.05,z-.45,x+s*.9,by+.42,z-.25,RED);lit.box(x+s*.55,by-.25,z-.42,x+s*1.05,by+.18,z-.24,RED2);// loops
    for(let k=0;k<4;k++)lit.box(x+s*(.1+k*.12)-.1,by-.35-k*.38,z-.42,x+s*(.1+k*.12)+.1,by-.05-k*.38,z-.24,k%2?RED2:RED)}};// tails
  const swag=(a,b,drop)=>{const pts=sag(a,b,22,drop);pts.forEach((p,i)=>{lit.box(p[0]-.24,p[1]-.24,p[2]-.3,p[0]+.24,p[1]+.24,p[2],i%2?GREEN:GREEN2);
    if(i%2)glow.box(p[0]-.07,p[1]-.3,p[2]-.38,p[0]+.07,p[1]-.16,p[2]-.3,BERRY)});lights.push(...sag([a[0],a[1]+.05,a[2]-.4],[b[0],b[1]+.05,b[2]-.4],40,drop))};
  // a jingle bell: stacked rings that round it off, a dark slot, a loop on top and a highlight
  const bell=(x,y,z,r)=>{const L=[[.55,0,.18],[.85,.18,.42],[1,.42,.95],[.92,.95,1.3],[.7,1.3,1.6],[.42,1.6,1.78]];
   L.forEach(([w,a,b],i)=>{const c=i===2||i===3?0xd9a520:i>3?0xe8bb3a:0xb8860b;lit.box(x-r*w,y+r*a,z-r*w*.72,x+r*w,y+r*b,z+r*w*.72,c);lit.box(x-r*w*.72,y+r*a,z-r*w,x+r*w*.72,y+r*b,z+r*w,c)});
   lit.box(x-r*.75,y+r*.5,z-r*1.01,x+r*.75,y+r*.6,z+r*1.01,0x3a2a08);lit.box(x-r*.12,y+r*.18,z+r*.6,x+r*.12,y+r*.5,z+r*.98,0x3a2a08);
   lit.box(x-r*.18,y+r*1.78,z-r*.06,x+r*.18,y+r*2.05,z+r*.06,0x9c7414);glow.box(x-r*.55,y+r*1.1,z+r*.96,x-r*.3,y+r*1.35,z+r*.99,0xfff1c2)};
  const bells=(x,z,n,seed)=>{const y=gy(x,z);if(y==null)return;for(let i=0;i<n;i++){const t=hash(seed,i)*Math.PI*2,rr=hash(i,seed)*1.4,r=.35+hash(seed+i,3)*.3;bell(x+Math.cos(t)*rr,y+(i>n-3?.55:0),z+Math.sin(t)*rr,r)}};
  // the Admin Block front: five wreaths, swags between, a warm light line along the roof
  {const Z=1267.95,xs=[583,589,595,601,607];for(const x of xs){wreath(x,86.6,Z,1.05)}
   for(let i=0;i<xs.length-1;i++)swag([xs[i]+1.1,87.4,Z],[xs[i+1]-1.1,87.4,Z],1.1);
   swag([580.6,84.4,Z],[608.6,84.4,Z],1.6);lights.push(...sag([580,90.6,Z-.2],[609,90.6,Z-.2],120,0))}
  // nutcracker guards beside the steps, each on a pile of gold bells
  const nut=(x,z,face)=>{const y=gy(x,z);if(y==null)return;const f=face;// face: +1 looks +z, -1 looks -z
   lit.box(x-.5,y,z-.5,x+.5,y+.35,z+.5,0x1a1a1a);lit.box(x-.46,y+.35,z-.46,x+.46,y+.42,z+.46,GOLD);
   for(const s of[-1,1]){lit.box(x+s*.22-.13,y+.42,z-.13,x+s*.22+.13,y+.95,z+.13,0x111111);lit.box(x+s*.22-.14,y+.95,z-.14,x+s*.22+.14,y+1.75,z+.14,0xf4f1ea);
    for(let k=0;k<4;k++)lit.box(x+s*.22-.15,y+1+k*.18,z-.15+(k%2)*.0,x+s*.22+.15,y+1.08+k*.18,z+.15,k%2?0x111111:0xf4f1ea)}
   lit.box(x-.42,y+1.75,z-.3,x+.42,y+2.85,z+.3,RED);lit.box(x-.44,y+1.75,z-.32,x+.44,y+1.9,z+.32,0x111111);lit.box(x-.06,y+1.95,z+f*.31-.03,x+.06,y+2.8,z+f*.31+.03,GOLD);
   for(let k=0;k<4;k++)lit.box(x-.05,y+2.05+k*.2,z+f*.33-.03,x+.05,y+2.13+k*.2,z+f*.33+.03,GOLD2);
   for(const s of[-1,1]){lit.box(x+s*.42,y+1.95,z-.13,x+s*.62,y+2.85,z+.13,RED);lit.box(x+s*.4,y+2.7,z-.18,x+s*.66,y+2.9,z+.18,GOLD)}
   lit.box(x-.3,y+2.85,z-.27,x+.3,y+3.45,z+.27,0xf0c9a0);lit.box(x-.32,y+2.85,z+f*.25-.06,x+.32,y+3.05,z+f*.25+.06,0xf4f4f4);// face, beard
   lit.box(x-.14,y+3.2,z+f*.28-.02,x-.06,y+3.28,z+f*.28+.02,0x111111);lit.box(x+.06,y+3.2,z+f*.28-.02,x+.14,y+3.28,z+f*.28+.02,0x111111);lit.box(x-.05,y+3.05,z+f*.28-.02,x+.05,y+3.13,z+f*.28+.02,0xd05050);
   lit.box(x-.34,y+3.45,z-.3,x+.34,y+4.35,z+.3,0x111111);lit.box(x-.36,y+3.45,z-.32,x+.36,y+3.58,z+.32,GOLD);lit.box(x-.06,y+4.35,z-.06,x+.06,y+4.7,z+.06,RED);
   bells(x-1.1,z,5,x*3+z);bells(x+1.1,z,5,x*5+z)};
  nut(589,1263.5,-1);nut(601,1263.5,-1);nut(C.x-3.2,C.z+12.5,1);nut(C.x+3.2,C.z+12.5,1);
  // gold bells piled at the tree and the arches
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.5,[x,z]=at(8.4,a);bells(x,z,4,i*17)}
  // small potted trees with warm lights along the walk to the Admin Block
  for(let k=0;k<7;k++)for(const s of[-1,1]){const x=C.x+s*3.4,z=C.z+16+k*6,y=gy(x,z);if(y==null)continue;
   lit.box(x-.4,y,z-.4,x+.4,y+.6,z+.4,0x8a3b1e);lit.box(x-.44,y+.55,z-.44,x+.44,y+.65,z+.44,GOLD);
   for(let t=0;t<4;t++){const r=.75-t*.17,yy=y+.65+t*.45;lit.box(x-r,yy,z-r,x+r,yy+.55,z+r,t%2?GREEN:GREEN2);for(let q=0;q<8;q++){const ang=q/8*Math.PI*2+t;lights.push([x+Math.cos(ang)*(r+.05),yy+.3,z+Math.sin(ang)*(r+.05)])}}
   glow.box(x-.13,y+2.5,z-.13,x+.13,y+2.76,z+.13,GOLD2)}
  // warm canopy: strands from the star out to the lantern posts, and the tree wrapped in warm light
  const top=[C.x,74+15.4,C.z];for(let i=0;i<posts.length;i+=2)if(posts[i])lights.push(...sag(top,posts[i],60,1.6));
  for(let k=0;k<420;k++){const h=k/420,r=5.9*(1-h)+.6,a=h*Math.PI*2*9;lights.push([C.x+Math.cos(a)*r,74.9+14*h,C.z+Math.sin(a)*r])}
  G.add(lit.mesh(litMat()));G.add(glow.mesh(glowMatB));G.add(fairyPoints(lights,warm));xmas.add(G);decor(G)}
 function spawn(o,v,own){const m=new THREE.Mesh(ballGeo,ballMat);m.position.set(...o);scene.add(m);balls.push({m,v:new THREE.Vector3(...v),own,t:0})}
 function toss(){if(!can())return;const now=performance.now();if(now-lastThrow<250)return;lastThrow=now;
  const f=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);const o=camera.position.clone().addScaledVector(f,.7);o.y-=.15;
  const v=f.multiplyScalar(SPEED);v.y+=1.6;spawn([o.x,o.y,o.z],[v.x,v.y,v.z],true);sfx('swish');shownUntil=performance.now()+5000;
  post('snow',{o:[o.x,o.y,o.z].map(n=>+n.toFixed(2)),v:[v.x,v.y,v.z].map(n=>+n.toFixed(2))})}
 function burst(p){for(let i=0;i<9;i++){const m=new THREE.Mesh(bitGeo,bitMat);m.position.copy(p);m.userData.v=new THREE.Vector3((Math.random()-.5)*3,1+Math.random()*2.5,(Math.random()-.5)*3);scene.add(m);bits.push({m,t:0})}}
 function frame(now,dt){
  if(SV.on&&built&&!cleared){cleared=true;for(const o of parts)o.parent?.remove(o);men.length=0}
  if(!built&&Math.hypot(player.p.x-C.x,player.p.z-C.z)<120)build();
  const show=can()&&(inPark()||now<shownUntil);if(hud.hidden===show)hud.hidden=!show;
  for(const s of men)if(s.wob>0){s.wob=Math.max(0,s.wob-dt*2.5);s.g.rotation.z=Math.sin(s.wob*18)*s.wob*.25}
  for(let i=balls.length-1;i>=0;i--){const b=balls[i],p=b.m.position;b.t+=dt;b.v.y-=G*dt;p.addScaledVector(b.v,dt);let hit=null;
   if(SOLID[getB(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))])hit='block';
   if(!hit)for(const s of men)if(Math.hypot(p.x-s.x,p.z-s.z)<.75&&p.y>s.y&&p.y<s.y+2.8){hit='man';s.wob=1;if(b.own){hits++;sfx('thud')}break}
   if(!hit&&b.own)for(const[id,a]of avatars){const o=a.obj.position;if(a.obj.visible&&Math.hypot(p.x-o.x,p.z-o.z)<.6&&p.y>o.y&&p.y<o.y+2.05){hit='player';hits++;sfx('thud');post('snowhit',{to:id});note('❄ Hit '+nameOf(id)+'!');break}}
   if(!hit){const cell=people().get(Math.floor(p.x/8)+','+Math.floor(p.z/8));if(cell)for(const q of cell){const sc=q[8]?.5:.94;
     if(Math.hypot(p.x-q[0],p.z-q[2])<.5*sc+.2&&p.y>q[1]&&p.y<q[1]+2*sc){hit='student';if(b.own){hits++;sfx('thud');note('❄ Direct hit on a student!')}break}}}
   if(hit||b.t>4){if(hit)burst(p);scene.remove(b.m);balls.splice(i,1)}}
  for(let i=bits.length-1;i>=0;i--){const q=bits[i];q.t+=dt;q.m.userData.v.y-=12*dt;q.m.position.addScaledVector(q.m.userData.v,dt);q.m.material.opacity=1;if(q.t>.7){scene.remove(q.m);bits.splice(i,1)}}
  hud.querySelector('em').textContent=hits+(hits===1?' hit':' hits')}
 function net(d){
  if(d.t==='snow'&&d.i!==myId&&Array.isArray(d.o)&&Array.isArray(d.v))spawn(d.o,d.v,false);
  if(d.t==='snowhit'){splat.classList.remove('on');void splat.offsetWidth;splat.classList.add('on');sfx('thud');note('❄ '+(d.by||'Someone')+' got you with a snowball!')}}
 addEventListener('keydown',e=>{if(e.code!=='KeyT'||e.repeat||!can())return;if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;e.preventDefault();e.stopImmediatePropagation();toss()},true);
 return{frame,net,inPark}})();
