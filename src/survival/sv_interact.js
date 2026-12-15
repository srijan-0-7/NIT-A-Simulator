// ---------- interaction: targeting, mining, placing, using items, combat, the first-person hand ----------
// fence gates open into a variant that has no collision
for(const w of Object.keys(WOODS))block(w+'_fence_gate_open',{m:'wood',shape:16,solid:false,gate:2,drop:w+'_fence_gate',noItem:true,n:title(w+'_fence_gate')});
const FACES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const lookFace=()=>{const s=-Math.sin(player.yaw),c=-Math.cos(player.yaw);return Math.abs(s)>Math.abs(c)?(s>0?0:1):(c>0?4:5)};
const lookFace6=()=>player.pitch>.8?2:player.pitch<-.8?3:lookFace();
// selection box of a block in its cell, in block units
function selBox(id){const s=id===255?1:SH[id];if(s===1||s===255)return[0,0,0,1,1,1];if(s===7)return[.15,0,.15,.85,.9,.85];if(s===18)return[0,0,0,1,.9,1];
  const bx=MBOX[s];if(!bx)return[0,0,0,1,1,1];let a=[1,1,1,0,0,0];for(const b of bx){a=[Math.min(a[0],b[0]/16),Math.min(a[1],b[1]/16),Math.min(a[2],b[2]/16),Math.max(a[3],b[3]/16),Math.max(a[4],b[4]/16),Math.max(a[5],b[5]/16)]}return a}
function rayBox(o,d,b){let t0=0,t1=1e9,face=-1;for(let a=0;a<3;a++){const k=['x','y','z'][a];if(Math.abs(d[k])<1e-9){if(o[k]<b[a]||o[k]>b[a+3])return null;continue}
  let ta=(b[a]-o[k])/d[k],tb=(b[a+3]-o[k])/d[k],f=a*2+1;if(ta>tb){[ta,tb]=[tb,ta];f=a*2}if(ta>t0){t0=ta;face=d[k]>0?a*2+1:a*2}if(tb<t1)t1=tb;if(t0>t1)return null}return{t:t0,face}}
// voxel walk from the eye; returns the first block (fluids only if asked) with exact shape hits
function aimBlock(reach,fluids){const o=camera.position,d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  let x=fl(o.x),y=fl(o.y),z=fl(o.z);const sx=Math.sign(d.x),sy=Math.sign(d.y),sz=Math.sign(d.z),tdx=Math.abs(1/d.x),tdy=Math.abs(1/d.y),tdz=Math.abs(1/d.z);
  let tx=(sx>0?x+1-o.x:o.x-x)*tdx,ty=(sy>0?y+1-o.y:o.y-y)*tdy,tz=(sz>0?z+1-o.z:o.z-z)*tdz,t=0;
  for(let i=0;i<64&&t<=reach;i++){const id=getB(x,y,z);
    if(id&&(SH[id]!==0||id===255)&&(fluids||!FLUID[id]||IDEF[id]&&!IDEF[id].fluid)&&!(FLUID[id]&&!fluids)){const b=selBox(id),bb=[x+b[0],y+b[1],z+b[2],x+b[3],y+b[4],z+b[5]],h=rayBox(o,d,bb);
      if(h&&h.t<=reach){const f=FACES[h.face>=0?h.face:0];const hp=o.clone().addScaledVector(d,h.t);return{x,y,z,id,t:h.t,f:h.face,nx:f[0],ny:f[1],nz:f[2],px:x+f[0],py:y+f[1],pz:z+f[2],hp,box:b}}}
    if(tx<ty&&tx<tz){x+=sx;t=tx;tx+=tdx}else if(ty<tz){y+=sy;t=ty;ty+=tdy}else{z+=sz;t=tz;tz+=tdz}}
  return null}
function aimEnt(reach){const o=camera.position,d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);let best=null;
  for(const e of ENTS){if(e.kind!=='mob'||e.dead||e.dying)continue;if(e.p.distanceTo(o)>reach+3)continue;const hw=e.hw+.1;const h=rayBox(o,d,[e.p.x-hw,e.p.y,e.p.z-hw,e.p.x+hw,e.p.y+e.h,e.p.z+hw]);
    if(h&&h.t<=reach&&(!best||h.t<best.t))best={e,t:h.t}}return best}
// ---------- mining ----------
function toolFits(it,d){if(!it||!it.tool)return false;if(it.tool===d.tool)return true;
  if(it.tool==='axe'&&d.m==='wood')return true;if(it.tool==='shovel'&&['dirt','sand','gravel','snow'].includes(d.m))return true;
  if(it.tool==='pickaxe'&&['stone','rock','ore','metal','ice'].includes(d.m))return true;if(it.tool==='hoe'&&(d.m==='leaves'||d.name==='hay_block'||d.name==='moss_block'||d.name==='sponge'))return true;
  if(it.tool==='sword'&&d.name==='cobweb')return true;if(it.tool==='shears'&&(d.m==='leaves'||d.m==='wool'||d.name==='cobweb'||d.name==='vine'))return true;return false}
function canHarvest(d,it){if(d.tier==null||d.tier<0)return true;if(d.tool==='shears')return true;if(!it||!it.tool)return false;
  if(d.tool==='pickaxe')return it.tool==='pickaxe'&&(it.tier??0)>=d.tier;if(d.name==='cobweb')return it.tool==='sword'||it.tool==='shears';return toolFits(it,d)}
