// ---------- world: block access, the edit log, buried ground, block states and entities, ticks, fluids, fire, plants, explosions ----------
// The campus tiles stay read-only on disk. Every change the player makes is an edit (tile -> voxel index -> id), saved in
// IndexedDB and re-applied whenever a tile streams in (patchTile). Remeshing is batched: a change marks chunks dirty and
// they are rebuilt once per frame, so an explosion does not ask the worker for the same chunk hundreds of times.
const EDIT=new Map(),EDIRTY=new Set();       // tileKey -> Map(index -> id)
const STATE=new Map(),BE=new Map();          // pos key -> block state / block entity
const TICKS=new Map(),TICKARR=[];            // pos key -> random-tick kind, and an array for sampling
const SCHED=new Map();                       // game tick -> [[posKey, kind]]
const UPDQ=[],UPDSET=new Set();              // pending neighbour updates
const DIRTYC=new Set();
const RULES={keepInventory:false,mobGriefing:true,doDaylightCycle:true,doWeatherCycle:true,doFireTick:true,naturalRegeneration:true,difficulty:2,protect:'landmarks'};
const W2={time:1000,day:0,rain:0,thunder:0,rainT:0,weather:'clear',weatherLeft:6000,spawn:null,seed:0,created:0};
const loaded=(x,z)=>{const k=tileKey(fl(x),fl(z));return k!==null&&tiles.has(k)};
const gb=(x,y,z)=>getB(x,y,z);
const defAt=(x,y,z)=>IDEF[getB(x,y,z)]||B.air;
const nameAt=(x,y,z)=>{const id=getB(x,y,z);return id===255?(y<=Y0?'bedrock':buried(x,y,z)):(IDEF[id]||B.air).name};
function tileIndex(x,y,z){return((((z-Z0)&255)<<8)|((x-X0)&255))*H+(y-Y0)}
// low-level write: tile buffer, worker copy, dirty chunks, edit log and slot reference counts
function rawSet(x,y,z,id){
  x=fl(x);y=fl(y);z=fl(z);const yi=y-Y0;if(yi<0||yi>=H)return false;const k=tileKey(x,z);const t=k&&tiles.get(k);if(!t)return false;
  const i=tileIndex(x,y,z),o=t[i];if(o===id)return true;t[i]=id;
  if(worker)worker.postMessage({type:'set',k,i,id});else if(local)local.note(k,i,o,id);
  let E=EDIT.get(k);if(!E)EDIT.set(k,E=new Map());const prev=E.get(i);if(prev!=null&&prev>=SLOT0&&prev<=SLOT1)SLOTREF[prev]--;
  E.set(i,id);if(id>=SLOT0&&id<=SLOT1)SLOTREF[id]++;EDIRTY.add(k);S.dirty=true;
  if(LUMT[id]||LUMT[o]){const ck=fl((x-X0)/32)+','+fl((z-Z0)/32);let L=LITNEW.get(ck);if(LUMT[id]){if(!L)LITNEW.set(ck,L=new Set());L.add(PK(x,y,z))}else if(L)L.delete(PK(x,y,z))}
  const r=(LUMT[o]||LUMT[id]||OPQ[o]!==OPQ[id]&&lightNear(x,y,z,14))?15:1;
  for(let cx=fl((x-r-X0)/32);cx<=fl((x+r-X0)/32);cx++)for(let cz=fl((z-r-Z0)/32);cz<=fl((z+r-Z0)/32);cz++)DIRTYC.add(cx+','+cz);
  return true}
function flushRemesh(){for(const key of DIRTYC){const[cx,cz]=key.split(',').map(Number);remesh(cx,cz)}DIRTYC.clear()}
function patchTile(k,buf){const E=EDIT.get(k);if(!E)return;for(const[i,id]of E)buf[i]=IDEF[id]?id:0}
// set a block by name or id, with neighbour updates; returns false if the area is not loaded
function setBlock(x,y,z,v,o={}){x=fl(x);y=fl(y);z=fl(z);if(!loaded(x,z)||y<=Y0||y>=Y0+H)return false;
  const id=typeof v==='number'?v:rid(v,o.shape);if(id<0){note('This world has run out of room for new block types. Break some unusual blocks first.',3000);return false}
  const old=getB(x,y,z);if(!rawSet(x,y,z,id))return false;const pk=PK(x,y,z);
  if(!o.keepState)STATE.delete(pk);if(o.state)STATE.set(pk,o.state);
  if(old!==id){const od=IDEF[old];if(od&&od.tick&&!(IDEF[id]&&IDEF[id].tick===od.tick))untick(pk);const nd=IDEF[id];if(nd&&nd.tick)tickOn(pk,nd.tick)}
  if(!OPQ[id]||!SOLIDT[id])expose(x,y,z);
  if(!o.quiet){update(x,y,z);for(const[dx,dy,dz]of DIRS)update(x+dx,y+dy,z+dz);observeAt(x,y,z)}
  return true}
const setName=(x,y,z,n,o)=>setBlock(x,y,z,n,o);
// ---------- buried ground: the campus export stores everything underground as one filler id (255) ----------
const GEN=[ // [block, max y, per-block chance, cluster]
  ['coal_ore',74,.013],['iron_ore',71,.009],['copper_ore',72,.007],['lapis_ore',66,.0035],['gold_ore',64,.0035],['redstone_ore',63,.007],['diamond_ore',61,.003],['emerald_ore',62,.001],
  ['ancient_debris',58,.0008],['gravel',75,.012],['granite',75,.012],['diorite',75,.012],['andesite',75,.012],['clay',70,.004]];
function buried(x,y,z){if(y<=Y0)return'bedrock';let run=0;for(let yy=y+1;yy<=y+3;yy++){if(getB(x,yy,z)===255)run++;else break}
  if(run<3)return 'dirt';
  for(let g=0;g<GEN.length;g++){const[n,my,p]=GEN[g];if(y>my)continue;const c=h3(x>>1,y>>1,z>>1,g+11);if(c<p/.55&&h3(x,y,z,g+29)<.6)return n}
  return'stone'}
