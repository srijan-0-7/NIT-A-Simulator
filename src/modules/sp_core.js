// ---------- sports: venues, shared helpers and the mini-game framework ----------
const VENUES=[
  {k:'bad',n:'Court 1',cx:1108,cz:292.5,y:75,hx:4.6,hz:8.6},{k:'bad',n:'Court 2',cx:1121,cz:292.5,y:75,hx:4.6,hz:8.6},{k:'bad',n:'Court 3',cx:1134,cz:292.5,y:75,hx:4.6,hz:8.6},
  {k:'tt',n:'Table 1',cx:1150,cz:292.5,y:75,hx:2.6,hz:4.4},{k:'tt',n:'Table 2',cx:1162,cz:292.5,y:75,hx:2.6,hz:4.4},
  {k:'hoops',n:'Dome centre court',cx:1212,cz:330,y:74,hx:7.5,hz:7.5},
  {k:'pens',n:'Stadium north goal',cx:984,cz:247,y:72,hx:9,hz:16},
  {k:'swim',n:'50 m pool',cx:1068.5,cz:306.5,y:75,hx:13,hz:27},
  {k:'bench',n:'Bench press',cx:1116.0,cz:343.6,y:75,hx:1.6,hz:1.8},{k:'tread',n:'Treadmill',cx:1110.5,cz:350.5,y:75,hx:.9,hz:1.6},
  {k:'cricket',n:'RNT pitch',cx:995,cz:866,y:81,hx:4,hz:16},
  {k:'volley',n:'RNT volleyball court',cx:1020,cz:865,y:81,hx:6,hz:11}];
const spMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
function MB(){const P=[],C=[],I=[];return{
  box(x0,y0,z0,x1,y1,z1,col){const c=new THREE.Color(col);
    const F=[[[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],1],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],.55],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],.86],
      [[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],.86],[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],.72],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],.72]];
    for(const f of F){const b=P.length/3;for(let i=0;i<4;i++){P.push(...f[i]);C.push(c.r*f[4],c.g*f[4],c.b*f[4])}I.push(b,b+1,b+2,b,b+2,b+3)}},
  cyl(cx,y0,cz,r,h,col,n=12){const c=new THREE.Color(col);for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2,s=.75+.25*Math.cos(a0-.8),b=P.length/3;
      const p0=[cx+Math.cos(a0)*r,cz+Math.sin(a0)*r],p1=[cx+Math.cos(a1)*r,cz+Math.sin(a1)*r];
      P.push(p0[0],y0,p0[1],p1[0],y0,p1[1],p1[0],y0+h,p1[1],p0[0],y0+h,p0[1]);for(let k=0;k<4;k++)C.push(c.r*s,c.g*s,c.b*s);I.push(b,b+1,b+2,b,b+2,b+3);
      const t=P.length/3;P.push(cx,y0+h,cz,p0[0],y0+h,p0[1],p1[0],y0+h,p1[1]);for(let k=0;k<3;k++)C.push(c.r,c.g,c.b);I.push(t,t+1,t+2)}},
  quad(a,b,cc,d,col,s){const k=P.length/3;P.push(...a,...b,...cc,...d);for(let i=0;i<4;i++)C.push(col.r*s,col.g*s,col.b*s);I.push(k,k+1,k+2,k,k+2,k+3)},
  get empty(){return!P.length},
  mesh(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return new THREE.Mesh(g,mat||spMat)}}}
const glowMatB=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
function addM(b,mat,ro){if(b.empty)return null;const m=b.mesh(mat);if(ro)m.renderOrder=ro;scene.add(m);return m}
function textPlane(lines,{w=4,h=1,bg='#10243a',fg='#ffffff',font='800 64px Archivo, sans-serif',px=512}={}){
  const cv=document.createElement('canvas');cv.width=px;cv.height=Math.round(px*h/w);const x=cv.getContext('2d');
  if(bg){x.fillStyle=bg;x.fillRect(0,0,cv.width,cv.height)}x.fillStyle=fg;x.font=font;x.textAlign='center';x.textBaseline='middle';
  const L=[].concat(lines);L.forEach((l,i)=>x.fillText(l,cv.width/2,cv.height*(i+.5)/L.length));
  const t=new THREE.CanvasTexture(cv);t.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:!bg,side:THREE.DoubleSide}));
  m.userData.cv=cv;m.userData.tex=t;return m}