function breakTime(d,s){if(d.hard<0)return Infinity;if(d.hard===0)return 0;const it=s&&ITEMS[s.id];let sp=1;
  if(toolFits(it,d)){sp=it.speed||1;if(it.tool==='sword')sp=d.name==='cobweb'?15:1.5;if(it.tool==='shears')sp=d.m==='wool'?5:15;const ef=s.ench&&s.ench.efficiency;if(ef)sp+=ef*ef+1}
  sp*=1+.2*lvl('haste');if(lvl('mining_fatigue'))sp*=.3**Math.min(4,lvl('mining_fatigue'));
  if(P.eyeWater&&!(P.arm[0]&&P.arm[0].ench&&P.arm[0].ench.aqua_affinity))sp/=5;if(!P.ground&&!P.flying&&!P.inWater)sp/=5;
  const per=sp/d.hard/(canHarvest(d,it)?30:100);if(per>1)return 0;return Math.ceil(1/per)/20}
let mine=null,lmb=false,rmb=false,tgt=null,tgtE=null,lastPlace=0;
const crackTex=[...Array(10)].map((_,i)=>{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');const R=rng(77);x.strokeStyle='rgba(20,20,20,.85)';x.lineWidth=1;
  for(let k=0;k<=i;k++){x.beginPath();let px=8+(R()-.5)*4,py=8+(R()-.5)*4;x.moveTo(px,py);for(let j=0;j<3+k;j++){px+=(R()-.5)*7;py+=(R()-.5)*7;x.lineTo(px,py)}x.stroke()}
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;return t});
const crack=new THREE.Mesh(new THREE.BoxGeometry(1.004,1.004,1.004),new THREE.MeshBasicMaterial({map:crackTex[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));crack.visible=false;crack.renderOrder=5;
const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:0x111111,transparent:true,opacity:.75}));outline.visible=false;
const ghost=new THREE.Mesh(new THREE.BoxGeometry(1.001,1.001,1.001),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false}));ghost.visible=false;ghost.renderOrder=4;
function placeBox(m,x,y,z,b,pad=0){m.position.set(x+(b[0]+b[3])/2,y+(b[1]+b[4])/2,z+(b[2]+b[5])/2);m.scale.set(b[3]-b[0]+pad,b[4]-b[1]+pad,b[5]-b[2]+pad)}
function reach(){return S.mode==='creative'?5:4.5}
function updateTarget(){if(S.ui||P.dead||!locked&&!isTouch){tgt=null;tgtE=null;outline.visible=false;ghost.visible=false;return}
  const s=held(),it=s&&ITEMS[s.id],fl2=it&&(it.kind==='bucket'||it.name==='glass_bottle');
  tgt=aimBlock(reach(),false);const fb=fl2?aimBlock(reach(),true):null;if(fb&&(!tgt||fb.t<tgt.t))tgt=fb;
  const e=aimEnt(S.mode==='creative'?5:3.5);tgtE=e&&(!tgt||e.t<tgt.t)?e.e:null;if(tgtE)tgt=null;
  outline.visible=!!tgt;if(tgt)placeBox(outline,tgt.x,tgt.y,tgt.z,tgt.box,.004);
  ghost.visible=false;if(tgt&&it&&(it.block||it.place)&&!FLUID[tgt.id]){const pos=placePos(tgt,it.block||it.place);if(pos){const id=getB(...pos);if(!id||IDEF[id]?.repl){ghost.position.set(pos[0]+.5,pos[1]+.5,pos[2]+.5);ghost.scale.setScalar(1);ghost.visible=true}}}}
function placePos(t,name){const here=IDEF[t.id];if(here&&here.repl&&!here.fluid&&here.name!==name)return[t.x,t.y,t.z];return[t.px,t.py,t.pz]}
function stepMining(dt){if(!lmb||!tgt||P.dead||S.ui){if(mine){mine=null;crack.visible=false}return}
  const t=tgt,k=PK(t.x,t.y,t.z);if(!mine||mine.k!==k){mine={k,x:t.x,y:t.y,z:t.z,p:0,snd:0}}
  if(S.mode==='creative'){if(heldDef()?.kind==='sword')return;if(performance.now()-lastPlace>160){lastPlace=performance.now();finishBreak(t)}return}
  const name=nameAt(t.x,t.y,t.z),d=B[name]||IDEF[t.id],bt=breakTime(d,held());if(bt===Infinity){crack.visible=false;return}
  mine.p+=bt<=0?1:dt/bt;mine.snd-=dt;P.swing=Math.max(P.swing,.01);
  if(mine.snd<=0){mine.snd=.22;snd('dig',d.snd,{x:t.x+.5,y:t.y+.5,z:t.z+.5});particles(t.hp.x+t.nx*.05,t.hp.y+t.ny*.05,t.hp.z+t.nz*.05,colOf(t.id,name),2,.1,{v:1.5,up:1})}
  crack.visible=mine.p>0&&bt>0;if(crack.visible){crack.material.map=crackTex[Math.min(9,fl(mine.p*10))];placeBox(crack,t.x,t.y,t.z,t.box,.006)}
  if(mine.p>=1){finishBreak(t);mine=null;crack.visible=false;lastPlace=performance.now()}}