function expose(x,y,z){for(const[dx,dy,dz]of DIRS){const nx=x+dx,ny=y+dy,nz=z+dz;if(ny<=Y0)continue;if(getB(nx,ny,nz)===255){const n=buried(nx,ny,nz);const id=rid(n);if(id>=0)rawSet(nx,ny,nz,id)}}}
// ---------- block states, block entities, tickables ----------
const st=(x,y,z)=>STATE.get(PK(x,y,z));
const setSt=(x,y,z,v)=>{STATE.set(PK(x,y,z),v);S.dirty=true};
function tickOn(pk,kind){if(TICKS.has(pk))return;TICKS.set(pk,TICKARR.length);TICKARR.push(pk)}
function untick(pk){const i=TICKS.get(pk);if(i==null)return;const last=TICKARR.pop();if(i<TICKARR.length){TICKARR[i]=last;TICKS.set(last,i)}TICKS.delete(pk)}
// one pending tick per (block, kind): blocks that keep rescheduling each other (fluids) cannot multiply the queue
const SCHK=new Set();
function schedule(x,y,z,delay,kind){const pk=PK(x,y,z),key=pk+kind;if(SCHK.has(key))return;SCHK.add(key);const t=S.tick+Math.max(1,delay|0);let a=SCHED.get(t);if(!a)SCHED.set(t,a=[]);a.push([pk,kind])}
function update(x,y,z){const k=PK(x,y,z);if(UPDSET.has(k))return;UPDSET.add(k);UPDQ.push(k)}
function be(x,y,z,type,size){const pk=PK(x,y,z);let e=BE.get(pk);if(!e&&type){e={type,slots:new Array(size||27).fill(null)};BE.set(pk,e);S.dirty=true}return e}
// ---------- protection ----------
let ZONES=[];
function buildZones(){ZONES=[];
  for(const v of VENUES)ZONES.push({n:v.n,b:[v.cx-v.hx-3,v.y-3,v.cz-v.hz-3,v.cx+v.hx+3,v.y+14,v.cz+v.hz+3]});
  ZONES.push({n:'the Christmas tree',b:[566,70,1174,590,110,1198]});
  for(const nm of['Administrative Block','Central Library','Knowledge Park']){const p=W.places.find(q=>q[0]===nm);if(p)ZONES.push({n:nm,b:[p[1]-14,p[2]-6,p[3]-14,p[1]+14,p[2]+40,p[3]+14]})}}
const NATURAL=d=>['dirt','sand','gravel','plant','leaves','snow','ice','ore'].includes(d.m)||/_log$|^stone$|^(granite|diorite|andesite|grass_block|water|lava)$/.test(d.name);
function protectedAt(x,y,z,forBreak){if(S.mode==='creative'||RULES.protect==='off')return null;
  for(const zn of ZONES){const b=zn.b;if(x>=b[0]&&x<=b[3]&&y>=b[1]&&y<=b[4]&&z>=b[2]&&z<=b[5])return zn.n}
  if(RULES.protect==='buildings'&&forBreak){const k=tileKey(x,z),E=EDIT.get(k);if(E&&E.has(tileIndex(x,y,z)))return null;const d=defAt(x,y,z);if(!NATURAL(d)&&getB(x,y,z)!==255)return'campus buildings'}
  return null}
// ---------- light ----------
const EMITS=new Map(); // chunk key -> emitter positions (from the mesher)
const LITNEW=new Map(); // chunk key -> light sources placed since load, known at once rather than after the remesh
function meshed(d){if(d.r&&d.r.e)EMITS.set(d.key,d.r.e)}
// block light at a cell: the brightest source within reach, minus its distance (sources are checked against the live block)
function lightNear(x,y,z,r){const cx=fl((x-X0)/32),cz=fl((z-Z0)/32);let best=0;
  const add=(bx,by,bz)=>{const L=LUMT[getB(bx,by,bz)];if(!L)return;const d=Math.abs(bx-x)+Math.abs(by-y)+Math.abs(bz-z);if(d<r)best=Math.max(best,L-d)};
  for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++){const e=EMITS.get(a+','+b);if(e)for(let i=0;i<e.length;i+=3)add(fl(e[i]),fl(e[i+1]),fl(e[i+2]));
    const n=LITNEW.get(a+','+b);if(n)for(const k of n){const[bx,by,bz]=UK(k);add(bx,by,bz)}}
  return Math.max(0,best)}
function skyOpen(x,y,z){for(let yy=fl(y)+1;yy<Y0+H;yy++){const id=getB(x,yy,z);if(id&&(OPQ[id]||FLUID[id]))return false}return true}
function skyLight(){const s=Math.sin(W2.time/24000*Math.PI*2);return Math.round(cl(4+11*smooth(-.1,.25,s)-W2.rain*3-W2.thunder*2,0,15))}
function lightAt(x,y,z){const sky=skyOpen(x,y,z)?skyLight():0;return Math.max(sky,lightNear(x,y,z,14))}
const smooth=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)};
// ---------- block updates ----------
function supportOk(d,x,y,z){const below=defAt(x,y-1,z),bn=below.name;
  switch(d.support){
    case'soil':return/^(grass_block|dirt|coarse_dirt|podzol|rooted_dirt|farmland|mud|moss_block|mycelium)$/.test(bn)||getB(x,y-1,z)===255;
    case'farmland':return bn==='farmland';
    case'sand':return/sand$/.test(bn)||(d.name==='cactus'&&bn==='cactus')||(d.name==='dead_bush'&&/dirt|terracotta/.test(bn));
    case'cane':if(bn==='sugar_cane')return true;if(!/^(grass_block|dirt|sand|red_sand|coarse_dirt|podzol|mud)$/.test(bn))return false;return HDIRS.some(([dx,,dz])=>FLUID[getB(x+dx,y-1,z+dz)]===1);
    case'floor':return SOLIDT[getB(x,y-1,z)]===1;
    case'water':return FLUID[getB(x,y-1,z)]===1;
    case'wall':return HDIRS.some(([dx,,dz])=>OPQ[getB(x+dx,y,z+dz)])||(d.name==='vine'&&OPQ[getB(x,y+1,z)])||defAt(x,y+1,z).name==='vine';
    case'any':return SOLIDT[getB(x,y-1,z)]===1||HDIRS.some(([dx,,dz])=>SOLIDT[getB(x+dx,y,z+dz)]===1);
  }return true}
