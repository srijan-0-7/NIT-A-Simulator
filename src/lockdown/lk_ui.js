
// ---------- Lockdown: client, HUD, meetings, lobby ----------
// lkClient runs the match: in solo play and for the online host it owns the simulation; other players
// receive their own view of it over the socket. Either way the HUD reads lkClient.view.
const lkClient={active:false,mode:'',g:null,view:null,me:'',local:null,events:[],mid:'',cfg:null,acc:0,sendAt:0,task:null,open:null,ui:{},lastRoom:'',held:false};
const LK_ICON={use:'✋',report:'!',kill:'❄',vent:'▦',sab:'⚡',map:'▤'};
let lkRoot=null;
function lkSnd(k,i=0){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.connect(g).connect(AC.destination);
 const set=(type,f0,f1,dur,vol)=>{o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.start(t);o.stop(t+dur+.02)};
 if(k==='click')set('square',660,880,.08,.05);else if(k==='blip')set('triangle',300+i*60,300+i*60,.18,.09);else if(k==='bad')set('sawtooth',180,90,.25,.07);
 else if(k==='chime'){set('triangle',660,1320,.35,.1);setTimeout(()=>lkSnd('blip',8),120)}else if(k==='vent')set('square',90,40,.3,.12);
 else if(k==='freeze'){set('sawtooth',1400,120,.55,.12);const n=AC.createBuffer(1,AC.sampleRate*.35,AC.sampleRate),d=n.getChannelData(0);for(let j=0;j<d.length;j++)d[j]=(Math.random()*2-1)*Math.pow(1-j/d.length,2);
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),gg=AC.createGain();f.type='highpass';f.frequency.value=2500;gg.gain.value=.35;s.buffer=n;s.connect(f).connect(gg).connect(AC.destination);s.start(t)}
 else if(k==='alarm'){set('square',520,520,1.4,.07);const o2=AC.createOscillator(),g2=AC.createGain();o2.type='square';o2.frequency.setValueAtTime(390,t);for(let j=0;j<6;j++)o2.frequency.setValueAtTime(j%2?390:520,t+j*.22);g2.gain.setValueAtTime(.06,t);g2.gain.exponentialRampToValueAtTime(.001,t+1.4);o2.connect(g2).connect(AC.destination);o2.start(t);o2.stop(t+1.45)}
 else if(k==='sab')set('sawtooth',220,110,.9,.08);else if(k==='door')set('square',140,60,.2,.15);else if(k==='vote')set('triangle',520,780,.12,.08);
 else if(k==='eject')set('sine',300,60,2.2,.12);else if(k==='win'){set('triangle',523,1046,.9,.1)}else if(k==='lose')set('triangle',440,180,1.1,.1);
 else if(k==='reveal')set('sine',110,220,1.6,.14);
 else if(k==='beat'){set('sine',70,48,.16,.35);setTimeout(()=>lkSnd('beat2'),170)}else if(k==='beat2')set('sine',60,42,.14,.25)}catch(e){}}

// ---------- start / stop ----------
function lkProfile(){return{name:($('nick')?.value||preference('nick')||'Player').trim().slice(0,16)||'Player',color:Math.max(0,$('jersey')?.selectedIndex||0),cap:Math.max(0,$('hair')?.selectedIndex||0)}}
function lkStartSolo(o){const me=lkProfile(),n=Math.max(4,Math.min(10,o.size||6));
 const names=lkShuf(LK_BOT_NAMES.filter(x=>x.toLowerCase()!==me.name.toLowerCase())),used=new Set([me.color]);
 const players=[{id:'me',name:me.name,color:me.color,cap:me.cap,bot:false}];
 for(let i=1;i<n;i++){let c=0;while(used.has(c)&&c<LK_COL.length-1)c++;used.add(c);players.push({id:'bot'+i,name:names[i-1],color:c,cap:lkR(4),bot:true})}
 const map=o.map==='random'?LK_MAP_KEYS[lkR(LK_MAP_KEYS.length)]:o.map;
 lkBegin({mode:'solo',me:'me',cfg:{...o,map,seed:(Math.random()*1e9)|0,players}})}
// begin a match. mode: solo | host | peer. cfg carries map, seed, players and rules (identical for everyone)
function lkBegin({mode,me,cfg,mid=''}){
 if(lkClient.active)lkStop(true);if(game)endGame(true);if(tour)endTour();club.close();kp.close?.();closePanels();showIntro(false);$('games')?.classList.remove('show');
 if(locked)document.exitPointerLock();for(const k in keys)keys[k]=false;started=true;
 Object.assign(lkClient,{active:true,mode,me,cfg,mid,g:null,view:null,events:[],acc:0,sendAt:0,task:null,open:null,lastRoom:'',held:false,ended:false});
 if(mode!=='peer'){lkClient.g=lkCreateGame({...cfg,discuss:cfg.discuss??30,vote:cfg.vote??30});lkClient.view=lkView(lkClient.g,me)}
 const M=lkClient.g?lkClient.g.M:lkBuildMap(cfg.map,cfg.seed);lkClient.M=M;lkBuildView(M);
 const p=lkClient.view?.pl.find(q=>q.id===me);lkClient.local=p?{x:p.x,y:p.y,d:p.d,m:0}:{x:M.table.x,y:M.table.y+2,d:0,m:0};
 document.body.classList.add('lk');lkHud();lkRoot.hidden=false;lkSnd('reveal');
 clearInterval(lkClient.timer);lkClient.last=performance.now();lkClient.timer=setInterval(lkTick,50);
}
function lkStop(silent){clearInterval(lkClient.timer);if(lkClient.mode==='peer'||lkClient.mode==='host')post('lkleave',{mid:lkClient.mid});
 lkClient.active=false;lkClient.g=null;lkClient.view=null;lkCloseTask();lkDisposeView();document.body.classList.remove('lk');if(lkRoot){lkRoot.hidden=true;lkRoot.replaceChildren()}
 renderer.setClearColor(0x9cc8f0);if(typeof applyTime==='function')applyTime();if(!silent)note?.('Back on campus')}

