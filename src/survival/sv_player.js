// ---------- player: physics, health, hunger, air, effects, experience, inventory ----------
const P={hp:20,food:20,sat:5,exh:0,air:300,xpL:0,xpP:0,xpT:0,fire:0,eff:{},absorb:0,dead:false,inv:new Array(36).fill(null),arm:[null,null,null,null],off:null,sel:0,
  hurtT:0,lastHurt:0,regenT:0,starveT:0,fall:0,ground:false,inWater:false,eyeWater:false,inLava:false,sprint:false,sneak:false,flying:false,spawn:null,bed:null,
  bob:0,bobAmp:0,roll:0,shake:0,useT:0,using:null,swing:0,cool:1,lastAtk:0,stepAcc:0,lastJump:0,kb:[0,0,0],voidT:0,suffT:0,cause:'',fov:72,third:false,deathMsg:''};
const HW2=.3;let HT2=1.8;
const MAXSTACK=s=>ITEMS[s.id]?ITEMS[s.id].stack:64;
const same=(a,b)=>a&&b&&a.id===b.id&&(a.dmg||0)===(b.dmg||0)&&JSON.stringify(a.ench||null)===JSON.stringify(b.ench||null)&&(a.name||'')===(b.name||'')&&(a.pot||'')===(b.pot||'')&&!!a.long===!!b.long&&(a.lv||1)===(b.lv||1);
const held=()=>P.inv[P.sel];
const heldDef=()=>held()&&ITEMS[held().id];
function addItem(s,prefer){s={...s};const max=MAXSTACK(s);
  for(const i of[...Array(36).keys()]){const t=P.inv[i];if(t&&same(t,s)&&t.n<max){const m=Math.min(max-t.n,s.n);t.n+=m;s.n-=m;if(!s.n)break}}
  if(s.n)for(const i of[...Array(36).keys()]){if(!P.inv[i]){const m=Math.min(max,s.n);P.inv[i]={...s,n:m};s.n-=m;if(!s.n)break}}
  hudDirty=true;return s.n?s:null}
function count(id){let n=0;for(const s of P.inv)if(s&&s.id===id)n+=s.n;if(P.off&&P.off.id===id)n+=P.off.n;return n}
function takeItem(pred,n=1){for(const arr of[P.inv]){for(let i=arr.length-1;i>=0&&n>0;i--){const s=arr[i];if(s&&pred(s)){const m=Math.min(n,s.n);s.n-=m;n-=m;if(!s.n)arr[i]=null}}}
  if(n>0&&P.off&&pred(P.off)){const m=Math.min(n,P.off.n);P.off.n-=m;n-=m;if(!P.off.n)P.off=null}hudDirty=true;return n===0}
function useHeld(n=1){if(S.mode==='creative')return;const s=held();if(!s)return;s.n-=n;if(s.n<=0)P.inv[P.sel]=null;hudDirty=true}
function giveOrDrop(s){const left=addItem(s);if(left)dropStack(left)}
// durability, with Unbreaking; returns true if the item broke
function wear(s,amt=1,slot){if(!s||S.mode==='creative')return false;const it=ITEMS[s.id];if(!it||!it.dur)return false;const ub=(s.ench&&s.ench.unbreaking)||0;
  for(let i=0;i<amt;i++)if(!(ub&&rand()<(it.armor!=null?.6*ub/(ub+1):ub/(ub+1))))s.dmg=(s.dmg||0)+1;
  if(s.dmg>=it.dur){snd('toolBreak');particles(camera.position.x,camera.position.y-.3,camera.position.z,[120,120,120],8,.4);
    if(slot==='hand')P.inv[P.sel]=null;else if(slot==='off')P.off=null;else if(typeof slot==='number')P.arm[slot]=null;hudDirty=true;return true}hudDirty=true;return false}