function doUpdate(pk){const[x,y,z]=UK(pk);if(!loaded(x,z))return;const id=getB(x,y,z);const d=IDEF[id];if(!d||id===0)return;
  if(d.support&&!supportOk(d,x,y,z)){if(d.door)return;breakBlock(x,y,z,{drop:true,quiet:false});return}
  if(d.door){const up=st(x,y,z)?.top;const other=up?getB(x,y-1,z):getB(x,y+1,z);if(!IDEF[other]||!IDEF[other].door){setBlock(x,y,z,0)}return}
  if(d.fall&&FALLTHRU(getB(x,y-1,z))){fallBlock(x,y,z,d);return}
  if(d.powder&&DIRS.some(([dx,dy,dz])=>dy<=0&&FLUID[getB(x+dx,y+dy,z+dz)]===1)){setBlock(x,y,z,d.powder);return}
  if(d.fluid)schedule(x,y,z,d.fluid===1?5:30,'flow');
  if(d.name==='farmland'&&SOLIDT[getB(x,y+1,z)])setBlock(x,y,z,'dirt');
  if(d.name==='grass_block'&&OPQ[getB(x,y+1,z)])setBlock(x,y,z,'dirt',{quiet:true});
  if(d.fence)connect(x,y,z,d);
  if(d.fire&&FLUID[getB(x,y-1,z)]!==2&&HDIRS.concat([[0,1,0]]).some(([dx,dy,dz])=>FLUID[getB(x+dx,y+dy,z+dz)]===1))setBlock(x,y,z,0);
  if(d.wire||d.rtorch||d.repeater||d.comparator||d.lamp||d.piston||d.door||d.trapdoor||d.gate||d.tnt||d.use==='disp'||d.observer||d.use==='hopper'||d.lever||d.button||d.plate)redstoneUpdate(x,y,z);
  if(d.tnt&&poweredAt(x,y,z))primeTnt(x,y,z)}
const FALLTHRU=id=>id===0||IDEF[id]&&(IDEF[id].repl||IDEF[id].fluid)&&!SOLIDT[id];
// panes, fences and walls connect to their solid neighbours by picking a shape variant
function connect(x,y,z,d){const c=([dx,,dz])=>{const n=IDEF[getB(x+dx,y,z+dz)];return n&&(SOLIDT[getB(x+dx,y,z+dz)]&&OPQ[getB(x+dx,y,z+dz)]||n.fence===d.fence||(d.fence!=='pane'&&n.gate))};
  const ex=c([1,0,0])||c([-1,0,0]),ez=c([0,0,1])||c([0,0,-1]);const sh=ex&&ez?11:ex?9:ez?10:8;
  if(SH[getB(x,y,z)]!==sh){const id=rid(d.name,sh);if(id>=0)rawSet(x,y,z,id)}}
// ---------- breaking: drops, block entities, connected blocks ----------
function dropsFor(d,x,y,z,tool,silk,fort){if(!d)return[];
  if(silk&&d.drop!==null&&!d.noItem&&ITEMS[d.name])return[{id:d.name,n:1}];
  if(silk&&ITEMS[d.name]&&/glass|ice|leaves|grass_block|mycelium|podzol|_ore$|glowstone|sea_lantern|bookshelf|melon|clay/.test(d.name))return[{id:d.name,n:1}];
  if(tool==='shears'&&(d.m==='leaves'||d.shearDrop||d.name==='cobweb'||d.name==='vine'||/_wool$/.test(d.name)))return[{id:d.name==='cobweb'?'cobweb':d.name,n:1}];
  const out=[];
  if(d.m==='leaves'){const sap=(d.leaf||'oak')+'_sapling';if(rand()<(d.leaf==='jungle'?.025:.05)*(1+fort*.25))out.push({id:B[sap]?sap:'oak_sapling',n:1});if(rand()<.02)out.push({id:'stick',n:ri(1,2)});
    if((d.leaf==='oak'||d.leaf==='dark_oak')&&rand()<.005*(1+fort))out.push({id:'apple',n:1});return out}
  const dr=d.drop;if(dr==null)return out;
  if(typeof dr==='string')return ITEMS[dr]?[{id:dr,n:1}]:[];
  if(Array.isArray(dr)&&typeof dr[0]==='string'){out.push({id:dr[0],n:dr[1]});return out}
  for(const e of dr){const[id,a,b,p]=e;if(rand()>p)continue;let n=ri(a,b);if(d.fort&&fort){n*=Math.max(1,ri(0,fort+1))}if(n>0&&ITEMS[id])out.push({id,n})}
  return out}