// ---------- simulation tick (host and solo) and networking ----------
function lkTick(){const now=performance.now(),dt=Math.min(1,(now-lkClient.last)/1000);lkClient.last=now;
 if(!lkClient.active)return;
 const g=lkClient.g;
 if(g){lkClient.acc+=dt;let n=0;while(lkClient.acc>=.05&&n<20){lkClient.acc-=.05;n++;lkStep(g,.05)}
  lkClient.view=lkView(g,lkClient.me);
  const mine=lkDrain(g,lkClient.me);
  if(lkClient.mode==='host'){const Q=lkClient.queue||(lkClient.queue={});
   for(const p of g.players){if(p.bot||p.id===lkClient.me||p.left)continue;const q=Q[p.id]||(Q[p.id]=[]);for(const e of g.out)if(!e.to||e.to===p.id)q.push(e)}
   if(now>=lkClient.sendAt){lkClient.sendAt=now+100;const pack={};
    for(const p of g.players)if(!p.bot&&p.id!==lkClient.me&&!p.left){pack[p.id]={v:lkView(g,p.id),ev:lkStrip(Q[p.id]||[])};Q[p.id]=[]}
    if(Object.keys(pack).length)post('lkh',{mid:lkClient.mid,v:pack})}}
  g.out=[];
  lkHandle(mine)}
 // my movement goes to the simulation (directly, or through the host)
 const L=lkClient.local;if(L&&lkClient.view){const act={a:'move',x:+L.x.toFixed(2),y:+L.y.toFixed(2),d:+L.d.toFixed(2),m:L.m};
  if(g)lkAct(g,lkClient.me,act);else if(now>=(lkClient.moveAt||0)){lkClient.moveAt=now+90;post('lki',{mid:lkClient.mid,act})}}
}
const lkStrip=ev=>ev.map(e=>{const o={...e};delete o.to;delete o.seen;return o});
function lkSend(act){if(!lkClient.active)return;if(lkClient.g){const ok=lkAct(lkClient.g,lkClient.me,act);return ok}post('lki',{mid:lkClient.mid,act});return true}
// messages from the server about matches
function lkNet(d){
 if(d.t==='lkq'){lkLobbyStatus(d.text);return}
 if(d.t==='lkb'){lkLobbyClose();lkBegin({mode:d.host===myId?'host':'peer',me:myId,mid:d.mid,cfg:d.cfg});return}
 if(!lkClient.active||d.mid&&d.mid!==lkClient.mid)return;
 if(d.t==='lks'){lkClient.view=d.v;lkHandle(d.ev||[]);return}
 if(d.t==='lki'&&lkClient.g){lkAct(lkClient.g,d.from,d.act);return}
 if(d.t==='lkgone'&&lkClient.g){lkLeave(lkClient.g,d.id);return}
 if(d.t==='lkx'){lkToast(d.text||'The match ended');lkClient.g=null;setTimeout(()=>lkStop(true),2600)}
}

// ---------- per-frame: input, prediction, render, HUD ----------
function lkFrame(now){const dt=Math.min(.05,(now-(lkClient.fl||now))/1000);lkClient.fl=now;const V=lkClient.view;if(!V)return;
 const me=V.pl.find(p=>p.id===lkClient.me),L=lkClient.local,M=lkClient.M;
 if(me&&L){const canMove=(V.ph==='play')&&!lkClient.task&&!lkClient.open&&me.a!==undefined&&(V.me?.vent??-1)<0;
  let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x,my=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)-joy.y;
  const len=Math.hypot(mx,my);if(len>1){mx/=len;my/=len}
  if(canMove&&len>.1){const sp=LK.SPEED*dt,dx=mx*sp,dy=my*sp;
   if(!me.a){L.x=Math.max(1,Math.min(M.W-1,L.x+dx));L.y=Math.max(1,Math.min(M.H-1,L.y+dy))}
   else{if(lkFreeLocal(L.x+dx,L.y))L.x+=dx;if(lkFreeLocal(L.x,L.y+dy))L.y+=dy}
   L.d=Math.atan2(my,mx);L.m=1}else L.m=0;
  // the host can move me (meetings, freezes, vents): snap when far apart
  if(Math.hypot(me.x-L.x,me.y-L.y)>(V.ph==='play'&&(V.me?.vent??-1)<0?2.2:.05)){L.x=me.x;L.y=me.y}
  const room=M.nameAt(L.x,L.y);if(room!==lkClient.lastRoom&&V.ph==='play'){lkClient.lastRoom=room;lkRoomToast(room)}}
 lkRender(now,dt);lkHudFrame(V,me);
}
function lkFreeLocal(x,y){const V=lkClient.view,M=lkClient.M,r=LK.R,ok=(x,y)=>{if(!M.inside(x|0,y|0))return false;const c=M.at(x|0,y|0);if(M.cell[c]!==1||M.solid[c])return false;const d=M.door[c];return!(d>=0&&(V.dl[d]||0)>V.t)};
 return ok(x-r,y-r)&&ok(x+r,y-r)&&ok(x-r,y+r)&&ok(x+r,y+r)}