// ---------- experience: the original level curve ----------
const xpNext=L=>L<16?2*L+7:L<31?5*L-38:9*L-158;
function addXp(n){P.xpT+=n;P.xpP+=n/xpNext(P.xpL);while(P.xpP>=1){P.xpP-=1;P.xpP*=xpNext(P.xpL)/xpNext(P.xpL+1);P.xpL++;if(P.xpL%5===0)snd('levelup');else snd('orb')}hudDirty=true}
function spendLevels(n){P.xpL=Math.max(0,P.xpL-n);P.xpP=Math.min(P.xpP,.99);hudDirty=true}
function xpPoints(){let t=0;for(let l=0;l<P.xpL;l++)t+=xpNext(l);return t+Math.floor(P.xpP*xpNext(P.xpL))}
// ---------- effects ----------
const EFF={speed:'Speed',slowness:'Slowness',haste:'Haste',mining_fatigue:'Mining Fatigue',strength:'Strength',weakness:'Weakness',regeneration:'Regeneration',poison:'Poison',wither:'Wither',
  hunger:'Hunger',jump_boost:'Jump Boost',resistance:'Resistance',fire_resistance:'Fire Resistance',water_breathing:'Water Breathing',night_vision:'Night Vision',invisibility:'Invisibility',
  absorption:'Absorption',nausea:'Nausea',slow_falling:'Slow Falling',saturation:'Saturation'};
const EFFC={speed:'#7cafc6',slowness:'#5a6c81',strength:'#932423',weakness:'#484d48',regeneration:'#cd5cab',poison:'#4e9331',wither:'#352a27',hunger:'#587653',jump_boost:'#22ff4c',
  resistance:'#99453a',fire_resistance:'#e49a3a',water_breathing:'#2e5299',night_vision:'#1f1fa1',invisibility:'#7f8392',absorption:'#2552a5',nausea:'#551d4a',slow_falling:'#f7f8e0',haste:'#d9c043',mining_fatigue:'#4a4217',saturation:'#f82423'};
const lvl=e=>P.eff[e]?P.eff[e].lv:0;
function addEffect(e,sec,lv=1){if(e==='instant_health'){heal(4*2**(lv-1));return}if(e==='instant_damage'){hurtPlayer(6*2**(lv-1),'magic',{bypass:1});return}
  if(e==='absorption'){P.absorb=Math.max(P.absorb,4*lv)}const c=P.eff[e];if(!c||c.lv<lv||c.lv===lv&&c.t<sec*20)P.eff[e]={lv,t:sec*20};hudDirty=true}
function clearEffects(){P.eff={};P.absorb=0;hudDirty=true}
function heal(n){if(P.dead)return;P.hp=Math.min(20,P.hp+n);hudDirty=true}
// ---------- armour and damage ----------
function armorPts(){let a=0,t=0;for(const s of P.arm)if(s){const it=ITEMS[s.id];a+=it.def||0;t+=it.tough||0}return[a,t]}
function epf(cause){let e=0;for(const s of P.arm){if(!s||!s.ench)continue;const E=s.ench;e+=(E.protection||0);
  if(cause==='fire'||cause==='lava'||cause==='burn')e+=(E.fire_protection||0)*2;if(cause==='explosion')e+=(E.blast_protection||0)*2;if(cause==='arrow')e+=(E.projectile_protection||0)*2;
  if(cause==='fall')e+=(E.feather_falling||0)*3}return Math.min(20,e)}
const CAUSE={fall:'hit the ground too hard',drown:'drowned',lava:'tried to swim in lava',fire:'went up in flames',burn:'burned to death',starve:'starved to death',void:'fell out of the world',
  explosion:'blew up',suffocate:'suffocated in a wall',cactus:'were pricked to death',magic:'were killed by magic',poison:'were poisoned',lightning:'were struck by lightning',magma:'discovered the floor was lava',
  arrow:'were shot',mob:'were slain',berry:'were poked to death by a sweet berry bush'};
