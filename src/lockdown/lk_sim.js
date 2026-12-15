
// ---------- Lockdown: authoritative simulation ----------
// Pure logic: no DOM, no three.js. The match host runs it (your browser in solo play) and everyone
// else sees per-player views of it. Units are grid cells; time is seconds.
const LK={SPEED:3.6,R:.32,KILL:1.75,REPORT:2.6,USE:1.35,VENT:1.25,TABLE:2.9,SEE:6.5,SEE_IMP:8.5,SEE_DARK:2.4,DOOR_LOCK:10,MELT:40,LIGHT_CD:30};LK.MELT=45;
function lkRng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function lkShuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function lkCreateGame(o){
 const rnd=lkRng(o.seed||Date.now());
 const M=lkBuildMap(o.map,o.seed||1);
 const cfg={tasks:5,killCd:30,discuss:30,vote:30,impostors:1,botLevel:1,confirm:true,...o};
 const nImp=Math.max(1,Math.min(cfg.impostors,Math.floor((cfg.players.length-1)/3)||1));
 const order=lkShuffle(cfg.players.map((_,i)=>i),rnd),imps=new Set(order.slice(0,nImp));
 const g={M,cfg,rnd,t:0,phase:'intro',phaseEnd:4.2,players:[],bodies:[],out:[],meeting:null,sab:null,sabCd:12,doorLocks:{},doorCd:0,
  winner:null,winText:'',emergencyCd:12,progress:0,history:[],seq:0};
 cfg.players.forEach((q,i)=>{
  const seat=M.seats[i%M.seats.length];
  g.players.push({id:q.id,name:q.name,color:q.color|0,cap:q.cap|0,bot:!!q.bot,role:imps.has(i)?'impostor':'student',alive:true,
   x:seat[0],y:seat[1],dir:Math.atan2(M.table.y-seat[1],M.table.x-seat[0]),moving:false,vent:-1,killCd:10,emergency:1,
   items:[],hold:false,left:false,lastMove:0,brain:null,votedFor:undefined,deadAt:0})});
 // tasks: download/upload pairs become one two-step job
 const up=M.tasks.find(t=>t.type==='upload'),pool=M.tasks.filter(t=>t.type!=='upload');
 for(const p of g.players){
  const pick=lkShuffle(pool.slice(),rnd).slice(0,Math.min(cfg.tasks,pool.length));
  p.items=pick.map(t=>({steps:t.type==='download'&&up?[t.i,up.i]:[t.i],step:0}));
 }
 lkUpdateProgress(g);
 g.emit=(e,to)=>{e.seq=++g.seq;e.at=g.t;e.to=to;g.out.push(e);g.history.push(e);if(g.history.length>400)g.history.shift()};
 g.emit({t:'start',map:M.key});
 return g;
}
const lkP=(g,id)=>g.players.find(p=>p.id===id);
const lkDist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function lkWalkable(g,x,y,ghost){const M=g.M;if(!M.inside(x|0,y|0))return false;if(ghost)return true;
 const c=M.at(x|0,y|0);if(M.cell[c]!==1||M.solid[c])return false;const d=M.door[c];return!(d>=0&&g.doorLocks[d]>g.t)}
function lkFree(g,x,y,ghost){const r=LK.R;return lkWalkable(g,x-r,y-r,ghost)&&lkWalkable(g,x+r,y-r,ghost)&&lkWalkable(g,x-r,y+r,ghost)&&lkWalkable(g,x+r,y+r,ghost)}
// moves with wall sliding; returns true if it moved at all
function lkMove(g,p,dx,dy){const gh=!p.alive,x0=p.x,y0=p.y;
 if(gh){p.x=Math.max(1,Math.min(g.M.W-1,p.x+dx));p.y=Math.max(1,Math.min(g.M.H-1,p.y+dy));return true}
 if(lkFree(g,p.x+dx,p.y,false))p.x+=dx;if(lkFree(g,p.x,p.y+dy,false))p.y+=dy;return p.x!==x0||p.y!==y0}
// line of sight: walls, void and locked doors block; furniture does not
function lkSight(g,ax,ay,bx,by){const M=g.M,d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d*3);
 for(let i=1;i<n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n,c=M.at(x|0,y|0);if(M.cell[c]!==1)return false;const dr=M.door[c];if(dr>=0&&g.doorLocks[dr]>g.t)return false}
 return true}