function finishBreak(t){const{x,y,z}=t;const zone=protectedAt(x,y,z,true);if(zone){note(`This area is protected (${zone}). Change it in Settings → Game rules.`,2600);return}
  if(y<=Y0){note('Bedrock cannot be broken');return}
  const s=held(),it=s&&ITEMS[s.id],name=nameAt(x,y,z),d=B[name]||IDEF[t.id];if(d.hard<0&&S.mode!=='creative')return;
  // ores and other buried blocks are decided when they are first touched
  if(getB(x,y,z)===255){const id=rid(name);if(id>=0)rawSet(x,y,z,id)}
  const harvest=S.mode!=='creative'&&canHarvest(d,it);
  breakBlock(x,y,z,{drop:harvest,tool:it&&it.tool,silk:s&&s.ench&&s.ench.silk_touch,fort:s&&s.ench&&s.ench.fortune||0,byPlayer:1,xp:S.mode!=='creative'});
  if(name==='grass_block'||name==='dirt')for(const[dx,dy,dz]of DIRS)noteDirt(x+dx,y+dy,z+dz);
  if(it&&it.dur&&S.mode!=='creative'&&d.hard>0)wear(s,it.tool==='sword'?2:1,'hand');P.exh+=.005;emitGame('survival:break',{block:name});
  if(S.ui===null)hudDirty=true}
// ---------- combat ----------
function attack(e){const s=held(),it=s&&ITEMS[s.id],M=MOBS[e.type];const aspd=it&&it.aspd||4,cd=1/aspd,charge=cl((S.t-P.lastAtk)/cd,0,1);P.lastAtk=S.t;P.swing=.3;
  if(S.mode==='creative'&&false)return;
  let base=it&&it.dmg?it.dmg:1;base+=3*lvl('strength');base-=4*lvl('weakness');let dmg=Math.max(0,base*(.2+charge*charge*.8));
  const E=s&&s.ench||{};let ex=0;if(E.sharpness)ex+=.5*E.sharpness+.5;if(E.smite&&M.undead)ex+=2.5*E.smite;if(E.bane_of_arthropods&&M.arthropod)ex+=2.5*E.bane_of_arthropods;dmg+=ex*charge;
  const crit=charge>.9&&!P.ground&&P.fall>0&&!P.inWater&&!P.flying;if(crit){dmg*=1.5;particles(e.p.x,e.p.y+e.h*.7,e.p.z,[220,220,240],12,.4);snd('crit',0,e.p)}else snd('hit',0,e.p);
  const kb=(P.sprint&&charge>.9?1:0)+(E.knockback||0),dir=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
  if(S.mode==='creative')dmg=Math.max(dmg,e.maxHp>40?dmg:dmg);
  damageEnt(e,dmg,{kb:[dir.x,.4,dir.z],kbMul:.6+kb*.6,src:'player',fire:E.fire_aspect?4*E.fire_aspect:0});if(P.sprint&&kb)P.sprint=false;
  if(it&&it.dur)wear(s,it.tool==='sword'||it.kind==='trident'?1:2,'hand');P.exh+=.1;
  if(e.type==='wolf'&&!e.tame||M.neutral)e.anger=30}
// ---------- using items ----------
const BUCKETABLE={water:'water_bucket',lava:'lava_bucket'};
function startUse(kind){P.using=kind;P.useT=0}
function stopUse(release){const kind=P.using;P.using=null;P.blocking=false;
  if(release&&kind==='bow')fireBow(P.useT);if(release&&kind==='trident'&&P.useT>=.5)throwTrident();if(release&&kind==='crossbow'&&P.useT>=crossTime()){const s=held();if(s&&takeAmmo()){s.loaded=1;snd('click');hudDirty=true}}}
function crossTime(){const s=held();return 1.25-.25*((s&&s.ench&&s.ench.quick_charge)||0)}
function stepUse(dt){if(!P.using)return;const s=P.using==='shield'?(P.off&&P.off.id==='shield'?P.off:held()):held(),it=s&&ITEMS[s.id];if(!s||!rmb||S.ui||P.dead){stopUse(rmb===false&&!S.ui);return}
  P.useT+=dt;
  if(P.using==='eat'||P.using==='drink'){if(fl(P.useT*5)!==fl((P.useT-dt)*5)){snd(P.using==='eat'?'eat':'drink');if(P.using==='eat'){const c=icon(s.id);particles(camera.position.x-Math.sin(player.yaw)*.5,camera.position.y-.25,camera.position.z-Math.cos(player.yaw)*.5,colOfItem(s.id),3,.08,{v:1.5,up:1})}}
    if(P.useT>=(it.eat||1.6)){finishEat(s,it);P.using=null}}
  if(P.using==='shield'&&P.useT>.25)P.blocking=true}
function colOfItem(id){const it=ITEMS[id];if(it&&it.col)return it.col;const sp=SPR[id];return sp?sp[1]:[200,160,100]}
function finishEat(s,it){
  if(it.food){P.food=Math.min(20,P.food+it.food);P.sat=Math.min(P.food,P.sat+it.sat);snd('burp');for(const[e,sec,lv,ch]of it.eff||[])if(rand()<ch)addEffect(e,sec,lv);emitGame('survival:eat',{id:s.id})}
  if(s.id==='potion'){applyPotion(s);}if(it.milk)clearEffects();
  if(S.mode!=='creative'){const left=it.left||(s.id==='potion'?'glass_bottle':it.milk?'bucket':null);s.n--;if(!s.n)P.inv[P.sel]=left?{id:left,n:1}:null;else if(left)giveOrDrop({id:left,n:1})}hudDirty=true}
function takeAmmo(){const s=held();const inf=s&&s.ench&&s.ench.infinity;if(S.mode==='creative')return'arrow';
  const off=P.off&&/arrow$/.test(P.off.id)?P.off:null;const pick=off||P.inv.find(x=>x&&/arrow$/.test(x.id));if(!pick)return null;const id=pick.id;if(!(inf&&id==='arrow')){pick.n--;if(!pick.n){if(pick===P.off)P.off=null;else P.inv[P.inv.indexOf(pick)]=null}}hudDirty=true;return id}