function hurtPlayer(amt,cause,o={}){if(P.dead||!S.on)return false;if(S.mode==='creative'&&cause!=='void')return false;if(RULES.difficulty===0&&cause==='starve')return false;
  if(cause==='fall'&&lvl('slow_falling'))return false;
  if((cause==='fire'||cause==='lava'||cause==='burn'||cause==='magma')&&lvl('fire_resistance'))return false;
  if(P.hurtT>0){if(amt<=P.lastHurt)return false;const a=amt;amt-=P.lastHurt;P.lastHurt=a}else P.lastHurt=amt;
  // a raised shield stops hits from the front
  if(P.blocking&&o.from&&['mob','arrow','explosion'].includes(cause)){const dx=o.from.x-player.p.x,dz=o.from.z-player.p.z,fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
    if((dx*fx+dz*fz)/(Math.hypot(dx,dz)||1)>0){snd('shield');const sh=P.off&&P.off.id==='shield'?P.off:held();if(amt>=3)wear(sh,1+fl(amt),sh===P.off?'off':'hand');if(o.attacker&&o.attacker.v){o.attacker.v.x+=(o.attacker.p.x-player.p.x)*.6;o.attacker.v.z+=(o.attacker.p.z-player.p.z)*.6}return false}}
  if(!o.bypass){const[a,t]=armorPts();amt*=1-Math.min(20,Math.max(a/5,a-amt/(2+t/4)))/25;if(['mob','arrow','explosion','lava','fire'].includes(cause))for(let i=0;i<4;i++)if(P.arm[i])wear(P.arm[i],Math.max(1,fl(amt/4)),i);
    amt*=1-epf(cause)/25}
  if(lvl('resistance'))amt*=Math.max(0,1-.2*lvl('resistance'));
  if(P.absorb>0){const m=Math.min(P.absorb,amt);P.absorb-=m;amt-=m}
  if(P.sleeping>0)wakeUp(false);
  P.hp=Math.max(0,P.hp-amt);P.hurtT=.5;P.exh+=.1;P.roll=(rand()<.5?-1:1)*.12;P.cause=cause;$('svHurt').classList.add('on');setTimeout(()=>$('svHurt').classList.remove('on'),180);
  snd('hurt');hudDirty=true;
  if(o.kb){const kr=1-Math.min(1,P.arm.reduce((s,x)=>s+(x?ITEMS[x.id].kbr||0:0),0));player.v.x+=o.kb[0]*8*kr;player.v.y=Math.max(player.v.y,o.kb[1]*7*kr);player.v.z+=o.kb[2]*8*kr}
  if(o.fire)P.fire=Math.max(P.fire,o.fire*20);
  if(o.attacker&&P.arm.some(s=>s&&s.ench&&s.ench.thorns)&&rand()<.15*Math.max(...P.arm.map(s=>s&&s.ench&&s.ench.thorns||0)))damageEnt(o.attacker,ri(1,4),{src:'player'});
  if(P.hp<=0)die(cause,o.by);return true}
function die(cause,by){if(P.dead)return;P.dead=true;P.deathMsg=`${CAUSE[cause]||'died'}${by?' by '+by:''}`;snd('death');
  if(!RULES.keepInventory){for(let i=0;i<36;i++)if(P.inv[i]){dropStack(P.inv[i],true);P.inv[i]=null}for(let i=0;i<4;i++)if(P.arm[i]){dropStack(P.arm[i],true);P.arm[i]=null}if(P.off){dropStack(P.off,true);P.off=null}
    const xp=Math.min(100,P.xpL*7);if(xp)spawnXp(player.p.x,player.p.y+.5,player.p.z,xp);P.xpL=0;P.xpP=0;P.xpT=0}
  clearEffects();P.fire=0;closeUI(true);showDeath();emitGame('survival:death',{cause});hudDirty=true}
function respawn(){const sp=bedSpawn()||W2.spawn;player.p.set(sp[0]+.5,sp[1]+.05,sp[2]+.5);player.v.set(0,0,0);P.hp=20;P.food=20;P.sat=5;P.exh=0;P.air=300;P.fall=0;P.dead=false;P.hurtT=0;
  hideDeath();hudDirty=true;lockMouse()}
