// ---------- entities: dropped items, experience orbs, falling blocks, TNT, projectiles, particles ----------
// Every entity is {kind, p, v, obj, dead, age}. Objects are added through addEnt() so they join the fog and are freed on removal.
const ENTS=[];const ENTROOT=new THREE.Group();
let entLight=new THREE.Color(1,1,1);
function addEnt(e){ENTS.push(e);if(e.obj){ENTROOT.add(e.obj)}return e}
function freeObj(o){if(!o)return;ENTROOT.remove(o);o.traverse(c=>{if(c.geometry&&!c.geometry.userData.shared)c.geometry.dispose();if(c.material&&!c.material.userData.shared){if(c.material.map&&!c.material.map.userData.shared)c.material.map.dispose();c.material.dispose()}})}
// shared sprite materials per item icon
const SPRM=new Map();
function itemMat(id){let m=SPRM.get(id);if(!m){const t=new THREE.CanvasTexture(icon(id).cv);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.userData.shared=1;
    m=new THREE.SpriteMaterial({map:t,fog:true,transparent:true,alphaTest:.3});m.userData.shared=1;SPRM.set(id,m)}return m}
function spawnItem(s,x,y,z,v){if(!s||!s.n)return null;const o=new THREE.Sprite(itemMat(s.id));o.scale.setScalar(.38);o.position.set(x,y,z);
  return addEnt({kind:'item',s:{...s},p:new THREE.Vector3(x,y,z),v:v?new THREE.Vector3(...v):new THREE.Vector3((rand()-.5)*2,3+rand()*1.5,(rand()-.5)*2),obj:o,age:0,pick:.5,hw:.12,h:.25})}
function dropStack(s,scatter){const d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);const sp=scatter?2:5;
  spawnItem(s,player.p.x+d.x*.3,player.p.y+(scatter?.3:1.3),player.p.z+d.z*.3,scatter?[(rand()-.5)*4,3,(rand()-.5)*4]:[d.x*sp,d.y*sp+1.5,d.z*sp]).pick=scatter?.5:2}
const orbTex=(()=>{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.fillStyle='#2a6b0f';x.fillRect(4,4,8,8);x.fillStyle='#b8f046';x.fillRect(5,5,6,6);x.fillStyle='#f4ff9c';x.fillRect(6,6,3,3);
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.userData.shared=1;return t})();
const orbMat=new THREE.SpriteMaterial({map:orbTex,fog:true,transparent:true});orbMat.userData.shared=1;
function spawnXp(x,y,z,n){while(n>0){const v=n>=37?37:n>=17?17:n>=7?7:n>=3?3:1;n-=v;const o=new THREE.Sprite(orbMat);o.scale.setScalar(.18+Math.min(.25,v*.01));
  addEnt({kind:'xp',val:v,p:new THREE.Vector3(x,y,z),v:new THREE.Vector3((rand()-.5)*3,2+rand()*2,(rand()-.5)*3),obj:o,age:0,hw:.1,h:.2})}}
// block-shaped entities: falling sand and gravel, primed TNT
const boxGeo=new THREE.BoxGeometry(.98,.98,.98);boxGeo.userData.shared=1;
function blockMesh(id,name){const c=colOf(id,name),m=new THREE.MeshBasicMaterial({color:new THREE.Color(c[0]/255,c[1]/255,c[2]/255),fog:true});
  const t=new THREE.CanvasTexture(icon(name).cv);m.map=null;const mesh=new THREE.Mesh(boxGeo,m);return mesh}
function spawnFalling(x,y,z,id,d){const o=blockMesh(id,d.name);o.position.set(x+.5,y+.5,z+.5);addEnt({kind:'falling',id,name:d.name,p:new THREE.Vector3(x+.5,y,z+.5),v:new THREE.Vector3(0,0,0),obj:o,age:0,hw:.49,h:.98})}
function primeTnt(x,y,z,fuse=80){const o=blockMesh(rid('tnt'),'tnt');o.position.set(x+.5,y+.5,z+.5);snd('fuse',0,{x,y,z});
  addEnt({kind:'tnt',p:new THREE.Vector3(x+.5,y,z+.5),v:new THREE.Vector3((rand()-.5)*.4,2,(rand()-.5)*.4),obj:o,age:0,fuse,hw:.49,h:.98})}
