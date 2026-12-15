// ---------- survival core: mode, settings, key bindings, small helpers, synthesized audio ----------
// Everything in src/survival runs inside one closure (see build/survival.py). Nothing here runs in Viewer mode:
// the base page only calls into SV when SV.on is true, and SV.on only turns on when Survival or Creative is chosen.
const S={on:false,mode:'viewer',paused:false,ui:null,t:0,tick:0,acc:0,dirty:false};
const TPS=20,DT=1/TPS;
const rand=Math.random;
const ri=(a,b)=>a+Math.floor(rand()*(b-a+1));
const lerp=(a,b,t)=>a+(b-a)*t;
const cl=(v,a,b)=>v<a?a:v>b?b:v;
const fl=Math.floor;
function h3(x,y,z,s=0){let h=(x*374761393+y*668265263+z*1274126177+s*2246822519)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
// a position packed into one integer key: x 0..2047, z 0..2047, y 0..127 (world y minus Y0)
const PK=(x,y,z)=>x+z*2048+(y-Y0)*4194304;
const UK=k=>{const yy=fl(k/4194304),r=k-yy*4194304,z=fl(r/2048);return[r-z*2048,yy+Y0,z]};
const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const HDIRS=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
function esc2(s){return esc(s)}

// ---------- settings (small, so localStorage is fine; the world itself lives in IndexedDB) ----------
const SET_KEY='nita-sv-settings';
const DEFAULT_BINDS={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',sneak:'ShiftLeft',sprint:'ControlLeft',
  inventory:'KeyE',drop:'KeyQ',swap:'KeyF',debug:'F3',perspective:'F5'};
const BIND_NAMES={forward:'Walk forward',back:'Walk back',left:'Strafe left',right:'Strafe right',jump:'Jump / swim up',sneak:'Sneak / dive',sprint:'Sprint',
  inventory:'Inventory',drop:'Drop item',swap:'Swap with off hand',debug:'Debug info',perspective:'Camera view'};
const SETTINGS={sens:1,fov:72,master:.8,effects:1,ambient:.7,autoJump:true,bob:true,invertY:false,coords:false,spawnRate:1,binds:{...DEFAULT_BINDS}};
try{const s=JSON.parse(localStorage.getItem(SET_KEY)||'{}');Object.assign(SETTINGS,s);SETTINGS.binds={...DEFAULT_BINDS,...(s.binds||{})}}catch(e){}
function saveSettings(){try{localStorage.setItem(SET_KEY,JSON.stringify(SETTINGS))}catch(e){}}
const K={};               // live key state for survival, kept by our own listeners
const kb=a=>K[SETTINGS.binds[a]]||(a==='sneak'&&K.ShiftRight)||(a==='sprint'&&K.ControlRight);

// ---------- messages ----------
function note(text,ms=2200){const el=$('svNote');if(!el)return;el.textContent=text;el.classList.add('on');clearTimeout(note.h);note.h=setTimeout(()=>el.classList.remove('on'),ms)}
function chat(text){const el=$('svChat');if(!el)return;const d=document.createElement('div');d.textContent=text;el.appendChild(d);while(el.children.length>6)el.firstChild.remove();setTimeout(()=>d.classList.add('old'),8000);setTimeout(()=>d.remove(),10000)}

// ---------- audio: every sound is synthesized with WebAudio, so there are no sound files to license ----------
let AX=null,AM=null,AE=null,AA=null;const NB={};
function audioInit(){try{if(!AX){AX=new(window.AudioContext||window.webkitAudioContext)();AM=AX.createGain();AM.connect(AX.destination);AE=AX.createGain();AE.connect(AM);AA=AX.createGain();AA.connect(AM)}AX.resume();audioLevels()}catch(e){}}
function audioLevels(){if(!AX)return;AM.gain.value=SETTINGS.master;AE.gain.value=SETTINGS.effects;AA.gain.value=SETTINGS.ambient}
function noise(len){const k=Math.round(len*100);if(NB[k])return NB[k];const b=AX.createBuffer(1,Math.max(1,Math.floor(AX.sampleRate*len)),AX.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rand()*2-1;return NB[k]=b}
function outFor(o){const pan=AX.createStereoPanner?AX.createStereoPanner():null;let node=AX.createGain();node.gain.value=o.g==null?1:o.g;
  if(pan){pan.pan.value=cl(o.pan||0,-1,1);node.connect(pan).connect(o.bus||AE)}else node.connect(o.bus||AE);return node}
function burst(o){if(!AX)return;const t=AX.currentTime+(o.at||0),d=o.dur||.1,s=AX.createBufferSource();s.buffer=noise(Math.max(.05,d));
  const f=AX.createBiquadFilter();f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+d);f.Q.value=o.q||1;
  const g=AX.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.5,t+(o.atk||.004));g.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(f).connect(g).connect(outFor(o));s.start(t);s.stop(t+d+.02)}