function breakBlock(x,y,z,o={}){const id=getB(x,y,z);if(!id)return;const name=nameAt(x,y,z),d=B[name]||IDEF[id];const pk=PK(x,y,z);
  if(o.drop!==false){for(const s of dropsFor(d,x,y,z,o.tool,o.silk,o.fort||0))spawnItem(s,x+.5,y+.4,z+.5);
    if(o.xp!==false&&d.xp&&!o.silk)spawnXp(x+.5,y+.5,z+.5,ri(d.xp[0],d.xp[1]))}
  const e=BE.get(pk);if(e){for(const s of e.slots||[])if(s)spawnItem(s,x+.5,y+.5,z+.5);BE.delete(pk);if(S.ui&&S.ui.pk===pk)closeUI()}
  if(d.door){const top=st(x,y,z)?.top,oy=top?y-1:y+1;if(IDEF[getB(x,oy,z)]&&IDEF[getB(x,oy,z)].door)setBlock(x,oy,z,0,{quiet:true})}
  if(d.piston&&st(x,y,z)?.ext){const f=st(x,y,z).f,[fx,fy,fz]=DIRS[f];if(IDEF[getB(x+fx,y+fy,z+fz)]?.piston===3)setBlock(x+fx,y+fy,z+fz,0)}
  if(d.name==='ice'&&!o.silk&&o.byPlayer&&SOLIDT[getB(x,y-1,z)]){setBlock(x,y,z,'water');return}
  if(/_log$|_wood$|_stem$/.test(d.name))leafCheck(x,y,z);
  particles(x+.5,y+.5,z+.5,colOf(id,name),o.quiet?6:16);if(!o.silent)snd('break',d.snd,{x:x+.5,y:y+.5,z:z+.5});
  setBlock(x,y,z,0,{quiet:!!o.quiet});
  // tall plants and stacked cane/cactus/bamboo above lose their support
  const up=IDEF[getB(x,y+1,z)];if(up&&(up.support||up.grow))update(x,y+1,z);
  redstoneUpdate(x,y,z)}
function colOf(id,name){const c=id>0&&id<255&&PAL[id]?PAL[id][2]:(B[name]&&B[name].col)||guessCol(name);return c}
// ---------- falling blocks ----------
function fallBlock(x,y,z,d){const id=getB(x,y,z);setBlock(x,y,z,0,{quiet:true});update(x,y+1,z);spawnFalling(x,y,z,id,d)}
// ---------- leaves decay when no log is within 4 blocks ----------
function leafCheck(x,y,z){for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++)for(let dz=-4;dz<=4;dz++){const d=IDEF[getB(x+dx,y+dy,z+dz)];if(d&&d.m==='leaves')schedule(x+dx,y+dy,z+dz,20+ri(0,400),'decay')}}
function leafSupported(x,y,z){const seen=new Set([PK(x,y,z)]);let fr=[[x,y,z,0]];
  while(fr.length){const nf=[];for(const[a,b,c,dd]of fr){for(const[dx,dy,dz]of DIRS){const nx=a+dx,ny=b+dy,nz=c+dz,k=PK(nx,ny,nz);if(seen.has(k))continue;seen.add(k);const d=IDEF[getB(nx,ny,nz)];if(!d)continue;
    if(/_log$|_wood$/.test(d.name))return true;if(d.m==='leaves'&&dd<4)nf.push([nx,ny,nz,dd+1])}}fr=nf}return false}
// ---------- fluids: sources, flowing levels 1..7, falling water (level 8) ----------
const FLV=(x,y,z,f)=>{const id=getB(x,y,z);if(FLUID[id]!==f)return -1;const d=IDEF[id];if(!d.flow)return 0;return(st(x,y,z)?.lv)||1};
function flowTick(x,y,z){const id=getB(x,y,z),d=IDEF[id];if(!d||!d.fluid)return;const f=d.fluid,src=!d.flow,max=f===1?7:3,step=f===1?1:2;
  if(!src){ // recompute the level from neighbours; drain if nothing feeds this block
    let best=99;if(FLV(x,y+1,z,f)>=0)best=0;else for(const[dx,,dz]of HDIRS){const l=FLV(x+dx,y,z+dz,f);if(l>=0&&l<8)best=Math.min(best,l+step)}
    // two sources beside water on a solid floor make a new source
    if(f===1){let n=0;for(const[dx,,dz]of HDIRS)if(FLV(x+dx,y,z+dz,1)===0)n++;if(n>=2&&(SOLIDT[getB(x,y-1,z)]||FLV(x,y-1,z,1)===0)){setBlock(x,y,z,'water');return}}
    if(best>max){setBlock(x,y,z,0);return}const cur=FLV(x,y,z,f);const nl=FLV(x,y+1,z,f)>=0?8:best;if(nl!==cur){setSt(x,y,z,{lv:nl});schedule(x,y,z,f===1?5:30,'flow');
      for(const[dx,dy,dz]of DIRS)if(dy<=0&&FLUID[getB(x+dx,y+dy,z+dz)]===f&&IDEF[getB(x+dx,y+dy,z+dz)].flow)schedule(x+dx,y+dy,z+dz,f===1?5:30,'flow')}}
  const lv=FLV(x,y,z,f);
  // lava meeting water
  for(const[dx,dy,dz]of DIRS){const n=getB(x+dx,y+dy,z+dz);if(f===2&&FLUID[n]===1&&dy>=0){setBlock(x,y,z,src?'obsidian':'cobblestone');snd('fizz',0,{x,y,z});return}}
  const below=getB(x,y-1,z);
  if(FALLTHRU(below)&&FLUID[below]!==f){if(FLUID[below]===2&&f===1){setBlock(x,y-1,z,'stone');snd('fizz',0,{x,y,z});return}
    if(below&&IDEF[below].drop!==null&&!IDEF[below].fluid)breakBlock(x,y-1,z,{silent:true});setBlock(x,y-1,z,f===1?'flowing_water':'flowing_lava',{state:{lv:8}});return}
  // it cannot fall any further (solid ground or more of the same fluid below), so it spreads sideways
  if(lv>=0&&(lv===8?step:lv+step)<=max&&!(lv===8&&FLV(x,y-1,z,f)>0)){const nl=lv===8?step:lv+step;
    for(const[dx,,dz]of HDIRS){const nx=x+dx,nz=z+dz,n=getB(nx,y,nz);if(!loaded(nx,nz))continue;
      if(FLUID[n]===f){const l=FLV(nx,y,nz,f);if(l>0&&l<8&&l>nl){setSt(nx,y,nz,{lv:nl});schedule(nx,y,nz,f===1?5:30,'flow')}continue}
      if(FLUID[n]&&FLUID[n]!==f){setBlock(nx,y,nz,f===2?'cobblestone':(IDEF[n].flow?'cobblestone':'obsidian'));continue}
      if(!FALLTHRU(n))continue;if(protectedAt(nx,y,nz))continue;
      if(n&&IDEF[n].drop!==null)breakBlock(nx,y,nz,{silent:true});
      setBlock(nx,y,nz,f===1?'flowing_water':'flowing_lava',{state:{lv:nl}})}}
  if(f===2&&RULES.doFireTick&&rand()<.1){const[dx,dz]=[ri(-1,1),ri(-1,1)];const fx=x+dx,fz=z+dz,fy=y+ri(0,1);if(getB(fx,fy,fz)===0&&flamNear(fx,fy,fz))setBlock(fx,fy,fz,'fire')}}