// projectiles: arrows from players and skeletons, thrown items
const arrowGeo=(()=>{const b=MB();b.box(-.03,-.03,-.4,.03,.03,.3,0x8a6a40);b.box(-.05,-.05,.22,.05,.05,.36,0xeeeeee);b.box(-.04,-.04,-.48,.04,.04,-.38,0x777777);const m=b.mesh();m.geometry.userData.shared=1;return m.geometry})();
const arrowMat=new THREE.MeshBasicMaterial({vertexColors:true,fog:true});arrowMat.userData.shared=1;
function shootArrow(from,dir,speed,o={}){const m=new THREE.Mesh(arrowGeo,arrowMat);m.position.copy(from);
  return addEnt({kind:'arrow',p:from.clone(),v:dir.clone().multiplyScalar(speed),obj:m,age:0,dmg:o.dmg||2,owner:o.owner||null,crit:o.crit,fire:o.fire,pickup:o.pickup!==false,kb:o.kb||0,hw:.05,h:.1,spectral:o.spectral})}
function throwItem(id,from,dir,speed,o={}){const s=new THREE.Sprite(itemMat(id));s.scale.setScalar(.3);s.position.copy(from);
  return addEnt({kind:'throw',id,p:from.clone(),v:dir.clone().multiplyScalar(speed),obj:s,age:0,owner:o.owner||null,data:o.data||null,hw:.1,h:.2})}
// particles: one point cloud, block-coloured squares with gravity
const PN=2400,pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*3),pVel=new Float32Array(PN*3),pLife=new Float32Array(PN);let pNext=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pMat=new THREE.PointsMaterial({size:.11,vertexColors:true,sizeAttenuation:true,fog:true});const pts=new THREE.Points(pGeo,pMat);pts.frustumCulled=false;
for(let i=0;i<PN;i++)pPos[i*3+1]=-9999;
function particles(x,y,z,c,n=12,spread=.35,o={}){for(let i=0;i<n;i++){const j=pNext;pNext=(pNext+1)%PN;
  pPos[j*3]=x+(rand()-.5)*spread*2;pPos[j*3+1]=y+(rand()-.5)*spread*2;pPos[j*3+2]=z+(rand()-.5)*spread*2;const f=.7+rand()*.4;
  pCol[j*3]=c[0]/255*f;pCol[j*3+1]=c[1]/255*f;pCol[j*3+2]=c[2]/255*f;
  pVel[j*3]=(rand()-.5)*(o.v||3);pVel[j*3+1]=o.up!=null?o.up:rand()*3;pVel[j*3+2]=(rand()-.5)*(o.v||3);pLife[j]=o.life||(.4+rand()*.6)}}
function stepParticles(dt){let any=false;for(let j=0;j<PN;j++){if(pLife[j]<=0)continue;any=true;pLife[j]-=dt;if(pLife[j]<=0){pPos[j*3+1]=-9999;continue}
  pVel[j*3+1]-=9*dt;pPos[j*3]+=pVel[j*3]*dt;pPos[j*3+1]+=pVel[j*3+1]*dt;pPos[j*3+2]+=pVel[j*3+2]*dt;
  if(SOLIDT[getB(pPos[j*3],pPos[j*3+1],pPos[j*3+2])]){pVel[j*3+1]=0;pVel[j*3]*=.5;pVel[j*3+2]*=.5;pPos[j*3+1]=Math.ceil(pPos[j*3+1]-.001)+.01}}
  if(any){pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true}}
// lightning bolt
function boltFx(x,y,z){const P2=[];let cx=x,cz=z;for(let yy=y+90;yy>y;yy-=4){const nx=cx+(rand()-.5)*3,nz=cz+(rand()-.5)*3;P2.push(cx,yy,cz,nx,yy-4,nz);cx=nx;cz=nz}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P2,3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xeef4ff}));
  addEnt({kind:'fx',p:new THREE.Vector3(x,y,z),v:new THREE.Vector3(),obj:l,age:0,life:.4})}
