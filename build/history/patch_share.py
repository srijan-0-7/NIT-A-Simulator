import sys
f = sys.argv[1]
s = open(f, encoding="utf8").read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90])
    s = s.replace(a, b)

# ---------- CSS ----------
rep("@media(max-width:600px){#hud{font-size:12px}",
r"""#fade{position:fixed;inset:0;background:#05070d;opacity:0;pointer-events:none;transition:opacity .7s}
#fade.on{opacity:1}
#cap{position:fixed;left:clamp(16px,4vw,48px);bottom:clamp(24px,7vh,72px);pointer-events:none;opacity:0;transform:translateY(10px);transition:opacity .8s,transform .8s;text-shadow:0 2px 14px rgba(0,0,0,.65);max-width:calc(100vw - 32px)}
#cap.on{opacity:1;transform:none}
#cap b{display:block;font:800 clamp(30px,6vw,54px)/1.05 Archivo,sans-serif;color:#fff}
#cap span{display:block;font:600 clamp(15px,2.4vw,19px)/1.4 Archivo,sans-serif;color:#ffe3c2;margin-top:6px}
#toast{position:fixed;left:50%;top:64px;transform:translateX(-50%);background:var(--pan);border:1px solid var(--line);border-radius:10px;padding:10px 14px;font-size:14px;opacity:0;pointer-events:none;transition:opacity .3s;max-width:calc(100vw - 24px);text-align:center}
#toast.on{opacity:1}
#toast input{display:block;width:min(420px,80vw);margin-top:8px;font:13px system-ui,sans-serif;padding:6px 8px;border-radius:6px;border:1px solid var(--line);background:rgba(0,0,0,.3);color:var(--ink);pointer-events:auto;user-select:text;-webkit-user-select:text}
body.clean #hud,body.clean #tools,body.clean #bar,body.clean #cross,body.clean #touch{display:none!important}
#tourStop{position:fixed;right:12px;top:12px;display:none;background:var(--pan);border:1px solid var(--line);border-radius:8px;height:40px;padding:0 14px;font:600 14px Archivo,sans-serif;color:var(--ink)}
body.touring #tourStop{display:block}
#go2{background:none;border:2px solid var(--acc);border-radius:10px;padding:0 18px;height:50px;font-weight:800;font-size:16px;color:#fff}
@media(max-width:600px){#hud{font-size:12px}""")

# ---------- HTML ----------
rep('<button id="bPlaces" title="P">Places</button>',
    '<button id="bPlaces" title="P">Places</button>\n  <button id="bTour" title="V">Tour</button>\n  <button id="bShare" title="L">Share spot</button>\n  <button id="bPhoto" title="H">Photo</button>')
rep('<button id="go" disabled>Loading…</button>',
    '<button id="go" disabled>Loading…</button><button id="go2" hidden>Watch the sunset tour</button>')
rep('<kbd>Esc</kbd><span>Free the mouse</span>',
    '<kbd>V / L / H</kbd><span>Sunset tour, copy a link to this exact spot, hide the controls for a photo</span>\n    <kbd>Esc</kbd><span>Free the mouse</span>')
rep('<div id="touch">',
    '<div id="fade"></div><div id="cap"><b></b><span></span></div><div id="toast"></div><button id="tourStop">End tour</button>\n<div id="touch">')