// ---------- events ----------
function lkHandle(list){const V=lkClient.view;if(!V)return;for(const e of list){
 const me=lkClient.me,P=id=>V.pl.find(p=>p.id===id);
 switch(e.t){
  case 'start':lkRoleReveal();break;
  case 'kill':{const vis=e.k===me||e.v===me||lkVisibleAt(e.x,e.y)||!P(me)?.a;if(vis){lkBurst(e.x,e.y);lkSnd('freeze');lkv.uni.uFlash.value=.35}
   if(e.v===me){lkv.shake=1.2;lkSplash('You were frozen','You are a ghost now. Keep doing your tasks.','ice');lkCloseTask()}else if(e.k===me)lkv.shake=.5;break}
  case 'meeting':{lkCloseTask();lkSnd('alarm');lkSplash(e.body?'Frozen student reported':'Emergency meeting',e.body?`${P(e.body)?.n||'Someone'} found in ${e.room} · called by ${P(e.caller)?.n||''}`:`Called by ${P(e.caller)?.n||''}`,'meet');
   lkClient.chat=[];lkClient.vote=null;setTimeout(()=>{if(lkClient.view?.ph==='meeting')lkMeetingOpen()},2200);break}
  case 'votestart':lkSnd('click');break;
  case 'voted':lkSnd('vote');break;
  case 'reveal':lkClient.reveal={votes:e.votes,out:e.out};lkMeetingDraw();break;
  case 'eject':lkMeetingClose();lkEject(e);break;
  case 'chat':lkClient.chat=(lkClient.chat||[]).concat(e).slice(-60);lkMeetingChat();if(!lkClient.open&&e.ghost)lkToast(`👻 ${e.name}: ${e.text}`);break;
  case 'sab':lkSnd('sab');lkBanner();if(e.k==='lights'&&P(me)?.r!=='impostor')lkv.uni.uFlash.value=.25;break;
  case 'fixed':lkSnd('chime');lkToast(e.k==='lights'?'Lights restored':'Meltdown stopped');if(lkClient.task?.sab)lkCloseTask();break;
  case 'doors':lkSnd('door');lkToast(`${e.room} doors locked`);break;
  case 'task':if(e.id===me){lkSnd('chime');if(e.done)lkToast('Task complete')}break;
  case 'vent':{const a=lkv.avatars.get(e.id);if(a&&(e.id===me||lkVisibleAt(e.x,e.y))){a.venting=.4;lkSnd('vent');const lid=lkv.ventLids[e.v];if(lid){lid.rotation.x=-1.2;setTimeout(()=>lid.rotation.x=0,350)}}break}
  case 'left':lkToast(`${e.name} left the match`);break;
  case 'over':lkCloseTask();lkMeetingClose();setTimeout(()=>lkOver(e),e.winner?900:0);break;
  case 'play':lkMeetingClose();break;
 }}}

// ---------- HUD ----------
function lkHud(){if(!lkRoot){lkRoot=lkEl('div','',document.body);lkRoot.id='lk'}lkRoot.replaceChildren();const R=lkRoot,ui=lkClient.ui={};
 ui.tasks=lkEl('div','lk-tasks',R);ui.bar=lkEl('div','lk-bar',R);ui.barFill=lkEl('i','',ui.bar);ui.barTxt=lkEl('span','',ui.bar,'Total tasks completed');
 const tr=lkEl('div','lk-tr',R);ui.mapBtn=lkEl('button','lk-sq',tr);ui.mapBtn.innerHTML='<b>▤</b><small>Map</small>';ui.mapBtn.onclick=()=>lkMap();
 ui.menuBtn=lkEl('button','lk-sq',tr);ui.menuBtn.innerHTML='<b>☰</b><small>Menu</small>';ui.menuBtn.onclick=()=>lkMenu();
 ui.banner=lkEl('div','lk-banner',R);ui.banner.hidden=true;ui.room=lkEl('div','lk-room',R);ui.toast=lkEl('div','lk-toast',R);
 const acts=ui.acts=lkEl('div','lk-acts',R);
 const mk=(k,label,key,fn)=>{const b=lkEl('button','lk-act lk-'+k,acts);b.innerHTML=`<b>${LK_ICON[k]}</b><span>${label}</span><kbd>${key}</kbd><em></em>`;b.onclick=fn;return b};
 ui.sab=mk('sab','Sabotage','F',()=>lkMap(true));ui.vent=mk('vent','Vent','V',()=>lkDo('vent'));ui.kill=mk('kill','Freeze','Q',()=>lkDo('kill'));
 ui.report=mk('report','Report','R',()=>lkDo('report'));ui.use=mk('use','Use','E',()=>lkDo('use'));
 ui.ventNav=lkEl('div','lk-ventnav',R);ui.ventNav.hidden=true;
 if(isTouch){ui.joy=lkEl('div','lk-joy',R);ui.knob=lkEl('i','',ui.joy);let id=null;const c={x:0,y:0};
  const mv=t=>{const r=ui.joy.getBoundingClientRect();let x=(t.clientX-r.left-r.width/2)/(r.width/2),y=(t.clientY-r.top-r.height/2)/(r.height/2);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=-y;ui.knob.style.transform=`translate(${x*36}px,${y*36}px)`};
  ui.joy.addEventListener('touchstart',e=>{id=e.changedTouches[0].identifier;mv(e.changedTouches[0]);e.preventDefault()},{passive:false});
  ui.joy.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===id)mv(t);e.preventDefault()},{passive:false});
  ui.joy.addEventListener('touchend',()=>{id=null;joy.x=joy.y=0;ui.knob.style.transform=''})}
 ui.task=lkEl('div','lk-modal',R);ui.task.hidden=true;ui.meet=lkEl('div','lk-meet',R);ui.meet.hidden=true;ui.mapEl=lkEl('div','lk-map',R);ui.mapEl.hidden=true;
 ui.splash=lkEl('div','lk-splash',R);ui.splash.hidden=true;
}
// what can I do right now, and with what
function lkTargets(){const V=lkClient.view,M=lkClient.M,me=V&&V.pl.find(p=>p.id===lkClient.me),L=lkClient.local;if(!me||!L||V.ph!=='play')return{};
 const out={},imp=me.r==='impostor',alive=!!me.a,vent=V.me?.vent??-1;
 if(vent>=0)return{vent:{exit:true}};
 // use: my next task station, the switchboard, meltdown consoles, the bell
 if(!imp||true){let best=null,bd=LK.USE+.4;
  if(V.me&&!imp)V.me.items.forEach((it,i)=>{if(it.k>=it.s.length)return;const t=M.tasks[it.s[it.k]],d=Math.hypot(t.x-L.x,t.y-L.y);if(d<bd){bd=d;best={kind:'task',item:i,task:t}}});
  if(alive&&V.sab?.k==='lights'){const d=Math.hypot(M.lights.x-L.x,M.lights.y-L.y);if(d<bd){bd=d;best={kind:'lights'}}}
  if(alive&&V.sab?.k==='meltdown')M.meltdown.forEach((c,i)=>{const d=Math.hypot(c.x-L.x,c.y-L.y);if(d<bd){bd=d;best={kind:'melt',i}}});
  if(alive&&Math.hypot(M.table.x-L.x,M.table.y-L.y)<LK.TABLE-.2&&!best)best={kind:'bell'};
  if(best)out.use=best}
 if(alive){const b=V.bo.find(b=>Math.hypot(b.x-L.x,b.y-L.y)<LK.REPORT&&lkVisibleAt(b.x,b.y));if(b)out.report=b}
 if(imp&&alive){let best=null,bd=LK.KILL;for(const p of V.pl){if(p.id===lkClient.me||!p.a||p.hid||p.r==='impostor')continue;const d=Math.hypot(p.x-L.x,p.y-L.y);if(d<bd&&lkVisibleAt(p.x,p.y)){bd=d;best=p}}if(best)out.kill=best;
  const v=M.vents.find(v=>Math.hypot(v.x-L.x,v.y-L.y)<LK.VENT);if(v)out.vent={v}}
 return out}
