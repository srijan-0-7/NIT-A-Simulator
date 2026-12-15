// ---------- redstone: power sources, dust networks, torches, repeaters, comparators, lamps, doors, pistons,
// observers, dispensers, droppers and hoppers. Event driven: a change calls redstoneUpdate(), which re-solves dust
// networks at once and schedules every nearby component for a game tick ('rs' in the world scheduler).
const RSPEND=new Set();
function rsSched(x,y,z,delay=2){const pk=PK(x,y,z);if(RSPEND.has(pk))return;RSPEND.add(pk);schedule(x,y,z,delay,'rs')}
const FRONT=f=>DIRS[f]||DIRS[0];
const OPP=[1,0,3,2,5,4];
const isComp=d=>d&&(d.wire||d.rtorch||d.repeater||d.comparator||d.lamp||d.piston&&d.piston<3||d.door||d.trapdoor||d.gate||d.tnt||d.use==='disp'||d.use==='note'||d.observer||d.plate||d.name==='target'||d.use==='hopper');
// the power a block at s sends into its neighbour t
function emitTo(sx,sy,sz,tx,ty,tz){const id=getB(sx,sy,sz);if(!id||id===255)return 0;const d=IDEF[id];if(!d)return 0;
  const dx=tx-sx,dy=ty-sy,dz=tz-sz;
  if(d.wire){if(dy===1)return 0;return(st(sx,sy,sz)?.p)||0}
  if(d.power===15&&!d.rtorch)return 15;                        // redstone block, lever (on)
  if(d.rtorch)return d.name==='redstone_torch'&&dy!==-1?15:0;
  if(d.button||d.plate)return st(sx,sy,sz)?.on?15:0;
  if(d.power==='chest')return st(sx,sy,sz)?.open?15:0;
  if(d.daylight||d.name==='target')return(st(sx,sy,sz)?.p)||0;
  const s=st(sx,sy,sz);if(!s)return 0;
  if(d.repeater||d.comparator||d.observer){const f=d.observer?OPP[s.f]:s.f,F=FRONT(f);if(F[0]!==dx||F[1]!==dy||F[2]!==dz)return 0;
    if(d.repeater)return d.name==='repeater_on'?15:0;if(d.comparator)return d.name==='comparator_on'?(s.out||0):0;return s.on?15:0}
  return 0}
// power held by a solid block from what touches it (wires excluded when solving wires, so dust cannot feed itself)
function blockPower(x,y,z,wires){const id=getB(x,y,z);if(!OPQ[id]||!SOLIDT[id]||IDEF[id]&&(IDEF[id].lamp||IDEF[id].piston))return 0;let p=0;
  for(const[dx,dy,dz]of DIRS){const n=getB(x+dx,y+dy,z+dz);if(!n||!wires&&IDEF[n]&&IDEF[n].wire)continue;p=Math.max(p,emitTo(x+dx,y+dy,z+dz,x,y,z));if(p>=15)break}return p}
function poweredAt(x,y,z,skip){let p=0;
  for(let i=0;i<6;i++){if(i===skip)continue;const[dx,dy,dz]=DIRS[i],nx=x+dx,ny=y+dy,nz=z+dz;p=Math.max(p,emitTo(nx,ny,nz,x,y,z),blockPower(nx,ny,nz,true));if(p>=15)break}return p}
// ---------- dust: solve one connected network ----------
function wireLinks(x,y,z){const out=[];for(const[dx,,dz]of HDIRS){const a=x+dx,c=z+dz;
    if(IDEF[getB(a,y,c)]?.wire)out.push([a,y,c]);
    else{if(!OPQ[getB(x,y+1,z)]&&IDEF[getB(a,y+1,c)]?.wire)out.push([a,y+1,c]);if(!OPQ[getB(a,y,c)]&&IDEF[getB(a,y-1,c)]?.wire)out.push([a,y-1,c])}}return out}