function flowVec(x,y,z){const f=FLUID[getB(x,y,z)];if(!f)return null;const l=FLV(x,y,z,f);let vx=0,vz=0;if(l<=0)return null;
  for(const[dx,,dz]of HDIRS){const n=FLV(x+dx,y,z+dz,f);if(n<0){if(FALLTHRU(getB(x+dx,y,z+dz))){vx+=dx*2;vz+=dz*2}continue}const dl=n-(l===8?0:l);vx+=dx*dl;vz+=dz*dl}
  const L=Math.hypot(vx,vz);return L?[vx/L,vz/L]:null}
// ---------- fire ----------
const flam=id=>{const d=IDEF[id];return d&&d.flam?d.flam:0};
const flamNear=(x,y,z)=>DIRS.some(([dx,dy,dz])=>flam(getB(x+dx,y+dy,z+dz))>0);
let fireCount=0;
function fireTick(x,y,z){const d=defAt(x,y,z);if(!d.fire)return;const s=st(x,y,z)||{age:0};s.age++;STATE.set(PK(x,y,z),s);
  const eternal=/netherrack|magma/.test(nameAt(x,y-1,z));
  if((W2.rain>.5&&skyOpen(x,y,z)&&rand()<.6)||(!eternal&&!flamNear(x,y,z)&&(s.age>3||!SOLIDT[getB(x,y-1,z)]))||(!eternal&&s.age>25)){setBlock(x,y,z,0);return}
  if(RULES.doFireTick&&fireCount<64)for(const[dx,dy,dz]of DIRS){const nx=x+dx,ny=y+dy,nz=z+dz,n=getB(nx,ny,nz),fv=flam(n);if(!fv)continue;
    if(rand()*300<fv&&!protectedAt(nx,ny,nz)){if(IDEF[n].tnt){setBlock(nx,ny,nz,0);primeTnt(nx,ny,nz);continue}setBlock(nx,ny,nz,rand()<.5?'fire':0)}}
  if(RULES.doFireTick&&fireCount<64&&rand()<.4){const nx=x+ri(-1,1),ny=y+ri(-1,2),nz=z+ri(-1,1);if(getB(nx,ny,nz)===0&&flamNear(nx,ny,nz)&&!protectedAt(nx,ny,nz))setBlock(nx,ny,nz,'fire')}
  schedule(x,y,z,30+ri(0,10),'fire')}
// ---------- random ticks: crops, saplings, grass, farmland, mushrooms, cane and cactus ----------
function hydrated(x,y,z){for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)for(let dy=0;dy<=1;dy++)if(FLUID[getB(x+dx,y+dy,z+dz)]===1)return true;return W2.rain>.5&&skyOpen(x,y,z)}
function growCrop(x,y,z,d,steps=1){if(d.ripe)return false;const s=st(x,y,z)||{g:0};s.g+=steps;if(s.g>=3){setBlock(x,y,z,d.crop+'_ripe');particles(x+.5,y+.5,z+.5,[120,220,80],8)}else setSt(x,y,z,s);return true}
function randomTick(pk){const[x,y,z]=UK(pk);if(!loaded(x,z))return;const d=defAt(x,y,z);if(!d.tick){untick(pk);return}
  switch(d.tick){
    case'crop':{if(lightAt(x,y+1,z)<9)break;const wet=st(x,y-1,z)?.wet||hydrated(x,y-1,z);if(rand()<(wet?.5:.2))growCrop(x,y,z,d);break}
    case'stem':{const s=st(x,y,z)||{g:0};if(s.g<3){s.g++;setSt(x,y,z,s);break}const[dx,,dz]=HDIRS[ri(0,3)];const fx=x+dx,fz=z+dz;
      if(getB(fx,y,fz)===0&&/dirt|grass_block|farmland/.test(nameAt(fx,y-1,fz))&&!HDIRS.some(([a,,b])=>defAt(x+a,y,z+b).name===d.fruit))setBlock(fx,y,fz,d.fruit);break}
    case'sapling':if(lightAt(x,y+1,z)>=9&&rand()<.15)growTree(x,y,z,d.sapling);break;
    case'farmland':{const wet=hydrated(x,y,z);setSt(x,y,z,{wet});if(!wet&&!defAt(x,y+1,z).crop&&rand()<.3)setBlock(x,y,z,'dirt');break}
    case'grass':if(OPQ[getB(x,y+1,z)]){setBlock(x,y,z,'dirt');break}spreadGrass(x,y,z);break;
    case'dirt':break;
    case'mushroom':if(lightAt(x,y,z)<13&&rand()<.04){const nx=x+ri(-2,2),nz=z+ri(-2,2);if(getB(nx,y,nz)===0&&SOLIDT[getB(nx,y-1,nz)])setBlock(nx,y,nz,d.name)}break;
    case'berry':{const s=st(x,y,z)||{g:0};if(s.g<3){s.g++;setSt(x,y,z,s)}break}
    case'leaves':break;
    case'fire':fireTick(x,y,z);break;
  }
  if(d.grow==='tall'&&getB(x,y+1,z)===0){let h=1;while(defAt(x,y-h,z).name===d.name)h++;if(h<3&&rand()<.25&&supportOk(d,x,y+1,z))setBlock(x,y+1,z,d.name)}}