function mkPlayer(shirt,shorts,kind,o={}){
  const ghost=o.ghost,gm=ghost?new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.42,depthWrite:false}):null;
  const g=new THREE.Group(),b=MB(),SK=o.skin||0xc98d66,HR=0x1b1410,legs=new THREE.Group();
  const lb=MB();lb.box(-.2,0,-.14,-.03,.1,.12,o.shoes||0x262626);lb.box(.03,0,-.14,.2,.1,.12,o.shoes||0x262626);lb.box(-.19,.1,-.09,-.04,.5,.09,o.socks||SK);lb.box(.04,.1,-.09,.19,.5,.09,o.socks||SK);
  legs.add(lb.mesh(gm));g.add(legs);
  b.box(-.21,.5,-.11,.21,.82,.11,shorts);b.box(-.23,.82,-.13,.23,1.42,.13,shirt);
  if(o.num){b.box(-.08,1.0,.131,.08,1.25,.136,o.numCol||0xffffff)}
  b.box(-.15,1.43,-.15,.15,1.73,.15,SK);b.box(-.16,1.68,-.16,.16,1.79,.16,o.cap||HR);b.box(-.16,1.45,.1,.16,1.76,.165,o.cap||HR);
  g.add(b.mesh(gm));
  const mkArm=(side)=>{const arm=new THREE.Group();arm.position.set(side*.29,1.38,0);arm.rotation.order='YXZ';const a=MB();a.box(-.05,-.58,-.06,.05,0,.06,SK);a.box(-.06,-.2,-.07,.06,0,.07,shirt);
    if(side>0){if(kind==='bad'){a.box(-.016,-.82,-.016,.016,-.58,.016,0x333333);a.box(-.006,-1.12,-.006,.006,-.82,.006,0xbdbdbd);
        a.box(-.1,-1.38,-.003,.1,-1.14,.003,0xeeeeee);a.box(-.115,-1.4,-.008,-.1,-1.12,.008,0xd93b2b);a.box(.1,-1.4,-.008,.115,-1.12,.008,0xd93b2b);
        a.box(-.115,-1.14,-.008,.115,-1.12,.008,0xd93b2b);a.box(-.115,-1.4,-.008,.115,-1.38,.008,0xd93b2b)}
      else if(kind==='tt'){a.box(-.02,-.7,-.02,.02,-.58,.02,0x8a5a2b);a.box(-.085,-.88,-.012,.085,-.7,.012,0xc62828)}
      else if(kind==='bat'){a.box(-.02,-.9,-.02,.02,-.58,.02,0x3a2a1a);a.box(-.055,-1.45,-.03,.055,-.9,.02,0xe7d3a4)}}
    if(kind==='keeper')a.box(-.07,-.68,-.07,.07,-.56,.07,o.gloves||0x55e04a);
    arm.add(a.mesh(gm));g.add(arm);return arm};
  g.userData.arm=mkArm(1);g.userData.armL=mkArm(-1);g.userData.legs=legs;g.renderOrder=ghost?5:0;scene.add(g);return g}
function flat(geo,col,op){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-Math.PI/2;m.renderOrder=3;scene.add(m);return m}
function ball(r,col,o={}){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.SphereGeometry(r,16,12),new THREE.MeshBasicMaterial({color:col})));
  if(o.seam){const s=new THREE.Mesh(new THREE.TorusGeometry(r*1.005,r*.08,6,24),new THREE.MeshBasicMaterial({color:o.seam}));g.add(s);const s2=s.clone();s2.rotation.y=Math.PI/2;g.add(s2)}
  scene.add(g);return g}
const gauss=()=>Math.sqrt(-2*Math.log(Math.random()+1e-9))*Math.cos(2*Math.PI*Math.random());
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// flight with quadratic drag, in a venue's local frame (x across, y up, z along; the player is on +z)
function simLand(p,v,sp,yEnd){let[x,y,z]=p,[vx,vy,vz]=v,t=0,netY=null;const dt=1/240;
  while(t<5){const S=Math.hypot(vx,vy,vz),k=sp.k*S;vx-=k*vx*dt;vy-=(sp.g+k*vy)*dt;vz-=k*vz*dt;const pz=z;x+=vx*dt;y+=vy*dt;z+=vz*dt;t+=dt;
    if(netY===null&&(pz>0)!==(z>0))netY=y;if(y<=yEnd&&vy<0)break}
  return{x,z,t,netY}}
function solve(L,T,sp,yEnd,mode,val){
  const dx=T[0]-L[0],dz=T[1]-L[2],D=Math.hypot(dx,dz)||.01,ux=dx/D,uz=dz/D;
  const vel=(s,th)=>[ux*s*Math.cos(th),s*Math.sin(th),uz*s*Math.cos(th)];
  const run=(s,th)=>{const r=simLand(L,vel(s,th),sp,yEnd);return[(r.x-L[0])*ux+(r.z-L[2])*uz,r]};
  let lo,hi;
  if(mode==='ang'){lo=.5;hi=60;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(run(m,val)[0]<D)lo=m;else hi=m}return{v:vel(hi,val),r:run(hi,val)[1]}}
  lo=-1.2;hi=.75;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(run(val,m)[0]<D)lo=m;else hi=m}return{v:vel(val,hi),r:run(val,hi)[1]}}