function bedSpawn(){if(!P.bed)return null;const[x,y,z]=P.bed;if(!loaded(x,z))return[x,y+1,z];if(defAt(x,y,z).bed){for(const[dx,dz]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){if(!SOLIDT[getB(x+dx,y+1,z+dz)]&&!SOLIDT[getB(x+dx,y+2,z+dz)])return[x+dx,y+(dx||dz?0:1),z+dz]}}
  P.bed=null;chat('Your bed was missing or obstructed');return null}
// ---------- collision ----------
const tmpBox=[];
function boxesAt(x0,y0,z0,x1,y1,z1){tmpBox.length=0;
  for(let x=fl(x0);x<=fl(x1);x++)for(let y=fl(y0)-1;y<=fl(y1);y++)for(let z=fl(z0);z<=fl(z1);z++){const id=getB(x,y,z);if(!id)continue;
    if(id===255){tmpBox.push(x,y,z,x+1,y+1,z+1);continue}const c=COLL[id];if(!c)continue;for(const b of c)tmpBox.push(x+b[0],y+b[1],z+b[2],x+b[3],y+b[4],z+b[5])}
  return tmpBox}
function hitsAt(px,py,pz,hw,ht){const b=boxesAt(px-hw,py,pz-hw,px+hw,py+ht,pz+hw);
  for(let i=0;i<b.length;i+=6)if(px-hw<b[i+3]-1e-4&&px+hw>b[i]+1e-4&&py<b[i+4]-1e-4&&py+ht>b[i+1]+1e-4&&pz-hw<b[i+5]-1e-4&&pz+hw>b[i+2]+1e-4)return[b[i],b[i+1],b[i+2],b[i+3],b[i+4],b[i+5]];return null}
// move one axis in small steps; returns true on collision. Works for the player and for mobs (e = {p, hw, ht})
function moveAx(p,ax,d,hw,ht){if(!d)return false;const n=Math.ceil(Math.abs(d)/.2),s=d/n;
  for(let i=0;i<n;i++){p[ax]+=s;const b=hitsAt(p.x,p.y,p.z,hw,ht);if(b){if(ax==='y')p.y=s>0?b[1]-ht-1e-3:b[4]+1e-3;else if(ax==='x')p.x=s>0?b[0]-hw-1e-3:b[3]+hw+1e-3;else p.z=s>0?b[2]-hw-1e-3:b[5]+hw+1e-3;return true}}return false}