function spreadGrass(x,y,z){for(let i=0;i<2;i++){const nx=x+ri(-1,1),ny=y+ri(-2,2),nz=z+ri(-1,1);if(nameAt(nx,ny,nz)==='dirt'&&getB(nx,ny,nz)!==255&&!OPQ[getB(nx,ny+1,nz)]&&lightAt(nx,ny+1,nz)>=9)setBlock(nx,ny,nz,'grass_block',{quiet:true})}}
// grass needs no tick registration for the campus lawns: the dirt the player uncovers next to grass is registered instead
function noteDirt(x,y,z){const pk=PK(x,y,z);if(nameAt(x,y,z)==='dirt'&&HDIRS.some(([dx,,dz])=>nameAt(x+dx,y,z+dz)==='grass_block'||nameAt(x+dx,y-1,z+dz)==='grass_block'||nameAt(x+dx,y+1,z+dz)==='grass_block'))schedule(x,y,z,200+ri(0,1200),'grassy')}
// ---------- trees ----------
const TREE={oak:['oak_log','oak_leaves',4,6,'blob'],birch:['birch_log','birch_leaves',5,7,'blob'],spruce:['spruce_log','spruce_leaves',6,8,'cone'],jungle:['jungle_log','jungle_leaves',7,10,'blob'],
  acacia:['acacia_log','acacia_leaves',5,6,'flat'],dark_oak:['dark_oak_log','dark_oak_leaves',5,7,'wide'],cherry:['cherry_log','cherry_leaves',4,6,'wide'],mangrove:['mangrove_log','mangrove_leaves',5,7,'blob']};
function growTree(x,y,z,kind){const T=TREE[kind]||TREE.oak,h=ri(T[2],T[3]);
  for(let i=1;i<=h+1;i++){const id=getB(x,y+i,z);if(id&&!(IDEF[id]&&IDEF[id].repl))return false}
  const L=[],put=(a,b,c)=>{const id=getB(a,b,c);if(id===0||(IDEF[id]&&IDEF[id].repl&&!IDEF[id].fluid))L.push([a,b,c])};
  const top=y+h;
  if(T[4]==='cone'){for(let yy=y+2;yy<=top+1;yy++){const r=Math.max(0,Math.round((top+1-yy)*.45))+((top-yy)%2?1:0);for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(Math.abs(dx)+Math.abs(dz)<=r+1)put(x+dx,yy,z+dz)}}
  else if(T[4]==='flat'){for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)if(Math.abs(dx)+Math.abs(dz)<=4){put(x+dx,top,z+dz);if(Math.abs(dx)+Math.abs(dz)<=2)put(x+dx,top+1,z+dz)}}
  else{const r=T[4]==='wide'?3:2;for(let yy=top-2;yy<=top+1;yy++){const rr=yy>top-1?r-1:r;for(let dx=-rr;dx<=rr;dx++)for(let dz=-rr;dz<=rr;dz++){if(Math.abs(dx)===rr&&Math.abs(dz)===rr&&(yy>top-1||rand()<.5))continue;put(x+dx,yy,z+dz)}}}
  setBlock(x,y,z,T[0],{quiet:true});for(let i=1;i<h;i++)setBlock(x,y+i,z,T[0],{quiet:true});
  for(const[a,b,c]of L)if(getB(a,b,c)===0||IDEF[getB(a,b,c)].repl)setBlock(a,b,c,T[1],{quiet:true});
  snd('place','plant',{x,y,z});return true}
// ---------- explosions: rays through the blocks, stopped by blast resistance ----------
function explode(x,y,z,power,o={}){snd('explode',0,{x,y,z});particles(x,y,z,[70,70,70],40,6);particles(x,y,z,[250,200,120],20,4);shake(cl(1-Math.hypot(player.p.x-x,player.p.z-z)/24,0,1)*1.2);
  const grief=o.grief!==false&&(o.byMob?RULES.mobGriefing:true),hit=new Set();
  if(grief){for(let i=0;i<420;i++){let dx=rand()*2-1,dy=rand()*2-1,dz=rand()*2-1;const l=Math.hypot(dx,dy,dz);if(l>1||l<.1)continue;dx/=l;dy/=l;dz/=l;
    let I=power*(.7+rand()*.6),px=x,py=y,pz=z;
    while(I>0){const bx=fl(px),by=fl(py),bz=fl(pz),id=getB(bx,by,bz);if(by<=Y0)break;if(id){const d=id===255?B.stone:IDEF[id];if(!d)break;I-=(d.blast+.3)*.3;if(I>0&&!d.fluid&&d.hard>=0)hit.add(PK(bx,by,bz))}
      px+=dx*.3;py+=dy*.3;pz+=dz*.3;I-=.225}}}
  for(const k of hit){const[bx,by,bz]=UK(k);if(protectedAt(bx,by,bz,true))continue;const id=getB(bx,by,bz);if(!id)continue;const d=IDEF[id];
    if(d&&d.tnt){setBlock(bx,by,bz,0,{quiet:true});primeTnt(bx,by,bz,ri(10,30));continue}
    const drop=o.byMob?rand()<1/power:true;breakBlock(bx,by,bz,{drop,quiet:true,silent:true,xp:false})}
  for(const k of hit){const[bx,by,bz]=UK(k);for(const[dx,dy,dz]of DIRS)update(bx+dx,by+dy,bz+dz)}
  if(o.fire)for(const k of hit)if(rand()<.33){const[bx,by,bz]=UK(k);if(getB(bx,by,bz)===0&&SOLIDT[getB(bx,by-1,bz)])setBlock(bx,by,bz,'fire')}
  // entities: damage by distance and exposure
  const R=power*2;for(const e of [PLAYER_ENT(),...ENTS]){if(!e||e.dead)continue;const ex=e.p.x,ey=e.p.y+(e.h||1.8)/2,ez=e.p.z,dd=Math.hypot(ex-x,ey-y,ez-z);if(dd>R)continue;
    const imp=(1-dd/R)*exposure(x,y,z,e);const dmg=Math.floor((imp*imp+imp)/2*7*power+1);const kx=(ex-x)/(dd||1),ky=(ey-y)/(dd||1)+.3,kz=(ez-z)/(dd||1);
    if(e.isPlayer)hurtPlayer(dmg,'explosion',{kb:[kx*imp*1.2,ky*imp,kz*imp*1.2],blast:1});else if(e.kind==='item'){if(rand()<.5)e.dead=true}else damageEnt(e,dmg,{kb:[kx*imp,ky*imp,kz*imp],src:o.src})}}