// ---------- shared entity physics: gravity, water, block collision ----------
function entPhysics(e,dt,o={}){const p=e.p,v=e.v,hw=e.hw||.3,h=e.h||1;
  const inW=FLUID[getB(p.x,p.y+h*.4,p.z)]===1,inL=FLUID[getB(p.x,p.y+h*.4,p.z)]===2;e.inWater=inW;e.inLava=inL;
  if(inW||inL){v.y+=(o.swim?(o.swimUp?5:-1.5):e.kind==='item'||e.kind==='xp'?2:-4)*dt;v.multiplyScalar(1-Math.min(1,dt*2.5));
    const fv=inW&&flowVec(fl(p.x),fl(p.y+h*.4),fl(p.z));if(fv){v.x+=fv[0]*dt*6;v.z+=fv[1]*dt*6}}
  else v.y-=(o.g||32)*dt;v.y=Math.max(v.y,-60);
  e.hx=moveAx(p,'x',v.x*dt,hw,h);e.hz=moveAx(p,'z',v.z*dt,hw,h);const vy=v.y;e.ground=false;
  if(moveAx(p,'y',v.y*dt,hw,h)){if(vy<0)e.ground=true;v.y=0}
  if(e.ground){const s=defAt(p.x,p.y-.05,p.z).slip||.6;const f=Math.pow(s>.9?.85:.02,dt);if(!o.walk){v.x*=f;v.z*=f}}
  return vy}
// ---------- per-frame entity step (items, orbs, blocks, projectiles); mobs are in sv_mobs.js ----------
function stepEntities(dt){const pp=player.p;
  for(const e of ENTS){if(e.dead)continue;e.age+=dt;
    switch(e.kind){
      case'item':{if(!loaded(e.p.x,e.p.z))break;e.pick-=dt;entPhysics(e,dt,{g:20});e.obj.position.set(e.p.x,e.p.y+.18+Math.sin(e.age*2.5)*.06,e.p.z);
        if(e.age>300){e.dead=true;break}
        if(FLUID[getB(e.p.x,e.p.y,e.p.z)]===2||IDEF[getB(e.p.x,e.p.y,e.p.z)]?.fire){e.dead=true;particles(e.p.x,e.p.y,e.p.z,[60,60,60],6);break}
        // merge with nearby equal stacks
        if(e.age>.5&&S.tick%10===0)for(const f of ENTS){if(f!==e&&!f.dead&&f.kind==='item'&&same(f.s,e.s)&&f.p.distanceToSquared(e.p)<1&&f.s.n+e.s.n<=MAXSTACK(e.s)){f.s.n+=e.s.n;e.dead=true;break}}
        const d=Math.hypot(pp.x-e.p.x,pp.y+.9-e.p.y,pp.z-e.p.z);
        if(!P.dead&&e.pick<=0&&d<1.6){const n0=e.s.n,left=addItem(e.s);if(!left||left.n<n0){snd('pop');pickupFx(e);if(left)e.s=left;else e.dead=true}}
        break}
      case'xp':{entPhysics(e,dt,{g:10});const dx=pp.x-e.p.x,dy=pp.y+.8-e.p.y,dz=pp.z-e.p.z,d=Math.hypot(dx,dy,dz);
        if(!P.dead&&d<7.5&&e.age>.4){const k=(1-d/7.5)**2*40*dt;e.v.x+=dx/d*k;e.v.y+=dy/d*k+dt*20;e.v.z+=dz/d*k}
        if(!P.dead&&d<1.1&&e.age>.4){e.dead=true;mendWith(e.val);snd('orb')}
        e.obj.position.copy(e.p);e.obj.position.y+=.1;e.obj.material.rotation=e.age;if(e.age>300)e.dead=true;break}
      case'falling':{entPhysics(e,dt);e.obj.position.set(e.p.x,e.p.y+.49,e.p.z);
        if(e.ground||e.age>20){e.dead=true;const x=fl(e.p.x),y=Math.round(e.p.y),z=fl(e.p.z),here=getB(x,y,z);
          if(here===0||IDEF[here]&&IDEF[here].repl)setBlock(x,y,z,e.id,{});else spawnItem({id:e.name,n:1},e.p.x,e.p.y+.5,e.p.z);
          if(/anvil/.test(e.name))for(const m of ENTS)if(m.kind==='mob'&&m.p.distanceTo(e.p)<1)damageEnt(m,10,{})}
        break}
      case'tnt':{entPhysics(e,dt);e.fuse--;e.obj.position.set(e.p.x,e.p.y+.49,e.p.z);const fl2=(e.fuse>>2)%2;e.obj.material.color.setScalar(fl2?1.6:1);e.obj.scale.setScalar(1+(e.fuse<10?(10-e.fuse)*.02:0));
        if(e.fuse<=0){e.dead=true;explode(e.p.x,e.p.y+.5,e.p.z,4,{})}break}
      case'arrow':case'throw':stepProjectile(e,dt);break;
      case'bobber':stepBobber(e,dt);break;
      case'fx':if(e.age>e.life)e.dead=true;else e.obj.visible=rand()<.8;break;
      case'mob':stepMob(e,dt);break;
    }}
  // remove the dead
  for(let i=ENTS.length-1;i>=0;i--){const e=ENTS[i];if(e.dead&&!(e.kind==='mob'&&e.dying>0)){freeObj(e.obj);if(e.tag)freeObj(e.tag);if(e.line)freeObj(e.line);ENTS.splice(i,1)}}}