function cellsOf(p,hw,ht,test){for(let y=fl(p.y);y<=fl(p.y+ht-.01);y++)for(const dx of[-hw,hw])for(const dz of[-hw,hw]){const id=getB(p.x+dx,y,p.z+dz);if(id&&test(id,fl(p.x+dx),y,fl(p.z+dz)))return true}return false}
// ---------- player physics ----------
let jumpHeld=false,lastSpaceTap=0,lastFwdTap=0,fwdWas=false;
function playerPhysics(dt){const p=player.p,v=player.v;
  // collision reads the voxel tiles directly, so physics only waits for the data, not for the meshes
  if(!loaded(p.x-1,p.z-1)||!loaded(p.x+1,p.z+1)||!loaded(p.x-1,p.z+1)||!loaded(p.x+1,p.z-1)){camSync(dt);return}
  const ui=!!S.ui||panelOpen()||!locked&&!isTouch||P.sleeping>0;
  const fwdK=!ui&&kb('forward'),fw=(fwdK?1:0)-(!ui&&kb('back')?1:0)+(ui?0:joy.y),st=(!ui&&kb('right')?1:0)-(!ui&&kb('left')?1:0)+(ui?0:joy.x);
  const jump=!ui&&(kb('jump')||tUp),creative=S.mode==='creative';
  // double tap forward to sprint, double tap jump to fly in Creative
  if(fwdK&&!fwdWas){if(performance.now()-lastFwdTap<300)P.sprint=true;lastFwdTap=performance.now()}fwdWas=fwdK;
  if(jump&&!jumpHeld&&creative){if(performance.now()-lastSpaceTap<300){P.flying=!P.flying;v.y=0;note(P.flying?'Flying':'Walking',800)}lastSpaceTap=performance.now()}
  jumpHeld=jump;
  P.sneak=!ui&&(kb('sneak')||tDown)&&!P.flying;
  if(!ui&&kb('sprint')&&fw>0)P.sprint=true;
  if(fw<=0||P.sneak||(P.food<=6&&!creative)||P.using&&P.using!=='bow0')P.sprint=false;
  const sy=Math.sin(player.yaw),cy=Math.cos(player.yaw);let mx=-sy*fw+cy*st,mz=-cy*fw-sy*st;const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}
  HT2=P.sneak?1.5:1.8;
  const feet=defAt(p.x,p.y-.05,p.z),under=getB(p.x,p.y-.05,p.z);
  P.inWater=cellsOf(p,HW2,HT2*.6,id=>FLUID[id]===1);P.inLava=cellsOf(p,HW2,HT2*.6,id=>FLUID[id]===2);
  const ladder=cellsOf(p,HW2,HT2,id=>CLIMBT[id]===1),web=cellsOf(p,HW2,HT2,id=>IDEF[id]&&IDEF[id].web),berry=cellsOf(p,HW2,HT2,id=>IDEF[id]&&IDEF[id].hurtSlow);
  const eye=p.y+(P.sneak?1.27:1.62);P.eyeWater=FLUID[getB(p.x,eye,p.z)]===1;
  let sp=P.flying?(P.sprint?21.6:10.9):P.sneak?1.31:P.sprint?5.61:4.32;
  sp*=1+.2*lvl('speed');sp*=Math.max(0,1-.15*lvl('slowness'));
  if(!P.flying){if(P.ground&&feet.spd<1)sp*=feet.spd;if(P.inWater)sp=P.sprint&&P.eyeWater?5.2:sp*.45;if(P.inLava)sp*=.3;if(web)sp*=.25;if(berry)sp*=.4;if(P.using||P.blocking)sp*=.2}
  const slip=P.ground?(IDEF[under]&&IDEF[under].slip||.6):.6;
  const rate=P.flying?8:P.inWater||P.inLava?4:P.ground?(slip>.9?1.1:13):2.4;
  v.x+=(mx*sp-v.x)*Math.min(1,dt*rate);v.z+=(mz*sp-v.z)*Math.min(1,dt*rate);
  if(P.flying){const up=(jump?1:0)-((kb('sneak')||tDown)&&!ui?1:0);v.y+=(up*8-v.y)*Math.min(1,dt*8);P.fall=0}
  else if(ladder&&!P.inWater){P.fall=0;if(jump||fw>.3&&P.hcol)v.y=2.4;else if(P.sneak)v.y=0;else v.y=Math.max(v.y-32*dt,-2.4)}
  else if(P.inWater||P.inLava){P.fall=0;const k=P.inLava?.5:1;
    if(P.sprint&&P.eyeWater){const pc=Math.cos(player.pitch);v.x=-sy*pc*sp*Math.max(0,fw);v.z=-cy*pc*sp*Math.max(0,fw);v.y+=(Math.sin(player.pitch)*sp-v.y)*Math.min(1,dt*6)}
    else{if(jump)v.y=Math.min(v.y+20*dt*k,3.6*k);else if(P.sneak)v.y=Math.max(v.y-14*dt,-4);else v.y=Math.max(v.y-7*dt,-2.2);
      if(jump&&P.hcol&&!P.eyeWater)v.y=6.5}
    v.y*=1-Math.min(1,dt*1.5)}
  else{v.y-=32*dt;if(lvl('slow_falling'))v.y=Math.max(v.y,-1.8);if(web)v.y=Math.max(v.y,-1);v.y=Math.max(v.y,-78);
    if(jump&&P.ground&&performance.now()-P.lastJump>200){v.y=9.1+lvl('jump_boost')*1.6;P.lastJump=performance.now();P.exh+=P.sprint?.2:.05;if(P.sprint){v.x+=-sy*2.2;v.z+=-cy*2.2}}}
  // knockback
  v.x+=P.kb[0];v.y+=P.kb[1];v.z+=P.kb[2];P.kb=[0,0,0];
  // stuck inside something: step out upwards
  if(hitsAt(p.x,p.y,p.z,HW2,HT2)){if(!hitsAt(p.x,p.y+.6,p.z,HW2,HT2))p.y+=.6;else{P.suffT+=dt;if(P.suffT>.5){P.suffT=0;hurtPlayer(1,'suffocate',{bypass:1})}}}
  const ox=p.x,oz=p.z,dx=v.x*dt,dz=v.z*dt;let hx=moveAx(p,'x',dx,HW2,HT2),hz=moveAx(p,'z',dz,HW2,HT2);
  // sneaking keeps you on the edge of a block
  if(P.sneak&&P.ground){if(!hitsAt(p.x,p.y-.6,oz,HW2,.55)){p.x=ox;v.x=0}if(!hitsAt(p.x,p.y-.6,p.z,HW2,.55)){p.z=oz;v.z=0}}
  P.hcol=hx||hz;
  if(P.hcol&&(P.ground||P.inWater)){ // step up slabs, carpets and path edges
    const q={x:ox,y:p.y,z:oz};if(!hitsAt(q.x,q.y+.6,q.z,HW2,HT2)){q.y+=.6;moveAx(q,'x',dx,HW2,HT2);moveAx(q,'z',dz,HW2,HT2);moveAx(q,'y',-.6,HW2,HT2);
      if(Math.hypot(q.x-ox,q.z-oz)>Math.hypot(p.x-ox,p.z-oz)+1e-3){p.x=q.x;p.y=q.y;p.z=q.z;P.hcol=false}}}
  if(P.hcol&&P.ground&&SETTINGS.autoJump&&fw>0&&!P.sneak&&!P.flying&&!ladder){ // auto-jump up one full block, as the campus stairs are full blocks
    const ax=p.x-sy*.45,az=p.z-cy*.45;if(SOLIDT[getB(ax,p.y+.1,az)]&&!SOLIDT[getB(ax,p.y+1.1,az)]&&!SOLIDT[getB(ax,p.y+2.1,az)]&&!SOLIDT[getB(p.x,p.y+2.1,p.z)])v.y=9.1}
  if(P.hcol&&P.sprint&&!P.inWater)P.sprint=false;
  const wasGround=P.ground,vy0=v.y,py0=p.y;P.ground=false;
  if(moveAx(p,'y',v.y*dt,HW2,HT2)){if(v.y<0){P.ground=true;if(defAt(p.x,p.y-.05,p.z).bounce&&!P.sneak&&vy0<-3){v.y=-vy0*.8;P.ground=false;P.fall=0}else v.y=0}else v.y=0}
  // fall damage
  // fall distance is the real downward travel, including the landing step
  if(!P.flying&&p.y<py0)P.fall+=py0-p.y;
  if(P.ground&&P.fall>0){const land=defAt(p.x,p.y-.05,p.z);let d=Math.ceil(P.fall-3-lvl('jump_boost'));if(land.soft)d=Math.ceil(d*land.soft);if(land.bounce&&!P.sneak)d=0;
    if(d>0&&!creative){hurtPlayer(d,'fall');snd('step',land.snd,p)}
    if(land.name==='farmland'&&P.fall>.8&&!creative&&rand()<.8)setBlock(fl(p.x),fl(p.y-.05),fl(p.z),'dirt');P.fall=0}
  if(!wasGround&&P.ground&&vy0<-6)snd('step',feet.snd,p);
  // footsteps
  const hv=Math.hypot(p.x-ox,p.z-oz);if(P.ground&&hv>0){P.stepAcc+=hv;P.exh+=hv*(P.sprint?.1:0);if(P.stepAcc>(P.sprint?2.1:1.7)){P.stepAcc=0;if(!P.sneak)snd('step',defAt(p.x,p.y-.05,p.z).snd,p)}}
  if(P.inWater){P.exh+=hv*.01;P.stepAcc+=hv;if(P.stepAcc>2.4){P.stepAcc=0;snd('swim',0,p)}}
  P.bobAmp+=((P.ground&&hv>0.001&&!P.flying?Math.min(1,hv/dt/5):0)-P.bobAmp)*Math.min(1,dt*10);P.bob+=hv*1.9;
  if(p.y<Y0-12){P.voidT+=dt;if(P.voidT>.5){P.voidT=0;hurtPlayer(4,'void',{bypass:1})}}
  if(creative&&p.y<Y0-40){p.y=(groundAt(p.x,p.z)??90)+2;v.y=0}
  // pressure plates, cactus, magma, lava
  plateAt(fl(p.x),fl(p.y+.05),fl(p.z),'player');
  camSync(dt)}