# ---------- script ----------
rep("function toggleTex(){",
r"""// ---------- tour, share links, photo mode ----------
const ART_URL='https://claude.ai/artifact/YRX9PVP34aZWSSxMqMAjK2';
const SHOTS=[
  {t:'Main Gate',s:'Gate No. 1, Jirania. The clock dome over the way in',a:[656,96,1735],b:[656,84,1668],l:[656,80,1633],tod:1},
  {t:'Knowledge Park',s:'The fountain, the statue and the Administrative Block',a:[548,98,1190],b:[580,86,1222],l:[593,80,1262],tod:1},
  {t:'Golden Jubilee Knowledge Centre',s:'The Central Library',a:[872,104,1330],b:[872,84,1272],l:[872,82,1236],tod:1},
  {t:'Computer Science and Engineering',s:'Next door to the Library',a:[772,90,1325],b:[808,81,1296],l:[810,78,1262],tod:1},
  {t:'RNT Hostel and Dining Hall',s:'Where the whole campus eats',a:[880,118,870],b:[924,96,818],l:[926,84,765],tod:1},
  {t:'ABV Sports Complex',s:'The indoor stadium dome',a:[1095,128,480],b:[1131,104,428],l:[1131,86,350],tod:1},
  {t:'International Guest House',s:'Red-roofed, on the east side of campus',a:[1175,104,1330],b:[1230,92,1295],l:[1220,84,1228],tod:1},
  {t:'Aryabhatta Hostel',s:'Home for a lot of you',a:[500,136,1000],b:[540,118,955],l:[540,86,870],tod:1},
  {t:'NIT Agartala after dark',s:'Fly it yourself: press Explore',a:[960,150,1360],b:[790,136,1350],l:[872,86,1245],tod:2},
];
let tour=null;
const ease=x=>x<.5?2*x*x:1-(-2*x+2)**2/2;
function aim(from,to){const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];return[Math.atan2(-dx,-dz),Math.atan2(dy,Math.hypot(dx,dz))]}
function areaReady(){const px=player.p.x-X0,pz=player.p.z-Z0;let need=0,have=0;
  for(let cz=Math.floor((pz-112)/32);cz<=Math.floor((pz+112)/32);cz++)for(let cx=Math.floor((px-112)/32);cx<=Math.floor((px+112)/32);cx++){if(cx<0||cz<0||cx>=NC||cz>=NZ)continue;need++;if(chunks.has(cx+','+cz))have++}
  return have>=need}
function capt(t,s){const c=$('cap');c.querySelector('b').textContent=t;c.querySelector('span').textContent=s;c.classList.toggle('on',!!t)}
function startTour(){
  closePanels();showIntro(false);started=true;if(locked)document.exitPointerLock();
  if(!player.fly)toggleFly();
  document.body.classList.add('touring','clean');tour={i:-1,ph:'load',t:0};nextShot();
}
function nextShot(){
  tour.i++;if(tour.i>=SHOTS.length){endTour();return}
  const sh=SHOTS[tour.i];$('fade').classList.add('on');capt('','');
  setTimeout(()=>{if(!tour)return;player.p.set(...sh.a);const[y,p]=aim(sh.a,sh.l);player.yaw=y;player.pitch=p;tod=sh.tod;applyTime();tour.ph='load';tour.t=0},700);
}
function endTour(){
  if(!tour)return;tour=null;document.body.classList.remove('touring','clean');$('fade').classList.remove('on');capt('','');
  player.v.set(0,0,0);if(!isTouch)showIntro(true);
}
function stepTour(dt){
  const sh=SHOTS[tour.i];if(!sh)return;tour.t+=dt;
  if(tour.ph==='load'){if((areaReady()&&tour.t>.9)||tour.t>9){tour.ph='fly';tour.t=0;$('fade').classList.remove('on');setTimeout(()=>tour&&tour.ph==='fly'&&capt(sh.t,sh.s),500)}return}
  const D=8.5,k=ease(Math.min(1,tour.t/D));
  const p=sh.a.map((v,i)=>v+(sh.b[i]-v)*k);player.p.set(...p);const[y,pi]=aim(p,sh.l);player.yaw=y;player.pitch=pi;
  if(tour.t>D-1.2&&$('cap').classList.contains('on'))capt('','');
  if(tour.t>=D){tour.ph='wait';nextShot()}
}
for(const ev of['keydown','pointerdown'])addEventListener(ev,e=>{if(tour&&e.target.id!=='tourStop'&&!(ev==='keydown'&&e.repeat)){if(ev==='keydown'||e.target===canvas)endTour()}},true);
$('tourStop').addEventListener('click',endTour);
function toast(html,ms=3200){const t=$('toast');t.innerHTML=html;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),ms)}
function spotName(){const p=player.p,yd=Math.round(((player.yaw*180/Math.PI)%360+360)%360),pd=Math.round(player.pitch*180/Math.PI)+90;
  return`at-${p.x|0}-${Math.round(p.y)}-${p.z|0}-${yd}-${pd}-${['day','sunset','night'][tod]}-${player.fly?'fly':'walk'}`}
function parseSpot(h){const m=/^at-(\d+)-(\d+)-(\d+)-(\d+)-(\d+)-(day|sunset|night)-(fly|walk)$/.exec(h);if(!m)return null;
  return{x:+m[1]+.5,y:+m[2],z:+m[3]+.5,yaw:+m[4]*Math.PI/180,pitch:(+m[5]-90)*Math.PI/180,tod:['day','sunset','night'].indexOf(m[6]),fly:m[7]==='fly'}}
function goSpot(s){if(s.fly!==player.fly)toggleFly();player.p.set(s.x,s.y,s.z);player.v.set(0,0,0);player.yaw=s.yaw;player.pitch=s.pitch;tod=s.tod;applyTime()}
async function shareSpot(){
  const name=spotName();try{history.replaceState(null,'','#'+name)}catch(e){try{location.hash=name}catch(e2){}}
  const url=ART_URL+'#'+name;let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch(e){}
  toast((ok?'Link copied. Anyone who opens it lands right here, facing the same way, at the same time of day.':'Copy this link to send someone to this exact spot:')+`<input readonly value="${esc(url)}">`,ok?4200:12000);
  const inp=$('toast').querySelector('input');if(!ok&&inp){inp.focus();inp.select()}
  if(locked)document.exitPointerLock();
}
function photo(){if(tour)return;const on=!document.body.classList.contains('clean');document.body.classList.toggle('clean',on);
  if(on)toast(isTouch?'Controls hidden. Take your screenshot, then tap the top of the screen to bring them back.':'Controls hidden. Press H to bring them back.',2600)}
canvas.addEventListener('click',e=>{if(isTouch&&document.body.classList.contains('clean')&&!tour&&e.clientY<innerHeight*0.2)photo()});
function toggleTex(){""")