function stepDrag(p,v,sp,h){const S=Math.hypot(v[0],v[1],v[2]),k=sp.k*S;v[0]-=k*v[0]*h;v[1]-=(sp.g+k*v[1])*h;v[2]-=k*v[2]*h;p[0]+=v[0]*h;p[1]+=v[1]*h;p[2]+=v[2]*h}

let game=null,nearV=null,pendV=null,AC=null;
function sfx(type){try{if(!AC)return;const t=AC.currentTime;
  if(['hit','smash','tt','tick','kick','thud','swish','splash','bat'].includes(type)){
    const len={tick:.03,splash:.22,swish:.12,thud:.09}[type]||.06,n=AC.createBuffer(1,Math.floor(AC.sampleRate*len),AC.sampleRate),d=n.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,type==='splash'?1.5:3);
    const s=AC.createBufferSource();s.buffer=n;const f=AC.createBiquadFilter();f.type=type==='splash'||type==='swish'?'highpass':'bandpass';
    f.frequency.value={tt:2600,tick:3400,smash:850,kick:300,thud:180,swish:2500,splash:1200,bat:1100}[type]||1500;f.Q.value=1.3;
    const g=AC.createGain();g.gain.value={smash:1.2,tick:.35,kick:1.1,thud:1,swish:.5,splash:.45,bat:1.2}[type]||.75;s.connect(f).connect(g).connect(AC.destination);s.start(t)}
  else{const o=AC.createOscillator(),g=AC.createGain();o.type=type==='beep'?'square':'triangle';
    const f0={win:660,beep:880,horn:220,lose:440}[type]||520,f1={win:880,beep:880,horn:220,lose:330}[type]||520;
    o.frequency.setValueAtTime(f0,t);o.frequency.setValueAtTime(f1,t+.12);g.gain.setValueAtTime(type==='beep'?.08:.16,t);g.gain.exponentialRampToValueAtTime(.001,t+(type==='horn'?.9:.4));
    o.connect(g).connect(AC.destination);o.start(t);o.stop(t+(type==='horn'?.92:.42))}}catch(e){}}
function flash(t,ms=1200){const m=$('gMsg');m.textContent=t;m.classList.add('on');clearTimeout(flash.h);flash.h=setTimeout(()=>m.classList.remove('on'),ms)}
function hud(){if(!game)return;const[a,b]=game.hud();$('gScore').textContent=a;$('gInfo').textContent=b}
function meter(show,val,zone){const m=$('gMeter');m.classList.toggle('on',!!show);if(!show)return;$('gMeterFill').style.height=(clamp(val,0,1)*100)+'%';
  if(zone){const z=$('gMeterZone');z.style.bottom=(zone[0]*100)+'%';z.style.height=((zone[1]-zone[0])*100)+'%';z.style.display='block'}else $('gMeterZone').style.display='none'}
function finish(win,title,sub){const G=game;if(!G||G.state==='over')return;G.state='over';meter(false);emitGame('game:result',{game:G.v.k,level:G.lv,win,title,best:G.best});
  $('gOverT').textContent=title;$('gOverP').textContent=sub||(win?(G.lv<2?'Try the next level up.':'You beat the hardest level.'):'Run it back?');$('gOver').classList.add('show');sfx(win?'win':'lose');
  try{const k='nita-best-'+G.v.k,lower=G.v.k==='swim',s=localStorage.getItem(k),best=s==null?null:+s;if(G.best!=null&&(best==null||(lower?G.best<best:G.best>best))){localStorage.setItem(k,G.best);$('gOverP').textContent+=' New personal best.'}}catch(e){}}
const GAMES={};
function openStart(v){pendV=v;closePanels();const D=GAMES[v.k];
  $('gTitle').textContent=D.title+(VENUES.filter(x=>x.k===v.k).length>1?', '+v.n:'');
  $('gDesc').textContent=D.desc+' '+(isTouch?D.touch:D.keys);
  $('gStart').classList.add('show');$('playPrompt').classList.remove('show');if(locked)document.exitPointerLock()}
