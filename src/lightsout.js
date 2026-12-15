
// ---------- Lights Out: hide and seek at night on central campus ----------
// Online rounds are run by the server (roles, timers, tags, sparkles); solo practice hides six students
// for you to find. People are drawn dark at night and only light up inside a seeker's torch beam.
const lightsOut=(()=>{
 const C={x:720,z:1250},RZ=160,TAG=3.5,SEEK=300,LIMIT_KEYS=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','ControlLeft','KeyE','KeyT','Escape','Enter','KeyO']);
 const S={active:false,mode:'',role:'',phase:'',end:0,ids:[],seekers:new Set(),names:{},bots:[],found:0,start:0,freeze:null,oldTod:1,sparks:[],cones:new Map(),rid:''};
 const el=id=>document.getElementById(id);
 const coneGeo=new THREE.ConeGeometry(2.4,9,18,1,true);coneGeo.translate(0,-4.5,0);coneGeo.rotateX(-Math.PI/2-.18);
 const coneMat=new THREE.MeshBasicMaterial({color:0xfff1b0,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 // where a torch beam lands: a warm pool of light on the ground (mine, and other seekers')
 const poolMat=new THREE.MeshBasicMaterial({map:glowTex,color:0xffe2a0,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
 const poolGeo=new THREE.PlaneGeometry(1,1);poolGeo.rotateX(-Math.PI/2);const pools=new Map();
 function pool(id){let m=pools.get(id);if(!m){m=new THREE.Mesh(poolGeo,poolMat);m.renderOrder=4;scene.add(m);pools.set(id,m)}return m}
 function beamHit(x,y,z,yaw,pitch){const fx=-Math.sin(yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(yaw)*Math.cos(pitch);
  for(let t=.5;t<22;t+=.35){const px=x+fx*t,py=y+fy*t,pz=z+fz*t;if(SOLID[getB(Math.floor(px),Math.floor(py),Math.floor(pz))])return[px-fx*.3,py-fy*.3,pz-fz*.3,t]}return null}
 function placePool(id,x,y,z,yaw,pitch){const h=beamHit(x,y,z,yaw,pitch),m=pool(id);if(!h){m.visible=false;return}m.visible=true;m.position.set(h[0],Math.floor(h[1])+1.03,h[2]);m.scale.setScalar(1.6+h[3]*.28)}
 let beatAt=0,rustleAt=0;const tags={};
 const hud=document.createElement('div');hud.id='loHud';hud.hidden=true;hud.innerHTML='<b id="loRole"></b><span id="loTime"></span><small id="loInfo"></small><button id="loLeave">Leave</button>';document.body.appendChild(hud);
 const torch=document.createElement('div');torch.id='loTorch';torch.hidden=true;document.body.appendChild(torch);
 const black=document.createElement('div');black.id='loBlack';black.hidden=true;black.innerHTML='<h2>Count to 45</h2><p>The hiders are hiding. Your torch comes on when the count ends.</p><b id="loCount"></b>';document.body.appendChild(black);
 const tagTip=document.createElement('button');tagTip.id='loTag';tagTip.hidden=true;tagTip.textContent=isTouch?'Tap to tag':'E · Tag';document.body.appendChild(tagTip);
 tagTip.onclick=()=>tag();
 const res=document.createElement('div');res.id='loResult';res.hidden=true;document.body.appendChild(res);
 el('loLeave').onclick=()=>stop(true);
 const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 const left=()=>Math.max(0,(S.end-performance.now())/1000);
 function groundSpot(x,z){const y=groundAt(x|0,z|0);if(y==null)return null;for(let h=0;h<2;h++)if(SOLID[getB(x|0,y+h,z|0)])return null;return y}
 // ---- start / stop ----
 function prep(){if(lkClient.active)lkStop(true);if(game)endGame(true);if(tour)endTour();club.close();kp.close();closePanels();showIntro(false);$('games')?.classList.remove('show');
  started=true;S.active=true;S.oldTod=tod;tod=2;applyTime();if(player.fly)toggleFly();document.body.classList.add('lo');hud.hidden=false;res.hidden=true}
 function placeMe(seeker){const a=Math.random()*Math.PI*2,r=seeker?4:8+Math.random()*16,x=578.5+Math.cos(a)*r,z=1215+Math.sin(a)*r;
  player.p.set(x,(groundAt(x|0,z|0)??80)+.05,z);player.v.set(0,0,0);player.yaw=seeker?Math.PI:Math.random()*6;player.pitch=0}
 function solo(){prep();S.mode='solo';S.role='seeker';S.phase='seek';S.end=performance.now()+SEEK*1000;S.found=0;S.start=performance.now();
  S.bots=[];const spots=[...W.places.filter(p=>Math.hypot(p[1]-C.x,p[3]-C.z)<RZ-10)];
  for(let i=0;i<6;i++){const p=spots[Math.floor(Math.random()*spots.length)];S.bots.push({x:p[1]+(Math.random()-.5)*26,z:p[3]+(Math.random()-.5)*26,placed:false,obj:null,found:false,name:LK_BOT_NAMES[(i*5)%LK_BOT_NAMES.length]})}
  placeMe(true);S.sparkAt=performance.now()+30000;note('Six students are hiding around central campus. Sparkles every 30 seconds give them away.')}
 function online(d){prep();S.mode='online';S.rid=d.rid;S.ids=d.ids;S.names=d.names;S.seekers=new Set(d.seekers);S.role=S.seekers.has(myId)?'seeker':'hider';
  S.phase='hide';S.end=performance.now()+d.left;placeMe(S.role==='seeker');S.freeze=S.role==='seeker'?player.p.clone():null;
  note(S.role==='seeker'?'You are seeking. Count to 45, then find everyone.':'Hide! You have 45 seconds.');lkSnd('reveal')}
 function stop(leave){if(!S.active)return;if(leave&&S.mode==='online')post('loleave');S.active=false;
  for(const b of S.bots)if(b.obj){scene.remove(b.obj);disposeObj(b.obj)}S.bots=[];for(const c of S.cones.values())c.parent?.remove(c);S.cones.clear();
  for(const s of S.sparks)scene.remove(s.m);S.sparks=[];for(const m of pools.values())scene.remove(m);pools.clear();torch.style.boxShadow='';tod=S.oldTod;applyTime();document.body.classList.remove('lo');
  hud.hidden=torch.hidden=black.hidden=tagTip.hidden=true;for(const a of avatars.values()){a.label.visible=true;unpaint(a.obj)}}
 function finish(win,title,sub){S.phase='over';res.hidden=false;res.className=win?'win':'lose';res.innerHTML='';
  const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=sub;res.append(h,p);
  const row=document.createElement('div');if(S.mode==='solo'){const a=document.createElement('button');a.textContent='Play again';a.onclick=()=>{stop();solo()};row.append(a)}
  const b=document.createElement('button');b.textContent='Back to campus';b.onclick=()=>{res.hidden=true;stop(true)};row.append(b);res.append(row);lkSnd(win?'win':'lose');if(locked)document.exitPointerLock()}
 // ---- network ----
 function net(d){
  if(d.t==='loq'){const s=el('loStatus');if(s)s.textContent=d.text||'';el('loCancel').hidden=!d.text;return}
  if(d.t==='lostart'){el('loLobby')?.close();online(d);return}
  if(!S.active||S.mode!=='online'||d.rid&&d.rid!==S.rid)return;
  if(d.t==='lostate'){S.seekers=new Set(d.seekers);const was=S.role;S.role=S.seekers.has(myId)?'seeker':'hider';if(d.phase!==S.phase){S.phase=d.phase;if(d.phase==='seek'){S.freeze=null;lkSnd('alarm');note(S.role==='seeker'?'Torch on. Go find them.':'The seekers are coming.')}}
   S.end=performance.now()+d.left;if(was==='hider'&&S.role==='seeker')note('You were found. Now you seek too.')}
  if(d.t==='lotagged'){lkSnd('freeze');note(d.byname+' found '+d.name+'!');tags[d.byname]=(tags[d.byname]||0)+1}
  if(d.t==='losparkle'){lkSnd('chime');for(const p of d.pts)sparkle(p[0],p[1]+1,p[2])}
  if(d.t==='loover'){const me=S.role==='hider'&&d.winner==='hiders'||S.role==='seeker'&&d.winner==='seekers';const best=Object.entries(tags).sort((a,b)=>b[1]-a[1])[0];
   if(d.winner==='none'){finish(false,'Round ended',d.text);return}
   finish(me,d.winner==='hiders'?'Hiders win':'Seekers win',d.text+(d.hidden.length?' Still hidden: '+d.hidden.join(', ')+'.':'')+(best?` Top seeker: ${best[0]} (${best[1]} found).`:''));for(const k in tags)delete tags[k]}}
 // ---- effects ----
 function sparkle(x,y,z){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xfff3a0,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));
  m.position.set(x,y,z);scene.add(m);S.sparks.push({m,t:0})}
 // each person gets their own material for the round, so the time-of-day tint cannot undo it:
 // near black in the dark, full colour inside a torch beam
 function paintPerson(o,lit){let m=o.userData.loMat;if(!m){m=o.userData.loMat=spMat.clone();o.traverse(q=>{if(q.isMesh&&q.material===spMat){q.userData.loOrig=spMat;q.material=m}})}
  const k=lit?1:.13;m.color.r+=(k-m.color.r)*.35;m.color.g=m.color.b=m.color.r}
 function unpaint(o){if(!o.userData.loMat)return;o.traverse(q=>{if(q.userData.loOrig){q.material=q.userData.loOrig;delete q.userData.loOrig}});o.userData.loMat.dispose();delete o.userData.loMat}
 // a point is lit if it sits inside a seeker's torch cone
 function inBeam(px,py,pz,sx,sy,sz,yaw,pitch){const dx=px-sx,dy=py-sy,dz=pz-sz,d=Math.hypot(dx,dy,dz);if(d>20)return false;if(d<1.6)return true;
  const fx=-Math.sin(yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(yaw)*Math.cos(pitch);return(dx*fx+dy*fy+dz*fz)/d>Math.cos(.36)}
 // ---- per frame ----
 function frame(now,dt){if(!S.active)return;
  if(player.fly)toggleFly();
  const d=Math.hypot(player.p.x-C.x,player.p.z-C.z);if(d>RZ){player.p.x=C.x+(player.p.x-C.x)/d*RZ;player.p.z=C.z+(player.p.z-C.z)/d*RZ;if(!frame.warned||now-frame.warned>3000){frame.warned=now;note('That is the edge of the play area.')}}
  const seeker=S.role==='seeker',hiding=S.phase==='hide'&&seeker;
  if(hiding&&S.freeze){player.p.copy(S.freeze);player.v.set(0,0,0)}
  black.hidden=!hiding;if(hiding)el('loCount').textContent=Math.ceil(left());
  torch.hidden=S.phase==='over';torch.className=seeker&&S.phase==='seek'?'seek':'hide';
  el('loRole').textContent=seeker?'Seeker':'Hider';el('loRole').className=seeker?'seek':'hide';
  el('loTime').textContent=S.phase==='hide'?'Hiding · '+fmt(left()):S.phase==='seek'?'Seeking · '+fmt(left()):'Round over';
  // online people: no name tags, dark unless a torch finds them
  const me=[player.p.x,player.p.y+EYE*(player.fly?0:1),player.p.z];
  for(const[id,a]of avatars){a.label.visible=false;if(a.star)a.star.visible=false;
   const isSeek=S.mode==='online'&&S.seekers.has(id)&&S.ids.includes(id);let cone=S.cones.get(id);
   if(isSeek&&S.phase==='seek'){if(!cone){cone=new THREE.Mesh(coneGeo,coneMat);cone.position.set(0,1.45,0);a.obj.add(cone);S.cones.set(id,cone)}}else if(cone){a.obj.remove(cone);S.cones.delete(id)}
   const o=a.obj.position;let lit=seeker&&S.phase==='seek'&&inBeam(o.x,o.y+1,o.z,me[0],me[1],me[2],player.yaw,player.pitch);
   if(!lit)for(const[sid,c]of S.cones){const s=avatars.get(sid);if(s&&s!==a&&inBeam(o.x,o.y+1,o.z,s.obj.position.x,s.obj.position.y+1.5,s.obj.position.z,s.obj.rotation.y,-.18))lit=true}
   paintPerson(a.obj,lit)}
  // solo: place hidden students once their ground has loaded, then light them only in the beam
  if(S.mode==='solo'){for(const b of S.bots){if(b.found)continue;
    if(!b.placed){for(let k=0;k<6&&!b.placed;k++){const x=b.x+(k?Math.random()*6-3:0),z=b.z+(k?Math.random()*6-3:0),y=groundSpot(x,z);if(y!=null){b.x=x;b.z=z;b.y=y;b.placed=true}}
     if(b.placed){b.obj=mkPlayer(colours[Math.floor(Math.random()*6)],0x18203c,'none',{cap:caps[Math.floor(Math.random()*4)]});b.obj.position.set(b.x+.5,b.y,b.z+.5);b.obj.rotation.y=Math.random()*6;
      if(Math.random()<.5){b.obj.userData.legs.rotation.x=1.4;b.obj.position.y-=.4}}continue}
    paintPerson(b.obj,inBeam(b.x,b.y+1,b.z,me[0],me[1],me[2],player.yaw,player.pitch))}
   if(S.phase==='seek'&&now>S.sparkAt){S.sparkAt=now+30000;lkSnd('chime');for(const b of S.bots)if(b.placed&&!b.found)sparkle(b.x+.5,b.y+1.4,b.z+.5)}
   if(S.phase==='seek'&&left()<=0)finish(false,'Out of time',`You found ${S.found} of 6. The rest are still out there.`);
   el('loInfo').textContent=`Found ${S.found} of 6`}
  else el('loInfo').textContent=S.phase==='over'?'':`${S.ids.length-S.seekers.size} hiding · ${S.seekers.size} seeking`;
  // tag prompt
  let near=false;if(seeker&&S.phase==='seek'){if(S.mode==='solo')near=S.bots.some(b=>b.placed&&!b.found&&Math.hypot(b.x+.5-player.p.x,b.z+.5-player.p.z)<TAG&&Math.abs(b.y-player.p.y)<3);
   else for(const id of S.ids)if(!S.seekers.has(id)){const a=avatars.get(id);if(a&&a.obj.position.distanceTo(player.p)<TAG)near=true}}
  tagTip.hidden=!near;
  // torch pools: mine, and every other seeker's
  const seeking=S.phase==='seek';
  if(seeker&&seeking)placePool('me',me[0],me[1],me[2],player.yaw,player.pitch);else if(pools.has('me'))pools.get('me').visible=false;
  for(const[id,a]of avatars){const o=a.obj.position;if(S.mode==='online'&&S.seekers.has(id)&&seeking)placePool(id,o.x,o.y+1.5,o.z,a.obj.rotation.y,-.3);else if(pools.has(id))pools.get(id).visible=false}
  // hiders: a heartbeat and a red edge that grow as a seeker comes close
  let nearest=99;if(!seeker&&S.mode==='online'&&seeking)for(const id of S.seekers){const a=avatars.get(id);if(a)nearest=Math.min(nearest,a.obj.position.distanceTo(player.p))}
  const danger=Math.max(0,Math.min(1,(16-nearest)/12));torch.style.boxShadow=danger>0?`inset 0 0 ${80+danger*120}px rgba(200,20,30,${(.25+danger*.45)*(.75+.25*Math.sin(now/(140-danger*60)))})`:'';
  if(danger>0&&now>beatAt){beatAt=now+900-danger*560;lkSnd('beat')}
  // the last five seconds of hiding count down out loud
  if(S.phase==='hide'){const sec=Math.ceil(left());if(sec<=5&&sec!==frame.beep){frame.beep=sec;lkSnd('blip',sec)}}else frame.beep=0;
  // solo: hidden students slip to new spots now and then, and rustle when you are close
  if(S.mode==='solo'&&seeking){
   if(!S.moveAt)S.moveAt=now+45000;
   if(now>S.moveAt){S.moveAt=now+35000+Math.random()*20000;const far=S.bots.filter(b=>b.placed&&!b.found&&Math.hypot(b.x-player.p.x,b.z-player.p.z)>28);
    const b=far[Math.floor(Math.random()*far.length)];if(b){const ang=Math.random()*6.28,r=6+Math.random()*10;b.x+=Math.cos(ang)*r;b.z+=Math.sin(ang)*r;b.placed=false;scene.remove(b.obj);disposeObj(b.obj);b.obj=null}}
   const close=S.bots.some(b=>b.placed&&!b.found&&Math.hypot(b.x-player.p.x,b.z-player.p.z)<7);if(close&&now>rustleAt){rustleAt=now+2600;sfx('swish')}}
  for(let i=S.sparks.length-1;i>=0;i--){const s=S.sparks[i];s.t+=dt;const k=s.t/1.6;s.m.scale.setScalar(1+k*5);s.m.material.opacity=Math.max(0,1-k);if(k>=1){scene.remove(s.m);S.sparks.splice(i,1)}}
 }
 function tag(){if(S.role!=='seeker'||S.phase!=='seek')return;
  if(S.mode==='online'){post('lotag');return}
  const b=S.bots.find(b=>b.placed&&!b.found&&Math.hypot(b.x+.5-player.p.x,b.z+.5-player.p.z)<TAG&&Math.abs(b.y-player.p.y)<3);if(!b)return;
  b.found=true;S.found++;scene.remove(b.obj);disposeObj(b.obj);lkSnd('freeze');note('Found '+b.name+'!');
  if(S.found===6)finish(true,'Everyone found',`All six students found in ${fmt((performance.now()-S.start)/1000)}.`)}
 addEventListener('keydown',e=>{if(!S.active)return;if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;
  if(e.code==='KeyE'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)tag();return}
  if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(locked)document.exitPointerLock();return}
  if(!LIMIT_KEYS.has(e.code)){e.stopImmediatePropagation()}},true);
 // ---- lobby ----
 function lobby(){const d=el('loLobby');$('games')?.classList.remove('show');club.close();if(locked)document.exitPointerLock();
  const on=!!myId;el('loJoin').disabled=!on;el('loNet').textContent=on?`Online in ${room}: the round starts when 4 people join, or 15 seconds after the first with at least 2.`:'Join a room from Play with friends to play online. Solo practice works anywhere.';
  el('loStatus').textContent='';el('loCancel').hidden=true;if(!d.open)d.showModal()}
 el('loSolo').onclick=()=>{el('loLobby').close();solo()};el('loJoin').onclick=()=>{post('loq');el('loStatus').textContent='Joining…'};
 el('loCancel').onclick=()=>{post('locancel');el('loStatus').textContent='';el('loCancel').hidden=true};el('loClose').onclick=()=>{post('locancel');el('loLobby').close()};
 const card=document.createElement('button');card.id='loCard';card.innerHTML='<b>Lights Out</b><small>Hide and seek at night on central campus · torches, sparkles, 2 to 24 players or solo practice</small><em>New</em>';card.onclick=lobby;
 $('lkCard')?.after(card);
 const sq=$('squad');if(sq){const r=document.createElement('div');r.className='row';const b=document.createElement('button');b.textContent='Lights Out · hide and seek';b.onclick=()=>{club.close();lobby()};r.appendChild(b);sq.insertBefore(r,sq.firstChild)}
 return{frame,net,active:()=>S.active,stop,solo,lobby,S}})();