function lkVision(g,p){if(!p.alive)return 99;if(p.role==='impostor')return LK.SEE_IMP;return g.sab&&g.sab.k==='lights'?LK.SEE_DARK:LK.SEE}
function lkSees(g,p,x,y){if(!p.alive)return true;const r=lkVision(g,p);return Math.hypot(x-p.x,y-p.y)<=r&&lkSight(g,p.x,p.y,x,y)}
function lkUpdateProgress(g){let n=0,d=0;for(const p of g.players)if(p.role==='student')for(const it of p.items){n++;if(it.step>=it.steps.length)d++}g.progress=n?d/n:1}
const lkStation=(g,it)=>it.step<it.steps.length?g.M.tasks[it.steps[it.step]]:null;

// A* on the walkable grid (8 directions, no corner cutting). Returns a smoothed list of points.
function lkPath(g,sx,sy,tx,ty){const M=g.M,W=M.W,H=M.H,ok=(x,y)=>lkWalkable(g,x+.5,y+.5,false)&&lkWalkable(g,x+.15,y+.15,false)&&lkWalkable(g,x+.85,y+.85,false);
 let s=[sx|0,sy|0],t=[tx|0,ty|0];
 const near=(p)=>{if(ok(p[0],p[1]))return p;for(let r=1;r<4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(ok(p[0]+dx,p[1]+dy))return[p[0]+dx,p[1]+dy];return p};
 s=near(s);t=near(t);const S=s[0]+s[1]*W,T=t[0]+t[1]*W;if(S===T)return[{x:tx,y:ty}];
 const gS=new Float32Array(W*H).fill(1e9),from=new Int32Array(W*H).fill(-1),open=[S],closed=new Uint8Array(W*H);gS[S]=0;
 const h=c=>{const x=c%W,y=c/W|0,dx=Math.abs(x-t[0]),dy=Math.abs(y-t[1]);return Math.max(dx,dy)+.414*Math.min(dx,dy)};
 const f=new Float32Array(W*H).fill(1e9);f[S]=h(S);let guard=0;
 while(open.length&&guard++<6000){let bi=0;for(let i=1;i<open.length;i++)if(f[open[i]]<f[open[bi]])bi=i;const c=open[bi];open.splice(bi,1);
  if(c===T)break;closed[c]=1;const x=c%W,y=c/W|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H||!ok(X,Y))continue;
   if(dx&&dy&&(!ok(x+dx,y)||!ok(x,y+dy)))continue;const k=X+Y*W;if(closed[k])continue;const ng=gS[c]+(dx&&dy?1.414:1);
   if(ng<gS[k]){gS[k]=ng;f[k]=ng+h(k);from[k]=c;if(!open.includes(k))open.push(k)}}}
 if(from[T]<0)return null;
 const cells=[];for(let c=T;c!==S&&c>=0;c=from[c])cells.push({x:c%W+.5,y:(c/W|0)+.5});cells.reverse();cells[cells.length-1]={x:tx,y:ty};
 // smoothing: skip points while the straight line stays clear for the body radius
 const clear=(a,b)=>{const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d*4);for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;if(!lkFree(g,x,y,false))return false}return true};
 const out=[];let a={x:sx,y:sy},i=0;while(i<cells.length){let j=cells.length-1;while(j>i&&!clear(a,cells[j]))j--;out.push(cells[j]);a=cells[j];i=j+1}
 return out}

