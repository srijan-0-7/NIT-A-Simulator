// Tree of NITA. Shared separately from the private game rooms.
const kp=(()=>{
 const root=$('kp'),prompt=$('kpPrompt'),group=new THREE.Group(),center=new THREE.Vector3(578.5,81.5,1202.5);
 const names=['Wishes','Confessions','Memories','For friends','Shoutouts','Campus chaos','Anonymous thoughts'];
 const icons=['⭐','❤️','🔵','🎁','🔔','🥔','❄️'],colors=[0xffc21e,0xff224b,0x338aff,0x17cf80,0xff9422,0xcb8448,0xc5f4ff];
 const pi=Math.PI,tau=2*pi;
 let key=preference('tree-key');
 if(!/^[a-f0-9]{48}$/.test(key||'')){key=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');remember('tree-key',key)}
 let swapAt=0,ws,data,offset=0,selected=null,kind=0,angle=0,target=0,oldTime=1,lastSec=-1,retry=0,lastClick=0,pending=false,layout='',lastYear=0;
 const meshes=[],slots=new Map(),ray=new THREE.Raycaster(),dummy=new THREE.Object3D(),animations=new Map();
 function shape(k){
  if(k===2)return new THREE.SphereGeometry(.53,16,12);
  if(k===5){const g=new THREE.DodecahedronGeometry(.5,1);g.scale(1.13,.8,.75);g.rotateZ(.55);return g}
  const p=new THREE.Shape();
  if(k===0||k===6){
   const n=k===0?5:6;
   for(let i=0;i<n*2;i++){const a=pi/2+i*pi/n,r=i%2?(k===6?.12:.26):.6;p[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  }else if(k===1){
   p.moveTo(0,-.52);p.bezierCurveTo(-1.15,.22,-.35,.85,0,.32);p.bezierCurveTo(.35,.85,1.15,.22,0,-.52)
  }else if(k===3){
   p.moveTo(-.44,-.44);p.lineTo(.44,-.44);p.lineTo(.44,.2);p.lineTo(.51,.2);p.lineTo(.51,.38);p.lineTo(-.51,.38);p.lineTo(-.51,.2);p.lineTo(-.44,.2)
  }else{
   p.moveTo(-.47,-.32);p.lineTo(.47,-.32);p.bezierCurveTo(.22,-.1,.45,.5,0,.5);p.bezierCurveTo(-.45,.5,-.22,-.1,-.47,-.32)
  }
  p.closePath();const g=new THREE.ExtrudeGeometry(p,{depth:.22,bevelSegments:2,bevelSize:.035,bevelThickness:.04,curveSegments:8});g.translate(0,0,-.11);return g
 }
 function batch(geo,color,max=72){
  const o=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color}),max);
  o.count=0;o.frustumCulled=false;o.userData.ids=[];meshes.push(o);group.add(o);return o
 }
 const bodies=colors.map((c,i)=>batch(shape(i),c)),gold=batch(new THREE.BoxGeometry(1,1,1),0xffedb1,300),shine=batch(new THREE.SphereGeometry(1,8,6),0xfff5d7,450);
 const garland=[];
 for(let i=0;i<300;i++){const h=i/300,r=5.95*(1-h)+.75,a=h*tau*6;garland.push([center.x+Math.cos(a)*r,75+14*h,center.z+Math.sin(a)*r])}
 const spark=fairyPoints(garland,[[1,.75,.32],[1,.95,.77]]);group.add(spark);
 const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffbf54,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
 aura.position.set(center.x,90.2,center.z);group.add(aura);
 // Live instances move after the static decor bounds are computed. Cull by distance here.
 group.visible=false;scene.add(group);
 const opened=()=>!root.hidden;
 function build(){
  const order=[0,-1,1,-2,2];
  slots.clear();
  data.notes.slice().reverse().forEach((n,index)=>{
   const face=Math.floor(index/18),j=index%18;
   const tier=[0,2,4,6,8].findIndex((_,i)=>j<[5,10,14,17,18][i]);
   const row=[0,2,4,6,8][tier],r=5.1*(1-row/9)+.35;
   const local=j-[0,5,10,14,17][tier],count=[5,5,4,3,1][tier];
   const x=count===4?[-.75,.75,-.25,.25][local]*r:order[local]*r*(count===3?.55:.34);
   const z=r*(Math.abs(x)>.55*r?.82:1)+.45;
   const a=face*pi/2;
   slots.set(n.id,{n,a,x:center.x+Math.cos(a)*x+Math.sin(a)*z,y:75.8+row*13.4/9,z:center.z+Math.cos(a)*z-Math.sin(a)*x})
  })
 }
 function paint(now){
  for(const mesh of meshes){mesh.count=0;mesh.userData.ids.length=0}
  for(const [id,p] of slots){
   const k=p.n.kind,progress=animations.has(id)?Math.min(1,(now-animations.get(id))/1100):1;
   if(progress>=1)animations.delete(id);
   const s=(selected===id?1.10:.92)*(.25+.75*progress+.28*Math.sin(pi*progress)),rise=(1-progress)**2;
   const a=p.a+rise*tau,baseY=p.y-5*rise;
   function put(o,x,y,z,sx,sy,sz){
    dummy.position.set(p.x+s*(x*Math.cos(a)+z*Math.sin(a)),baseY+s*y,p.z+s*(z*Math.cos(a)-x*Math.sin(a)));
    dummy.rotation.set(0,a,0);dummy.scale.set(s*sx,s*sy,s*sz);dummy.updateMatrix();
    o.userData.ids.push(id);o.setMatrixAt(o.count++,dummy.matrix)
   }
   put(bodies[k],0,0,0,1,1,1);
   put(gold,0,.67,0,.032,.49,.032);put(gold,0,.48,0,.16,.105,.15);
   if(k===3){put(gold,0,0,.16,.12,.92,.055);put(gold,0,.12,.17,.98,.11,.04)}
   if(k===4)put(shine,0,-.41,0,.12,.13,.11);
   if(k===1)put(shine,-.21,.24,.15,.09,.05,.04);
   if(k===2||k===5)put(shine,-.14,.15,k===2?.49:.35,.095,.065,.05);
   if(k===6)for(let i=0;i<6;i++)put(shine,.52*Math.sin(i*pi/3),.52*Math.cos(i*pi/3),.11,.095,.095,.095)
  }
  for(const o of meshes)o.instanceMatrix.needsUpdate=true
 }
 function info(s){$('kpLive').textContent=s}
 // Two ways to reach the tree: the Python server (Play.cmd, Host-Friends.cmd), or, on the hosted page,
 // the page's shared document store. Both deliver the same view object to handle().
 const hosted=!!(window.claude&&typeof window.claude.use==='function');
 let store=null,storeState='',all=[],want={yr:0,page:0},lastAdd=0;
 const istYear=t=>new Date(t+19800000).getUTCFullYear();
 function deliver(){const now=istYear(Date.now()),years=[now,...[...new Set(all.map(n=>n.yr))].filter(y=>y<now).sort((a,b)=>b-a)];
  const yr=years.includes(want.yr)?want.yr:now,list=all.filter(n=>n.yr===yr),pages=Math.max(1,Math.ceil(list.length/72)),page=Math.max(0,Math.min(want.page,pages-1));
  handle({notes:list.slice(page*72,page*72+72),count:list.length,years,yr,page,wall:Date.now(),hosted:true})}
 function storeConnect(){if(storeState)return;storeState='loading';
  const slow=setTimeout(()=>{if(storeState==='loading')info('The tree is taking a while to load…')},10000);
  window.claude.use('db').then(db=>{
   if(!db){storeState='off';clearTimeout(slow);info('Sign in to claude.ai to read and hang messages.');return}
   store=db;
   db.collection('tree').orderBy('stamp','desc').limit(1000).onSnapshot(snap=>{
    if(!snap.metadata.fromCache){clearTimeout(slow);storeState='on'}
    all=snap.docs.map(q=>{const v=q.data()||{};return{id:+v.n||0,kind:Math.max(0,Math.min(6,v.kind|0)),body:String(v.body||''),author:String(v.author||''),branch:String(v.branch||''),stamp:+v.stamp||0,yr:+v.yr||0,votes:[0,0,0],vote:-1,mine:false}}).filter(n=>n.id&&n.body);
    deliver()},()=>{clearTimeout(slow);storeState='off';info('The tree could not be reached right now.')})
  },()=>{storeState='off';info('The tree could not be reached right now.')})}
 const BRANCHES=[...$('kpBranch').options].map(o=>o.value).filter(Boolean);
 function storeSend(d){
  if(d.op==='view'){want={yr:d.yr,page:d.page};deliver();return}
  if(d.op!=='add')return handle({error:'Reactions and reports need the multiplayer server.'});
  if(!store||storeState!=='on')return handle({error:'The tree is still loading.'});
  const body=String(d.body||'').replace(/\s+/g,' ').trim(),author=String(d.author||'').replace(/\s+/g,' ').trim().slice(0,24);
  if(!body||body.length>180)return handle({error:'Use 1–180 characters.'});
  if(/https?:\/\/|www\.|(.)\1{11}/i.test(body))return handle({error:'Remove links or repeated characters.'});
  if(!BRANCHES.includes(d.branch))return handle({error:'Pick your branch.'});
  if(Date.now()-lastAdd<30000)return handle({error:'Wait 30 seconds between ornaments.'});
  if(all.some(n=>n.body.toLowerCase()===body.toLowerCase()&&Date.now()/1000-n.stamp<86400))return handle({error:'That message was already hung today.'});
  const n=Date.now()*10+Math.floor(Math.random()*10),k=d.kind|0;
  store.collection('tree').doc('n'+n).set({n,kind:k,body,author:k===6||d.anon?'':author,branch:d.branch,stamp:Math.floor(Date.now()/1000),yr:istYear(Date.now())})
   .then(()=>{lastAdd=Date.now();handle({ok:'add',new:n})})
   .catch(e=>handle({error:e&&e.code==='invalid_argument'?'Only people with access to this page can hang messages.':e&&e.code==='quota_exceeded'?'The tree is full for now.':'Could not save. Please retry.'}))}
 function send(d){
  if(hosted)return storeSend(d);
  if(ws?.readyState!==1){info('Reconnecting to the tree…');return}
  ws.send(JSON.stringify(d))
 }
 function connect(){
  if(hosted)return storeConnect();
  if(ws||performance.now()<retry)return;
  const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/tree');
  s.onopen=()=>s.send(JSON.stringify({key}));
  s.onclose=()=>{if(ws===s){ws=null;retry=performance.now()+4000;info('Disconnected · retrying…');pending=false;$('kpSend').disabled=false}};
  s.onmessage=e=>{if(ws===s)handle(JSON.parse(e.data))}
 }
 function handle(d){
   if(d.error||d.ok){
    pending=false;$('kpSend').disabled=false;
    if(d.error)return info(d.error);
    if(d.new){selected=d.new;$('kpBody').value='';target=0;show('Read');info('Your ornament is on the tree.');if(slots.has(d.new))read(d.new,true)}
    if(d.ok==='report'){info('Report sent to the host.');$('kpReason').hidden=true}
    if(d.ok==='remove'){browse();info('Message removed.')}
    return
   }
   offset=d.wall-Date.now();
   if(data&&d.yr===data.yr&&d.count>data.count&&d.page!==0){data.count=d.count;send({op:'view',yr:d.yr,page:0});return}
   if(!data||d.yr!==data.yr||d.page!==data.page){info('Select an ornament on the tree or in the list.');if(!selected)target=0}
   const ids=d.notes.map(n=>n.id).join(',');
   if(data&&data.yr===d.yr&&d.page===0&&data.page===0&&!reduceMotion){
    for(const n of d.notes)if(n.id>(data.notes[0]?.id||0))animations.set(n.id,performance.now())
   }
   data=d;
   if(layout!==ids){layout=ids;build();paint(performance.now())}
   else for(const n of d.notes)slots.get(n.id).n=n;
   draw();
   if(selected&&!slots.has(selected))browse();else if(selected)read(selected,true)
 }
 function show(name){for(const n of ['Browse','Read','Write'])$('kp'+n).hidden=name!==n}
 function browse(){selected=null;show('Browse');paint(performance.now());$('kpReason').hidden=true}
 function draw(){
  const d=data,active=d.yr===d.years[0];
  $('kpYear').textContent=d.yr;$('kpArchive').hidden=false;$('kpArchive').replaceChildren(...d.years.map(y=>new Option(y,y,false,y===d.yr)));
  $('kpAdd').disabled=!active;$('kpAdd').textContent=active?'+ Hang a message':'Archived tree';
  $('kpCount').textContent=d.count+' ornaments'+(d.count>72?' · page '+(d.page+1):'');
  $('kpPrev').hidden=!d.page;$('kpNext').hidden=(d.page+1)*72>=d.count;
  const list=$('kpList');list.replaceChildren();
  if(!d.count)line(list,'Be the first to leave a message this year.');
  for(const n of d.notes)btn(list,icons[n.kind]+'   '+n.body,()=>read(n.id));
 }
 function read(id,refresh=false){
  if(!slots.has(id))return;
  const p=slots.get(id),n=p.n;selected=id;show('Read');
  target=p.a;paint(performance.now());if(!refresh){$('kpReason').hidden=true;$('kpRemove').textContent='Remove'}
  $('kpType').textContent=icons[n.kind]+'  '+names[n.kind];
  $('kpText').textContent=n.body;
  $('kpBy').textContent=(n.author||'Anonymous')+(n.branch?'  ·  '+n.branch:'')+'   ·   '+new Date(n.stamp*1000).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'});
  $('kpVotes').replaceChildren();
  ['❤️','😂','✨'].forEach((v,i)=>{const b=btn($('kpVotes'),v+' '+n.votes[i],()=>send({op:'vote',id,vote:n.vote===i?-1:i}));b.setAttribute('aria-pressed',n.vote===i);b.disabled=data.yr!==data.years[0]});
  $('kpRemove').hidden=!n.mine;$('kpReport').hidden=!!n.mine||!!data.hosted;$('kpVotes').hidden=!!data.hosted
 }
 // snowflakes are always anonymous; otherwise the writer must pick a name or anonymous on purpose
 function anon(){$('kpUseName').disabled=kind===6;if(kind===6)$('kpAnon').checked=true;$('kpName').hidden=!$('kpUseName').checked}
 names.forEach((name,i)=>btn($('kpKinds'),icons[i]+' '+name,()=>{kind=i;anon();Array.from($('kpKinds').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}));
 $('kpAnon').onchange=$('kpUseName').onchange=anon;$('kpBranch').value=preference('tree-branch')||'';
 $('kpAdd').onclick=()=>{if(!data)return;show('Write');$('kpKinds').children[kind].click();$('kpName').value=byId(myId)?.name||$('nick').value||'';$('kpUseName').checked=$('kpAnon').checked=false;anon();info('Sign with your name or as anonymous, and pick your branch.')};
 $('kpWrite').onsubmit=e=>{e.preventDefault();if(pending||(!hosted&&ws?.readyState!==1))return;
  const named=$('kpUseName').checked;if(!named&&!$('kpAnon').checked)return info('Choose: sign with your name, or anonymous.');
  if(named&&!$('kpName').value.trim())return info('Type your name, or choose anonymous.');if(!$('kpBranch').value)return info('Pick your branch.');
  remember('tree-branch',$('kpBranch').value);pending=true;$('kpSend').disabled=true;
  send({op:'add',kind,body:$('kpBody').value,author:named?$('kpName').value:'',anon:!named,branch:$('kpBranch').value})};
 for(const b of root.querySelectorAll('.kpBack'))b.onclick=()=>{browse();info('Choose an ornament.')};
 $('kpReport').onclick=()=>$('kpReason').hidden=false;
 $('kpConfirm').onclick=()=>send({op:'report',id:selected,reason:$('kpWhy').value});
 $('kpRemove').onclick=()=>{if($('kpRemove').textContent==='Confirm')send({op:'remove',id:selected});else $('kpRemove').textContent='Confirm'};
 $('kpArchive').onchange=()=>send({op:'view',yr:+$('kpArchive').value,page:0});
 for(const [id,dir] of [['kpPrev',-1],['kpNext',1]])$(id).onclick=()=>{swapAt=performance.now();send({op:'view',yr:data.yr,page:data.page+dir})};
 $('kpLeft').onclick=()=>target-=pi/2;$('kpRight').onclick=()=>target+=pi/2;
 const near=()=>player.p.distanceToSquared(center)<26*26;
 function open(id){
  if(!ready||game||current||opened())return;
  if(tour)endTour();closePanels();showIntro(false);started=true;
  for(const k in keys)keys[k]=false;
  if(!festive)setFestive(true);
  if(!player.fly)toggleFly();
  player.p.set(center.x,81,center.z+16);player.v.set(0,0,0);player.pitch=0;player.yaw=0;
  if(!data){info('Joining the tree…');$('kpList').replaceChildren();$('kpCount').textContent='';$('kpAdd').disabled=true}
  root.hidden=false;document.body.classList.add('treeOpen');if(locked)document.exitPointerLock();
  oldTime=tod;tod=2;applyTime();angle=target=0;
  browse();connect();if(id)read(id);$('kpExit').focus()
 }
 function close(){
  if(!opened())return;root.hidden=true;document.body.classList.remove('treeOpen');
  tod=oldTime;applyTime();browse();if(data?.page||data?.yr!==data?.years[0])send({op:'view',yr:0,page:0})
 }
 $('kpGo').onclick=prompt.onclick=()=>open();$('kpExit').onclick=close;
 window.addEventListener('keydown',e=>{
  if(opened()){if(e.code==='Escape')close();e.stopImmediatePropagation()}
  else if(e.code==='KeyY'&&!SV.on&&near()&&started&&!panelOpen()&&!game&&!tour&&!current){e.stopImmediatePropagation();open()}
 },true);
 function pick(e){
  if(SV.on||game||tour||current||!started||!near()||(!opened()&&panelOpen()))return;
  const x=locked?0:e.clientX/innerWidth*2-1,y=locked?0:1-e.clientY/innerHeight*2;
  ray.setFromCamera({x,y},camera);
  const hit=ray.intersectObjects(meshes,false).find(h=>{
    const p=slots.get(h.object.userData.ids[h.instanceId]);return p&&Math.cos(p.a-Math.atan2(camera.position.x-center.x,camera.position.z-center.z))>.48
  });
  if(hit||opened()){e.stopImmediatePropagation();e.preventDefault()}
  if(hit&&performance.now()-lastClick>180){
   lastClick=performance.now();const id=hit.object.userData.ids[hit.instanceId];
   if(opened()){if($('kpWrite').hidden)read(id)}else open(id)
  }
 }
 canvas.addEventListener('mousedown',pick,true);
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')pick(e)},true);
 canvas.addEventListener('touchstart',e=>{if(opened())e.stopImmediatePropagation()},true);
 function frame(now,dt){
  const active=opened(),closeBy=near();
  prompt.hidden=!(!SV.on&&closeBy&&started&&!panelOpen()&&!game&&!tour&&!current);
  if(active||closeBy&&started&&!game&&!tour)connect();
  if(!active&&!closeBy&&!hosted&&(ws||data)){const s=ws;ws=null;s?.close();data=null;animations.clear();layout='';slots.clear();paint(now)}
  group.visible=(active||closeBy)&&!game;
  // more than 72 messages: while nobody reads or writes, swap in the next 72 every 30 seconds and loop
  if(data&&data.count>72&&now-swapAt>30000&&(!active||!$('kpBrowse').hidden)&&!selected){swapAt=now;const pages=Math.ceil(data.count/72);send({op:'view',yr:data.yr,page:(data.page+1)%pages})}
  if(active){
   const small=innerWidth<=720;
   angle+=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(reduceMotion?1:1-Math.exp(-dt*6));
   const dist=small?Math.max(31,11*innerHeight/innerWidth):18;
   camera.near=dist-7.2;
   camera.position.set(center.x+Math.sin(angle)*dist,82,center.z+Math.cos(angle)*dist);
   camera.lookAt(center);
   camera.setViewOffset(innerWidth,innerHeight,small?0:Math.round(root.offsetWidth*.53),small?Math.round(root.offsetHeight*.48):0,innerWidth,innerHeight);
   frame.shift=true
  }else if(frame.shift){camera.near=.1;camera.clearViewOffset();frame.shift=false}
  if(!group.visible)return;
  if(animations.size)paint(now);
  const wall=Date.now()+offset,secs=((wall/1000+19800)%86400),showing=secs<60;
  if(Math.floor(secs)!==lastSec){
   lastSec=Math.floor(secs);const left=Math.ceil(86400-secs);
   $('kpTime').textContent=showing?'Midnight · Knowledge Park is glowing':left<=60?'Lights in '+left+' seconds':'Tree lighting every midnight · IST';
   if(showing&&lastSec<2)note('✦ Midnight at Knowledge Park');
   const yr=new Date(wall+19800000).getUTCFullYear();
   if(lastYear&&yr!==lastYear)send({op:'view',yr:0,page:0});lastYear=yr
  }
  const power=showing?Math.min(1,secs/4,(60-secs)/5):0;
  spark.visible=showing;aura.visible=showing;
  aura.material.opacity=power*(reduceMotion?.8:.78+.2*Math.sin(secs*2));
  aura.scale.setScalar(12+power*18);
  if(showing&&!reduceMotion)spark.position.y=.24*Math.sin(secs*2)
 }
 return {frame,opened,close}
})();