function solveWire(x,y,z,done){const start=PK(x,y,z);if(done&&done.has(start))return;const net=new Map(),q=[[x,y,z]];net.set(start,[x,y,z]);
  while(q.length&&net.size<600){const[a,b,c]=q.pop();for(const n of wireLinks(a,b,c)){const k=PK(...n);if(!net.has(k)){net.set(k,n);q.push(n)}}}
  const L=new Map();
  for(const[k,[a,b,c]]of net){let p=0;for(const[dx,dy,dz]of DIRS){const nx=a+dx,ny=b+dy,nz=c+dz,n=getB(nx,ny,nz);if(IDEF[n]?.wire)continue;p=Math.max(p,emitTo(nx,ny,nz,a,b,c),blockPower(nx,ny,nz,false))}L.set(k,p)}
  // spread: every step along the dust loses one level
  const buckets=[...Array(16)].map(()=>[]);for(const[k,p]of L)if(p>0)buckets[p].push(k);
  for(let lv=15;lv>1;lv--)for(const k of buckets[lv]){if(L.get(k)!==lv)continue;for(const n of wireLinks(...net.get(k))){const nk=PK(...n);if(net.has(nk)&&L.get(nk)<lv-1){L.set(nk,lv-1);buckets[lv-1].push(nk)}}}
  for(const[k,[a,b,c]]of net){done&&done.add(k);const p=L.get(k),s=st(a,b,c),old=(s&&s.p)||0;if(p===old)continue;
    STATE.set(k,{p});const want=p>0?'redstone_wire_on':'redstone_wire';if(nameAt(a,b,c)!==want){const id=rid(want,4);if(id>=0)rawSet(a,b,c,id)}
    for(const[dx,dy,dz]of DIRS){const nx=a+dx,ny=b+dy,nz=c+dz,d=defAt(nx,ny,nz);if(isComp(d)&&!d.wire)rsSched(nx,ny,nz,1);
      if(OPQ[getB(nx,ny,nz)])for(const[ex,ey,ez]of DIRS){const d2=defAt(nx+ex,ny+ey,nz+ez);if(isComp(d2)&&!d2.wire)rsSched(nx+ex,ny+ey,nz+ez,1)}}}}
// a change at x,y,z: solve dust nearby and schedule the components that might now see different power
function redstoneUpdate(x,y,z){const done=new Set();
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)>2)continue;const a=x+dx,b=y+dy,c=z+dz,id=getB(a,b,c);if(!id||id===255)continue;
    const d=IDEF[id];if(!isComp(d))continue;if(d.wire)solveWire(a,b,c,done);else rsSched(a,b,c,d.repeater?2*((st(a,b,c)?.dl)||1):d.lamp&&d.name==='redstone_lamp_on'?4:d.rtorch?2:1)}}
