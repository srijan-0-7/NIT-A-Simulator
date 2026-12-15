// All social events are opt-in. Offline exploration never depends on a socket.
const club=$('club'), avatars=new Map(), colours=[0xcafa46,0x43b3ff,0xff634e,0xb78aff,0xffc331,0x39efbb],caps=[0x1e1615,0x844020,0xeeeef1,0xb3274a];
let socket=null,myId='',players=[],matches=[],current=null,offset=0,moveAt=0,pingAt=0,room='',lastMatch=null;
const nowNet=()=>performance.now()+offset;
const byId=id=>players.find(p=>p.id===id);
const nameOf=id=>byId(id)?.name||'Guest';
const post=(t,data={})=>{if(socket?.readyState===1)socket.send(JSON.stringify({t,...data}))};
function note(text){$('notice').textContent=text;if(!club.open){$('ticker').textContent=text;$('ticker').hidden=false;clearTimeout(note.timer);note.timer=setTimeout(()=>$('ticker').hidden=true,4200)}}
function btn(root,text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;root.appendChild(b);return b}
function line(root,text){const e=document.createElement('div');e.textContent=text;root.appendChild(e);return e}
function page(id){for(const x of $('connected').querySelectorAll('section'))x.hidden=x.id!==id;for(const b of club.querySelectorAll('[data-page]'))b.classList.toggle('active',b.dataset.page===id);if(id==='messages'){$('feed').scrollTop=1e7;$('message').focus()}}
function openClub(id='squad'){
 if(game||!ready)return;if(tour)endTour();closePanels();$('gStart').classList.remove('show');if(locked)document.exitPointerLock();
 for(const k in keys)keys[k]=false;
 if(!club.open)club.showModal();page(id)
}
$('network').onclick=$('socialStart').onclick=()=>openClub();
$('dismiss').onclick=()=>club.close();
$('more').onclick=()=>{const on=$('tools').classList.toggle('more');$('more').textContent=on?'Less':'More'};
for(const b of club.querySelectorAll('[data-page]'))b.onclick=()=>page(b.dataset.page);
for(const id of ['nick','department','hall','jersey','hair'])if(preference(id))$(id).value=preference(id);
const invited=new URLSearchParams(location.search).get('room');
if(invited&&/^[A-Z0-9]{4,12}$/.test(invited))$('code').value=invited;
for(const k of ['bad','volley','tt','hoops','swim','pens','cricket','bench','tread'])$('sport').add(new Option(GAMES[k].title,k));
$('sport').onchange=()=>{$('format').options[1].disabled=!['bad','volley','swim'].includes($('sport').value);$('format').options[2].disabled=!['bad','volley','tt'].includes($('sport').value);$('format').value='2'};
$('create').onclick=()=>{$('code').value=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();joinRoom()};
$('join').onclick=joinRoom;
$('disconnect').onclick=()=>socket?.close();
$('leaveParty').onclick=()=>post('quitparty');
$('copyRoom').onclick=async()=>{const u=new URL(location.href);u.search='?room='+room;u.hash='';try{await navigator.clipboard.writeText(u.href);note('Invite copied')}catch{note('Room code · '+room)}};
$('say').onsubmit=e=>{e.preventDefault();post('chat',{text:$('message').value,ch:$('channel').value});$('message').value=''};
for(const e of ['Wave','Dance','Sit','High five'])btn($('actions'),e,()=>{post('emote',{e});club.close()});
$('actions').className='row';
function joinRoom(){
 const code=$('code').value.trim().toUpperCase();
 if(!/^[A-Z0-9]{4,12}$/.test(code))return note('Use 4–12 letters or digits');
 if(!/^https?:$/.test(location.protocol))return note('Open the multiplayer server link to join.');
 if(socket)return;
 for(const id of ['nick','department','hall','jersey','hair'])remember(id,$(id).value);
 note('Connecting…');
 const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live');
 ws.onopen=()=>post('hello',{name:$('nick').value,room:code,dept:$('department').value,hostel:$('hall').value,color:$('jersey').selectedIndex,cap:$('hair').selectedIndex});
 ws.onmessage=e=>receive(JSON.parse(e.data));
 ws.onclose=()=>{socket=null;if(current)leaveLive();myId='';players=[];matches=[];lastMatch=null;syncAvatars();$('feed').replaceChildren();$('requests').replaceChildren();$('connected').hidden=true;$('profile').hidden=false;$('network').textContent='Online';$('roomTitle').textContent='Meet on campus';note('Offline · join again from Online. Solo play is available.')}
}
function receive(d){
 if(d.t==='hello'){myId=d.i;room=d.room;offset=d.now-performance.now();pingAt=0;$('profile').hidden=true;$('connected').hidden=false;$('roomTitle').textContent=room;started=true;showIntro(false);note('Connected · close this panel to explore');page('squad')}
 if(d.t==='pong'){const n=performance.now();if(n-d.stamp<1000)offset=d.now-(n+d.stamp)/2}
 if(d.t==='note')note(d.text);
 if(d.t==='roster'){
  players=d.players;matches=d.matches;syncAvatars();drawRoom(d.rank);
  const m=matches.find(m=>m.ids.includes(myId));if(m&&current?.watch)leaveLive();if(m&&!current)enterLive(m,false)
 }
 if(d.t==='positions')for(const [i,v] of Object.entries(d.v)){const a=avatars.get(i);if(a){a.target.set(...v.slice(0,3));a.yaw=v[3]}}
 if(d.t==='emote'){const a=avatars.get(d.i);if(a){a.e=d.e;a.until=performance.now()+3700}else if(d.i===myId)note(d.e+' · visible to your room')}
 if(d.t==='chat'){const f=$('feed');line(f,'['+d.ch+'] '+d.name+'  ·  '+d.text);if(f.children.length>60)f.firstChild.remove();f.scrollTop=f.scrollHeight;if(!club.open)note(d.name+' · '+d.text.slice(0,70))}
 if(d.t==='invite'){
  const row=line($('requests'),d.name+' · '+(d.k==='party'?'Party invite':d.k==='visit'?'Wants to teleport to you':GAMES[d.k].title+(d.cup?' · Knockout cup':' · '+d.size+' players')));
  btn(row,'Accept',()=>{post('accept',{key:d.key});row.remove()});btn(row,'Decline',()=>row.remove());setTimeout(()=>row.remove(),30000);note('Invite from '+d.name+' · press O to respond')
 }
 if(d.t==='visit'&&!game){kp.close();club.close();if(tour)endTour();window.nitaView(d.v[0]+1,d.v[1]+2,d.v[2],d.v[3],0,true)}
 if(d.t==='rally'){matches=matches.map(m=>m.id===d.m.id?d.m:m);if(current?.m.id===d.m.id){current.m=d.m;current.synced=true;if(d.m.n)sfx('tick')}}
 if(d.t==='end'){
  if(current?.m.id===d.mid){const watch=current.watch;lastMatch=current.m;leaveLive();openClub('arena');note((watch?'':d.winners.length?(d.winners.includes(myId)?'Victory · ':'Defeat · '):'')+d.text)}
 }
}
function drawRoom(rank){
 $('network').textContent='Online · '+players.length;
 const me=byId(myId),list=$('people'),board=$('board'),courts=$('courts');
 list.replaceChildren();board.replaceChildren();courts.replaceChildren();$('leaveParty').hidden=!me?.party;
 for(const p of players){
  const row=line(list,p.name+'  /  '+p.dept+(p===me?'  ·  You':'')+(p.party&&me?.party===p.party?'  ·  Party':'')+'  ·  '+p.wins+' wins  /  '+p.streak+' streak');
  row.style.borderLeft='3px solid #'+colours[p.color].toString(16).padStart(6,'0');row.style.paddingLeft='10px';
  if(p===me)continue;
  const r=line(row,'');r.className='row';
  for(const [label,k] of [['Challenge',''],['Party invite','party'],['Visit','visit']])btn(r,label,()=>post('invite',{to:p.id,k:k||$('sport').value,size:+$('format').value}))
 }
 for(const [k,v] of Object.entries(rank).sort((a,b)=>b[1]-a[1]))line(board,k+'   /   '+v+' wins');
 if(!board.children.length)line(board,'Finish a match to open the standings.');
 for(const m of matches){const r=line(courts,GAMES[m.k].title+' '+m.stage+' · '+m.ids.map(nameOf).join(' / '));if(['bad','volley','tt'].includes(m.k))btn(r,'Watch',()=>enterLive(matches.find(x=>x.id===m.id),true))}
 if(!matches.length)line(courts,'No matches running. Challenge a player from People.');
 if(lastMatch?.ids.includes(myId)){const other=lastMatch.ids.find(id=>id!==myId);if(byId(other))btn(courts,'Request rematch',()=>post('invite',{to:other,k:lastMatch.k,size:lastMatch.ids.length}))}
}
function syncAvatars(){
 for(const [id,a] of avatars)if(!byId(id)){scene.remove(a.obj);disposeObj(a.obj);avatars.delete(id)}
 for(const p of players)if(p.id!==myId){
  if(avatars.has(p.id)){const a=avatars.get(p.id);if(p.wins&&!a.star){a.star=textPlane('★',{w:.5,h:.5,font:'bold 360px Arial',fg:'#ffdd55',bg:null});a.star.position.y=2.65;a.obj.add(a.star)}continue}
  const obj=mkPlayer(colours[p.color],0x18203c,'none',{cap:caps[p.cap]});
  const label=textPlane(p.name,{w:2.3,h:.42,font:'bold 46px Arial'});label.position.y=2.15;obj.add(label);
  const target=new THREE.Vector3(...p.v.slice(0,3));obj.position.copy(target);avatars.set(p.id,{obj,label,target,yaw:p.v[3]})
 }
}
function socialFrame(now,dt){
 if(!myId)return;
 if(now>pingAt){post('ping',{stamp:now});pingAt=now+4000}
 if(now>moveAt&&socket.bufferedAmount<4096){moveAt=now+95;const p=player.p;post('move',{v:[p.x,p.y-(player.fly?EYE:0),p.z,player.yaw%(2*Math.PI)].map(v=>Math.round(v*100)/100)})}
 for(const a of avatars.values()){
  const o=a.obj;o.visible=!game&&!current&&a.target.distanceToSquared(camera.position)<Math.min(R,125)**2;if(!o.visible)continue;
  const moving=o.position.distanceToSquared(a.target)>.04;
  if(o.position.distanceToSquared(a.target)>900)o.position.copy(a.target);else o.position.lerp(a.target,1-Math.exp(-dt*15));
  const e=a.until>now?a.e:'',t=now*.01;o.rotation.y=a.yaw+(e==='Dance'?Math.sin(t):0);
  o.userData.arm.rotation.x=e==='Wave'?2.6+Math.sin(t)*.45:e==='High five'?2.4:moving?Math.sin(t)*.45:0;
  o.userData.armL.rotation.x=e==='Dance'?1.9:-o.userData.arm.rotation.x*.35;
  o.userData.legs.rotation.x=e==='Sit'?1.5:0;if(e==='Sit')o.position.y=a.target.y-.35;
  if(a.star)a.star.lookAt(camera.position);a.label.lookAt(camera.position);a.label.visible=o.position.distanceToSquared(camera.position)<1600
 }
 if(!current)return;
 const c=current,m=c.m;
 if(!c.sent&&terrainReady(1)){c.sent=true;if(!c.watch)post('ready',{mid:m.id})}
 if(!c.live&&c.synced&&!game&&nowNet()>=m.at){startGame(c.v,1);$('gAgain').hidden=true}
}
function enterLive(m,watch){
 if(!m||current)return;kp.close();
 if(game)endGame(true);if(tour)endTour();club.close();$('gStart').classList.remove('show');closePanels();showIntro(false);started=true;
 const v=VENUES.find(v=>v.k===m.k),live=['bad','tt','volley'].includes(m.k);
 current={m,v,watch,live,synced:m.ready.length===m.ids.length};
 player.p.set(v.cx,v.y+5,v.cz);player.v.set(0,0,0);
 if(live){
  startGame(v,1);const g=game;g.online=true;g.state='online';g.start=null;
  g.down=k=>{if(!current.watch&&current.synced&&['hit','drop'].includes(k))post('hit',{mid:m.id,short:k==='drop',x:Math.sign((keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x)})};
  if(m.ids.length===4)for(let i=2;i<4;i++){const model=mkPlayer(i%2?0x388bff:0xff7942,0x162746,m.k==='volley'?'none':m.k);g.objs.push(model);g.pl.push({m:model})}
  g.pl.forEach((p,i)=>{const tag=textPlane(nameOf(m.ids[i]),{w:1.55,h:.29,font:'bold 45px Arial'});tag.position.y=2.1;p.m.add(tag);p.tag=tag});
  g.step=liveStep;g.hud=()=>['',''];sel.visible=false;$('gMsg').classList.remove('on');$('gHelp').textContent=watch?'Spectating · Esc to leave':'Space / click to hit  ·  Shift for short  ·  A / D to aim  ·  Esc to leave';
  if(watch)$('gBtns').style.display='none'
 }
}
function leaveLive(){
 current=null;$('gAgain').hidden=false;$('gBtns').style.display='';
 if(game)endGame();else if(!player.fly)toggleFly()
}
function quitLive(){if(!current)return;if(!current.watch)post('leave',{mid:current.m.id});leaveLive()}
nitaEvents.addEventListener('game:result',e=>{if(current&&!current.live){post('result',{mid:current.m.id,score:e.detail.best??(current.m.k==='swim'?90:0)});$('gOverP').textContent='Score sent. Waiting for the rest of the field…';$('gOut').textContent='Withdraw'}});
function liveStep(dt){
 const g=game,{m,v,watch,synced}=current,idx=m.ids.indexOf(myId),side=watch?1:idx%2?-1:1,tt=m.k==='tt',vb=m.k==='volley';
 const t=nowNet(),left=m.at-t,turn=m.turn,active=m.ids[turn]===myId&&!watch;
 const phase=m.n?Math.min(1,Math.max(0,1-left/m.duration)):1,sp=g.sp,base=tt?sp.L+.38:sp.base,wide=sp.W*.64;
 const xAt=(i,x)=>m.ids.length===4?(i<2?-1:1)*wide*.78+x*wide*.28:x*wide;
 const zAt=(i,short)=>(i%2?-1:1)*(short&&!tt?base*.48:base);
 const a=m.n?m.fromIdx:turn,b=turn;
 const x0=xAt(a,m.prev),x1=xAt(b,m.x),z0=zAt(a,m.oldShort),z1=zAt(b,m.short);
 const y0=tt?sp.H+.24:vb?1.75:1.27;
 const u=phase,arc=tt?(u<.73?.38*Math.sin(Math.PI*u/.73)-.22*u/.73:-.22+.24*Math.sin((u-.73)/.27*1.57)):(vb?2.8:1.75)*4*u*(1-u);
 const x=x0+(x1-x0)*u,z=z0+(z1-z0)*u;
 g.bm.position.set(v.cx+x,v.y+y0+arc,v.cz+z);g.sh.position.set(v.cx+x,v.y+(tt?sp.H+.01:.08),v.cz+z);
 for(let i=0;i<g.pl.length;i++){
  const p=g.pl[i],o=p.m,home=xAt(i,0),target=i===turn?x1:i===a?x0+(home-x0)*u:home;
  if(!p.initial){o.position.set(v.cx+target,v.y,v.cz+zAt(i,false));p.initial=true}
  o.position.x+=(v.cx+target-o.position.x)*Math.min(1,dt*10);
  o.position.z+=(v.cz+zAt(i,i===turn&&m.short)-o.position.z)*Math.min(1,dt*9);
  o.rotation.y=i%2?Math.PI:0;o.userData.arm.rotation.x=i===a&&m.n&&u<.26?3.5-10*u:i===turn?1.8:.5;
 }
 const can=synced&&active&&left<=(m.n?260:0)&&(!m.n||left>=-275);
 g.ring.visible=!watch;g.mark.visible=active;
 if(!watch){const p=g.pl[idx].m.position;g.ring.position.set(p.x,v.y+.05,p.z);g.ring.material.color.setHex(can?0xbaff42:active?0xffb028:0x8096ac)}
 g.mark.position.set(v.cx+x1,v.y+.06,v.cz+z1);
 camera.position.set(v.cx+side*(tt?-.62:0),v.y+(tt?2.95:vb?5.6:4.6),v.cz+side*(tt?4.7:sp.L+4.6));camera.lookAt(v.cx,v.y+(tt?.86:1.04),v.cz);
 for(const p of g.pl)p.tag.lookAt(camera.position);
 const score=(m.stage?m.stage+'  /  ':'')+m.ids.filter((_,i)=>i%2===0).map(nameOf).join(' + ')+'   '+m.s.join('  –  ')+'   '+m.ids.filter((_,i)=>i%2).map(nameOf).join(' + ');
 const info=!synced?'Waiting for courts…':!m.n&&left>0?'Serve in '+Math.ceil(left/1000):can?(m.n?'HIT NOW':'SERVE NOW'):active?'Get ready':nameOf(m.ids[turn])+' to play';
 if($('gScore').textContent!==score)$('gScore').textContent=score;if($('gInfo').textContent!==info)$('gInfo').textContent=info
}
function terrainReady(radius=0){
 const x=Math.floor((player.p.x-X0)/32),z=Math.floor((player.p.z-Z0)/32);
 for(let i=Math.max(0,x-radius);i<=Math.min(NC-1,x+radius);i++)for(let j=Math.max(0,z-radius);j<=Math.min(NZ-1,z+radius);j++)if(!chunks.has(i+','+j))return false;
 return true
}
function terrainFrame(now){
 const ok=terrainReady(1);
 if(!ready){$('track').firstElementChild.style.width=Math.min(99,chunks.size*4)+'%';return}
 const waiting=current&&!current.live&&!game;
 const msg=waiting?(current.synced?'Starting in '+Math.max(0,Math.ceil((current.m.at-nowNet())/1000)):'Waiting for players…'):!ok?'Streaming nearby terrain…':'';
 $('terrain').hidden=!msg;if(msg&&$('terrain').textContent!==msg)$('terrain').textContent=msg;
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();note('Graphics interrupted · restoring…')});
canvas.addEventListener('webglcontextrestored',()=>location.reload());

const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
for(const [id,fn] of [['quickPlay',toggleGames],['quickMap',toggleMap],['quickPlaces',togglePlaces]])$(id).onclick=()=>{started=true;showIntro(false);fn()};
const stats=btn($('tools'),'FPS',()=>{stats.classList.toggle('active');stats.textContent=stats.classList.contains('active')?'Measuring…':'FPS'});
stats.id='fps';let sampleAt=0,framesSeen=0;
function updateStats(now){
 if(!stats.classList.contains('active'))return;
 framesSeen++;
 if(now-sampleAt>1000){stats.textContent=Math.round(framesSeen*1000/(now-sampleAt))+' FPS · '+renderer.info.render.calls+' draws';framesSeen=0;sampleAt=now}
}