function setButtons(btns){$('gBtns').innerHTML=btns.map(([k,l],i)=>`<button data-k="${k}" class="${i===0?'p':''}">${esc(l)}</button>`).join('');game.btns=btns}
function startGame(v,lv){
  if(game)endGame(true);
  try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}
  if(document.activeElement)document.activeElement.blur();
  const D=GAMES[v.k];const G=D.make(v,lv);G.v=v;G.lv=lv;G.def=D;G.t=G.t||0;G.state=G.state||'play';game=G;
  setButtons(G.btns||D.btns);$('gHelp').textContent=D.keys;
  $('gStart').classList.remove('show');$('gOver').classList.remove('show');$('playPrompt').classList.remove('show');
  document.body.classList.add('gaming','clean');player.p.set(v.cx,v.y+5,v.cz);started=true;showIntro(false);closePanels();if(locked)document.exitPointerLock();
  if(G.start)G.start();hud();emitGame('game:start',{game:v.k,venue:v.n,level:lv});
}
function endGame(quiet){const G=game;if(!G)return;
  if(G.end)G.end();for(const o of G.objs||[]){scene.remove(o);disposeObj(o)}
  game=null;meter(false);document.body.classList.remove('gaming','clean');$('gOver').classList.remove('show');$('gMsg').classList.remove('on');
  if(quiet)return;
  if(player.fly)toggleFly();const v=G.v,ex=GAMES[v.k].exit||[v.hx+.8,0];player.p.set(v.cx+ex[0],v.y+.05,v.cz+ex[1]);player.v.set(0,0,0);player.yaw=Math.atan2(ex[0],ex[1]);player.pitch=-.15;
}
function stepGame(dt){const G=game;G.t+=dt;G.step(dt);if(G.state!=='over'&&G.dirty){G.dirty=false;hud()}}
const KEYMAP={Space:0,KeyJ:0,ShiftLeft:1,ShiftRight:1,KeyK:1};
function gameKey(e,down){if(e.repeat)return;
  if(down&&e.code==='Escape'){endGame();return}
  if(game.state==='over')return;
  const i=KEYMAP[e.code];if(i!==undefined&&game.btns[i]){e.preventDefault();const k=game.btns[i][0];down?game.down&&game.down(k):game.up&&game.up(k);return}
  const dir={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'}[e.code];
  if(dir){down?game.down&&game.down(dir):game.up&&game.up(dir)}}
const ndc=(cx,cy)=>{const r=canvas.getBoundingClientRect();return[(cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1]};
function aimRay(nx,ny,plane){const rc=new THREE.Raycaster();rc.setFromCamera({x:nx,y:ny},camera);const p=new THREE.Vector3();return rc.ray.intersectPlane(plane,p)?p:null}
function checkVenue(){let best=null;const p=player.p;
  if(!game)for(const v of VENUES){if(Math.abs(p.x-v.cx)<v.hx&&Math.abs(p.z-v.cz)<v.hz&&p.y>v.y-2&&p.y<v.y+9)best=v}
  nearV=best;const b=$('playPrompt'),show=!!best&&!panelOpen()&&!tour;b.classList.toggle('show',show);
  if(show)b.textContent=`Play ${GAMES[best.k].verb}${isTouch?'':' (E)'}`}
$('playPrompt').addEventListener('click',e=>{if(nearV)openStart(nearV);e.currentTarget.blur()});
for(const b of document.querySelectorAll('#gStart .lv button'))b.addEventListener('click',()=>{if(pendV)startGame(pendV,+b.dataset.lv)});
$('gCancel').addEventListener('click',()=>{$('gStart').classList.remove('show')});
$('gAgain').addEventListener('click',()=>{if(game)startGame(game.v,game.lv)});
$('gOut').addEventListener('click',()=>endGame());
$('gLeave').addEventListener('click',e=>{endGame();e.currentTarget.blur()});
$('gBtns').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||!game||game.state==='over')return;e.preventDefault();b.classList.add('dn');game.down&&game.down(b.dataset.k)});
for(const ev of['pointerup','pointercancel','pointerleave'])$('gBtns').addEventListener(ev,e=>{const b=e.target.closest('button');if(!b||!game)return;b.classList.remove('dn');game.up&&game.up(b.dataset.k)});
canvas.addEventListener('pointermove',e=>{if(game&&game.aim)game.aim(...ndc(e.clientX,e.clientY),false)});
canvas.addEventListener('pointerdown',e=>{if(!game||game.state==='over')return;if(game.aim)game.aim(...ndc(e.clientX,e.clientY),true);
  if(e.pointerType==='touch'&&!game.noTapHit&&game.btns[0])game.down&&game.down(game.btns[0][0]);game.tapId=e.pointerId});
canvas.addEventListener('pointerup',e=>{if(!game||game.state==='over')return;if(e.pointerType==='touch'&&!game.noTapHit&&game.btns[0])game.up&&game.up(game.btns[0][0])});
// a game's own pick of the game-specific action under the mouse: left = first button, right = second
function mouseGame(e,down){if(!game||game.state==='over')return;const i=e.button===2?1:0;if(game.btns[i]){const k=game.btns[i][0];down?game.down&&game.down(k):game.up&&game.up(k)}}
addEventListener('mouseup',e=>{if(game&&e.button<3)mouseGame(e,false)});