function camSync(dt){const p=player.p,eye=P.sneak?1.27:1.62;
  const bob=SETTINGS.bob?P.bobAmp:0,bx=Math.cos(P.bob)*.04*bob,by=Math.abs(Math.sin(P.bob))*.06*bob;
  P.roll*=Math.pow(.02,dt);P.shake=Math.max(0,P.shake-dt);
  const sh=P.shake>0?(rand()-.5)*P.shake*.3:0;
  let cx=p.x+Math.cos(player.yaw)*bx,cy=p.y+eye+by+sh,cz=p.z-Math.sin(player.yaw)*bx;
  if(P.third){const fx=Math.sin(player.yaw)*Math.cos(player.pitch),fy=-Math.sin(player.pitch),fz=Math.cos(player.yaw)*Math.cos(player.pitch);let d=4;
    for(let t=.3;t<=4;t+=.1){if(OPQ[getB(cx+fx*t,cy+fy*t,cz+fz*t)]){d=t-.25;break}}cx+=fx*d;cy+=fy*d;cz+=fz*d}
  camera.position.set(cx,cy,cz);
  const naus=lvl('nausea')?Math.sin(S.t*2)*.08:0;camera.rotation.set(player.pitch,player.yaw,P.roll+naus);
  const want=SETTINGS.fov*(P.sprint?1.1:1)*(P.flying&&P.sprint?1.05:1)*(P.using==='bow'?1-Math.min(1,P.useT)*.15:1)*(lvl('speed')?1.05:1);
  P.fov+=(want-P.fov)*Math.min(1,dt*10);if(Math.abs(camera.fov-P.fov)>.01){camera.fov=P.fov;camera.updateProjectionMatrix()}}