function exposure(x,y,z,e){let ok=0,n=0;for(const oy of[.1,.9])for(const ox of[-.3,.3]){n++;if(!rayBlocked(x,y,z,e.p.x+ox,e.p.y+(e.h||1.8)*oy,e.p.z))ok++}return ok/n}
function rayBlocked(x0,y0,z0,x1,y1,z1){const d=Math.hypot(x1-x0,y1-y0,z1-z0),n=Math.ceil(d/.3);for(let i=1;i<n;i++){const t=i/n,id=getB(x0+(x1-x0)*t,y0+(y1-y0)*t,z0+(z1-z0)*t);if(id&&OPQ[id])return true}return false}
// ---------- time, sky and weather ----------
const lerpC=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const hexC=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
let flashT=0;
function applySky(){const T0=TIMES[0],T1=TIMES[1],T2=TIMES[2];const a=W2.time/24000*Math.PI*2,sy=Math.sin(a),sx=Math.cos(a);
  const dF=smooth(-.08,.3,sy),tw=(1-smooth(0,.38,Math.abs(sy)))*smooth(-.32,-.04,sy),nF=1-smooth(-.25,.02,sy);
  const mix=k=>{let v=lerpC(T2[k],T0[k],dF);return lerpC(v,T1[k],tw*.9)};
  const mixH=k=>{let v=lerpC(hexC(T2[k]),hexC(T0[k]),dF);return lerpC(v,hexC(T1[k]),tw*.9)};
  const wet=1-W2.rain*.3-W2.thunder*.25,grey=W2.rain*.55;
  let sc=mix('sunCol'),am=mix('amb'),li=mix('light'),top=mixH('top'),hor=mixH('hor'),cc=mix('cloud');
  const gr=c=>{const m=(c[0]+c[1]+c[2])/3;return lerpC(c,[m,m,m],grey).map(v=>v*wet)};
  sc=gr(sc);top=gr(top);hor=gr(hor);cc=gr(cc);am=am.map(v=>v*(1-W2.rain*.15));
  if(flashT>0){const f=Math.min(1,flashT*4);sc=sc.map(v=>v+f*1.2);am=am.map(v=>v+f*.8);top=top.map(v=>v+f*.5);hor=hor.map(v=>v+f*.5)}
  const night=sy<-.02;const dir=night?[-sx*.9,-sy,-.32]:[sx*.9,Math.max(sy,.02),.32];
  U.sunDir.value.set(...dir).normalize();U.sunCol.value.setRGB(...sc);U.ambCol.value.setRGB(...am);U.light.value.setRGB(...li);
  U.skyTop.value.setRGB(...top);U.skyHor.value.setRGB(...hor);U.fogc.value.setRGB(...hor);renderer.setClearColor(U.fogc.value);U.cloudCol.value.setRGB(...cc);
  U.lamp.value=lerp(lerp(T2.lamp,T0.lamp,dF),T1.lamp,tw*.9);U.stars.value=nF*(1-W2.rain);U.moon.value=night?1:0;
  U.blk.value=1-.55*dF;const rf=1-W2.rain*.35;U.fogn.value=R*.55*rf;U.fogf.value=R*(1-W2.rain*.15);
  glowMat.opacity=U.lamp.value;glowMat.visible=U.lamp.value>0;if(typeof glowMatF!=='undefined'){glowMatF.opacity=Math.min(1,U.lamp.value*1.15);glowMatF.visible=U.lamp.value>0}
  const sg=lerp(lerp(T2.sign,T0.sign,dF),T1.sign,tw);for(const m of signMats)m.color.setScalar(sg);
  if(typeof ovMats!=='undefined'){const ov=lerp(.58,1,dF);for(const m of ovMats)m.color.setScalar(ov)}
  tod=dF>.6?0:nF>.6?2:1}
function stepWeather(){if(RULES.doWeatherCycle){W2.weatherLeft--;if(W2.weatherLeft<=0){
    if(W2.weather==='clear'){W2.weather=rand()<.3?'thunder':'rain';W2.weatherLeft=ri(3600,9000)}else{W2.weather='clear';W2.weatherLeft=ri(9000,30000)}}}
  const tr=W2.weather==='clear'?0:1,tt=W2.weather==='thunder'?1:0;W2.rain+=(tr-W2.rain)*.01;W2.thunder+=(tt-W2.thunder)*.01;
  if(W2.thunder>.6&&rand()<1/(20*12))lightning()}
function lightning(){const a=rand()*6.28,d=16+rand()*80;const x=fl(player.p.x+Math.cos(a)*d),z=fl(player.p.z+Math.sin(a)*d);if(!loaded(x,z))return;
  let y=Y0+H-1;while(y>Y0&&!SOLIDT[getB(x,y,z)]&&!FLUID[getB(x,y,z)])y--;y++;
  boltFx(x+.5,y,z+.5);flashT=.35;setTimeout(()=>{if(S.on)snd('thunder',0)},Math.min(2500,d*9));
  if(RULES.doFireTick&&getB(x,y,z)===0&&!protectedAt(x,y,z)&&SOLIDT[getB(x,y-1,z)])setBlock(x,y,z,'fire');
  for(const e of[PLAYER_ENT(),...ENTS]){if(!e||e.dead)continue;if(Math.hypot(e.p.x-x-.5,e.p.z-z-.5)<3&&Math.abs(e.p.y-y)<4){if(e.isPlayer)hurtPlayer(5,'lightning',{fire:8});else{damageEnt(e,5,{});e.fire=8}}}}