function lkDo(k){const V=lkClient.view;if(!V||lkClient.task||lkClient.open)return;const T=lkTargets(),me=V.pl.find(p=>p.id===lkClient.me);
 if(k==='use'){const u=T.use;if(!u)return;
  if(u.kind==='task')lkOpenTask(u.task,()=>lkSend({a:'task',item:u.item}));
  else if(u.kind==='lights')lkOpenTask({type:'lights',title:'Fix the lights',room:lkClient.M.lights.room},()=>lkSend({a:'fix'}),true);
  else if(u.kind==='melt')lkOpenMelt(u.i);
  else if(u.kind==='bell'){if((V.me?.em||0)<=0)return lkToast('No emergency meetings left');if((V.me?.emcd||0)>0)return lkToast(`Emergency button ready in ${Math.ceil(V.me.emcd)}s`);if(V.sab?.k==='meltdown')return lkToast('Stop the meltdown first');lkSend({a:'emergency'})}}
 if(k==='report'&&T.report)lkSend({a:'report',body:T.report.id});
 if(k==='kill'&&T.kill&&(V.me?.kcd||0)<=0)lkSend({a:'kill',target:T.kill.id});
 if(k==='vent'){if((V.me?.vent??-1)>=0)lkSend({a:'unvent'});else if(T.vent)lkSend({a:'vent',v:T.vent.v.i})}
}
function lkHudFrame(V,me){const ui=lkClient.ui;if(!ui.tasks||!me)return;const M=lkClient.M,imp=me.r==='impostor';
 // task list
 const key=JSON.stringify(V.me?.items)+imp+me.a;if(ui.tasksKey!==key){ui.tasksKey=key;ui.tasks.replaceChildren();
  lkEl('h3','',ui.tasks,imp?'Impostor':me.a?'Your tasks':'Ghost tasks');
  if(imp){const mates=V.pl.filter(p=>p.r==='impostor'&&p.id!==lkClient.me).map(p=>p.n);lkEl('p','lk-imp',ui.tasks,'Freeze students without being seen. Fake tasks to blend in.');if(mates.length)lkEl('p','lk-imp',ui.tasks,'Partner: '+mates.join(', '))}
  for(const it of V.me?.items||[]){const t=M.tasks[it.s[Math.min(it.k,it.s.length-1)]],done=it.k>=it.s.length;
   const li=lkEl('div','lk-t'+(done?' done':''),ui.tasks);li.textContent=`${t.room}: ${t.title}${it.s.length>1?` (${Math.min(it.k,it.s.length)}/${it.s.length})`:''}`}}
 ui.barFill.style.width=(V.pr*100)+'%';
 // action buttons
 const T=lkTargets(),play=V.ph==='play';
 ui.use.disabled=!T.use;ui.use.querySelector('span').textContent=T.use?.kind==='bell'?'Emergency':T.use?.kind==='melt'?'Hold':'Use';
 ui.report.disabled=!T.report;ui.report.hidden=!me.a;
 ui.kill.hidden=ui.vent.hidden=ui.sab.hidden=!imp;
 if(imp){const cd=V.me?.kcd||0;ui.kill.disabled=!T.kill||cd>0||!me.a;ui.kill.querySelector('em').textContent=cd>0?Math.ceil(cd):'';ui.kill.hidden=!me.a;
  ui.vent.disabled=!T.vent;ui.vent.hidden=!me.a;ui.vent.querySelector('span').textContent=(V.me?.vent??-1)>=0?'Exit':'Vent';
  const scd=V.me?.sabcd||0;ui.sab.querySelector('em').textContent=scd>0&&!V.sab?Math.ceil(scd):'';ui.sab.disabled=!play}
 ui.acts.hidden=!play;ui.bar.hidden=V.ph==='intro';
 // vent navigation
 const vi=V.me?.vent??-1;ui.ventNav.hidden=vi<0;if(vi>=0&&ui.ventKey!==vi){ui.ventKey=vi;ui.ventNav.replaceChildren();lkEl('span','',ui.ventNav,'Ducts lead to');
  for(const j of M.vents[vi].links){const b=lkEl('button','',ui.ventNav,M.vents[j].room);b.onclick=()=>lkSend({a:'vent',v:j})}}
 if(vi<0)ui.ventKey=-1;
 // sabotage banner, held consoles
 lkBanner();
 if(lkClient.held&&(!V.sab||V.sab.k!=='meltdown')){lkClient.held=false;lkSend({a:'hold',on:false})}
}
function lkBanner(){const ui=lkClient.ui,V=lkClient.view;if(!ui.banner||!V)return;const s=V.sab,M=lkClient.M;
 if(!s||V.ph!=='play'){ui.banner.hidden=true;return}ui.banner.hidden=false;
 if(s.k==='lights')ui.banner.textContent=`Lights out · fix the switchboard in ${M.lights.room}`;
 else{const left=Math.max(0,Math.ceil(s.end-V.t));ui.banner.textContent=`Server meltdown in ${left}s · hold both consoles: ${M.meltdown[0].room} ${s.hold?.[0]?'✔':'·'}  ${M.meltdown[1].room} ${s.hold?.[1]?'✔':'·'}`}}