function pickupFx(e){const o=new THREE.Sprite(e.obj.material);o.scale.setScalar(.3);o.position.copy(e.obj.position);
  addEnt({kind:'fx',p:e.p.clone(),v:new THREE.Vector3(),obj:o,age:0,life:.15,fly:1});}
function mendWith(v){const items=[held(),P.off,...P.arm].filter(s=>s&&s.ench&&s.ench.mending&&s.dmg>0);
  if(items.length){const s=items[ri(0,items.length-1)],r=Math.min(s.dmg,v*2);s.dmg-=r;v-=Math.ceil(r/2);hudDirty=true}if(v>0)addXp(v)}
function stepProjectile(e,dt){if(e.stuck){if(e.age>60)e.dead=true;
    if(e.kind==='arrow'&&e.pickup&&!P.dead&&e.p.distanceTo(player.p.clone().setY(player.p.y+.8))<1.4){if(S.mode==='creative'||!addItem({id:e.spectral?'spectral_arrow':'arrow',n:1})){e.dead=true;snd('pop')}}return}
  const o=e.p.clone();e.v.y-=(e.kind==='arrow'?20:24)*dt;const inW=FLUID[getB(e.p.x,e.p.y,e.p.z)]===1;if(inW)e.v.multiplyScalar(1-Math.min(1,dt*3));
  const step=e.v.clone().multiplyScalar(dt),len=step.length(),n=Math.max(1,Math.ceil(len/.2));
  for(let i=1;i<=n;i++){const q=o.clone().addScaledVector(step,i/n);
    // entity hits
    for(const t of[PLAYER_ENT(),...ENTS]){if(!t||t===e.owner||(t.isPlayer&&e.owner==='player'&&e.age<.3)||t.dead||(t.kind!=='mob'&&!t.isPlayer))continue;
      if(t.isPlayer&&e.owner==='player')continue;const hw=(t.hw||.3)+.1,h=t.h||1.8;
      if(q.x>t.p.x-hw&&q.x<t.p.x+hw&&q.z>t.p.z-hw&&q.z<t.p.z+hw&&q.y>t.p.y&&q.y<t.p.y+h){projHit(e,t);return}}
    const id=getB(q.x,q.y,q.z);if(id&&SOLIDT[id]){if(e.kind==='arrow'){e.stuck=1;e.p.copy(q);e.obj.position.copy(q);snd('arrowHit',0,q);
        const d=IDEF[id];if(d&&d.name==='target'){powerPulse(fl(q.x),fl(q.y),fl(q.z),15,8)}if(e.fire&&d&&d.tnt){setBlock(fl(q.x),fl(q.y),fl(q.z),0);primeTnt(fl(q.x),fl(q.y),fl(q.z))}return}
      throwLand(e,o.clone().addScaledVector(step,(i-1)/n),q);return}}
  e.p.add(step);e.obj.position.copy(e.p);if(e.kind==='arrow'){e.obj.lookAt(e.p.clone().add(e.v));if(e.crit&&S.tick%2===0)particles(e.p.x,e.p.y,e.p.z,[230,230,255],1,.05,{up:0,v:.3,life:.3})}
  if(e.age>30)e.dead=true}