// ---------- actions (from humans via UI/network, and from bots) ----------
function lkAct(g,id,a){const p=lkP(g,id);if(!p||p.left||!a)return false;const M=g.M,play=g.phase==='play';
 switch(a.a){
  case 'move':{if(!(g.phase==='play'||g.phase==='intro')||p.vent>=0)return false;
   const x=+a.x,y=+a.y;if(!isFinite(x)||!isFinite(y))return false;
   const dt=Math.max(.05,g.t-p.lastMove),max=LK.SPEED*dt*1.5+.6;p.lastMove=g.t;
   let dx=x-p.x,dy=y-p.y;const d=Math.hypot(dx,dy);if(d>max){dx*=max/d;dy*=max/d}
   if(g.phase==='intro')return false;
   if(!p.alive||lkFree(g,p.x+dx,p.y+dy,false)){p.x+=dx;p.y+=dy}else lkMove(g,p,dx,dy);
   p.dir=isFinite(+a.d)?+a.d:p.dir;p.moving=!!a.m;return true}
  case 'task':{if(!play||p.role!=='student')return false;const it=p.items[a.item];if(!it)return false;const st=lkStation(g,it);
   if(!st||Math.hypot(st.x-p.x,st.y-p.y)>LK.USE+.6)return false;it.step++;lkUpdateProgress(g);
   g.emit({t:'task',id:p.id,item:a.item,done:it.step>=it.steps.length});lkCheckWin(g);return true}
  case 'kill':{const v=lkP(g,a.target);if(!play||p.role!=='impostor'||!p.alive||p.vent>=0||p.killCd>0||!v||!v.alive||v.role==='impostor'||v.vent>=0)return false;
   if(lkDist(p,v)>LK.KILL+.25)return false;
   v.alive=false;v.deadAt=g.t;v.moving=false;g.bodies.push({id:v.id,x:v.x,y:v.y,color:v.color,cap:v.cap,room:M.nameAt(v.x,v.y),at:g.t});
   p.x=v.x;p.y=v.y;p.killCd=g.cfg.killCd;g.emit({t:'kill',k:p.id,v:v.id,x:v.x,y:v.y});lkCheckWin(g);return true}
  case 'report':{const b=g.bodies.find(b=>b.id===a.body);if(!play||!p.alive||p.vent>=0||!b||lkDist(p,b)>LK.REPORT||!lkSight(g,p.x,p.y,b.x,b.y))return false;
   lkMeeting(g,p,b);return true}
  case 'emergency':{if(!play||!p.alive||p.vent>=0||p.emergency<=0||g.emergencyCd>0||(g.sab&&g.sab.k==='meltdown'))return false;
   if(Math.hypot(M.table.x-p.x,M.table.y-p.y)>LK.TABLE)return false;p.emergency--;lkMeeting(g,p,null);return true}
  case 'vent':{const v=M.vents[a.v];if(!play||p.role!=='impostor'||!p.alive||!v)return false;
   if(p.vent<0){if(Math.hypot(v.x-p.x,v.y-p.y)>LK.VENT)return false;p.vent=v.i;p.x=v.x;p.y=v.y;p.moving=false;g.emit({t:'vent',id:p.id,v:v.i,in:true,x:v.x,y:v.y});return true}
   if(!M.vents[p.vent].links.includes(v.i))return false;p.vent=v.i;p.x=v.x;p.y=v.y;g.emit({t:'vent',id:p.id,v:v.i,hop:true,x:v.x,y:v.y},p.id);return true}
  case 'unvent':{if(p.vent<0)return false;const v=M.vents[p.vent];p.vent=-1;g.emit({t:'vent',id:p.id,v:v.i,in:false,x:v.x,y:v.y});return true}
  case 'sab':{if(!play||p.role!=='impostor'||p.vent>=0&&a.k!=='doors')return false;
   if(a.k==='doors'){const r=M.rooms.find(r=>r.name===a.room);if(!r||g.doorCd>0)return false;
    let n=0;for(const d of M.doors)if(d.rooms.includes(r.i)){g.doorLocks[d.i]=g.t+LK.DOOR_LOCK;n++}if(!n)return false;
    g.doorCd=20;for(const q of g.players)if(q.alive)lkUnstick(g,q);g.emit({t:'doors',room:r.name,until:g.t+LK.DOOR_LOCK});return true}
   if(g.sab||g.sabCd>0)return false;
   if(a.k==='lights'){g.sab={k:'lights',t:g.t};g.sabCd=LK.LIGHT_CD;g.emit({t:'sab',k:'lights'});return true}
   if(a.k==='meltdown'){g.sab={k:'meltdown',t:g.t,end:g.t+LK.MELT,hold:[0,0]};g.sabCd=LK.LIGHT_CD;g.emit({t:'sab',k:'meltdown',end:g.sab.end});return true}
   return false}
  case 'fix':{if(!play||!p.alive||!g.sab||g.sab.k!=='lights'||Math.hypot(M.lights.x-p.x,M.lights.y-p.y)>LK.USE+.6)return false;
   g.sab=null;g.emit({t:'fixed',k:'lights',id:p.id});return true}
  case 'hold':{p.hold=!!a.on;return true}
  case 'vote':{const m=g.meeting;if(!m||m.stage!=='vote'||!p.alive||p.id in m.votes)return false;
   const tg=a.target==='skip'?'skip':lkP(g,a.target);if(tg!=='skip'&&(!tg||!tg.alive))return false;
   m.votes[p.id]=tg==='skip'?'skip':tg.id;g.emit({t:'voted',id:p.id});
   if(g.players.filter(q=>q.alive&&!q.left).every(q=>q.id in m.votes))m.end=Math.min(m.end,g.t+1);return true}
  case 'chat':{const text=String(a.text||'').replace(/\s+/g,' ').trim().slice(0,140);if(!text)return false;
   if(!g.meeting&&p.alive)return false;const dead=!p.alive;
   const e={t:'chat',id:p.id,name:p.name,color:p.color,text,ghost:dead};
   if(dead)for(const q of g.players){if(!q.alive)g.emit({...e},q.id)}else g.emit(e);
   if(g.meeting&&!dead)g.meeting.chat.push({id:p.id,text,at:g.t});return true}
 }
 return false}