function fireBow(t){const s=held();if(!s)return;let pw=(t*t+2*t)/3;if(pw<.1)return;pw=Math.min(1,pw);const ammo=takeAmmo();if(!ammo){return}
  const E=s.ench||{},d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  shootArrow(camera.position.clone().addScaledVector(d,.5),d,60*pw,{dmg:2+(E.power?.5*(E.power+1):0),owner:'player',crit:pw>=1,fire:!!E.flame,kb:E.punch||0,pickup:!(E.infinity&&ammo==='arrow')&&S.mode!=='creative',spectral:ammo==='spectral_arrow'});
  snd('bow');wear(s,1,'hand');P.swing=.2}
function fireCrossbow(s){const d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);s.loaded=0;shootArrow(camera.position.clone().addScaledVector(d,.5),d,63,{dmg:3,owner:'player',crit:false,pickup:S.mode!=='creative'});snd('bow');wear(s,1,'hand');hudDirty=true}
function throwTrident(){const s=held();const d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);const e=throwItem('trident',camera.position.clone().addScaledVector(d,.5),d,40,{owner:'player',data:{...s}});
  e.trident=1;e.kind='arrow';e.dmg=8/3;e.pickup=false;e.stack={...s};e.loyal=(s.ench&&s.ench.loyalty)||0;if(S.mode!=='creative')P.inv[P.sel]=null;wear(e.stack,1);snd('bow');hudDirty=true}
function itemUse(s,t,hand){const it=ITEMS[s.id];if(!it)return false;const creative=S.mode==='creative';
  // tools acting on blocks
  if(t&&!FLUID[t.id]){const name=nameAt(t.x,t.y,t.z);
    if(it.kind==='hoe'&&/^(grass_block|dirt|dirt_path|coarse_dirt)$/.test(name)&&getB(t.x,t.y+1,t.z)===0&&t.ny>=0){if(protectedAt(t.x,t.y,t.z,true))return noteProt(t);setBlock(t.x,t.y,t.z,name==='coarse_dirt'?'dirt':'farmland');snd('step','dirt',t.hp);wear(s,1,hand);return true}
    if(it.kind==='shovel'&&name==='grass_block'&&getB(t.x,t.y+1,t.z)===0){if(protectedAt(t.x,t.y,t.z,true))return noteProt(t);setBlock(t.x,t.y,t.z,'dirt_path');snd('step','grass',t.hp);wear(s,1,hand);return true}
    if(it.kind==='axe'&&/_(log|wood|stem|hyphae)$/.test(name)&&!/^stripped_/.test(name)&&B['stripped_'+name]){if(protectedAt(t.x,t.y,t.z,true))return noteProt(t);setBlock(t.x,t.y,t.z,'stripped_'+name);snd('place','wood',t.hp);wear(s,1,hand);return true}
    if(it.kind==='shears'&&name==='pumpkin'){setBlock(t.x,t.y,t.z,'carved_pumpkin');spawnItem({id:'pumpkin_seeds',n:4},t.x+.5+t.nx*.6,t.y+.5,t.z+.5+t.nz*.6);wear(s,1,hand);return true}
    if(s.id==='flint_and_steel'){const d=defAt(t.x,t.y,t.z);if(d.tnt){setBlock(t.x,t.y,t.z,0);primeTnt(t.x,t.y,t.z);wear(s,1,hand);return true}
      if(getB(t.px,t.py,t.pz)===0&&!protectedAt(t.px,t.py,t.pz)){setBlock(t.px,t.py,t.pz,'fire');snd('ignite',0,t.hp);wear(s,1,hand);return true}return false}
    if(s.id==='bone_meal'){if(boneMeal(t.x,t.y,t.z)){if(!creative)s.n--;particles(t.x+.5,t.y+.7,t.z+.5,[120,230,90],10,.4);snd('pop',0,t.hp);if(!s.n)clearHand(hand);hudDirty=true;return true}}
    if(it.plant&&t.ny===1){const pd=B[it.plant];if(pd&&supportOk(pd,t.px,t.py,t.pz)&&getB(t.px,t.py,t.pz)===0){if(protectedAt(t.px,t.py,t.pz))return noteProt(t);setBlock(t.px,t.py,t.pz,it.plant);snd('place','plant',t.hp);if(!creative)s.n--;if(!s.n)clearHand(hand);hudDirty=true;return true}}
    if(/_dye$/.test(s.id)&&false)return false;
  }
  switch(it.use){
    case'bucket':{const ft=aimBlock(reach(),true);if(!it.fluid){if(ft&&FLUID[ft.id]&&!IDEF[ft.id].flow){if(protectedAt(ft.x,ft.y,ft.z,true))return noteProt(ft);const f=IDEF[ft.id].fluid===1?'water':'lava';setBlock(ft.x,ft.y,ft.z,0);snd('splash',0,ft.hp);if(!creative){s.n--;if(!s.n)setHand(hand,{id:BUCKETABLE[f],n:1});else giveOrDrop({id:BUCKETABLE[f],n:1})}hudDirty=true;return true}return false}
      if(!t)return false;const pos=FLUID[t.id]?[t.x,t.y,t.z]:placePos(t,it.fluid);if(protectedAt(...pos))return noteProt(t);const here=getB(...pos);if(here&&!(IDEF[here].repl))return false;
      if(defAt(t.x,t.y,t.z).cauldron===1&&it.fluid==='water'){setBlock(t.x,t.y,t.z,'water_cauldron');if(!creative)setHand(hand,{id:'bucket',n:1});return true}
      if(here&&IDEF[here].drop!==null&&!IDEF[here].fluid)breakBlock(...pos,{silent:true});setBlock(...pos,it.fluid);snd('splash',0,t.hp);if(!creative)setHand(hand,{id:'bucket',n:1});hudDirty=true;return true}
    case'bow':startUse('bow');return true;
    case'crossbow':if(s.loaded){fireCrossbow(s);return true}startUse('crossbow');return true;
    case'trident':startUse('trident');return true;
    case'shield':startUse('shield');return true;
    case'fish':cast();return true;
    case'drink':startUse('drink');return true;
    case'map':toggleMap();return true;
    case'egg':{if(!t)return false;const m=spawnMob(it.mob,t.px+.5,t.py,t.pz+.5);if(m)m.persist=1;if(!creative){s.n--;if(!s.n)clearHand(hand)}hudDirty=true;return true}
    case'throw':{const d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);throwItem(s.id,camera.position.clone().addScaledVector(d,.4),d.add(new THREE.Vector3(0,.1,0)).normalize(),s.id==='experience_bottle'?14:22,{owner:'player',data:{...s}});
      snd('bow');if(!creative){s.n--;if(!s.n)clearHand(hand)}P.swing=.2;hudDirty=true;return true}
  }
  if(s.id==='glass_bottle'){const ft=aimBlock(reach(),true);if(ft&&FLUID[ft.id]===1){if(!creative){s.n--;if(!s.n)clearHand(hand)}giveOrDrop({id:'potion',n:1,pot:'water'});snd('drink');return true}
    if(t&&defAt(t.x,t.y,t.z).cauldron===2){setBlock(t.x,t.y,t.z,'cauldron');if(!creative){s.n--;if(!s.n)clearHand(hand)}giveOrDrop({id:'potion',n:1,pot:'water'});return true}return false}
  if(it.food){if(P.food<20||it.always||creative||RULES.difficulty===0){startUse('eat');return true}return false}
  if(t&&(it.block||it.place))return placeBlock(it.block||it.place,t,s,hand);
  return false}