function projHit(e,t){e.dead=true;const sp=e.v.length();
  if(e.kind==='arrow'){let dmg=Math.ceil(sp/20*e.dmg);if(e.crit)dmg+=ri(0,dmg/2+2);const kb=e.v.clone().setY(0).normalize().multiplyScalar(.4+e.kb*.5);
    if(t.isPlayer)hurtPlayer(dmg,'arrow',{kb:[kb.x,.25,kb.z],from:e.owner&&e.owner.p,attacker:e.owner,by:e.owner&&MOBS[e.owner.type]?.n});else damageEnt(t,dmg,{kb:[kb.x,.3,kb.z],src:e.owner==='player'?'player':e.owner,fire:e.fire?5:0,arrow:1});
    snd('arrowHit',0,e.p);return}
  throwLand(e,e.p,e.p,t)}
function throwLand(e,before,at,target){e.dead=true;const x=at.x,y=at.y,z=at.z;
  switch(e.id){
    case'snowball':particles(x,y,z,[245,250,255],8);if(target&&!target.isPlayer)damageEnt(target,0,{kb:[e.v.x*.02,.2,e.v.z*.02],src:'player'});break;
    case'egg':particles(x,y,z,[240,230,200],8);if(rand()<.125&&MOBS.chicken){const c=spawnMob('chicken',x,y,z);if(c)c.baby=1200}break;
    case'ender_pearl':if(e.owner==='player'&&!P.dead){player.p.set(before.x,before.y,before.z);const b=hitsAt(player.p.x,player.p.y,player.p.z,HW2,HT2);if(b)player.p.y=b[4]+.01;player.v.set(0,0,0);hurtPlayer(5,'fall',{bypass:1});particles(x,y,z,[150,60,200],20)}break;
    case'experience_bottle':particles(x,y,z,[120,230,90],14);spawnXp(x,y,z,ri(3,11));snd('click');break;
    case'splash_potion':{const pd=POT[e.data?.pot];particles(x,y,z,pd?pd.c:[100,100,255],30,1.2);snd('break','glass',{x,y,z});
      if(pd&&pd.e){const d=Math.hypot(player.p.x-x,player.p.y-y,player.p.z-z);if(d<4)applyPotion(e.data,1-d/4);
        for(const m of ENTS)if(m.kind==='mob'&&m.p.distanceTo(at)<4){if(pd.e==='instant_damage')damageEnt(m,6*(e.data.lv||1),{src:'player'});else if(pd.e==='instant_health')m.hp=Math.min(m.maxHp,m.hp+4);else if(pd.e==='poison')m.poison=(pd.d||45)*20*.75}}break}
  }}
function applyPotion(st,scale=1){const pd=POT[st.pot];if(!pd||!pd.e)return;const lv=st.lv||1;const dur=(pd.d||0)*(st.long?8/3:lv>1?.5:1)*scale;
  if(pd.e==='instant_health'||pd.e==='instant_damage')addEffect(pd.e,0,lv);else addEffect(pd.e,dur,lv)}
// ---------- fishing ----------
function stepBobber(e,dt){const inW=FLUID[getB(e.p.x,e.p.y,e.p.z)]===1;
  if(inW){e.v.multiplyScalar(1-Math.min(1,dt*4));e.v.y+=(FLUID[getB(e.p.x,e.p.y+.15,e.p.z)]===1?6:-2)*dt;if(!e.wait)e.wait=ri(100,600)*(1-.15*(e.lure||0));
    e.wait-=dt*20;if(e.wait<=0&&!e.bite){e.bite=30;snd('splash',0,e.p);particles(e.p.x,e.p.y+.1,e.p.z,[200,220,255],10,.3)}if(e.bite){e.bite--;e.obj.position.y=e.p.y-.15;if(e.bite<=0){e.bite=0;e.wait=0}}}
  else{e.v.y-=20*dt}
  e.p.addScaledVector(e.v,dt);if(SOLIDT[getB(e.p.x,e.p.y,e.p.z)]){e.p.addScaledVector(e.v,-dt);e.v.set(0,0,0)}
  e.obj.position.copy(e.p);if(!e.bite)e.obj.position.y+=inW?Math.sin(e.age*3)*.03:0;
  const g=e.line.geometry.attributes.position;const h=camera.position.clone().add(new THREE.Vector3(.3,-.25,-.4).applyQuaternion(camera.quaternion));g.setXYZ(0,h.x,h.y,h.z);g.setXYZ(1,e.p.x,e.p.y+.1,e.p.z);g.needsUpdate=true;
  if(e.p.distanceTo(player.p)>32||heldDef()?.kind!=='fishing_rod')reel(e,true)}