// ---------- components, evaluated one game tick at a time ----------
let torchFlips=0,torchFlipT=0;
function redstoneTick(x,y,z){RSPEND.delete(PK(x,y,z));const id=getB(x,y,z),d=IDEF[id];if(!d||!id)return;const s=st(x,y,z)||{};
  if(d.wire){solveWire(x,y,z);return}
  if(d.rtorch){const off=blockPower(x,y-1,z,true)>0,lit=d.name==='redstone_torch';
    if(S.tick-torchFlipT>40){torchFlips=0;torchFlipT=S.tick}
    if(off===lit){if(++torchFlips>60){if(lit){setBlock(x,y,z,'redstone_torch_off',{quiet:true});chat('A redstone torch burned out')}return}setBlock(x,y,z,off?'redstone_torch_off':'redstone_torch',{quiet:true});redstoneUpdate(x,y,z);redstoneUpdate(x,y+1,z)}return}
  if(d.repeater){const b=FRONT(OPP[s.f??0]),bx=x+b[0],by=y+b[1],bz=z+b[2],inp=Math.max(emitTo(bx,by,bz,x,y,z),blockPower(bx,by,bz,true)),on=d.name==='repeater_on';
    if((inp>0)!==on){setBlock(x,y,z,inp>0?'repeater_on':'repeater',{keepState:true,quiet:true});const F=FRONT(s.f??0);redstoneUpdate(x+F[0],y+F[1],z+F[2])}return}
  if(d.comparator){const f=s.f??0,b=FRONT(OPP[f]),bx=x+b[0],by=y+b[1],bz=z+b[2];let back=Math.max(emitTo(bx,by,bz,x,y,z),blockPower(bx,by,bz,true));
    const e=BE.get(PK(bx,by,bz));if(e&&e.slots){let fill=0;for(const it of e.slots)if(it)fill+=it.n/MAXSTACK(it);back=Math.max(back,fill>0?Math.floor(1+fill/e.slots.length*14):0)}
    const cake=defAt(bx,by,bz);if(cake.cake)back=Math.max(back,14-2*((st(bx,by,bz)?.bites)||0));if(cake.use==='compost')back=Math.max(back,(st(bx,by,bz)?.lv)||0);
    let side=0;for(const g of[f<2?4:0,f<2?5:1]){const[ax,ay,az]=FRONT(g);side=Math.max(side,emitTo(x+ax,y+ay,z+az,x,y,z))}
    const out=s.sub?Math.max(0,back-side):back>=side?back:0;const was=s.out||0;
    if(out!==was||(out>0)!==(d.name==='comparator_on')){setBlock(x,y,z,out>0?'comparator_on':'comparator',{state:{...s,out},quiet:true});const F=FRONT(f);redstoneUpdate(x+F[0],y+F[1],z+F[2])}return}
  if(d.lamp){const p=poweredAt(x,y,z)>0;if(p!==(d.name==='redstone_lamp_on'))setBlock(x,y,z,p?'redstone_lamp_on':'redstone_lamp',{quiet:true});return}
  if(d.door||d.trapdoor||d.gate){let p=poweredAt(x,y,z)>0;
    if(d.door){const oy=s.top?y-1:y+1;p=p||poweredAt(x,oy,z)>0}
    if(p!==!!s.pw){setSt(x,y,z,{...s,pw:p});if(d.door){const oy=s.top?y-1:y+1;const o=st(x,oy,z);if(o)setSt(x,oy,z,{...o,pw:p})}toggleOpen(x,y,z,d,p)}return}
  if(d.piston&&d.piston<3){const p=poweredAt(x,y,z,s.f)>0;if(p&&!s.ext)pistonExtend(x,y,z,d,s);else if(!p&&s.ext)pistonRetract(x,y,z,d,s);return}
  if(d.tnt){if(poweredAt(x,y,z)>0){setBlock(x,y,z,0);primeTnt(x,y,z)}return}
  if(d.use==='disp'||d.use==='note'){const p=poweredAt(x,y,z)>0;if(p&&!s.pw){d.use==='note'?noteBlock(x,y,z):dispense(x,y,z,d,s)}if(p!==!!s.pw)setSt(x,y,z,{...(st(x,y,z)||s),pw:p});return}
  if(d.use==='hopper'){const p=poweredAt(x,y,z)>0;if(p!==!!s.off)setSt(x,y,z,{...s,off:p});return}
  if(d.plate){if(s.on&&S.tick>=(s.until||0)){setSt(x,y,z,{on:0});snd('click',0,{x,y,z});redstoneUpdate(x,y,z);redstoneUpdate(x,y-1,z)}else if(s.on)rsSched(x,y,z,Math.max(1,s.until-S.tick));return}
  if(d.name==='target'){if(s.p&&S.tick>=(s.until||0)){setSt(x,y,z,{p:0});redstoneUpdate(x,y,z)}return}
  if(d.observer){if(s.ph===1){setSt(x,y,z,{...s,on:1,ph:2});rsSched(x,y,z,2);const b=FRONT(OPP[s.f]);redstoneUpdate(x+b[0],y+b[1],z+b[2])}
    else if(s.ph===2){setSt(x,y,z,{...s,on:0,ph:0});const b=FRONT(OPP[s.f]);redstoneUpdate(x+b[0],y+b[1],z+b[2])}return}}
// ---------- sources the player works ----------
function pressButton(x,y,z,d){const s=st(x,y,z);if(s&&s.on)return;setSt(x,y,z,{on:1});snd('click',0,{x,y,z});schedule(x,y,z,d.button||20,'btn');redstoneUpdate(x,y,z);supportUpdate(x,y,z)}
function buttonOff(x,y,z){const d=defAt(x,y,z);if(!d.button)return;setSt(x,y,z,{on:0});snd('click',0,{x,y,z});redstoneUpdate(x,y,z);supportUpdate(x,y,z)}
// buttons and levers also power the block they are fixed to, so update around that block too
function supportUpdate(x,y,z){for(const[dx,dy,dz]of DIRS)if(OPQ[getB(x+dx,y+dy,z+dz)])redstoneUpdate(x+dx,y+dy,z+dz)}
function plateAt(x,y,z,who){const d=defAt(x,y,z);if(!d.plate)return;if(d.plate==='mob'&&who==='item')return;const s=st(x,y,z);
  if(!s||!s.on){setSt(x,y,z,{on:1,until:S.tick+10});snd('click',0,{x,y,z});redstoneUpdate(x,y,z);redstoneUpdate(x,y-1,z);rsSched(x,y,z,10)}else s.until=S.tick+10}