function shake(a){P.shake=Math.max(P.shake,a)}
// ---------- survival stats, once per game tick ----------
function statTick(){if(P.dead)return;const creative=S.mode==='creative';
  if(P.sleeping>0){const b=P.sleepAt;if(!b||!defAt(b[0],b[1],b[2]).bed)wakeUp(false);else if(--P.sleeping<=0)wakeUp(true)}
  P.hurtT=Math.max(0,P.hurtT-DT);
  for(const[e,o]of Object.entries(P.eff)){o.t--;
    if(e==='regeneration'&&S.tick%Math.max(1,fl(50/2**(o.lv-1)))===0)heal(1);
    if(e==='poison'&&S.tick%Math.max(1,fl(25/2**(o.lv-1)))===0&&P.hp>1)hurtPlayer(1,'poison',{bypass:1});
    if(e==='wither'&&S.tick%Math.max(1,fl(40/2**(o.lv-1)))===0)hurtPlayer(1,'magic',{bypass:1});
    if(e==='hunger')P.exh+=.005*o.lv;if(e==='saturation'){P.food=Math.min(20,P.food+o.lv);P.sat=Math.min(P.food,P.sat+o.lv*2)}
    if(o.t<=0){delete P.eff[e];if(e==='absorption')P.absorb=0;hudDirty=true}}
  if(creative){P.food=20;P.air=300;P.fire=0;return}
  // hunger and natural regeneration
  if(P.exh>=4){P.exh-=4;if(P.sat>0)P.sat=Math.max(0,P.sat-1);else if(RULES.difficulty>0)P.food=Math.max(0,P.food-1);hudDirty=true}
  P.regenT++;
  if(RULES.difficulty===0){if(P.regenT>=20){P.regenT=0;heal(1);if(P.food<20)P.food++}}
  else if(RULES.naturalRegeneration&&P.food>=20&&P.sat>0&&P.hp<20){if(P.regenT>=10){P.regenT=0;const a=Math.min(P.sat,6);heal(a/6);P.exh+=a}}
  else if(RULES.naturalRegeneration&&P.food>=18&&P.hp<20){if(P.regenT>=80){P.regenT=0;heal(1);P.exh+=6}}
  else if(P.food<=0){if(P.regenT>=80){P.regenT=0;const floor=RULES.difficulty===1?10:RULES.difficulty===2?1:0;if(P.hp>floor)hurtPlayer(1,'starve',{bypass:1})}}
  else if(P.regenT>80)P.regenT=0;
  // air
  if(P.eyeWater&&!lvl('water_breathing')&&!P.arm[0]?.id?.startsWith('turtle')){const r=(P.arm[0]&&P.arm[0].ench&&P.arm[0].ench.respiration)||0;if(!(r&&rand()<r/(r+1)))P.air--;
    if(P.air<=-20){P.air=0;hurtPlayer(2,'drown',{bypass:1})}if(S.tick%30===0)snd('bubble',0)}
  else if(P.air<300)P.air=Math.min(300,P.air+4);
  // fire, lava, contact damage
  const p=player.p;
  if(P.inLava){P.fire=Math.max(P.fire,300);if(S.tick%10===0)hurtPlayer(4,'lava')}
  if(cellsOf(p,HW2,HT2,id=>IDEF[id]&&IDEF[id].fire)){P.fire=Math.max(P.fire,160);if(S.tick%10===0)hurtPlayer(1,'fire')}
  if(P.fire>0){P.fire--;if(P.inWater||(W2.rain>.5&&skyOpen(p.x,p.y+1.6,p.z))){P.fire=0;snd('fizz',0)}else if(S.tick%20===0&&!lvl('fire_resistance'))hurtPlayer(1,'burn',{bypass:1})}
  if(S.tick%10===0){if(cellsOf({x:p.x,y:p.y,z:p.z},HW2+.05,HT2,id=>IDEF[id]&&IDEF[id].hurt))hurtPlayer(1,'cactus');
    if(cellsOf(p,HW2,HT2,id=>IDEF[id]&&IDEF[id].hurtSlow)&&Math.hypot(player.v.x,player.v.z)>.5)hurtPlayer(1,'berry');
    if(defAt(p.x,p.y-.05,p.z).hot&&!P.sneak&&P.ground)hurtPlayer(1,'magma')}
  if(P.fire>0||P.air<300)hudDirty=true}