// ---------- the world tick (20 per second of game time) ----------
function worldTick(){S.tick++;
  if(RULES.doDaylightCycle){W2.time+=1;if(W2.time>=24000){W2.time-=24000;W2.day++}}
  if(flashT>0)flashT-=DT;
  stepWeather();
  const due=SCHED.get(S.tick);if(due){SCHED.delete(S.tick);for(const[pk,kind]of due){SCHK.delete(pk+kind);const[x,y,z]=UK(pk);if(!loaded(x,z))continue;
    if(kind==='flow')flowTick(x,y,z);else if(kind==='fire')fireTick(x,y,z);else if(kind==='decay'){const d=defAt(x,y,z);if(d.m==='leaves'&&!st(x,y,z)?.placed&&!leafSupported(x,y,z))breakBlock(x,y,z,{drop:true,quiet:true,silent:true})}
    else if(kind==='grassy'){if(nameAt(x,y,z)==='dirt'&&!OPQ[getB(x,y+1,z)])setBlock(x,y,z,'grass_block',{quiet:true})}
    else if(kind==='rs')redstoneTick(x,y,z);else if(kind==='btn')buttonOff(x,y,z)}}
  let n=0;while(UPDQ.length&&n<600){const k=UPDQ.shift();UPDSET.delete(k);doUpdate(k);n++}
  // random ticks: on average every ~68 s per block, like the original game
  const N=TICKARR.length;if(N){let m=N/1366;let c=Math.floor(m)+(rand()<m%1?1:0);while(c-->0)randomTick(TICKARR[ri(0,N-1)])}
  fireCount=0;}
// ---------- IndexedDB: the world, block entities, entities and the player survive a refresh ----------
const DBN='nita-survival',DBV=1;let db=null;
function idb(){return new Promise((res,rej)=>{if(db)return res(db);const r=indexedDB.open(DBN,DBV);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{db=r.result;db.onversionchange=()=>{db.close();db=null};res(db)};r.onerror=()=>rej(r.error)})}
async function dbGet(k){const d=await idb();return new Promise((res,rej)=>{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function dbPutMany(list){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite'),s=t.objectStore('kv');for(const[k,v]of list){if(v===undefined)s.delete(k);else s.put(v,k)}t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
async function dbClear(){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').clear();t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
async function dbKeys(){const d=await idb();return new Promise((res,rej)=>{const r=d.transaction('kv').objectStore('kv').getAllKeys();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
let saving=null,lastSave=0;
// saves run one at a time; a forced save requested during an autosave waits for it and then saves again
async function saveWorld(force){if(!S.on||!S.ready)return;if(saving){if(!force)return;await saving.catch(()=>{});return saveWorld(true)}
  if(!force&&!S.dirty&&performance.now()-lastSave<20000)return;
  saving=writeWorld();try{await saving}finally{saving=null}}
async function writeWorld(){const keys=[...EDIRTY];S.dirty=false;
  try{const list=[];
    list.push(['meta',{v:1,time:W2.time,day:W2.day,weather:W2.weather,weatherLeft:W2.weatherLeft,rain:W2.rain,thunder:W2.thunder,spawn:W2.spawn,seed:W2.seed,created:W2.created,
      rules:RULES,tick:S.tick,slots:[...RID.entries()].filter(([k,id])=>id>=SLOT0&&id<=SLOT1&&k.includes('@')).map(([k,id])=>[id,PAL[id][0],PAL[id][1]])}]);
    for(const k of EDIRTY){const E=EDIT.get(k);const I=new Uint32Array(E.size),V=new Uint8Array(E.size);let j=0;for(const[i,v]of E){I[j]=i;V[j++]=v}list.push(['edits:'+k,{i:I,v:V}])}
    EDIRTY.clear();
    list.push(['states',[...STATE.entries()]]);list.push(['bents',[...BE.entries()]]);list.push(['ticks',[...TICKS.keys()]]);
    list.push(['sched',[...SCHED.entries()].map(([t,a])=>[t-S.tick,a])]);
    list.push(['ents',saveEnts()]);list.push(['player:'+S.mode,savePlayer()]);list.push(['player:last',S.mode]);
    await dbPutMany(list);lastSave=performance.now()}
  catch(e){for(const k of keys)EDIRTY.add(k);S.dirty=true;console.warn('save failed',e)}}
async function loadWorld(){const meta=await dbGet('meta');if(!meta)return false;
  Object.assign(RULES,meta.rules||{});Object.assign(W2,{time:meta.time,day:meta.day,weather:meta.weather,weatherLeft:meta.weatherLeft,rain:meta.rain||0,thunder:meta.thunder||0,spawn:meta.spawn,seed:meta.seed,created:meta.created});
  S.tick=meta.tick||0;
  for(const[id,name,shape]of meta.slots||[]){if(!B[name])continue;const i=FREE.indexOf(id);if(i>=0)FREE.splice(i,1);IDEF[id]=B[name];RID.set(name+'@'+shape,id);PAL[id]=[name,shape,[...(B[name].col||guessCol(name)),1]];definePalette(id)}
  for(const k of await dbKeys()){if(!String(k).startsWith('edits:'))continue;const r=await dbGet(k),E=new Map();for(let j=0;j<r.i.length;j++){E.set(r.i[j],r.v[j]);if(r.v[j]>=SLOT0&&r.v[j]<=SLOT1)SLOTREF[r.v[j]]++}EDIT.set(k.slice(6),E)}
  for(const[k,v]of(await dbGet('states'))||[])STATE.set(k,v);for(const[k,v]of(await dbGet('bents'))||[])BE.set(k,v);
  for(const k of(await dbGet('ticks'))||[])tickOn(k);
  for(const[dt,a]of(await dbGet('sched'))||[]){SCHED.set(S.tick+Math.max(1,dt),a);for(const[pk,kind]of a)SCHK.add(pk+kind)}
  S.savedEnts=(await dbGet('ents'))||[];
  return true}
function gcSlots(){for(let id=SLOT0;id<=SLOT1;id++)if(IDEF[id]&&SLOTREF[id]<=0&&!FREE.includes(id))releaseSlot(id)}