function powerPulse(x,y,z,lv,ticks){setSt(x,y,z,{p:lv,until:S.tick+ticks});redstoneUpdate(x,y,z);rsSched(x,y,z,ticks)}
// an observer watching x,y,z sends a short pulse out of its back
function observeAt(x,y,z){for(let i=0;i<6;i++){const[dx,dy,dz]=DIRS[i],ox=x+dx,oy=y+dy,oz=z+dz,id=getB(ox,oy,oz);if(!id||id===255||!IDEF[id]||!IDEF[id].observer)continue;
    const s=st(ox,oy,oz);if(!s)continue;const F=FRONT(s.f);if(F[0]!==-dx||F[1]!==-dy||F[2]!==-dz)continue;if(!s.ph){s.ph=1;rsSched(ox,oy,oz,2)}}}
// ---------- note blocks: the instrument depends on the block underneath ----------
function noteBlock(x,y,z){const n=(st(x,y,z)?.n)||0,f=185*2**(n/12),u=defAt(x,y-1,z),p={x:x+.5,y:y+.5,z:z+.5},b=pos3(p);if(!b||!AX)return;
  const w=u.m==='wood'?'triangle':u.m==='stone'||u.m==='rock'?'square':u.m==='sand'||u.m==='gravel'?null:u.m==='glass'?'sine':u.name==='gold_block'?'sine':'triangle';
  if(w)tone({...b,f:u.name==='gold_block'?f*4:u.m==='wood'?f/2:f,dur:.5,v:.15,w,lp:u.m==='stone'?1500:undefined});else burst({...b,type:'bandpass',f:f*6,q:4,dur:.12,v:.4});
  particles(x+.5,y+1.2,z+.5,[[80,220,80],[220,80,200],[80,160,255],[255,200,60]][n%4],3,.1,{up:1.5})}
// ---------- pistons ----------
const IMMOVABLE=d=>!d||d.hard<0||d.name==='obsidian'||d.name==='crying_obsidian'||d.piston===3||!!d.use&&d.use!=='note'||d.name==='ender_chest'||d.door||d.bed;
function pistonExtend(x,y,z,d,s){const[fx,fy,fz]=FRONT(s.f);const line=[];let cx=x+fx,cy=y+fy,cz=z+fz,end=false;
  for(let i=0;i<13;i++){if(cy<=Y0+1||cy>=Y0+H-1||!loaded(cx,cz))return;const id=getB(cx,cy,cz),nd=IDEF[id];
    if(id===0||nd&&(nd.fluid||nd.repl)){end=true;break}if(i===12)return;if(id!==255&&(IMMOVABLE(nd)||nd.piston&&st(cx,cy,cz)?.ext))return;if(protectedAt(cx,cy,cz,true))return;
    line.push([cx,cy,cz]);cx+=fx;cy+=fy;cz+=fz}
  if(!end)return;
  const eid=getB(cx,cy,cz);if(eid&&IDEF[eid]&&!IDEF[eid].fluid)breakBlock(cx,cy,cz,{drop:true,quiet:true});
  for(let i=line.length-1;i>=0;i--){const[a,b,c]=line[i];let id=getB(a,b,c);if(id===255)id=rid(nameAt(a,b,c));const sv=STATE.get(PK(a,b,c));
    setBlock(a+fx,b+fy,c+fz,id,{state:sv?{...sv}:null});}
  setSt(x,y,z,{...s,ext:1});setBlock(x+fx,y+fy,z+fz,'piston_head',{state:{f:s.f}});
  // carry the player along if the moved blocks overlap them
  const pp=player.p;for(const[a,b,c]of[[x,y,z],...line].map(([a,b,c])=>[a+fx,b+fy,c+fz]))if(pp.x+HW2>a&&pp.x-HW2<a+1&&pp.z+HW2>c&&pp.z-HW2<c+1&&pp.y+HT2>b&&pp.y<b+1){pp.x+=fx;pp.y+=fy>0?fy+.01:fy;pp.z+=fz;break}
  for(const e of ENTS)if(e.kind==='mob'&&!e.dead){const m=e.p;for(const[a,b,c]of line.map(([a,b,c])=>[a+fx,b+fy,c+fz]))if(Math.abs(m.x-a-.5)<.5+e.hw&&Math.abs(m.z-c-.5)<.5+e.hw&&m.y<b+1&&m.y+e.h>b){m.x+=fx;m.y+=Math.max(0,fy);m.z+=fz;break}}
  snd('piston',0,{x,y,z})}