rep("else if(e.code==='KeyT')toggleTex();",
    "else if(e.code==='KeyT')toggleTex();\n  else if(e.code==='KeyV')startTour();\n  else if(e.code==='KeyL')shareSpot();\n  else if(e.code==='KeyH')photo();")
rep("for(const[id,f]of[['bFly',toggleFly],['bTex',toggleTex],['bNight',toggleNight],['bMap',toggleMap],['bPlaces',togglePlaces]])",
    "for(const[id,f]of[['bFly',toggleFly],['bTex',toggleTex],['bNight',toggleNight],['bMap',toggleMap],['bPlaces',togglePlaces],['bTour',startTour],['bShare',shareSpot],['bPhoto',photo]])")

# start button: a shared spot or #tour in the link
rep("$('go').addEventListener('click',()=>{started=true;showIntro(false);lockMouse()});",
"""let shared=null;
const hashNow=()=>decodeURIComponent(location.hash.slice(1));
$('go').addEventListener('click',()=>{if(shared){goSpot(shared);shared=null;$('go').textContent='Explore the campus'}started=true;showIntro(false);lockMouse()});
$('go2').addEventListener('click',()=>startTour());
addEventListener('hashchange',()=>{const h=hashNow();if(!ready)return;if(h==='tour')startTour();else{const s=parseSpot(h);if(s){goSpot(s);started=true;showIntro(false)}}});""")
rep("if(!ready&&chunks.size>24){ready=true;$('go').disabled=false;$('go').textContent='Explore the campus';status('')}",
"""if(!ready&&chunks.size>24){ready=true;$('go').disabled=false;$('go2').hidden=false;status('');
    const h=hashNow();shared=parseSpot(h);$('go').textContent=shared?'Go to the shared spot':'Explore the campus';
    if(h==='tour'){$('go2').textContent='Start the tour';$('go2').focus()}}""")
rep("  if(started&&!panelOpen()||started&&isTouch)update(dt);",
    "  if(tour){stepTour(dt);camera.position.copy(player.p);camera.rotation.set(player.pitch,player.yaw,0)}\n  else if(started&&!panelOpen()||started&&isTouch)update(dt);")

# phones: shorter view distance by default
rep("let R=256;", "let R=matchMedia('(pointer:coarse)').matches?160:256;")
rep("<option value=\"160\">Near view</option><option value=\"256\" selected>Medium view</option>",
    "<option value=\"160\">Near view</option><option value=\"256\">Medium view</option>")
rep("$('dist').addEventListener('change',",
    "$('dist').value=String(R);U.fogn.value=R*0.55;U.fogf.value=R;\n$('dist').addEventListener('change',")

rep("switch between day, sunset and night, and break or place blocks.",
    "switch between day, sunset and night, watch a sunset flyover tour of the landmarks, share a link to an exact spot, and break or place blocks.")
open(f, "w", encoding="utf8").write(s)
print("ok")