function tone(o){if(!AX)return;const t=AX.currentTime+(o.at||0),d=o.dur||.2,os=AX.createOscillator();os.type=o.w||'sine';os.frequency.setValueAtTime(o.f||440,t);
  if(o.f2)os.frequency.exponentialRampToValueAtTime(o.f2,t+d);
  if(o.vib){const l=AX.createOscillator(),lg=AX.createGain();l.frequency.value=o.vibf||7;lg.gain.value=o.vib;l.connect(lg).connect(os.frequency);l.start(t);l.stop(t+d)}
  const g=AX.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.2,t+(o.atk||.01));g.gain.exponentialRampToValueAtTime(.0001,t+d);
  let n=os.connect(g);if(o.lp){const f=AX.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;n=g.connect(f);n.connect(outFor(o))}else g.connect(outFor(o));os.start(t);os.stop(t+d+.02)}
const MAT={ // filter colour per surface material: [filter, frequency, q]
  stone:['bandpass',1700,1.2],wood:['bandpass',700,1.6],gravel:['bandpass',1300,.6],grass:['highpass',2200,.7],sand:['highpass',3200,.5],
  glass:['highpass',3000,2],wool:['lowpass',520,.6],metal:['bandpass',2400,4],snow:['highpass',2600,.4],dirt:['bandpass',900,.8],plant:['highpass',2600,.8],slime:['lowpass',400,2]};
function pos3(p){if(!p)return{};const dx=p.x-camera.position.x,dy=p.y-camera.position.y,dz=p.z-camera.position.z,d=Math.hypot(dx,dy,dz);if(d>24)return null;
  const a=Math.atan2(-dx,-dz)-player.yaw;return{g:Math.max(0,1-d/24),pan:-Math.sin(a)*.8}}
// sfx: the one entry point. kind = material verb ('dig','break','place','step') or a named sound; p = world position (optional)
function snd(kind,mat,p){if(!AX||!S.on)return;const P=pos3(p);if(!P)return;const r=.85+rand()*.3;
  const M=MAT[mat]||MAT.stone,base={pan:P.pan,g:P.g};
  switch(kind){
    case'dig':burst({...base,type:M[0],f:M[1]*r,q:M[2],dur:.07,v:.25});if(mat==='wood')tone({...base,f:160*r,f2:110,dur:.06,v:.12,w:'triangle'});break;
    case'break':burst({...base,type:M[0],f:M[1]*r,q:M[2],dur:.18,v:.55});if(mat==='glass'){for(let i=0;i<5;i++)tone({...base,f:2000+rand()*2500,dur:.12,v:.05,at:i*.025})}if(mat==='wood')tone({...base,f:120,f2:70,dur:.12,v:.2,w:'triangle'});break;
    case'place':burst({...base,type:M[0],f:M[1]*.8*r,q:M[2],dur:.1,v:.45});if(mat==='stone'||mat==='wood')tone({...base,f:(mat==='wood'?140:220)*r,f2:90,dur:.07,v:.15,w:'triangle'});break;
    case'step':burst({...base,type:M[0],f:M[1]*r,q:M[2],dur:.06,v:mat==='wool'?.08:.16});break;
    default:(SOUNDS[kind]||(()=>{}))(base,r)}}