const noteProt=t=>{note('This area is protected. Change it in Settings → Game rules.',2200);return true};
function clearHand(h){if(h==='off')P.off=null;else P.inv[P.sel]=null}
function setHand(h,s){if(h==='off')P.off=s;else P.inv[P.sel]=s}
// bone meal: crops, saplings, grass, stems, berries
function boneMeal(x,y,z){const d=defAt(x,y,z);if(d.crop&&!d.ripe){growCrop(x,y,z,d,ri(1,2));return true}
  if(d.sapling){if(rand()<.45)growTree(x,y,z,d.sapling);return true}
  if(d.tick==='stem'||d.tick==='berry'){const s=st(x,y,z)||{g:0};s.g=Math.min(3,s.g+ri(1,2));setSt(x,y,z,s);return true}
  if(d.name==='grass_block'){for(let i=0;i<14;i++){const a=x+ri(-3,3),c=z+ri(-3,3);if(nameAt(a,y,c)==='grass_block'&&getB(a,y+1,c)===0)setBlock(a,y+1,c,rand()<.8?'short_grass':['dandelion','poppy','oxeye_daisy','cornflower','azure_bluet'][ri(0,4)],{quiet:true})}return true}
  return false}
// ---------- placing ----------
function placeBlock(name,t,s,hand){const d=B[name];if(!d)return false;const creative=S.mode==='creative';let[x,y,z]=placePos(t,name);
  const tdef=IDEF[t.id];let shape=d.shape,state=null;
  // slabs: stack into a double slab, or choose the top half
  if(d.slab){if(tdef&&tdef.name===name&&((SH[t.id]===2&&t.ny===1)||(SH[t.id]===3&&t.ny===-1))){x=t.x;y=t.y;z=t.z;shape=1}
    else{const fy=t.hp.y-fl(t.hp.y);shape=(t.ny===-1||(t.ny===0&&fy>.5))?3:2;const h=IDEF[getB(x,y,z)];if(h&&h.name===name&&SH[getB(x,y,z)]!==1){shape=1}}}
  const here=getB(x,y,z);if(here&&!(IDEF[here]&&IDEF[here].repl)&&shape!==1)return false;if(here&&shape===1&&!d.slab&&!(IDEF[here]&&IDEF[here].repl))return false;
  if(!loaded(x,z)||y<=Y0||y>=Y0+H)return false;const zone=protectedAt(x,y,z);if(zone){note(`This area is protected (${zone}).`,2000);return true}
  const f=lookFace();
  if(d.stairs)shape=[29,30,0,0,28,27][f];
  if(d.door){if(getB(x,y+1,z)&&!IDEF[getB(x,y+1,z)].repl)return false;shape=[17,16,0,0,15,14][f];state={f,open:0}}
  if(d.trapdoor){const fy=t.hp.y-fl(t.hp.y);shape=(t.ny===-1||(t.ny===0&&fy>.5))?6:5;state={f,open:0,top:shape===6}}
  if(d.gate===1){shape=f<2?10:9;state={f}}
  if(d.support==='wall'&&(d.name==='ladder'||d.name==='vine')){if(t.ny!==0)return false;shape=t.nx===1?16:t.nx===-1?17:t.nz===1?14:15}
  if(d.support&&!['wall'].includes(d.support)&&!supportOk(d,x,y,z))return false;
  if(d.support==='floor'&&t.ny===-1)return false;
  if(d.repeater||d.comparator||d.piston||d.observer||d.use==='disp'||d.use==='hopper'){state={f:d.piston||d.observer||d.use==='disp'?([1,0,3,2,5,4][lookFace6()]):d.use==='hopper'?3:lookFace(),dl:1}}
  if(d.repeater||d.comparator)state.f=lookFace();
  // never place into the player or a mob
  const bb=COLL[rid(name,shape)];if(bb!==null&&d.solid!==false){const p=player.p;if(x+1>p.x-HW2&&x<p.x+HW2&&z+1>p.z-HW2&&z<p.z+HW2&&y+1>p.y&&y<p.y+HT2)return false;
    for(const e of ENTS)if(e.kind==='mob'&&!e.dead&&x+1>e.p.x-e.hw&&x<e.p.x+e.hw&&z+1>e.p.z-e.hw&&z<e.p.z+e.hw&&y+1>e.p.y&&y<e.p.y+e.h)return false}
  if(here&&IDEF[here].fluid===1&&d.wlog)state={...(state||{}),wl:1};
  if(!setBlock(x,y,z,name,{shape,state}))return true;
  if(d.door)setBlock(x,y+1,z,name,{shape,state:{...state,top:1}});
  if(d.m==='leaves')setSt(x,y,z,{placed:1});
  if(UIB[name]==='chest'||name==='chest'||name==='barrel'||name==='trapped_chest')be(x,y,z,'chest',27);
  if(/furnace|smoker/.test(name))be(x,y,z,'furnace',3);if(name==='brewing_stand')be(x,y,z,'brew',5);if(d.use==='disp')be(x,y,z,'disp',9);if(name==='hopper')be(x,y,z,'hopper',5);
  if(d.daylight)registerSensor(x,y,z);
  if(d.sign)openUI('sign',{pk:PK(x,y,z)});
  if(d.bed&&!creative)chat('Right-click the bed at night to sleep. It also becomes your spawn point.');
  snd('place',d.snd,{x:x+.5,y:y+.5,z:z+.5});particles(x+.5,y+.1,z+.5,colOf(rid(name,shape),name),5,.4,{up:.8,v:1.5});P.swing=.25;
  if(!creative){s.n--;if(!s.n)clearHand(hand)}hudDirty=true;emitGame('survival:place',{block:name});return true}