function lkToast(text){const t=lkClient.ui.toast;if(!t)return;t.textContent=text;t.classList.add('on');clearTimeout(t.h);t.h=setTimeout(()=>t.classList.remove('on'),2400)}
function lkRoomToast(room){const r=lkClient.ui.room;if(!r)return;r.textContent=room;r.classList.add('on');clearTimeout(r.h);r.h=setTimeout(()=>r.classList.remove('on'),1800)}
function lkSplash(title,sub,kind,ms=2100){const s=lkClient.ui.splash;if(!s)return;s.className='lk-splash '+kind;s.replaceChildren();lkEl('h2','',s,title);if(sub)lkEl('p','',s,sub);s.hidden=false;
 clearTimeout(s.h);s.h=setTimeout(()=>s.hidden=true,ms)}

// ---------- task window ----------
function lkOpenTask(t,onDone,sab){lkCloseTask();const ui=lkClient.ui,m=ui.task;m.hidden=false;m.replaceChildren();const box=lkEl('div','lk-card',m);
 const hd=lkEl('header','',box);lkEl('h3','',hd,t.title);lkEl('small','',hd,t.room||'');const x=lkEl('button','lk-x',hd,'×');x.onclick=lkCloseTask;
 const body=lkEl('div','lk-game',box);let fin=false;
 const stop=LK_GAMES[t.type](body,()=>{if(fin)return;fin=true;onDone();lkSnd('chime');m.classList.add('ok');setTimeout(lkCloseTask,450)},t);
 lkClient.task={t,stop,sab};m.classList.remove('ok')}
function lkCloseTask(){const ui=lkClient.ui;if(lkClient.task?.stop)try{lkClient.task.stop()}catch(e){}lkClient.task=null;if(ui?.task){ui.task.hidden=true;ui.task.replaceChildren()}
 if(lkClient.held){lkClient.held=false;lkSend({a:'hold',on:false})}}
function lkOpenMelt(i){lkCloseTask();const ui=lkClient.ui,m=ui.task,M=lkClient.M;m.hidden=false;m.replaceChildren();const box=lkEl('div','lk-card',m);
 const hd=lkEl('header','',box);lkEl('h3','',hd,'Stop the meltdown');lkEl('small','',hd,M.meltdown[i].room);const x=lkEl('button','lk-x',hd,'×');x.onclick=lkCloseTask;
 const b=lkEl('div','lk-game',box);lkEl('p','lkg-hint',b,`Hold the scanner. Someone must hold the other console in ${M.meltdown[1-i].room} at the same time.`);
 const pad=lkEl('button','lkg-scan',b,'Hold');const set=on=>{pad.classList.toggle('on',on);lkClient.held=on;lkSend({a:'hold',on})};
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);set(true)};pad.onpointerup=pad.onpointercancel=()=>set(false);
 lkClient.task={t:{type:'melt'},sab:true,stop:()=>set(false)}}

// ---------- map and sabotage ----------
function lkMap(sab){if(lkClient.task)return;const ui=lkClient.ui,el=ui.mapEl,V=lkClient.view,M=lkClient.M;if(!V)return;
 if(!el.hidden&&!sab){el.hidden=true;lkClient.open=null;return}el.hidden=false;lkClient.open='map';el.replaceChildren();
 const me=V.pl.find(p=>p.id===lkClient.me),imp=me?.r==='impostor';const box=lkEl('div','lk-card lk-mapcard',el);
 const hd=lkEl('header','',box);lkEl('h3','',hd,M.name);lkEl('small','',hd,imp?'Tap a room to lock its doors, or pick a sabotage':'Yellow marks your tasks');
 const x=lkEl('button','lk-x',hd,'×');x.onclick=()=>{el.hidden=true;lkClient.open=null};
 const wrap=lkEl('div','lk-mapwrap',box),cv=lkEl('canvas','',wrap),S=12;cv.width=M.W*S;cv.height=M.H*S;const c=cv.getContext('2d');
 const draw=()=>{c.fillStyle='#0b0e15';c.fillRect(0,0,cv.width,cv.height);
  for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){const k=M.at(x,y);if(M.cell[k]===1){c.fillStyle=M.room[k]>=0?'#3a4456':'#2c3444';c.fillRect(x*S,y*S,S,S)}else if(M.cell[k]===2){c.fillStyle='#8f9bb0';c.fillRect(x*S,y*S,S,S)}}
  const V2=lkClient.view;M.doors.forEach((d,i)=>{if((V2.dl[i]||0)>V2.t){c.fillStyle='#ff4d4d';c.fillRect(d.x*S,d.y*S,d.w*S,d.h*S)}});
  c.font='700 15px Px, Arial';c.textAlign='center';c.fillStyle='#e9edf3';for(const r of M.rooms)c.fillText(r.name,r.cx*S,r.cy*S+5);
  if(!imp&&V2.me)for(const it of V2.me.items){if(it.k>=it.s.length)continue;const t=M.tasks[it.s[it.k]];c.fillStyle='#ffd23f';c.beginPath();c.arc(t.x*S,t.y*S,6,0,7);c.fill()}
  if(V2.sab){c.fillStyle='#ff4d4d';for(const p of V2.sab.k==='lights'?[M.lights]:M.meltdown){c.beginPath();c.arc(p.x*S,p.y*S,9,0,7);c.fill()}}
  const L=lkClient.local;if(L){c.fillStyle=LK_HEX[me.c%LK_HEX.length];c.strokeStyle='#000';c.lineWidth=3;c.beginPath();c.arc(L.x*S,L.y*S,8,0,7);c.fill();c.stroke()}};
 draw();const iv=setInterval(()=>{if(el.hidden||!lkClient.active)return clearInterval(iv);draw();lkClient.ui.sabSync?.()},250);lkClient.ui.sabSync=null;
 if(imp){const row=lkEl('div','lk-sabrow',box),btns=[];
  for(const[k,label]of[['lights','Lights out'],['meltdown','Server meltdown']]){const b=lkEl('button','',row,label);b.onclick=()=>{lkSend({a:'sab',k});el.hidden=true;lkClient.open=null};btns.push([b,label])}
  const door=lkEl('small','',row,'');
  const sync=()=>{const V2=lkClient.view,s=V2.me?.sabcd||0;for(const[b,label]of btns){b.disabled=s>0||!!V2.sab;b.textContent=label+(s>0&&!V2.sab?` · ${Math.ceil(s)}s`:'')}
   door.textContent=(V2.me?.doorcd||0)>0?`Doors ready in ${Math.ceil(V2.me.doorcd)}s`:'Doors: tap a room on the map'};sync();lkClient.ui.sabSync=sync;
  cv.onclick=e=>{const r=cv.getBoundingClientRect(),gx=(e.clientX-r.left)/r.width*M.W,gy=(e.clientY-r.top)/r.height*M.H,room=M.roomAt(gx,gy);
   if(room){lkSend({a:'sab',k:'doors',room:room.name});el.hidden=true;lkClient.open=null}}}}

