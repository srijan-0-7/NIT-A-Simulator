// ---------- venue dressing: arena, pool, gym, goal, pitch, sand court ----------
const ovMats=[spMat];   // overlay materials that follow the time of day
function litMat(o={}){const m=new THREE.MeshBasicMaterial(Object.assign({vertexColors:true,side:THREE.DoubleSide},o));ovMats.push(m);return m}
function ringB(b,cx,cz,r0,r1,y0,y1,a0,a1,col,n){const c=new THREE.Color(col),P=[];
  for(let i=0;i<n;i++){const t0=a0+(a1-a0)*i/n,t1=a0+(a1-a0)*(i+1)/n,q=(r,t)=>[cx+Math.cos(t)*r,cz+Math.sin(t)*r];
    const[a,bb,cc,d]=[q(r0,t0),q(r1,t0),q(r1,t1),q(r0,t1)];
    b.quad([a[0],y1,a[1]],[bb[0],y1,bb[1]],[cc[0],y1,cc[1]],[d[0],y1,d[1]],c,1);
    if(y1>y0){b.quad([bb[0],y0,bb[1]],[cc[0],y0,cc[1]],[cc[0],y1,cc[1]],[bb[0],y1,bb[1]],c,.8);b.quad([a[0],y0,a[1]],[d[0],y0,d[1]],[d[0],y1,d[1]],[a[0],y1,a[1]],c,.66)}}}
function canvasTex(w,h,draw){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.anisotropy=4;t.userData={cv};return t}
function texQuad(tex,w,h,{lit=false,trans=false,add=false}={}){const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:trans||add,depthWrite:!(trans||add),blending:add?THREE.AdditiveBlending:THREE.NormalBlending});if(lit)ovMats.push(mat);
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat)}
const EDITS=[];            // blocks to clear once their tile has loaded: [x,y,z]
function clearBlocks(x0,y0,z0,x1,y1,z1){for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)EDITS.push([x,y,z])}
function applyEdits(){for(let i=EDITS.length-1;i>=0;i--){const[x,y,z]=EDITS[i],k=tileKey(x,z);if(k&&tiles.has(k)){if(getB(x,y,z))setB(x,y,z,0);EDITS.splice(i,1)}}}

// the arena under the dome: hardwood, painted key, school colours on the seats, LED ribbon, centre-hung scoreboard, banners
let arenaBoard=null;
function drawBoard(home,guest,clock,label){if(!arenaBoard)return;const{x,cv,t}=arenaBoard;const w=cv.width,h=cv.height;
  x.fillStyle='#07090d';x.fillRect(0,0,w,h);x.strokeStyle='#e8682a';x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);
  x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffd34d';x.font='800 40px Archivo, sans-serif';x.fillText(label||'NIT AGARTALA',w/2,46);
  x.font='700 30px Archivo, sans-serif';x.fillStyle='#cfd8e3';x.fillText('HOME',w*.22,100);x.fillText('GUEST',w*.78,100);
  x.font='800 96px Silkscreen, monospace';x.fillStyle='#ff4b3a';x.fillText(String(home).padStart(2,'0'),w*.22,170);x.fillStyle='#3fa9ff';x.fillText(String(guest).padStart(2,'0'),w*.78,170);
  x.font='800 56px Silkscreen, monospace';x.fillStyle='#fff';x.fillText(clock||'00:00',w/2,170);t.needsUpdate=true}