// ---------- right-click on blocks that do something ----------
function interact(t){const{x,y,z}=t,name=nameAt(x,y,z),d=B[name]||IDEF[t.id],pk=PK(x,y,z);if(!d)return false;
  if(d.use&&d.use!==null){switch(d.use){
    case'craft':openUI('craft');return true;
    case'furnace':case'blast':case'smoker':be(x,y,z,'furnace',3);openUI('furnace',{pk,kind:d.use});return true;
    case'chest':{be(x,y,z,'chest',name==='hopper'?5:27);let other=null;if(/chest/.test(name))for(const[dx,,dz]of HDIRS)if(nameAt(x+dx,y,z+dz)===name){other=PK(x+dx,y,z+dz);be(x+dx,y,z+dz,'chest',27);break}
      if(OPQ[getB(x,y+1,z)]&&/chest/.test(name)){note('Something is on top of the chest');return true}openUI('chest',{pk,other,title:other?'Large '+d.n:d.n});snd('chest',0,t.hp);if(d.power==='chest'){setSt(x,y,z,{open:1});redstoneUpdate(x,y,z)}return true}
    case'anvil':openUI('anvil');return true;case'enchant':openUI('enchant',{pk,x,y,z});return true;case'brew':be(x,y,z,'brew',5);openUI('brew',{pk});return true;
    case'grind':openUI('grind');return true;case'cut':openUI('cut');return true;case'smith':openUI('smith');return true;
    case'disp':be(x,y,z,'disp',9);openUI('chest',{pk,title:d.n,rows:1,size:9});return true;case'hopper':be(x,y,z,'hopper',5);openUI('chest',{pk,title:'Hopper',size:5});return true;
    case'bell':snd('bell',0,t.hp);for(const m of ENTS)if(m.kind==='mob'&&MOBS[m.type].hostile&&m.p.distanceTo(t.hp)<32)m.glow=3;return true;
    case'note':{const s=st(x,y,z)||{n:0};s.n=(s.n+1)%25;setSt(x,y,z,s);noteBlock(x,y,z);return true}
    case'compost':{const h=held();const lv=(st(x,y,z)?.lv)||0;if(lv>=7){setSt(x,y,z,{lv:0});spawnItem({id:'bone_meal',n:1},x+.5,y+1.1,z+.5);snd('pop',0,t.hp);return true}
      if(h&&(/seeds|sapling|leaves|_flower|grass|fern|wheat|carrot|potato|beetroot|melon|pumpkin|apple|kelp|berries|cactus|sugar_cane|mushroom/.test(h.id)||FLOWERS[h.id])){if(rand()<.65)setSt(x,y,z,{lv:lv+1});useHeld();particles(x+.5,y+1,z+.5,[120,200,80],6);snd('step','plant',t.hp);return true}return false}
  }}
  if(name==='ender_chest'){openUI('chest',{pk:'ender',title:'Ender Chest'});snd('chest',0,t.hp);return true}
  if(d.door||d.trapdoor||d.gate){if((d.door===2||d.trapdoor===2)){note('Iron doors open with redstone: a lever, button or pressure plate');return true}toggleOpen(x,y,z,d);return true}
  if(d.lever){setBlock(x,y,z,d.name==='lever'?'lever_on':'lever',{shape:SH[t.id]});snd('lever',0,t.hp);redstoneUpdate(x,y,z);supportUpdate(x,y,z);return true}
  if(d.daylight){const s=st(x,y,z)||{dd:1,p:0};s.inv=!s.inv;s.dd=1;setSt(x,y,z,s);note(s.inv?'Daylight sensor: inverted (night)':'Daylight sensor: day',1200);snd('click');return true}
  if(d.button){pressButton(x,y,z,d);return true}
  if(d.bed){sleep(x,y,z);return true}
  if(d.cake){if(P.food>=20&&S.mode!=='creative'){note('You are not hungry');return true}const s=st(x,y,z)||{bites:0};s.bites++;P.food=Math.min(20,P.food+2);P.sat=Math.min(P.food,P.sat+.4);snd('eat',0,t.hp);
    if(s.bites>=7)setBlock(x,y,z,0);else setSt(x,y,z,s);hudDirty=true;return true}
  if(name==='sweet_berry_bush'){const s=st(x,y,z)||{g:0};if(s.g>=2){spawnItem({id:'sweet_berries',n:s.g>=3?ri(2,3):ri(1,2)},x+.5,y+.6,z+.5);setSt(x,y,z,{g:1});snd('pop',0,t.hp);return true}return false}
  if(d.repeater){const s=st(x,y,z)||{f:0,dl:1};s.dl=s.dl%4+1;setSt(x,y,z,s);note('Repeater delay '+s.dl,900);snd('click');return true}
  if(d.comparator){const s=st(x,y,z)||{f:0};s.sub=!s.sub;setSt(x,y,z,s);note(s.sub?'Comparator: subtract':'Comparator: compare',900);snd('click');redstoneUpdate(x,y,z);return true}
  if(d.cauldron===2&&held()?.id==='bucket'){setBlock(x,y,z,'cauldron');P.inv[P.sel]={id:'water_bucket',n:1};return true}
  if(d.deco&&(B[name].use===null||d.deco)){note(`${d.n}: a decorative block for now`,1600);return false}
  if(d.sign){openUI('sign',{pk});return true}
  return false}