function lkUnstick(g,p){if(lkFree(g,p.x,p.y,false))return;for(let r=.5;r<4;r+=.5)for(let a=0;a<8;a++){const x=p.x+Math.cos(a*Math.PI/4)*r,y=p.y+Math.sin(a*Math.PI/4)*r;if(lkFree(g,x,y,false)){p.x=x;p.y=y;return}}}

function lkMeeting(g,caller,body){
 const M=g.M;g.phase='meeting';
 g.meeting={caller:caller.id,body:body?body.id:null,bodyRoom:body?body.room:null,stage:'talk',start:g.t,talkEnd:g.t+g.cfg.discuss,end:g.t+g.cfg.discuss+g.cfg.vote,votes:{},chat:[]};
 if(g.sab&&g.sab.k==='lights')g.sab=null;g.doorLocks={};
 g.players.forEach((p,i)=>{if(p.vent>=0)p.vent=-1;p.hold=false;p.moving=false;const s=M.seats[i%M.seats.length];if(p.alive){p.x=s[0];p.y=s[1];p.dir=Math.atan2(M.table.y-s[1],M.table.x-s[0])}});
 g.emit({t:'meeting',caller:caller.id,body:body?body.id:null,room:body?body.room:null});
 lkBotsMeeting(g);
}
function lkResolve(g){const m=g.meeting,tally={};
 for(const [v,tg] of Object.entries(m.votes))tally[tg]=(tally[tg]||0)+1;
 let best=null,top=0,tie=false;for(const[k,n]of Object.entries(tally)){if(n>top){top=n;best=k;tie=false}else if(n===top)tie=true}
 const out=!best||tie||best==='skip'?null:best;
 g.emit({t:'reveal',votes:{...m.votes},out});
 return out}

function lkCheckWin(g){if(g.winner)return;
 const live=g.players.filter(p=>p.alive&&!p.left),I=live.filter(p=>p.role==='impostor').length,S=live.length-I;
 if(!g.players.some(p=>p.role==='impostor'&&!p.left&&p.alive)&&g.phase!=='intro')return lkEnd(g,'student','All impostors were found.');
 if(I>=S)return lkEnd(g,'impostor','The impostors took over the building.');
 if(g.progress>=1)return lkEnd(g,'student','Every task is done. The building is safe.');
}
function lkEnd(g,w,text){if(g.winner)return;g.winner=w;g.winText=text;g.phase='over';g.sab=null;
 g.emit({t:'over',winner:w,text,roles:Object.fromEntries(g.players.map(p=>[p.id,p.role]))})}