function pistonRetract(x,y,z,d,s){const[fx,fy,fz]=FRONT(s.f),hx=x+fx,hy=y+fy,hz=z+fz;setSt(x,y,z,{...s,ext:0});
  if(defAt(hx,hy,hz).piston===3)setBlock(hx,hy,hz,0,{quiet:true});
  if(d.piston===2){const px=hx+fx,py=hy+fy,pz=hz+fz;let id=getB(px,py,pz);const nd=IDEF[id];
    if(id&&!(nd&&(nd.fluid||nd.repl))&&(id===255||!IMMOVABLE(nd))&&!protectedAt(px,py,pz,true)){if(id===255)id=rid(nameAt(px,py,pz));const sv=STATE.get(PK(px,py,pz));setBlock(px,py,pz,0,{quiet:true});setBlock(hx,hy,hz,id,{state:sv?{...sv}:null})}}
  update(hx,hy,hz);snd('piston',0,{x,y,z})}
// ---------- containers shared by hoppers, droppers and the inventory screens ----------
// which slots a side may use: furnaces take input from the top, fuel from the sides and give output from below
function slotsFor(e,dir,insert){if(e.type==='furnace')return insert?(dir===3?[0]:dir===2?[]:[1]):[2];if(e.type==='brew')return insert?(dir===3?[3]:[0,1,2,4]):[0,1,2];return e.slots.map((_,i)=>i)}
function canPut(e,i,s){if(e.type==='furnace'&&i===1&&!fuelOf(s))return false;if(e.type==='furnace'&&i===2)return false;if(e.type==='brew'&&i<3&&s.id!=='potion')return false;
  if(e.type==='brew'&&i===3&&!isBrewIngredient(s))return false;if(e.type==='brew'&&i===4&&s.id!=='blaze_powder')return false;return true}
function insertInto(e,s,dir){for(const i of slotsFor(e,dir,true)){if(!canPut(e,i,s))continue;const t=e.slots[i];
    if(!t){e.slots[i]={...s,n:1};return true}if(same(t,s)&&t.n<MAXSTACK(t)){t.n++;return true}}return false}
function extractFrom(e,dir){for(const i of slotsFor(e,dir,false)){const t=e.slots[i];if(t&&t.n>0){const one={...t,n:1};t.n--;if(!t.n)e.slots[i]=null;return one}}return null}
function containerAt(x,y,z){const d=defAt(x,y,z);if(d.name==='ender_chest')return null;const e=BE.get(PK(x,y,z));return e&&e.slots?e:null}
// ---------- dispensers and droppers ----------
function dispense(x,y,z,d,s){const e=be(x,y,z,'disp',9);const full=e.slots.map((v,i)=>v?i:-1).filter(i=>i>=0);if(!full.length){snd('click',0,{x,y,z});return}
  const i=full[ri(0,full.length-1)],it=e.slots[i],[fx,fy,fz]=FRONT(s.f??0),ax=x+fx,ay=y+fy,az=z+fz,from=new THREE.Vector3(x+.5+fx*.7,y+.5+fy*.7,z+.5+fz*.7),dir=new THREE.Vector3(fx,fy+.1,fz).normalize();
  const take=()=>{it.n--;if(!it.n)e.slots[i]=null;S.dirty=true};
  if(d.name==='dropper'){const c=containerAt(ax,ay,az);if(c){if(insertInto(c,it,OPP[s.f??0]))take();return}spit();return}
  const id=it.id,ITm=ITEMS[id]||{};
  if(/arrow$/.test(id)){shootArrow(from,dir,30,{dmg:2,owner:'disp',pickup:true});take();snd('bow',0,from);return}
  if(ITm.use==='throw'){throwItem(id,from,dir,20,{owner:'disp',data:{...it}});take();return}
  if(id==='water_bucket'||id==='lava_bucket'){const h=getB(ax,ay,az);if((!h||IDEF[h].repl)&&!protectedAt(ax,ay,az)){setBlock(ax,ay,az,ITm.fluid);e.slots[i]={id:'bucket',n:1};S.dirty=true}return}
  if(id==='bucket'){const h=getB(ax,ay,az);if(FLUID[h]&&!IDEF[h].flow){const f=FLUID[h]===1?'water_bucket':'lava_bucket';setBlock(ax,ay,az,0);if(it.n===1)e.slots[i]={id:f,n:1};else{take();if(!insertInto(e,{id:f,n:1}))spawnItem({id:f,n:1},from.x,from.y,from.z)}}return}
  if(id==='bone_meal'){if(boneMeal(ax,ay,az)){take();particles(ax+.5,ay+.5,az+.5,[120,230,90],8)}return}
  if(id==='flint_and_steel'){if(getB(ax,ay,az)===0&&!protectedAt(ax,ay,az)){setBlock(ax,ay,az,'fire');it.dmg=(it.dmg||0)+1;if(it.dmg>=ITm.dur)e.slots[i]=null}return}
  if(id==='tnt'){primeTnt(ax,ay,az);take();return}
  if(ITm.mob){const m=spawnMob(ITm.mob,ax+.5,ay,az+.5);if(m)take();return}
  if(ITm.armor!=null){const pp=player.p;if(Math.abs(pp.x-ax-.5)<.8&&Math.abs(pp.z-az-.5)<.8&&pp.y<ay+1&&pp.y+1.8>ay&&!P.arm[ITm.armor]){P.arm[ITm.armor]={...it};e.slots[i]=null;hudDirty=true;return}}
  spit();
  function spit(){spawnItem({...it,n:1},from.x,from.y-.15,from.z,[fx*4+(rand()-.5),fy*4+1.5,fz*4+(rand()-.5)]).pick=.6;take();snd('click',0,from)}}