function toggleOpen(x,y,z,d,force){const s=st(x,y,z)||{f:lookFace(),open:0};const open=force!=null?force:!s.open;if(!!s.open===!!open)return;
  if(d.gate){const nm=open?d.name.replace(/_open$/,'')+'_open':d.name.replace(/_open$/,'');const f=s.f??0;setBlock(x,y,z,nm,{shape:open?(f<2?14:16):(f<2?10:9),state:{...s,open}});snd('door',0,{x,y,z});return}
  const f=s.f;let shape;if(d.door)shape=open?[14,15,0,0,16,17][f]??14:[17,16,0,0,15,14][f]??14;else shape=open?[16,17,0,0,14,15][f]??14:(s.top?6:5);
  const ns={...s,open};setBlock(x,y,z,d.name,{shape,state:ns});
  if(d.door){const top=s.top,oy=top?y-1:y+1;if(IDEF[getB(x,oy,z)]&&IDEF[getB(x,oy,z)].door)setBlock(x,oy,z,d.name,{shape,state:{...ns,top:!top}})}
  snd('door',0,{x,y,z})}
function sleep(x,y,z){const night=Math.sin(W2.time/24000*Math.PI*2)<-.05||W2.thunder>.5;P.bed=[x,y,z];chat('Respawn point set');
  if(!night){note('You can only sleep at night or during thunderstorms');return}
  if(ENTS.some(e=>e.kind==='mob'&&MOBS[e.type].hostile&&e.p.distanceTo(player.p)<8)){note('You may not rest now; there are monsters nearby');return}
  // the night passes on game time (statTick), so it works the same when the simulation is fast-forwarded
  P.sleeping=32;P.sleepAt=[x,y,z];$('fade').classList.add('on')}
function wakeUp(skip){P.sleeping=0;$('fade').classList.remove('on');if(!skip)return;W2.time=23500;W2.day++;if(W2.weather!=='clear'){W2.weather='clear';W2.weatherLeft=ri(9000,30000)}chat('Good morning')}
// ---------- mouse ----------
function mouse(e,down){audioInit();if(P.dead)return;
  if(!locked){if(down&&!S.ui&&!isTouch&&!S.paused)lockMouse();return}
  if(e.button===0){lmb=down;if(down){if(tgtE){attack(tgtE);return}if(!tgt)P.swing=.3}}
  if(e.button===2){rmb=down;if(down)rightClick();else if(P.using)stopUse(true)}
  if(e.button===1&&down)pickBlock()}
function rightClick(){if(performance.now()-lastPlace<120)return;lastPlace=performance.now();
  if(tgtE&&interactMob(tgtE))return;
  if(tgt&&!P.sneak&&interact(tgt))return;
  const s=held();if(s&&itemUse(s,tgt,'hand'))return;
  if(P.off&&itemUse(P.off,tgt,'off'))return;
  if(tgt&&P.sneak&&interact(tgt))return}