function PLAYER_ENT(){return S.on&&!P.dead?{p:player.p,h:HT2,isPlayer:1}:null}
function savePlayer(){return{p:[player.p.x,player.p.y,player.p.z],yaw:player.yaw,pitch:player.pitch,hp:P.hp,food:P.food,sat:P.sat,exh:P.exh,air:P.air,xpL:P.xpL,xpP:P.xpP,xpT:P.xpT,
  inv:P.inv,arm:P.arm,off:P.off,sel:P.sel,eff:P.eff,absorb:P.absorb,bed:P.bed,fire:P.fire,flying:P.flying,dead:P.dead}}
function loadPlayer(o){if(!o)return false;player.p.set(o.p[0],o.p[1],o.p[2]);player.yaw=o.yaw;player.pitch=o.pitch;
  for(const k of['hp','food','sat','exh','air','xpL','xpP','xpT','inv','arm','off','sel','eff','absorb','bed','fire','flying','dead'])if(o[k]!==undefined)P[k]=o[k];
  P.inv=P.inv.map(s=>s&&ITEMS[s.id]?s:null);P.arm=P.arm.map(s=>s&&ITEMS[s.id]?s:null);if(P.off&&!ITEMS[P.off.id])P.off=null;return true}
function resetPlayer(){Object.assign(P,{hp:20,food:20,sat:5,exh:0,air:300,xpL:0,xpP:0,xpT:0,fire:0,eff:{},absorb:0,dead:false,inv:new Array(36).fill(null),arm:[null,null,null,null],off:null,sel:0,bed:null,flying:false})}