let bobber=null;
const FISH=[['cod',60],['salmon',25],['tropical_fish',2],['pufferfish',13]],JUNK=[['bowl',10],['leather',10],['stick',5],['string',5],['bone',10],['rotten_flesh',10],['ink_sac',10]],TREAS=[['name_tag',1],['bow',1],['enchanted_book',1],['fishing_rod',1]];
function cast(){if(bobber){reel(bobber);return}const d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);const s=held();
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,0],3));const line=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x222222}));ENTROOT.add(line);
  const o=new THREE.Mesh(new THREE.SphereGeometry(.08,6,4),new THREE.MeshBasicMaterial({color:0xdd3322,fog:true}));
  bobber=addEnt({kind:'bobber',p:camera.position.clone().addScaledVector(d,.5),v:d.multiplyScalar(12).add(new THREE.Vector3(0,3,0)),obj:o,line,age:0,lure:s.ench&&s.ench.lure||0,luck:s.ench&&s.ench.luck_of_the_sea||0});snd('bow')}
function reel(e,quiet){e.dead=true;bobber=null;if(quiet)return;const s=held();
  if(e.bite){const luck=e.luck||0,r=rand();const pick=t=>{const tot=t.reduce((a,b)=>a+b[1],0);let x=rand()*tot;for(const[i,w]of t){x-=w;if(x<=0)return i}return t[0][0]};
    const id=r<.85-luck*.02?pick(FISH):r<.95?pick(JUNK):pick(TREAS);const st={id,n:1};if(id==='enchanted_book'){const it=ITEMS.book;st.ench=Object.fromEntries(rollEnch(it,30,rng(ri(0,1e9))))}
    const dir=new THREE.Vector3(player.p.x-e.p.x,player.p.y+1.5-e.p.y,player.p.z-e.p.z);spawnItem(st,e.p.x,e.p.y+.3,e.p.z,[dir.x*.9,dir.y*.9+4,dir.z*.9]).pick=0;spawnXp(player.p.x,player.p.y+.5,player.p.z,ri(1,6));
    wear(s,1,'hand');emitGame('survival:catch',{id})}
  else{for(const m of ENTS)if(m.kind==='mob'&&m.p.distanceTo(e.p)<1){m.v.add(new THREE.Vector3(player.p.x-m.p.x,2,player.p.z-m.p.z).multiplyScalar(.6));wear(s,3,'hand')}}}
function saveEnts(){const out=[];for(const e of ENTS){if(e.dead)continue;
  if(e.kind==='item'&&e.age<280)out.push({k:'item',s:e.s,p:[e.p.x,e.p.y,e.p.z],a:e.age});
  else if(e.kind==='mob'&&!e.dying&&(e.persist||e.p.distanceTo(player.p)<96))out.push({k:'mob',t:e.type,p:[e.p.x,e.p.y,e.p.z],hp:e.hp,tame:e.tame,sit:e.sit,col:e.col,sheared:e.sheared,baby:e.baby,name:e.name,persist:e.persist,fire:e.fire})}
  return out}
function loadEnts(list){for(const o of list||[]){if(o.k==='item'){const e=spawnItem(o.s,o.p[0],o.p[1],o.p[2],[0,0,0]);if(e)e.age=o.a||0}
  else if(o.k==='mob'&&MOBS[o.t]){const m=spawnMob(o.t,o.p[0],o.p[1],o.p[2],o);if(m){m.hp=o.hp;m.persist=o.persist}}}}