// ---------- meetings ----------
function lkMeetingOpen(){const ui=lkClient.ui;lkClient.open='meet';ui.meet.hidden=false;ui.meet.replaceChildren();lkClient.reveal=null;lkClient.pick=null;
 const box=lkEl('div','lk-card lk-meetcard',ui.meet);const hd=lkEl('header','',box);ui.mTitle=lkEl('h3','',hd,'Who is the impostor?');ui.mTime=lkEl('small','',hd,'');
 const body=lkEl('div','lk-meetbody',box);ui.mGrid=lkEl('div','lk-grid',body);const side=lkEl('div','lk-chat',body);ui.mLog=lkEl('div','lk-log',side);
 const f=lkEl('form','',side);ui.mIn=lkEl('input','',f);ui.mIn.maxLength=140;ui.mIn.placeholder='Say something…';lkEl('button','',f,'Send');
 f.onsubmit=e=>{e.preventDefault();const t=ui.mIn.value.trim();if(t)lkSend({a:'chat',text:t});ui.mIn.value=''};
 const foot=lkEl('div','lk-mfoot',box);ui.mSkip=lkEl('button','lk-skip',foot,'Skip vote');ui.mSkip.onclick=()=>lkVote('skip');ui.mStatus=lkEl('span','',foot,'');
 lkMeetingDraw();lkMeetingChat();clearInterval(ui.mIv);ui.mIv=setInterval(()=>{if(ui.meet.hidden)return clearInterval(ui.mIv);lkMeetingDraw()},250)}
function lkMeetingDraw(){const ui=lkClient.ui,V=lkClient.view;if(!ui.mGrid||ui.meet.hidden||!V?.mt)return;const m=V.mt,me=V.pl.find(p=>p.id===lkClient.me);
 const left=Math.max(0,Math.ceil((m.st==='talk'?m.te:m.end)-V.t));ui.mTime.textContent=m.st==='talk'?`Discussion · voting opens in ${left}s`:m.st==='vote'?`Voting ends in ${left}s`:'Votes are in';
 const voted=new Set(m.voted),myVote=lkClient.vote,rv=lkClient.reveal||(m.votes?{votes:m.votes,out:m.out}:null);
 const key=JSON.stringify([m.st,m.voted,lkClient.pick,myVote,rv,V.pl.map(p=>p.a)]);if(ui.mKey===key)return;ui.mKey=key;ui.mGrid.replaceChildren();
 for(const p of V.pl.filter(p=>!p.l)){const card=lkEl('button','lk-pc'+(p.a?'':' dead')+(lkClient.pick===p.id?' pick':'')+(p.id===lkClient.me?' me':''),ui.mGrid);
  const av=lkEl('i','',card);av.style.background=LK_HEX[p.c%LK_HEX.length];av.style.borderTopColor='#'+LK_CAP[p.h%4].toString(16).padStart(6,'0');
  lkEl('b','',card,p.n+(p.id===lkClient.me?' (you)':''));
  if(p.id===m.caller)lkEl('small','lk-tag',card,m.body?'Reported':'Called');
  if(voted.has(p.id)&&!rv)lkEl('small','lk-tag v',card,'Voted');
  if(me?.r==='impostor'&&p.r==='impostor'&&p.id!==lkClient.me)card.classList.add('mate');
  if(rv){const chips=lkEl('span','lk-chips',card);for(const[v,tg]of Object.entries(rv.votes))if(tg===p.id){const q=V.pl.find(x=>x.id===v);const ch=lkEl('i','',chips);ch.style.background=LK_HEX[(q?.c||0)%LK_HEX.length]}}
  card.disabled=!(m.st==='vote'&&me?.a&&p.a&&!myVote);
  card.onclick=()=>{lkClient.pick=lkClient.pick===p.id?null:p.id;ui.mKey='';lkMeetingDraw()};
  if(lkClient.pick===p.id&&m.st==='vote'&&!myVote){const ok=lkEl('span','lk-confirm',card);const y=lkEl('em','',ok,'✔ Vote');y.onclick=e=>{e.stopPropagation();lkVote(p.id)};const n=lkEl('em','',ok,'✖');n.onclick=e=>{e.stopPropagation();lkClient.pick=null;ui.mKey='';lkMeetingDraw()}}}
 if(rv){const sk=lkEl('div','lk-skipres',ui.mGrid);lkEl('b','',sk,'Skipped');const chips=lkEl('span','lk-chips',sk);for(const[v,tg]of Object.entries(rv.votes))if(tg==='skip'){const q=V.pl.find(x=>x.id===v);const ch=lkEl('i','',chips);ch.style.background=LK_HEX[(q?.c||0)%LK_HEX.length]}}
 ui.mSkip.disabled=!(m.st==='vote'&&me?.a&&!myVote);ui.mStatus.textContent=!me?.a?'Ghosts cannot vote. Ghost chat only reaches ghosts.':myVote?'Vote locked in':m.st==='talk'?'Talk it out first':'Pick a player or skip';
 ui.mIn.placeholder=me?.a?'Say something…':'Ghost chat…'}