const SOUNDS={
  pop:(b,r)=>tone({...b,f:520*r,f2:1100*r,dur:.08,v:.18}),
  orb:(b,r)=>{tone({...b,f:1400*r,dur:.25,v:.1});tone({...b,f:2100*r,dur:.2,v:.06,at:.03})},
  levelup:(b)=>{[523,659,784,1046].forEach((f,i)=>tone({...b,f,dur:.35,v:.12,at:i*.09,w:'triangle'}))},
  eat:(b,r)=>burst({...b,type:'bandpass',f:900*r,q:1.5,dur:.08,v:.35}),
  burp:(b)=>tone({...b,f:120,f2:80,dur:.3,v:.25,w:'sawtooth',lp:500}),
  drink:(b,r)=>tone({...b,f:300*r,f2:500,dur:.12,v:.12}),
  hurt:(b,r)=>{tone({...b,f:240*r,f2:150,dur:.18,v:.3,w:'sawtooth',lp:900});burst({...b,type:'lowpass',f:500,dur:.1,v:.3})},
  death:(b)=>tone({...b,f:220,f2:60,dur:.9,v:.3,w:'sawtooth',lp:700}),
  hit:(b,r)=>burst({...b,type:'lowpass',f:700*r,q:1,dur:.09,v:.6}),
  crit:(b,r)=>{burst({...b,type:'bandpass',f:1500*r,q:2,dur:.12,v:.5});tone({...b,f:900,f2:1400,dur:.1,v:.1})},
  sweep:(b,r)=>burst({...b,type:'highpass',f:1800*r,f2:600,dur:.2,v:.3}),
  splash:(b,r)=>burst({...b,type:'highpass',f:900*r,dur:.4,v:.4}),
  swim:(b,r)=>burst({...b,type:'lowpass',f:700*r,dur:.25,v:.18}),
  bubble:(b,r)=>tone({...b,f:600*r,f2:1300*r,dur:.06,v:.06}),
  click:(b)=>tone({...b,f:1800,dur:.03,v:.08,w:'square',bus:AE}),
  lever:(b)=>{tone({...b,f:900,dur:.03,v:.1,w:'square'});burst({...b,f:1500,dur:.04,v:.2})},
  door:(b,r)=>{burst({...b,type:'bandpass',f:500*r,q:2,dur:.2,v:.4});tone({...b,f:130*r,f2:95,dur:.18,v:.12,w:'sawtooth',lp:600})},
  chest:(b,r)=>{tone({...b,f:180*r,f2:260,dur:.3,v:.1,w:'sawtooth',lp:700});burst({...b,f:700,dur:.15,v:.2})},
  chestClose:(b,r)=>{burst({...b,type:'lowpass',f:600*r,dur:.12,v:.5})},
  craft:(b,r)=>{burst({...b,f:1200*r,dur:.06,v:.25});burst({...b,f:800*r,dur:.06,v:.2,at:.07})},
  furnace:(b)=>burst({...b,type:'lowpass',f:300,dur:.5,v:.12}),
  fire:(b,r)=>{for(let i=0;i<3;i++)burst({...b,type:'highpass',f:3000*r,dur:.02,v:.12,at:rand()*.3})},
  ignite:(b,r)=>{burst({...b,type:'highpass',f:2500*r,dur:.15,v:.3});tone({...b,f:3000,dur:.05,v:.06,w:'square'})},
  fizz:(b)=>burst({...b,type:'highpass',f:3500,dur:.5,v:.25}),
  explode:(b)=>{burst({...b,type:'lowpass',f:500,f2:60,dur:1.6,v:1,atk:.01});burst({...b,type:'bandpass',f:200,dur:.8,v:.6})},
  fuse:(b)=>burst({...b,type:'highpass',f:2200,dur:1.3,v:.35}),
  thunder:(b)=>{burst({...b,type:'lowpass',f:220,f2:40,dur:3.2,v:1,atk:.05,bus:AA});burst({...b,type:'lowpass',f:900,dur:.4,v:.5,bus:AA})},
  bow:(b,r)=>{tone({...b,f:330*r,f2:150,dur:.18,v:.25,w:'triangle'});burst({...b,type:'highpass',f:2500,dur:.12,v:.2})},
  arrowHit:(b,r)=>{burst({...b,type:'bandpass',f:900*r,q:3,dur:.06,v:.4});tone({...b,f:200,dur:.06,v:.1,w:'square'})},
  shield:(b,r)=>{burst({...b,type:'bandpass',f:600*r,q:3,dur:.12,v:.6});tone({...b,f:180,dur:.1,v:.15,w:'square'})},
  toolBreak:(b)=>{burst({...b,type:'highpass',f:2000,dur:.3,v:.5});tone({...b,f:900,f2:300,dur:.25,v:.1,w:'square'})},
  anvil:(b)=>{tone({...b,f:1200,dur:.6,v:.15,w:'triangle'});tone({...b,f:1800,dur:.5,v:.08})},
  enchant:(b)=>{[880,1175,1568].forEach((f,i)=>tone({...b,f,dur:.6,v:.06,at:i*.08,vib:6}))},
  brew:(b)=>{for(let i=0;i<4;i++)tone({...b,f:500+rand()*500,f2:900,dur:.08,v:.06,at:i*.07})},
  bell:(b)=>{tone({...b,f:880,dur:2,v:.2,w:'triangle'});tone({...b,f:1320,dur:1.5,v:.1})},
  piston:(b)=>{burst({...b,type:'lowpass',f:400,dur:.2,v:.5});tone({...b,f:90,dur:.15,v:.2,w:'square'})},
  // creatures: rough synthesized calls, pitched per animal
  cow:(b,r)=>tone({...b,f:105*r,f2:85,dur:.9,v:.22,w:'sawtooth',lp:600,vib:4,vibf:5}),
  pig:(b,r)=>{tone({...b,f:300*r,f2:190,dur:.12,v:.15,w:'square',lp:900});tone({...b,f:280*r,f2:180,dur:.12,v:.15,w:'square',lp:900,at:.16})},
  sheep:(b,r)=>tone({...b,f:380*r,f2:330,dur:.6,v:.14,w:'sawtooth',lp:1400,vib:25,vibf:11}),
  chicken:(b,r)=>{for(let i=0;i<3;i++)tone({...b,f:900*r,f2:700,dur:.05,v:.08,w:'square',lp:2000,at:i*.08})},
  rabbit:(b,r)=>tone({...b,f:1500*r,dur:.05,v:.05}),
  horse:(b,r)=>tone({...b,f:600*r,f2:300,dur:.7,v:.12,w:'sawtooth',lp:1500,vib:40,vibf:14}),
  wolf:(b,r)=>{tone({...b,f:420*r,f2:250,dur:.12,v:.2,w:'sawtooth',lp:1100});tone({...b,f:420*r,f2:250,dur:.12,v:.2,w:'sawtooth',lp:1100,at:.2})},
  cat:(b,r)=>tone({...b,f:700*r,f2:480,dur:.5,v:.1,w:'triangle',vib:10}),
  zombie:(b,r)=>{tone({...b,f:95*r,f2:75,dur:1,v:.2,w:'sawtooth',lp:500,vib:6});burst({...b,type:'lowpass',f:300,dur:.8,v:.15})},
  skeleton:(b,r)=>{for(let i=0;i<4;i++)burst({...b,type:'bandpass',f:2500*r,q:6,dur:.03,v:.25,at:i*.06})},
  spider:(b,r)=>burst({...b,type:'highpass',f:3500*r,dur:.4,v:.2}),
  creeper:(b)=>burst({...b,type:'highpass',f:2000,dur:.5,v:.15}),
  enderman:(b,r)=>tone({...b,f:200*r,f2:500,dur:.8,v:.12,w:'sawtooth',lp:900,vib:60,vibf:9}),
  slime:(b,r)=>burst({...b,type:'lowpass',f:350*r,q:4,dur:.15,v:.5}),
  witch:(b,r)=>{for(let i=0;i<4;i++)tone({...b,f:650*r+i*40,dur:.08,v:.08,w:'triangle',at:i*.09})},
  drowned:(b,r)=>{tone({...b,f:80*r,f2:60,dur:.9,v:.2,w:'sawtooth',lp:350,vib:8})},
  mobHurt:(b,r)=>tone({...b,f:300*r,f2:200,dur:.12,v:.2,w:'square',lp:1200}),
};

// ---------- ambient loops: rain and underwater ----------
const LOOPS={};
function loopGain(name,target,f){if(!AX)return;let L=LOOPS[name];
  if(!L){if(target<.005)return;const s=AX.createBufferSource();s.buffer=noise(2);s.loop=true;const fi=AX.createBiquadFilter();fi.type=f[0];fi.frequency.value=f[1];const g=AX.createGain();g.gain.value=0;
    s.connect(fi).connect(g).connect(AA);s.start();L=LOOPS[name]={s,g,fi}}
  L.g.gain.setTargetAtTime(target,AX.currentTime,.4)}

const API={get on(){return S.on}};