function interactMob(m){const s=held(),id=s&&s.id,M=MOBS[m.type],creative=S.mode==='creative';
  if(id==='name_tag'&&s.name){m.name=s.name;m.persist=1;nameTag(m);if(!creative)useHeld();return true}
  if(id==='lead'&&!m.leash&&!M.hostile){m.leash=1;m.persist=1;if(!creative)useHeld();return true}
  if(m.leash&&!id){m.leash=0;giveOrDrop({id:'lead',n:1});return true}
  if(m.type==='cow'&&id==='bucket'){if(!creative){useHeld();giveOrDrop({id:'milk_bucket',n:1})}snd('drink',0,m.p);return true}
  if(m.type==='sheep'&&id==='shears'&&!m.sheared&&!m.baby){m.sheared=1;rebuild(m);spawnItem({id:(m.col||'white')+'_wool',n:ri(1,3)},m.p.x,m.p.y+1,m.p.z);wear(s,1,'hand');snd('step','wool',m.p);return true}
  if(m.type==='sheep'&&id&&/_dye$/.test(id)){m.col=ITEMS[id].dye;rebuild(m);if(!creative)useHeld();return true}
  if(M.tameWith&&!m.tame&&(id===M.tameWith||id===M.tameAlt)){if(!creative)useHeld();if(rand()<.33){m.tame=1;m.persist=1;m.anger=0;particles(m.p.x,m.p.y+.8,m.p.z,[255,80,110],10,.4);if(m.type==='wolf')rebuild(m);chat(`You tamed a ${M.n.toLowerCase()}`)}else particles(m.p.x,m.p.y+.8,m.p.z,[90,90,90],6,.4);return true}
  if(m.tame&&(M.ai==='wolf'||M.ai==='cat')){if(id&&ITEMS[id].food&&m.hp<m.maxHp){m.hp=Math.min(m.maxHp,m.hp+ITEMS[id].food);if(!creative)useHeld();return true}m.sit=!m.sit;m.path=null;note(m.sit?'Sitting':'Following',800);return true}
  if(M.food&&id&&M.food.includes(id)&&!m.baby&&m.breedCd<=0&&!m.love){m.love=30;if(!creative)useHeld();particles(m.p.x,m.p.y+m.h,m.p.z,[255,100,140],6,.3);return true}
  if(M.food&&id&&M.food.includes(id)&&m.baby){m.baby=Math.max(1,m.baby*.9);if(!creative)useHeld();return true}
  return false}
function pickBlock(){if(!tgt)return;const n=nameAt(tgt.x,tgt.y,tgt.z),d=B[n];let id=d&&ITEMS[n]?n:d&&typeof d.drop==='string'&&ITEMS[d.drop]?d.drop:null;if(/_ripe$/.test(n))id=null;if(!id)return;
  const i=P.inv.findIndex(s=>s&&s.id===id);if(i>=0&&i<9){P.sel=i}else if(i>=9){const t=P.inv[P.sel];P.inv[P.sel]=P.inv[i];P.inv[i]=t}else if(S.mode==='creative'){const e=P.inv.findIndex((s,j)=>j<9&&!s);if(e>=0)P.sel=e;P.inv[P.sel]={id,n:ITEMS[id].stack}}hudDirty=true}
// ---------- the hand and held item, drawn in front of the camera ----------
const hand=new THREE.Group();hand.renderOrder=999;
const armMat=new THREE.MeshBasicMaterial({vertexColors:true,depthTest:false,depthWrite:false});
const armGeo=(()=>{const b=MB();b.box(-.07,-.07,-.42,.07,.07,0,0xc98d66);b.box(-.075,-.075,-.12,.075,.075,0,0x3a7ad8);return b.mesh().geometry})();
const armMesh=new THREE.Mesh(armGeo,armMat);armMesh.renderOrder=999;armMesh.scale.setScalar(.8);
const heldMat=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.3,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
const heldMesh=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),heldMat);heldMesh.renderOrder=1000;
hand.add(armMesh,heldMesh);let heldId=null;
function stepHand(dt){const s=held(),id=s?s.id:null;
  if(id!==heldId){heldId=id;if(heldMat.map){heldMat.map.dispose();heldMat.map=null}if(id){const t=new THREE.CanvasTexture(icon(id).cv);t.magFilter=THREE.NearestFilter;heldMat.map=t;heldMat.needsUpdate=true}}
  heldMesh.visible=!!id;armMesh.visible=!id;hand.visible=!P.third&&!P.dead&&S.on&&!document.body.classList.contains('clean');
  P.swing=Math.max(0,P.swing-dt);const sw=P.swing>0?Math.sin((1-P.swing/.3)*Math.PI):0;
  const bob=SETTINGS.bob?P.bobAmp:0,bx=Math.cos(P.bob)*.02*bob,by=-Math.abs(Math.sin(P.bob))*.025*bob;
  let x=.4+bx,y=-.33+by-sw*.12,z=-.62-sw*.1,rx=-sw*.9,ry=.2,rz=0;
  if(P.using==='eat'||P.using==='drink'){x=.12;y=-.2+Math.abs(Math.sin(P.useT*18))*.03;z=-.45;rx=.3}
  if(P.using==='bow'||P.using==='crossbow'){x=.15;y=-.22;z=-.5;ry=-.4;rz=.4}
  if(P.blocking||P.using==='shield'){x=.05;y=-.25;z=-.4}
  hand.position.set(x,y,z);hand.rotation.set(rx,ry,rz);heldMesh.position.set(0,.05,-.1);heldMesh.rotation.set(0,-.6,0);armMesh.position.set(0,-.05,.1);
  const c=entLight,lt=cl(lightAt(fl(player.p.x),fl(player.p.y+1.6),fl(player.p.z))/15,.25,1);heldMat.color.setRGB(c.r*lt,c.g*lt,c.b*lt);armMat.color.setRGB(c.r*lt,c.g*lt,c.b*lt)}