function buildArena(){
  const v=VENUES.find(q=>q.k==='hoops'),cx=v.cx,cz=v.cz,y=v.y,b=MB(),L=MB(),lm=litMat();
  // maple floor in boards, darker stained apron, painted key in burnt orange, white lines
  const planks=canvasTex(512,512,(x,w,h)=>{for(let r=0;r<32;r++){const off=(r*137)%128;for(let c=-1;c<5;c++){const l=.8+Math.random()*.16;x.fillStyle=`rgb(${214*l|0},${163*l|0},${104*l|0})`;x.fillRect(c*128+off,r*16,128,16);x.fillStyle='rgba(60,30,10,.25)';x.fillRect(c*128+off,r*16,2,16)}x.fillStyle='rgba(60,30,10,.2)';x.fillRect(0,r*16,w,1)}});
  planks.wrapS=planks.wrapT=THREE.RepeatWrapping;planks.repeat.set(4,4);
  const fl=texQuad(planks,16,16,{lit:true});fl.rotation.x=-Math.PI/2;fl.position.set(cx,y+.012,cz);scene.add(fl);
  ringB(b,cx,cz,7.05,9.3,y,y+.016,0,Math.PI*2,0x5a2e1a,64);
  // court markings on a canvas: half court facing the hoop to the north, the centre logo
  const mk=canvasTex(1024,1024,(x,w,h)=>{const s=w/16,X=m=>w/2+m*s,Z=m=>h/2+m*s;x.clearRect(0,0,w,h);
    x.save();x.beginPath();x.arc(w/2,h/2,7.05*s,0,Math.PI*2);x.clip();
    x.fillStyle='rgba(232,104,42,.92)';x.fillRect(X(-2.45),Z(-6.6),4.9*s,5.8*s);
    x.strokeStyle='#fff';x.lineWidth=.06*s;x.strokeRect(X(-2.45),Z(-6.6),4.9*s,5.8*s);
    x.beginPath();x.arc(X(0),Z(-.8),1.8*s,0,Math.PI);x.stroke();
    x.beginPath();x.arc(X(0),Z(-5),6.75*s,.12,Math.PI-.12);x.stroke();
    x.beginPath();x.moveTo(X(-6.6),Z(-6.6));x.lineTo(X(-6.6),Z(-5+.85));x.moveTo(X(6.6),Z(-6.6));x.lineTo(X(6.6),Z(-5+.85));x.stroke();
    x.beginPath();x.moveTo(X(-7.5),Z(-6.6));x.lineTo(X(7.5),Z(-6.6));x.stroke();
    x.beginPath();x.moveTo(X(-7.5),Z(5));x.lineTo(X(7.5),Z(5));x.stroke();
    x.beginPath();x.arc(X(0),Z(5),1.8*s,Math.PI,Math.PI*2);x.fillStyle='rgba(16,36,58,.95)';x.fill();x.stroke();
    x.fillStyle='#fff';x.font=`800 ${.9*s}px Archivo, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('NITA',X(0),Z(4.35));
    x.font=`800 ${.55*s}px Archivo, sans-serif`;x.fillStyle='rgba(16,36,58,.9)';x.fillText('NIT AGARTALA',X(0),Z(6.35));
    x.restore()});
  const mq=texQuad(mk,16,16,{lit:true,trans:true});mq.rotation.x=-Math.PI/2;mq.position.set(cx,y+.02,cz);mq.renderOrder=2;scene.add(mq);
  // seats on each tier: orange and navy sections, with an aisle every 30 degrees
  for(const[r0,r1,yy]of[[9,11,y+1],[11,14,y+2],[14,17,y+3],[17,20,y+4]]){for(let s=0;s<12;s++){const a0=s/12*Math.PI*2+.05,a1=(s+1)/12*Math.PI*2-.05,col=s%2?0xd3561f:0x173a63;
      for(let rr=r0+.25;rr+.6<=r1;rr+=1.5){ringB(b,cx,cz,rr,rr+.5,yy,yy+.42,a0,a1,col,8);ringB(b,cx,cz,rr+.42,rr+.55,yy+.42,yy+.95,a0,a1,col,8)}}}
  ringB(b,cx,cz,20.02,20.25,y,y+4.2,0,Math.PI*2,0x15181d,96);
  // hoop to the north: stanchion, arm, glass board, orange rim and a net
  const hz=cz+HOOP.rc[2];b.box(cx-.25,y,hz-2.2,cx+.25,y+1,hz-1.4,0x1c1f24);b.box(cx-.09,y+1,hz-1.9,cx+.09,y+3.3,hz-1.7,0x2b2f36);b.box(cx-.07,y+3.2,hz-1.8,cx+.07,y+3.34,hz-.38,0x2b2f36);
  b.box(cx-.25,y,hz-2.2,cx+.25,y+.9,hz-1.4,0x1c3a63);
  const glass=MB();glass.box(cx-.915,y+2.9,cz+HOOP.board-.02,cx+.915,y+3.97,cz+HOOP.board,0xdfeeff);
  const gm=glass.mesh(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide}));gm.renderOrder=3;scene.add(gm);
  for(const[x0,y0,x1,y1]of[[-.915,2.9,.915,2.94],[-.915,3.93,.915,3.97],[-.915,2.9,-.875,3.97],[.875,2.9,.915,3.97],[-.3,3.0,.3,3.03],[-.3,3.42,.3,3.45],[-.3,3.0,-.27,3.45],[.27,3.0,.3,3.45]])
    b.box(cx+x0,y+y0,cz+HOOP.board+.001,cx+x1,y+y1,cz+HOOP.board+.012,0xffffff);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(HOOP.r,.012,6,32),new THREE.MeshBasicMaterial({color:0xff5a1f}));rim.rotation.x=Math.PI/2;rim.position.set(cx,y+HOOP.rc[1],cz+HOOP.rc[2]);scene.add(rim);
  b.box(cx-.05,y+3.03,cz+HOOP.board,cx+.05,y+3.06,cz+HOOP.rc[2]-HOOP.r,0xff5a1f);
  const net=new THREE.Mesh(new THREE.CylinderGeometry(HOOP.r,HOOP.r*.6,.42,16,1,true),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.75}));net.position.set(cx,y+HOOP.rc[1]-.21,cz+HOOP.rc[2]);scene.add(net);
  // bench and scorer's table on the south side
  b.box(cx-3,y,cz+7.1,cx+3,y+.75,cz+7.6,0x10243a);b.box(cx-3,y+.75,cz+7.0,cx+3,y+.8,cz+7.7,0x2b2f36);
  scene.add(b.mesh(lm));
  // LED ribbon round the top of the bowl, scrolling text
  const rib=canvasTex(4096,64,(x,w,h)=>{x.fillStyle='#050608';x.fillRect(0,0,w,h);x.font='800 40px Archivo, sans-serif';x.textBaseline='middle';
    const msgs=['GO NITA','NIT AGARTALA','MERRY CHRISTMAS','HAPPY HOLIDAYS','HOME OF THE NITA HOOPS','DEFENSE!'];let px=10,i=0;
    while(px<w){const m=msgs[i++%msgs.length];x.fillStyle=i%2?'#ffb02e':'#ff5a3a';x.fillText(m,px,h/2);px+=x.measureText(m).width+30;x.fillStyle='#3fa9ff';x.fillText('★',px,h/2);px+=60}});
  rib.wrapS=THREE.RepeatWrapping;rib.repeat.set(1,1);
  const rm=new THREE.Mesh(new THREE.CylinderGeometry(20.3,20.3,.7,96,1,true),new THREE.MeshBasicMaterial({map:rib,side:THREE.BackSide}));rm.position.set(cx,y+4.6,cz);scene.add(rm);arenaRibbon=rib;
  // centre-hung scoreboard
  const cv=document.createElement('canvas');cv.width=512;cv.height=256;const t=new THREE.CanvasTexture(cv);arenaBoard={x:cv.getContext('2d'),cv,t};drawBoard(0,0,'12:00');
  const sb=MB();sb.box(cx-2.1,y+10.4,cz-2.1,cx+2.1,y+12.9,cz+2.1,0x15181d);sb.box(cx-1.4,y+9.7,cz-1.4,cx+1.4,y+10.4,cz+1.4,0x15181d);
  for(const[dx,dz]of[[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]])sb.box(cx+dx-.03,y+12.9,cz+dz-.03,cx+dx+.03,y+20,cz+dz+.03,0x2b2f36);
  scene.add(sb.mesh());
  for(let i=0;i<4;i++){const q=new THREE.Mesh(new THREE.PlaneGeometry(4,2.2),new THREE.MeshBasicMaterial({map:t}));const a=i*Math.PI/2;q.position.set(cx+Math.sin(a)*2.12,y+11.65,cz+Math.cos(a)*2.12);q.rotation.y=a;scene.add(q)}
  const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.42,1.42,.5,32,1,true),new THREE.MeshBasicMaterial({map:rib,side:THREE.FrontSide}));ring.position.set(cx,y+10.05,cz);scene.add(ring);
  // hanging banners, college style
  const ban=['NITA','NORTHEAST','CHAMPIONS','2026','INTER NIT','HOOPS','NIT AGARTALA','SINCE 1965'];
  ban.forEach((s,i)=>{const a=i/ban.length*Math.PI*2+.2,tx=canvasTex(128,320,(x,w,h)=>{x.fillStyle=i%2?'#173a63':'#d3561f';x.fillRect(0,0,w,h-40);x.beginPath();x.moveTo(0,h-40);x.lineTo(w/2,h);x.lineTo(w,h-40);x.fill();
      x.fillStyle='#fff';x.textAlign='center';x.font='800 22px Archivo, sans-serif';x.save();x.translate(w/2,(h-40)/2);x.rotate(-Math.PI/2);x.fillText(s,0,8);x.restore();x.fillStyle='#ffd34d';x.fillRect(10,10,w-20,6)});
    const q=texQuad(tx,1.4,3.5,{lit:true});q.position.set(cx+Math.cos(a)*16,y+12.5,cz+Math.sin(a)*16);q.rotation.y=-a-Math.PI/2;scene.add(q)});
  // court lights, a warm ring of floods
  const fx=MB();for(let i=0;i<16;i++){const a=i/16*Math.PI*2;fx.box(cx+Math.cos(a)*9-.25,y+16,cz+Math.sin(a)*9-.25,cx+Math.cos(a)*9+.25,y+16.2,cz+Math.sin(a)*9+.25,0xfff4d6)}scene.add(fx.mesh());
}
let arenaRibbon=null;

function buildPool(){
  // the 50 m pool runs along the hall (north to south): local x is along the pool, local z across it
  const v=VENUES.find(q=>q.k==='swim'),cx=v.cx,cz=v.cz,y=v.y,b=MB(),lm=litMat(),HX=25,HZ=11;
  const bx=(m,x0,y0,z0,x1,y1,z1,c)=>m.box(cx+Math.min(z0,z1),y0,cz+Math.min(x0,x1),cx+Math.max(z0,z1),y1,cz+Math.max(x0,x1),c);
  bx(b,-HX-2,y,-HZ-2,HX+2,y+.9,HZ+2,0xe9eef2);
  // deck tiles round the pool, and a gutter
  bx(b,-HX-6,y,-HZ-8,HX+6,y+.02,HZ+8,0xcfd8e0);
  // spectator stand along the west side
  for(let k=0;k<5;k++)bx(b,-HX,y,-HZ-4.9-k*.9,HX,y+.45*(k+1),-HZ-4-k*.9,k%2?0x173a63:0x1f4e86);
  scene.add(b.mesh(lm));
  const wt=canvasTex(512,256,(x,w,h)=>{x.fillStyle='#1b8fd0';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle='rgba(10,40,90,.55)';x.fillRect(0,(i+.5)/8*h-3,w,6)}
    for(const e of[.02,.98]){x.fillStyle='rgba(10,40,90,.55)';x.fillRect(e*w-3,0,6,h)}
    x.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<200;i++)x.fillRect(Math.random()*w,Math.random()*h,8+Math.random()*30,2)});
  const water=texQuad(wt,HX*2,HZ*2-1.5,{lit:true});water.rotation.set(-Math.PI/2,0,Math.PI/2);water.position.set(cx,y+.905,cz);scene.add(water);poolWater=water;
  const r=MB();for(let i=0;i<=8;i++){const z=-9+i*2.25;for(let x=-HX;x<HX;x+=.5){const col=Math.abs(x)>HX-5?0xd6312b:(Math.round(x*2)%2?0x2a6fd6:0xf2f2f2);bx(r,x,y+.9,z-.05,x+.48,y+.98,z+.05,col)}}
  for(let i=0;i<8;i++){const z=-7.875+i*2.25;bx(r,-HX-.6,y+.9,z-.3,-HX+.1,y+1.5,z+.3,0xf2f2f2);bx(r,-HX-.62,y+1.3,z-.2,-HX-.58,y+1.45,z+.2,0x173a63)}
  for(const x of[-HX+5,HX-5]){for(const s of[-1,1])bx(r,x-.05,y+.9,s*(HZ+1.6),x+.05,y+3,s*(HZ+1.6)+.1,0xcfd8e3);
    for(let z=-HZ-1.6;z<HZ+1.6;z+=.6)bx(r,x-.01,y+2.6,z,x+.01,y+2.85,z+.3,(Math.round(z/.6)%3===0)?0xd6312b:Math.round(z/.6)%3===1?0xf2f2f2:0x2a6fd6)}
  scene.add(r.mesh(lm));
  const sb=textPlane(['NIT AGARTALA AQUATICS','50 M · 8 LANES'],{w:10,h:2.4,bg:'#07090d',fg:'#ffd34d',font:'800 56px Archivo, sans-serif',px:1024});sb.position.set(cx,y+4.8,cz-HX-3.6);scene.add(sb);
  const sbp=MB();sbp.box(cx-5.3,y,cz-HX-3.9,cx+5.3,y+3.6,cz-HX-3.7,0x15181d);scene.add(sbp.mesh());
}
let poolWater=null;
// the gym: the curved single-storey block south of the halls, ceiling at 3 m
const GYM_M=[["tread",1104.5,350.5,0],["tread",1106.5,350.5,0],["tread",1108.5,350.5,0],["tread",1110.5,350.5,0],["tread",1112.5,350.5,0],["tread",1114.5,350.5,0],["bike",1117.5,350.2,0],["bike",1119.0,350.2,0],["bike",1120.5,350.2,0],["bike",1122.0,350.2,0],["bike",1123.5,350.2,0],["bike",1125.0,350.2,0],["ellip",1127.5,350.4,0],["ellip",1129.3,350.4,0],["ellip",1131.1,350.4,0],["ellip",1132.9,350.4,0],["rower",1135.0,350.5,0],["rower",1136.5,350.5,0],["rower",1138.0,350.5,0],["rower",1139.5,350.5,0],["bench",1116.0,344.3,0],["squat",1110.5,344.6,0],["smith",1106.0,346.4,0],["plates",1113.3,343.6,0],["dbrack",1104.5,355.0,0],["dbrack",1108.0,354.6,0],["fbench",1104.5,353.2,90],["fbench",1108.0,352.9,90],["kb",1101.0,358.5,0],["mat",1099.72,360.12,0],["mat",1098.5,361.2,0],["lat",1143.0,349.0,0],["chest",1145.5,349.0,0],["legpress",1148.5,349.8,0],["lat",1151.5,348.6,0],["chest",1154.0,348.8,0],["cable",1158.6,352.6,0],["legpress",1162.0,350.0,0],["bag",1136.0,355.4,0],["bag",1138.5,355.4,0],["bag",1141.0,355.4,0],["bag",1143.5,355.4,0],["mat",1129.0,353.5,90],["mat",1131.45,353.5,90],["cooler",1126.5,353.2,0],["squat",1121.25,353.17,0],["plates",1124.2,353.2,0],["fbench",1118.3,353.4,90],["mat",1158.0,346.6,90],["kb",1160.0,348.2,0],["plates",1150.5,352.5,0],["fbench",1146.0,352.6,90],["dbrack",1147.75,354.37,0],["cooler",1163.0,352.8,0],["bike",1127.5,346.5,90],["bike",1129.5,346.5,90]],GYM_FLOOR=[[340,1107,1111],[341,1106,1114],[342,1105,1118],[343,1105,1121],[343,1134,1142],[343,1162,1164],[344,1104,1124],[344,1134,1142],[344,1159,1163],[345,1103,1127],[345,1134,1142],[345,1153,1163],[346,1103,1131],[346,1133,1142],[346,1151,1162],[347,1102,1143],[347,1148,1162],[348,1101,1163],[348,1178,1182],[349,1101,1163],[349,1178,1183],[350,1100,1164],[350,1178,1180],[350,1181,1183],[351,1099,1165],[351,1178,1183],[352,1099,1167],[352,1179,1183],[353,1098,1166],[354,1097,1120],[354,1132,1165],[355,1097,1117],[355,1133,1146],[355,1155,1165],[356,1096,1113],[356,1134,1145],[356,1157,1163],[356,1179,1183],[356,1187,1191],[357,1096,1110],[357,1134,1145],[357,1178,1183],[357,1186,1191],[358,1096,1107],[358,1135,1144],[358,1178,1180],[358,1181,1183],[358,1186,1188],[358,1189,1191],[359,1096,1102],[359,1178,1183],[359,1186,1191],[360,1096,1101],[360,1179,1183],[360,1186,1191],[361,1096,1101],[362,1097,1100]];
function gymMachine(b,k,X,Z,yaw,y){
  const r=yaw%180!==0,B=(x0,y0,z0,x1,y1,z1,c)=>{if(r)[x0,z0,x1,z1]=[z0,-x1,z1,-x0];b.box(X+Math.min(x0,x1),y+y0,Z+Math.min(z0,z1),X+Math.max(x0,x1),y+y1,Z+Math.max(z0,z1),c)};
  const K=0x1c1f24,S=0x9aa3ad,D=0x2b2f36,O=0xe8682a,RD=0x8a1e1e,BL=0x173a63;
  if(k==='tread'){B(-.45,0,-1.1,.45,.22,1.1,K);B(-.38,.22,-1,.38,.25,1,0x101215);for(const s of[-1,1])B(s*.42-.04,0,-1.1,s*.42+.04,1.25,-.98,S);B(-.45,1.15,-1.2,.45,1.35,-.98,D);B(-.25,1.2,-1.21,.25,1.33,-1.2,0x3fa9ff)}
  else if(k==='bike'){B(-.06,0,-.6,.06,.08,.6,K);B(-.05,0,-.1,.05,.9,0,K);B(-.15,.9,-.05,.15,.97,.2,K);B(-.05,.4,-.55,.05,1.1,-.45,K);B(-.25,1.08,-.55,.25,1.13,-.45,S);B(-.08,.15,-.5,.08,.55,-.2,O)}
  else if(k==='ellip'){B(-.3,0,-.9,.3,.12,.9,K);B(-.12,.12,-.9,.12,.6,-.55,D);for(const s of[-1,1]){B(s*.2-.05,.15,-.2,s*.2+.05,.2,.6,S);B(s*.24-.02,.2,-.7,s*.24+.02,1.55,-.64,S)}B(-.2,1.1,-.9,.2,1.35,-.8,D)}
  else if(k==='rower'){B(-.08,0,-1.2,.08,.25,1.2,S);B(-.2,.25,.1,.2,.35,.5,K);B(-.22,0,-1.2,.22,.6,-.85,K);B(-.25,.45,-.8,.25,.5,-.75,D);B(-.12,.1,.5,.12,.2,.75,D)}
  else if(k==='squat'){for(const x of[-.7,.7])for(const z of[-.6,.6])B(x-.04,0,z-.04,x+.04,2.3,z+.04,K);B(-.7,2.26,-.6,.7,2.3,.6,K);B(-1.1,1.4,-.02,1.1,1.43,.02,S);
    for(const s of[-1,1])B(s*.95-.04,1.2,-.2,s*.95+.04,1.62,.2,0x111317);B(-.8,0,-.75,.8,.03,.75,0x3a2414)}
  else if(k==='smith'){for(const s of[-1,1])B(s*1-.05,0,-.05,s*1+.05,2.25,.05,K);B(-1,2.2,-.06,1,2.26,.06,K);B(-1.05,1.1,-.02,1.05,1.13,.02,S);B(-.25,0,-.6,.25,.45,.5,K);B(-.25,.45,-.6,.25,.52,.5,RD)}
  else if(k==='cable'){for(const s of[-1,1]){B(s*1.5-.25,0,-.3,s*1.5+.25,2.35,.3,K);B(s*1.5-.18,.2,-.32,s*1.5+.18,1.2,-.3,S)}B(-1.5,2.25,-.1,1.5,2.35,.1,K)}
  else if(k==='lat'){B(-.3,0,-.6,.3,2.2,-.45,K);B(-.5,2.0,-.45,.5,2.08,-.35,K);B(-.5,1.6,-.25,.5,1.63,-.22,S);B(-.2,0,0,.2,.48,.5,K);B(-.22,.48,0,.22,.55,.5,RD);B(-.18,.55,-.12,.18,.65,.1,RD)}
  else if(k==='chest'){B(-.4,0,-.6,.4,1.5,-.45,K);B(-.2,0,-.2,.2,.45,.5,K);B(-.22,.45,0,.22,.52,.5,RD);B(-.22,.52,.4,.22,1.2,.5,RD);for(const s of[-1,1])B(s*.35-.03,1,-.45,s*.35+.03,1.05,.1,S)}
  else if(k==='legpress'){B(-.45,0,-1.1,.45,.15,1.1,K);for(const s of[-1,1])B(s*.4-.04,.15,-1.1,s*.4+.04,1.3,-.95,S);B(-.4,.8,-1.0,.4,1.2,-.85,D);B(-.3,.15,.2,.3,.5,1,K);B(-.32,.5,.2,.32,.58,.8,RD);B(-.32,.58,.75,.32,1.1,.85,RD)}
  else if(k==='dbrack'){B(-1.3,0,-.3,1.3,.08,.3,K);B(-1.3,.35,-.3,1.3,.4,.3,K);B(-1.3,.75,-.3,1.3,.8,.3,K);for(const s of[-1.25,1.25])B(s-.04,0,-.3,s+.04,.8,.3,K);
    for(let i=0;i<9;i++){const x=-1.15+i*.29,h=.06+i*.006;for(const yy of[.4,.8]){B(x-.11,yy,-.18,x-.05,yy+h*2,-.06,0x111317);B(x-.11,yy,.06,x-.05,yy+h*2,.18,0x111317);B(x-.09,yy+h*.6,-.06,x-.07,yy+h*1.4,.06,S)}}}
  else if(k==='plates'){B(-.05,0,-.05,.05,1.3,.05,K);B(-.3,0,-.3,.3,.05,.3,K);for(let i=0;i<4;i++){const s=.22-i*.03;B(-s,.25+i*.28-s*.4,-.04,s,.25+i*.28+s*.4,.04,0x111317)}}
  else if(k==='bag'){const top=3-y%1;B(-.01,1.95,-.01,.01,3,.01,S);b.cyl(X,y+.75,Z,.22,1.2,RD,10);b.cyl(X,y+1.95,Z,.23,.08,K,10)}
  else if(k==='mat'){B(-.35,0,-.9,.35,.02,.9,[0x7b3fd0,0x16a3b8,0xe05a9a,O][Math.abs(Math.round(X*7+Z*3))%4])}
  else if(k==='kb'){B(-.8,0,-.25,.8,.06,.25,K);for(let i=0;i<5;i++){const x=-.64+i*.32;B(x-.1,.06,-.1,x+.1,.26,.1,i%2?0x111317:BL);B(x-.06,.26,-.02,x+.06,.34,.02,0x111317)}}
  else if(k==='fbench'){B(-.2,0,-.6,.2,.4,.6,K);B(-.22,.4,-.65,.22,.47,.65,RD)}
  else if(k==='cooler'){B(-.2,0,-.2,.2,1.05,.2,0xe9eef2);b.cyl(X,y+1.05,Z,.15,.4,0x7fc8ff,10)}
}
function buildGym(){
  const b=MB(),f=MB(),lm=litMat(),y=75;
  for(const[z,x0,x1]of GYM_FLOOR)f.box(x0,y,z,x1,y+.015,z+1,(z%2)?0x24272c:0x2a2d33);
  for(const[k,x,z,yaw]of GYM_M){if(k==='bench'){const v=VENUES.find(q=>q.k==='bench'),X=v.cx,Z=v.cz;
      b.box(X-.18,y,Z-.1,X+.18,y+.42,Z+1.5,0x1c1f24);b.box(X-.2,y+.42,Z-.15,X+.2,y+.5,Z+1.55,0x8a1e1e);for(const s of[-1,1])b.box(X+s*.6-.04,y,Z+.94,X+s*.6+.04,y+1.25,Z+1.02,0x9aa3ad)}
    else gymMachine(b,k,x,z,yaw,y)}
  scene.add(f.mesh(lm));scene.add(b.mesh(lm));
  const s=textPlane('NITA FITNESS',{w:3.6,h:.6,bg:'#173a63',fg:'#ffffff',font:'800 64px Archivo, sans-serif',px:640});s.position.set(1121,77.55,346.3);scene.add(s);
  const s2=s.clone();s2.rotation.y=Math.PI;s2.position.z-=.02;scene.add(s2);
}
function buildFields(){clearBlocks(996,81,876,996,82,876);   // a stray block that sat in the cricket camera view

  const lm=litMat();
  // stadium: swap the block goal at the north end for a full-size frame with a net
  const p=VENUES.find(q=>q.k==='pens'),b=MB(),n=MB();clearBlocks(981,72,247,987,74,247);
  const gx=p.cx,gz=p.cz,y=p.y,GW=3.66,GH=2.44,t=.06;
  for(const s of[-1,1])b.box(gx+s*GW-t,y,gz-t,gx+s*GW+t,y+GH+t,gz+t,0xffffff);b.box(gx-GW-t,y+GH-t,gz-t,gx+GW+t,y+GH+t,gz+t,0xffffff);
  for(const s of[-1,1])b.box(gx+s*GW-.02,y,gz-2,gx+s*GW+.02,y+.04,gz,0xdddddd);b.box(gx-GW,y,gz-2.02,gx+GW,y+.04,gz-1.98,0xdddddd);
  for(let i=0;i<=24;i++){const x=-GW+i*GW*2/24;n.box(gx+x-.006,y,gz-2,gx+x+.006,y+GH,gz-2+.01,0xffffff);n.box(gx+x-.006,y+GH-.006,gz-2,gx+x+.006,y+GH+.006,gz,0xffffff)}
  for(let j=0;j<=10;j++){const yy=j*GH/10;n.box(gx-GW,y+yy-.006,gz-2,gx+GW,y+yy+.006,gz-1.99,0xffffff)}
  for(let j=0;j<=10;j++)for(const s of[-1,1]){n.box(gx+s*GW-.005,y+j*GH/10-.006,gz-2,gx+s*GW+.005,y+j*GH/10+.006,gz,0xffffff)}
  const ln=(x0,z0,x1,z1)=>b.box(gx+x0,y+.005,gz+z0,gx+x1,y+.02,gz+z1,0xf4f4ef);
  ln(-20.16,-.06,20.16,.06);ln(-20.16,0,-20.04,16.5);ln(20.04,0,20.16,16.5);ln(-20.16,16.44,20.16,16.56);ln(-9.16,0,-9.04,5.5);ln(9.04,0,9.16,5.5);ln(-9.16,5.44,9.16,5.56);
  b.box(gx-.12,y+.005,gz+10.88,gx+.12,y+.02,gz+11.12,0xf4f4ef);
  scene.add(b.mesh(lm));const nm=n.mesh(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.6,depthWrite:false}));nm.renderOrder=2;scene.add(nm);
  // RNT: a proper cricket strip with creases and stumps
  const c=VENUES.find(q=>q.k==='cricket'),cb=MB(),cy=c.y;clearBlocks(994,81,856,995,81,856);clearBlocks(994,81,876,995,81,876);
  cb.box(c.cx-1.5,cy,c.cz-11,c.cx+1.5,cy+.012,c.cz+11,0xc9b27c);
  for(const s of[-1,1]){const z=c.cz+s*10.06;cb.box(c.cx-1.32,cy+.012,z-.025,c.cx+1.32,cy+.02,z+.025,0xffffff);cb.box(c.cx-1.6,cy+.012,z-s*1.22-.025,c.cx+1.6,cy+.02,z-s*1.22+.025,0xffffff);
    for(const sx of[-1.32,1.32])cb.box(c.cx+sx-.025,cy+.012,Math.min(z-s*1.22,z+s*1.22),c.cx+sx+.025,cy+.02,Math.max(z-s*1.22,z+s*1.22),0xffffff);
    for(const sx of[-.11,0,.11])cb.box(c.cx+sx-.018,cy,z-.018,c.cx+sx+.018,cy+.71,z+.018,0xe9d6a8);cb.box(c.cx-.12,cy+.71,z-.01,c.cx+.12,cy+.73,z+.01,0xe9d6a8)}
  scene.add(cb.mesh(lm));
  // RNT: a sand volleyball court with net and posts
  const vb=VENUES.find(q=>q.k==='volley'),vm=MB(),nn=MB(),vy=vb.y,L=SP.vb.L,Wd=SP.vb.W;clearBlocks(vb.cx-Wd-2,vy,vb.cz-L-2,vb.cx+Wd+2,vy+1,vb.cz+L+2);
  vm.box(vb.cx-Wd-2,vy,vb.cz-L-2,vb.cx+Wd+2,vy+.04,vb.cz+L+2,0xe6cf98);
  const vl=(x0,z0,x1,z1)=>vm.box(vb.cx+x0,vy+.04,vb.cz+z0,vb.cx+x1,vy+.055,vb.cz+z1,0x2f6fd0);
  vl(-Wd,-L,Wd,-L+.05);vl(-Wd,L-.05,Wd,L);vl(-Wd,-L,-Wd+.05,L);vl(Wd-.05,-L,Wd,L);
  for(const s of[-1,1])vm.box(vb.cx+s*(Wd+.6)-.05,vy,vb.cz-.05,vb.cx+s*(Wd+.6)+.05,vy+2.55,vb.cz+.05,0xd0d6dd);
  vm.box(vb.cx-Wd-.6,vy+2.35,vb.cz-.01,vb.cx+Wd+.6,vy+2.43,vb.cz+.01,0xffffff);vm.box(vb.cx-Wd-.6,vy+1.43,vb.cz-.01,vb.cx+Wd+.6,vy+1.47,vb.cz+.01,0xffffff);
  for(let i=0;i<=48;i++){const x=-Wd-.6+i*(2*Wd+1.2)/48;nn.box(vb.cx+x-.005,vy+1.45,vb.cz-.003,vb.cx+x+.005,vy+2.35,vb.cz+.003,0x111418)}
  for(let j=0;j<=9;j++)nn.box(vb.cx-Wd-.6,vy+1.45+j*.1-.004,vb.cz-.003,vb.cx+Wd+.6,vy+1.45+j*.1+.004,vb.cz+.003,0x111418);
  scene.add(vm.mesh(lm));const vn=nn.mesh(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide}));vn.renderOrder=2;scene.add(vn);
}
// the badminton hall gets college touches too: team banners, ad boards, a big scoreboard
function polishHall(){const y=75,lm=litMat(),b=MB();
  for(const v of VENUES.filter(q=>q.k==='bad')){for(const s of[-1,1])b.box(v.cx-3.7,y,v.cz+s*8.6-.05,v.cx+3.7,y+.8,v.cz+s*8.6+.05,s>0?0x173a63:0xd3561f)}
  scene.add(b.mesh(lm));
  const sb=textPlane(['BADMINTON · TABLE TENNIS','ABV INDOOR HALL'],{w:12,h:2.2,bg:'#07090d',fg:'#ffd34d',font:'800 46px Archivo, sans-serif',px:1024});sb.position.set(1135,y+7.5,273.2);scene.add(sb);
  ['NITA','SMASH IT','GO NITA','2026'].forEach((t,i)=>{const q=textPlane(t,{w:1.4,h:3.4,bg:i%2?'#173a63':'#d3561f',fg:'#fff',font:'800 40px Archivo, sans-serif',px:160});q.position.set(1112+i*15,y+8.5,273.6);scene.add(q)});
}
function buildVenues(){collectDecor(()=>{buildRacketHall();polishHall();buildArena();buildPool();buildGym();buildFields()})}