function lkVote(target){if(lkClient.vote)return;lkClient.vote=target;lkSend({a:'vote',target});lkSnd('vote');lkClient.ui.mKey='';lkMeetingDraw()}
function lkMeetingChat(){const ui=lkClient.ui;if(!ui.mLog||ui.meet.hidden)return;ui.mLog.replaceChildren();
 for(const c of lkClient.chat||[]){const r=lkEl('div','lk-msg'+(c.ghost?' ghost':''),ui.mLog);const n=lkEl('b','',r,c.name);n.style.color=LK_HEX[c.color%LK_HEX.length];lkEl('span','',r,c.text)}
 ui.mLog.scrollTop=1e6}
function lkMeetingClose(){const ui=lkClient.ui;if(!ui?.meet)return;ui.meet.hidden=true;if(lkClient.open==='meet')lkClient.open=null;lkClient.vote=null;lkClient.pick=null}

// ---------- ejection, role reveal, results ----------
function lkEject(e){const ui=lkClient.ui,s=ui.splash,V=lkClient.view;s.className='lk-splash eject';s.replaceChildren();s.hidden=false;
 const sky=lkEl('div','lk-space',s);if(e.id){const p=V.pl.find(q=>q.id===e.id);const av=lkEl('i','lk-float',sky);av.style.background=LK_HEX[(p?.c||0)%LK_HEX.length]}
 const line=lkEl('h2','lk-type',s,'');const sub=lkEl('p','',s,'');lkSnd('eject');
 const text=e.id?(e.confirm?`${e.name} was ${e.impostor?'':'not '}the impostor.`:`${e.name} was ejected.`):'No one was ejected.';
 let i=0;const iv=setInterval(()=>{line.textContent=text.slice(0,++i);if(i>=text.length){clearInterval(iv);if(e.confirm)sub.textContent=`${e.left} impostor${e.left===1?'':'s'} remain${e.left===1?'s':''}.`}},45);
 clearTimeout(s.h);s.h=setTimeout(()=>s.hidden=true,6200)}
function lkRoleReveal(){const V=lkClient.view,me=V?.pl.find(p=>p.id===lkClient.me);if(!me)return;const imp=me.r==='impostor';const s=lkClient.ui.splash;
 s.className='lk-splash role '+(imp?'imp':'stu');s.replaceChildren();s.hidden=false;
 lkEl('small','',s,lkClient.M.name.toUpperCase()+' · LOCKDOWN');lkEl('h2','',s,imp?'Impostor':'Student');
 lkEl('p','',s,imp?'Freeze the students without getting caught.':`There ${V.pl.filter(p=>p.r==='impostor').length>1?'are impostors':'is an impostor'} in the building. Finish your tasks and find them.`);
 const row=lkEl('div','lk-lineup',s);for(const p of V.pl.filter(p=>imp?p.r==='impostor':true)){const c=lkEl('span','',row);const a=lkEl('i','',c);a.style.background=LK_HEX[p.c%LK_HEX.length];lkEl('b','',c,p.n)}
 clearTimeout(s.h);s.h=setTimeout(()=>s.hidden=true,4000)}
function lkOver(e){const V=lkClient.view,me=V?.pl.find(p=>p.id===lkClient.me),mine=e.roles?.[lkClient.me],win=mine===e.winner;lkSnd(win?'win':'lose');
 const s=lkClient.ui.splash;clearTimeout(s.h);s.className='lk-splash over '+(e.winner==='impostor'?'imp':'stu');s.replaceChildren();s.hidden=false;
 lkEl('small','',s,e.winner==='impostor'?'Impostors win':'Students win');lkEl('h2','',s,win?'Victory':'Defeat');lkEl('p','',s,e.text);
 const row=lkEl('div','lk-lineup',s);for(const p of (V?.pl||[]).filter(p=>e.roles?.[p.id]===e.winner)){const c=lkEl('span','',row);const a=lkEl('i','',c);a.style.background=LK_HEX[p.c%LK_HEX.length];lkEl('b','',c,p.n)}
 const btns=lkEl('div','lk-endbtns',s);
 if(lkClient.mode==='solo'){const again=lkEl('button','primary',btns,'Play again');again.onclick=()=>{const c=lkClient.cfg;lkStartSolo({...c,map:c.pickedMap||c.map})}}
 if(lkClient.mode==='host'){const again=lkEl('button','primary',btns,'Play again with this lobby');again.onclick=()=>post('lkagain',{mid:lkClient.mid})}
 const out=lkEl('button','',btns,'Back to campus');out.onclick=()=>lkStop()}
function lkMenu(){const ui=lkClient.ui,el=ui.mapEl;el.hidden=false;lkClient.open='menu';el.replaceChildren();const box=lkEl('div','lk-card lk-menucard',el);
 const hd=lkEl('header','',box);lkEl('h3','',hd,'Paused');const x=lkEl('button','lk-x',hd,'×');x.onclick=()=>{el.hidden=true;lkClient.open=null};
 const b=lkEl('div','lk-game',box);lkEl('p','lkg-hint',b,'Move: WASD or arrows · Use E · Report R · Freeze Q · Vent V · Sabotage F · Map M · Chat in meetings');
 if(lkClient.mode==='solo')lkEl('p','lkg-hint',b,'Solo matches keep running while this is open.');
 const q=lkEl('button','lkg-go',b,'Leave the match');q.onclick=()=>lkStop()}