function lkStep(g,dt){
 if(g.phase==='over')return;g.t+=dt;
 if(g.phase==='intro'){if(g.t>=g.phaseEnd){g.phase='play';g.emit({t:'play'})}lkBots(g,dt);return}
 if(g.phase==='meeting'){const m=g.meeting;
  if(m.stage==='talk'&&g.t>=m.talkEnd){m.stage='vote';g.emit({t:'votestart',end:m.end})}
  if(m.stage==='vote'&&g.t>=m.end){m.stage='reveal';m.out=lkResolve(g);m.revealEnd=g.t+4.5}
  if(m.stage==='reveal'&&g.t>=m.revealEnd){
   const o=m.out?lkP(g,m.out):null;
   if(o){o.alive=false;o.deadAt=g.t;o.ejected=true}
   const imps=g.players.filter(p=>p.role==='impostor'&&p.alive&&!p.left).length;
   g.phase='eject';g.phaseEnd=g.t+6.5;g.bodies=[];
   g.emit({t:'eject',id:o?o.id:null,name:o?o.name:'',impostor:o?o.role==='impostor':false,left:imps,confirm:g.cfg.confirm});
  }
  lkBots(g,dt);return}
 if(g.phase==='eject'){if(g.t>=g.phaseEnd){g.meeting=null;g.phase='play';g.emergencyCd=15;
   for(const p of g.players){if(p.role==='impostor')p.killCd=g.cfg.killCd;if(p.brain){p.brain.path=null;p.brain.mode='idle';p.brain.witness=null;p.brain.defended=0;p.brain.found=null;p.brain.over=null;for(const k in p.brain.sus)p.brain.sus[k]*=.5}}g.emit({t:'play'});lkCheckWin(g)}return}
 // play
 for(const p of g.players)if(p.killCd>0&&p.vent<0)p.killCd=Math.max(0,p.killCd-dt);
 g.sabCd=Math.max(0,g.sabCd-dt);g.doorCd=Math.max(0,g.doorCd-dt);g.emergencyCd=Math.max(0,g.emergencyCd-dt);
 for(const k in g.doorLocks)if(g.doorLocks[k]<=g.t)delete g.doorLocks[k];
 if(g.sab&&g.sab.k==='meltdown'){const s=g.sab,M=g.M;
  const on=M.meltdown.map(c=>g.players.some(p=>p.alive&&p.hold&&Math.hypot(c.x-p.x,c.y-p.y)<LK.USE+.6));
  s.hold=on.map(Boolean);if(on[0]&&on[1]){s.both=(s.both||0)+dt;if(s.both>1.2){g.sab=null;for(const p of g.players)p.hold=false;g.emit({t:'fixed',k:'meltdown'})}}else s.both=0;
  if(g.sab&&g.t>=s.end)return lkEnd(g,'impostor','The server room melted down.')}
 lkBots(g,dt);
 lkCheckWin(g);
}
// remove a player who disconnected
function lkLeave(g,id){const p=lkP(g,id);if(!p||p.left)return;p.left=true;if(p.alive){p.alive=false;p.deadAt=g.t}
 g.emit({t:'left',id,name:p.name});if(g.meeting&&g.meeting.votes)delete g.meeting.votes[id];lkCheckWin(g)}

// What one player is allowed to know. Others' roles stay hidden until the match ends.
function lkView(g,id){const me=lkP(g,id),M=g.M,over=g.phase==='over';
 const imp=me&&me.role==='impostor';
 const v={t:+g.t.toFixed(2),ph:g.phase,pe:+(g.phaseEnd||0).toFixed(2),pr:+g.progress.toFixed(3),win:g.winner,wt:g.winText,
  pl:g.players.map(p=>{const hide=p.vent>=0&&p.id!==id&&!(imp&&p.role==='impostor');
   const o={id:p.id,n:p.name,c:p.color,h:p.cap,b:p.bot?1:0,x:+p.x.toFixed(2),y:+p.y.toFixed(2),d:+p.dir.toFixed(2),m:p.moving?1:0,a:p.alive?1:0,l:p.left?1:0};
   if(hide)o.hid=1;if(p.ejected)o.ej=1;if(over||(imp&&p.role==='impostor')||p.id===id)o.r=p.role;return o}),
  bo:g.bodies.map(b=>({id:b.id,x:b.x,y:b.y,c:b.color,h:b.cap})),
  sab:g.sab?{k:g.sab.k,end:g.sab.end,hold:g.sab.hold}:null,dl:g.doorLocks,
  mt:g.meeting?{caller:g.meeting.caller,body:g.meeting.body,room:g.meeting.bodyRoom,st:g.meeting.stage,te:g.meeting.talkEnd,end:g.meeting.end,
   voted:Object.keys(g.meeting.votes),votes:g.meeting.stage==='reveal'?g.meeting.votes:null,out:g.meeting.out}:null};
 if(me){v.me={role:me.role,kcd:+me.killCd.toFixed(1),em:me.emergency,emcd:+g.emergencyCd.toFixed(1),sabcd:+g.sabCd.toFixed(1),doorcd:+g.doorCd.toFixed(1),vent:me.vent,
  items:me.items.map(it=>({s:it.steps,k:it.step}))}}
 return v}
function lkDrain(g,id){const ev=g.out.filter(e=>!e.to||e.to===id);return ev}