// ---------- hoppers and daylight sensors run on a slow clock ----------
function pollTick(){if(S.tick%8!==0)return;
  for(const[pk,e]of BE){if(e.type!=='hopper')continue;const[x,y,z]=UK(pk);if(!loaded(x,z))continue;const s=st(x,y,z)||{f:3};if(s.off)continue;
    // push one item out of the spout
    const[fx,fy,fz]=FRONT(s.f??3),out=containerAt(x+fx,y+fy,z+fz);
    if(out){for(let i=0;i<5;i++){const t=e.slots[i];if(!t)continue;if(insertInto(out,t,OPP[s.f??3])){t.n--;if(!t.n)e.slots[i]=null;S.dirty=true;rsAround(x+fx,y+fy,z+fz);break}}}
    // pull one item from the container above, or pick up items lying on top
    const up=containerAt(x,y+1,z);if(up){const one=extractFrom(up,3);if(one){if(!hopperTake(e,one))insertInto(up,one,3);else{S.dirty=true;rsAround(x,y+1,z)}}}
    else if(!OPQ[getB(x,y+1,z)])for(const it of ENTS){if(it.kind!=='item'||it.dead)continue;if(Math.abs(it.p.x-x-.5)<.7&&Math.abs(it.p.z-z-.5)<.7&&it.p.y>=y+.5&&it.p.y<y+1.8){const one={...it.s,n:1};if(hopperTake(e,one)){it.s.n--;if(!it.s.n)it.dead=true;S.dirty=true}break}}}
  if(S.tick%40===0)for(const[pk,s]of STATE){if(!s||!s.dd)continue;const[x,y,z]=UK(pk);if(!loaded(x,z))continue;if(!defAt(x,y,z).daylight){STATE.delete(pk);continue}
    const lv=skyOpen(x,y,z)?skyLight():0,want=s.inv?15-lv:lv;if(want!==s.p){s.p=want;redstoneUpdate(x,y,z)}}}
function hopperTake(e,one){for(let i=0;i<5;i++){const t=e.slots[i];if(t&&same(t,one)&&t.n<MAXSTACK(t)){t.n++;return true}}for(let i=0;i<5;i++)if(!e.slots[i]){e.slots[i]=one;return true}return false}
// comparators reading a container need to hear when its contents change
function rsAround(x,y,z){for(const[dx,dy,dz]of DIRS){const d=defAt(x+dx,y+dy,z+dz);if(d.comparator)rsSched(x+dx,y+dy,z+dz,1)}}
// daylight sensors are registered when placed (sv_interact.js)
function registerSensor(x,y,z){const s=st(x,y,z);if(!s||!s.dd)setSt(x,y,z,{dd:1,p:0,...(s||{})})}