// ---------- keys ----------
addEventListener('keydown',e=>{if(!lkClient.active)return;const typing=e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA';
 if(e.code==='Escape'){e.preventDefault();if(lkClient.task)return lkCloseTask();if(lkClient.open==='map'||lkClient.open==='menu'){lkClient.ui.mapEl.hidden=true;lkClient.open=null;return}if(lkClient.open==='meet')return;return lkMenu()}
 if(typing)return;keys[e.code]=true;
 const V=lkClient.view;if(V?.ph==='meeting'&&e.code==='Enter'){lkClient.ui.mIn?.focus();e.preventDefault();return}
 if(e.repeat)return;
 if(e.code==='KeyE'||e.code==='Space'){e.preventDefault();lkDo('use')}if(e.code==='KeyR')lkDo('report');if(e.code==='KeyQ')lkDo('kill');if(e.code==='KeyV')lkDo('vent');
 if(e.code==='KeyF'&&V?.me?.role==='impostor')lkMap(true);if(e.code==='KeyM'||e.code==='Tab'){e.preventDefault();lkMap()}
 if((V?.me?.vent??-1)>=0&&(e.code==='ArrowLeft'||e.code==='ArrowRight'||e.code==='KeyA'||e.code==='KeyD')){const links=lkClient.M.vents[V.me.vent].links;lkSend({a:'vent',v:links[(e.code==='ArrowRight'||e.code==='KeyD'?1:0)%links.length]})}
},true);
addEventListener('keyup',e=>{if(lkClient.active)keys[e.code]=false},true);
addEventListener('blur',()=>{if(lkClient.active)for(const k in keys)keys[k]=false});

// ---------- lobby ----------
function lkLobby(){const d=$('lkLobby');if(!d)return;$('games')?.classList.remove('show');club.close();if(locked)document.exitPointerLock();
 const online=!!(typeof myId!=='undefined'&&myId);$('lkQuick').disabled=!online;$('lkParty').disabled=!online||!byId(myId)?.party;
 $('lkNet').textContent=online?'You are online in '+room+'. Quick match pairs you with other players here; bots fill the empty seats.':'Join a room from Play with friends to match with real players. Solo play works anywhere.';
 lkLobbyStatus('');if(!d.open)d.showModal();lkPreview()}
function lkLobbyClose(){const d=$('lkLobby');if(d?.open)d.close()}
function lkLobbyStatus(t){const s=$('lkStatus');if(s)s.textContent=t||'';$('lkCancel').hidden=!t}
function lkOpts(){return{map:$('lkMap').value,size:+$('lkSize').value,impostors:+$('lkImps').value,botLevel:+$('lkLevel').value,discuss:+$('lkTalk').value,vote:+$('lkVoteT').value,killCd:+$('lkKill').value,tasks:+$('lkTasks').value,pickedMap:$('lkMap').value}}
function lkPreview(){const k=$('lkMap').value,cv=$('lkPrev');if(!cv)return;const c=cv.getContext('2d');c.fillStyle='#0b0e15';c.fillRect(0,0,cv.width,cv.height);
 if(k==='random'){c.fillStyle='#9aa4b5';c.font='700 18px Px, Arial';c.textAlign='center';c.fillText('A different building every match',cv.width/2,cv.height/2);return}
 const M=lkBuildMap(k,1),S=Math.min(cv.width/M.W,cv.height/M.H),ox=(cv.width-M.W*S)/2,oy=(cv.height-M.H*S)/2;
 for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){const v=M.cell[M.at(x,y)];if(!v)continue;c.fillStyle=v===2?'#8f9bb0':M.room[M.at(x,y)]>=0?'#3a4456':'#2c3444';c.fillRect(ox+x*S,oy+y*S,S+.5,S+.5)}
 c.fillStyle='#ffd23f';for(const t of M.tasks)c.fillRect(ox+t.x*S-2,oy+t.y*S-2,4,4);c.fillStyle='#ff5a4e';for(const v of M.vents)c.fillRect(ox+v.x*S-2,oy+v.y*S-2,4,4)}
function lkSetupLobby(){const d=$('lkLobby');if(!d)return;
 $('lkMap').onchange=lkPreview;$('lkSize').oninput=()=>{const n=+$('lkSize').value;$('lkSizeV').textContent=n;const mx=Math.max(1,Math.floor((n-1)/3));const im=$('lkImps');for(const o of im.options)o.disabled=+o.value>mx;if(+im.value>mx)im.value=mx};
 $('lkSolo').onclick=()=>{lkLobbyClose();lkStartSolo(lkOpts())};
 $('lkQuick').onclick=()=>{post('lkq',{opts:lkOpts()});lkLobbyStatus('Looking for players…')};
 $('lkParty').onclick=()=>{post('lkparty',{opts:lkOpts()});lkLobbyStatus('Starting with your party…')};
 $('lkCancel').onclick=()=>{post('lkcancel');lkLobbyStatus('')};$('lkClose').onclick=()=>{post('lkcancel');lkLobbyClose()};
 $('lkSize').oninput();
 // entry points: the Games panel and the Online panel
 const card=document.createElement('button');card.id='lkCard';card.innerHTML='<b>Lockdown</b><small>Social deduction in a campus building · 4 to 10 players · bots fill empty seats</small><em>New</em>';card.onclick=lkLobby;
 $('gList')?.parentNode.insertBefore(card,$('gList'));
 const sq=$('squad');if(sq){const r=document.createElement('div');r.className='row';const b=document.createElement('button');b.textContent='Lockdown · find a match';b.onclick=()=>{club.close();lkLobby()};r.appendChild(b);sq.insertBefore(r,sq.firstChild)}}
lkSetupLobby();
