// ---------- mobs: data-driven registry, blocky models, A* pathfinding, AI, spawning, combat ----------
// Models are original box figures in 1/16-block units. Each part is [name, pivot [x,y,z], boxes [[x0,y0,z0,x1,y1,z1,colour]...]], boxes relative to the pivot.
const Q4=(x,z,c,h=12,w=4)=>[['leg'+x,[0,h,0],[[-w/2,-h,-w/2,w/2,0,w/2,c]]]];
function quad(c,y,dx,dz,w=4){return[['leg0',[-dx,y,-dz],[[-w/2,-y,-w/2,w/2,0,w/2,c]]],['leg1',[dx,y,-dz],[[-w/2,-y,-w/2,w/2,0,w/2,c]]],['leg2',[-dx,y,dz],[[-w/2,-y,-w/2,w/2,0,w/2,c]]],['leg3',[dx,y,dz],[[-w/2,-y,-w/2,w/2,0,w/2,c]]]]}
function humanoid(skin,shirt,pants,o={}){const aw=o.thin?2:4,lw=o.thin?2:4;return[
  ['head',[0,24,0],[[-4,0,-4,4,8,4,skin],[-3,3,-4.1,-1,4,-4,o.eye||0x222222],[1,3,-4.1,3,4,-4,o.eye||0x222222],...(o.hat||[])]],
  ['body',[0,12,0],[[-4,0,-2,4,12,2,shirt]]],
  ['arm0',[-4-aw/2,22,0],[[-aw/2,-12,-aw/2,aw/2,2,aw/2,o.arm||skin],...(o.sleeve?[[-aw/2-.01,-4,-aw/2-.01,aw/2+.01,2,aw/2+.01,shirt]]:[])]],
  ['arm1',[4+aw/2,22,0],[[-aw/2,-12,-aw/2,aw/2,2,aw/2,o.arm||skin],...(o.sleeve?[[-aw/2-.01,-4,-aw/2-.01,aw/2+.01,2,aw/2+.01,shirt]]:[]),...(o.hand||[])]],
  ['leg0',[-lw/2,12,0],[[-lw/2,-12,-lw/2,lw/2,0,lw/2,pants]]],['leg1',[lw/2,12,0],[[-lw/2,-12,-lw/2,lw/2,0,lw/2,pants]]]]}
const MOBS={
  cow:{n:'Cow',hp:10,spd:2,w:.9,h:1.4,ai:'passive',snd:'cow',drops:[['beef',1,3],['leather',0,2]],xp:[1,3],food:['wheat'],grp:[2,4],spawn:'grass',col:0x4a3222,
    parts:[['body',[0,12,0],[[-6,0,-9,6,10,9,0x4a3222],[-6.05,3,-2,6.05,9,4,0xe8e4dc],[-3,-1,2,3,0,5,0xe8a0a0]]],['head',[0,16,-9],[[-4,-4,-6,4,4,0,0x4a3222],[-3,-4,-7,3,-1,-6,0xd8b8a0],[-5,2,-4,-4,5,-3,0xdddddd],[4,2,-4,5,5,-3,0xdddddd],[-3,1,-6.1,-1,2,-6,0x111111],[1,1,-6.1,3,2,-6,0x111111]]],...quad(0x3a2618,12,4,6)]},
  pig:{n:'Pig',hp:10,spd:2,w:.9,h:.9,ai:'passive',snd:'pig',drops:[['porkchop',1,3]],xp:[1,3],food:['carrot','potato','beetroot'],grp:[2,4],spawn:'grass',col:0xf0a0a0,
    parts:[['body',[0,6,0],[[-5,0,-8,5,8,8,0xf0a0a0]]],['head',[0,10,-8],[[-4,-4,-8,4,4,0,0xf0a8a8],[-2,-3,-9,2,0,-8,0xe58585],[-3,0,-8.1,-1,1,-8,0x222222],[1,0,-8.1,3,1,-8,0x222222]]],...quad(0xe89898,6,3,5)]},
  sheep:{n:'Sheep',hp:8,spd:2,w:.9,h:1.3,ai:'passive',snd:'sheep',drops:[['mutton',1,2]],wool:1,xp:[1,3],food:['wheat'],grp:[2,4],spawn:'grass',col:0xe8e8e8,
    parts:[['body',[0,12,0],[[-4,0,-8,4,6,8,0xd8c8b8],[-5,-1,-9,5,8,9,'wool']]],['head',[0,16,-8],[[-3,-3,-8,3,3,0,0xd8c8b8],[-3.5,0,-6,3.5,3.5,-1,'wool'],[-2,0,-8.1,-1,1,-8,0x111111],[1,0,-8.1,2,1,-8,0x111111]]],...quad(0xd8c8b8,12,3,6)]},
  chicken:{n:'Chicken',hp:4,spd:2,w:.4,h:.7,ai:'passive',snd:'chicken',drops:[['chicken',1,1],['feather',0,2]],xp:[1,3],food:['wheat_seeds','beetroot_seeds','melon_seeds','pumpkin_seeds'],grp:[2,4],spawn:'grass',flutter:1,col:0xf4f4f4,
    parts:[['body',[0,5,0],[[-3,0,-4,3,6,4,0xf4f4f4]]],['head',[0,9,-4],[[-2,0,-2,2,6,1,0xf4f4f4],[-2,2,-4,2,4,-2,0xf0b030],[-1,0,-3,1,2,-2,0xd02020],[-2,4,-2.1,-1,5,-2,0x111111],[1,4,-2.1,2,5,-2,0x111111]]],
      ['arm0',[-3,9,0],[[-1,-4,-3,0,0,3,0xeeeeee]]],['arm1',[3,9,0],[[0,-4,-3,1,0,3,0xeeeeee]]],['leg0',[-1.5,5,1],[[-.5,-5,-.5,.5,0,.5,0xf0b030]]],['leg1',[1.5,5,1],[[-.5,-5,-.5,.5,0,.5,0xf0b030]]]]},
  rabbit:{n:'Rabbit',hp:3,spd:3,w:.4,h:.5,ai:'passive',snd:'rabbit',drops:[['rabbit',0,1],['rabbit_hide',0,1],['rabbit_foot',0,1,.1]],xp:[1,3],food:['carrot','golden_carrot','dandelion'],grp:[2,3],spawn:'grass',hop:1,shy:1,col:0x9a7a5a,
    parts:[['body',[0,4,0],[[-2.5,0,-4,2.5,5,4,0x9a7a5a],[-1,2,4,1,4,5.5,0xeeeeee]]],['head',[0,7,-4],[[-2,-1,-4,2,3,0,0x9a7a5a],[-2,3,-2,-1,8,-1,0x9a7a5a],[1,3,-2,2,8,-1,0x9a7a5a],[-1.5,1,-4.1,-.5,2,-4,0x111111],[.5,1,-4.1,1.5,2,-4,0x111111]]],...quad(0x8a6a4a,3,1.5,3,2)]},
  horse:{n:'Horse',hp:22,spd:3,w:1.3,h:1.6,ai:'passive',snd:'horse',drops:[['leather',0,2]],xp:[1,3],food:['apple','wheat','golden_carrot','hay_block'],grp:[2,4],spawn:'grass',col:0x8a5a30,
    parts:[['body',[0,13,0],[[-5,0,-10,5,10,11,0x8a5a30],[-1,5,11,1,10,15,0x2a1a10]]],['head',[0,20,-10],[[-3,-2,-4,3,6,2,0x8a5a30],[-2.5,0,-11,2.5,4,-4,0x8a5a30],[-1,6,-1,1,9,3,0x2a1a10],[-3.1,3,-8,-3,4,-7,0x111111],[3,3,-8,3.1,4,-7,0x111111]]],...quad(0x7a4a28,13,3.5,8)]},
  wolf:{n:'Wolf',hp:8,spd:3,w:.6,h:.85,ai:'wolf',snd:'wolf',drops:[],xp:[1,3],tameWith:'bone',dmg:4,grp:[1,3],spawn:'grass',rare:.25,col:0xcfcfcf,
    parts:[['body',[0,7,0],[[-3,0,-5,3,6,5,0xcfcfcf],[-3.5,1,-6,3.5,7,-1,0xbfbfbf],[-1,3,5,1,5,11,0xcfcfcf]]],['head',[0,10,-6],[[-3,-3,-4,3,3,0,0xcfcfcf],[-1.5,-3,-7,1.5,0,-4,0xbfbfbf],[-3,3,-2,-1,5,-1,0xcfcfcf],[1,3,-2,3,5,-1,0xcfcfcf],[-2,0,-4.1,-1,1,-4,0x111111],[1,0,-4.1,2,1,-4,0x111111],[-3.05,-2,-2,3.05,-1,0,'collar']]],...quad(0xc0c0c0,7,1.5,3.5,2)]},
  cat:{n:'Cat',hp:10,spd:3,w:.6,h:.7,ai:'cat',snd:'cat',drops:[['string',0,2]],xp:[1,3],tameWith:'cod',tameAlt:'salmon',grp:[1,1],spawn:'grass',rare:.2,shy:1,col:0xd9963a,
    parts:[['body',[0,6,0],[[-2,0,-8,2,4,8,0xd9963a],[-.5,2,8,.5,3,16,0xd9963a]]],['head',[0,8,-8],[[-2.5,-2,-4,2.5,2,0,0xd9963a],[-2,2,-2,-1,3,-1,0xd9963a],[1,2,-2,2,3,-1,0xd9963a],[-1.5,0,-4.1,-.5,1,-4,0x2a7a2a],[.5,0,-4.1,1.5,1,-4,0x2a7a2a]]],...quad(0xc9862a,6,1,6,2)]},
  zombie:{n:'Zombie',hp:20,spd:2.3,w:.6,h:1.95,ai:'melee',snd:'zombie',dmg:3,undead:1,burns:1,drops:[['rotten_flesh',0,2],['iron_ingot',1,1,.025],['carrot',1,1,.025],['potato',1,1,.025],['chainmail_helmet',1,1,.01]],xp:[5,5],hostile:1,grp:[1,4],armsUp:1,col:0x4f8a3a,
    parts:humanoid(0x4f8a3a,0x2a8a9a,0x3a3a8a,{sleeve:1})},
  drowned:{n:'Drowned',hp:20,spd:2,w:.6,h:1.95,ai:'melee',snd:'drowned',dmg:3,undead:1,swim:1,drops:[['rotten_flesh',0,2],['copper_ingot',1,1,.11],['trident',1,1,.02]],xp:[5,5],hostile:1,grp:[1,2],armsUp:1,spawn:'water',col:0x5aa79a,
    parts:humanoid(0x5aa79a,0x3a6a5a,0x2a4a4a,{sleeve:1,eye:0x66ffee})},
  skeleton:{n:'Skeleton',hp:20,spd:2.2,w:.6,h:1.99,ai:'ranged',snd:'skeleton',dmg:3,undead:1,burns:1,drops:[['bone',0,2],['arrow',0,2],['bow',1,1,.02]],xp:[5,5],hostile:1,grp:[1,3],col:0xd8d8d0,
    parts:humanoid(0xd8d8d0,0xc8c8c0,0xc8c8c0,{thin:1,arm:0xd8d8d0,eye:0x222222,hand:[[-.5,-14,-5,.5,-11,5,0x6a4a2a]]})},
  spider:{n:'Spider',hp:16,spd:3,w:1.4,h:.9,ai:'spider',snd:'spider',dmg:2,arthropod:1,drops:[['string',0,2],['spider_eye',0,1,.33]],xp:[5,5],hostile:1,grp:[1,2],climb:1,col:0x3a3028,
    parts:[['body',[0,8,0],[[-5,-4,0,5,4,12,0x3a3028],[-3,-3,-3,3,3,0,0x2a2420]]],['head',[0,8,-3],[[-4,-4,-8,4,4,0,0x2a2420],[-3,1,-8.1,-1,2,-8,0xcc1111],[1,1,-8.1,3,2,-8,0xcc1111],[-2,-1,-8.1,-1,0,-8,0xcc1111],[1,-1,-8.1,2,0,-8,0xcc1111]]],
      ...[0,1,2,3].flatMap(i=>[['leg'+(i%2?1:0)+'s'+i,[-3,8,-2+i*2],[[-12,-1,-1,0,1,1,0x2a2420]]],['leg'+(i%2?0:1)+'t'+i,[3,8,-2+i*2],[[0,-1,-1,12,1,1,0x2a2420]]]])]},
  creeper:{n:'Creeper',hp:20,spd:2.2,w:.6,h:1.7,ai:'creeper',snd:'creeper',drops:[['gunpowder',0,2]],xp:[5,5],hostile:1,grp:[1,1],col:0x5ec24a,
    parts:[['body',[0,6,0],[[-4,0,-2,4,12,2,0x5ec24a],[-4.05,3,-2.05,-1,6,-2,0x4aa83a],[1,7,-2.05,4.05,10,-2,0x7ad86a]]],['head',[0,18,0],[[-4,0,-4,4,8,4,0x5ec24a],[-3,4,-4.1,-1,6,-4,0x111111],[1,4,-4.1,3,6,-4,0x111111],[-1,1,-4.1,1,4,-4,0x111111],[-2,1,-4.1,-1,3,-4,0x111111],[1,1,-4.1,2,3,-4,0x111111]]],
      ['leg0',[-2,6,-4],[[-2,-6,-2,2,0,2,0x4aa83a]]],['leg1',[2,6,-4],[[-2,-6,-2,2,0,2,0x4aa83a]]],['leg2',[-2,6,4],[[-2,-6,-2,2,0,2,0x4aa83a]]],['leg3',[2,6,4],[[-2,-6,-2,2,0,2,0x4aa83a]]]]},
  enderman:{n:'Enderman',hp:40,spd:3,w:.6,h:2.9,ai:'enderman',snd:'enderman',dmg:7,drops:[['ender_pearl',0,1]],xp:[5,5],hostile:0,neutral:1,grp:[1,2],rare:.3,col:0x161616,
    parts:[['head',[0,38,0],[[-4,0,-4,4,8,4,0x161616],[-3,3,-4.1,-1,4,-4,0xd070ff],[1,3,-4.1,3,4,-4,0xd070ff]]],['body',[0,26,0],[[-4,0,-2,4,12,2,0x161616]]],
      ['arm0',[-5,37,0],[[-1,-30,-1,1,0,1,0x161616]]],['arm1',[5,37,0],[[-1,-30,-1,1,0,1,0x161616]]],['leg0',[-2,26,0],[[-1,-26,-1,1,0,1,0x161616]]],['leg1',[2,26,0],[[-1,-26,-1,1,0,1,0x161616]]]]},
  slime:{n:'Slime',hp:16,spd:2.5,w:2,h:2,ai:'slime',snd:'slime',dmg:4,drops:[['slime_ball',0,2]],xp:[4,4],hostile:1,grp:[1,1],spawn:'deep',hop:1,col:0x6ac85a,
    parts:[['body',[0,0,0],[[-3,1,-3,3,7,3,0x3a8a2a],[-2.5,4,-3.05,-.5,6,-3,0x123a10],[.5,4,-3.05,2.5,6,-3,0x123a10],[-1,2,-3.05,1,3,-3,0x123a10],[-4,0,-4,4,8,4,'slime']]]]},
  witch:{n:'Witch',hp:26,spd:2.3,w:.6,h:1.95,ai:'witch',snd:'witch',dmg:6,drops:[['glowstone_dust',0,2],['redstone',0,2],['spider_eye',0,2],['sugar',0,2],['glass_bottle',0,2],['stick',0,2],['gunpowder',0,2],['nether_wart',0,1,.25]],xp:[5,5],hostile:1,grp:[1,1],rare:.15,col:0x5a3a6a,
    parts:humanoid(0xc8a080,0x5a3a6a,0x4a2a5a,{sleeve:1,arm:0x5a3a6a,hat:[[-5,8,-5,5,9,5,0x2a1a3a],[-3,9,-3,3,13,3,0x2a1a3a],[-1.5,13,-1.5,1.5,16,1.5,0x2a1a3a],[-1,1,-5,1,4,-4,0xb89070]]})},
};
for(const[k,m]of Object.entries(MOBS))item(k+'_spawn_egg',{n:m.n+' Spawn Egg',cat:'spawn',use:'egg',mob:k,col:[(m.col>>16&255),(m.col>>8&255),(m.col&255)],col2:m.hostile?[30,30,30]:[240,230,200]});
// ---------- models ----------
const MGEO=new Map();
function partGeo(type,pi,woolCol){const key=type+':'+pi+':'+(woolCol||'');if(MGEO.has(key))return MGEO.get(key);const M=MOBS[type],b=MB();
  for(const bx of M.parts[pi][2]){let c=bx[6];if(c==='wool')c=woolCol??0xeeeeee;if(c==='collar')c=woolCol??null;if(c==='slime')continue;if(c==null)continue;b.box(bx[0]/16,bx[1]/16,bx[2]/16,bx[3]/16,bx[4]/16,bx[5]/16,c)}
  const g=b.empty?null:b.mesh().geometry;if(g)g.userData.shared=1;MGEO.set(key,g);return g}
let slimeShell=null;
function buildModel(m){const M=MOBS[m.type],root=new THREE.Group(),mat=new THREE.MeshBasicMaterial({vertexColors:true,fog:true});m.mat=mat;m.parts={};
  M.parts.forEach((pt,i)=>{const g=new THREE.Group();g.position.set(pt[1][0]/16,pt[1][1]/16,pt[1][2]/16);const geo=partGeo(m.type,i,m.type==='sheep'?(m.sheared?null:woolHex(m.col)):m.type==='wolf'&&m.tame?0xcc2222:null);
    if(geo){const mesh=new THREE.Mesh(geo,mat);g.add(mesh)}
    if(m.type==='slime'){const sm=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),new THREE.MeshBasicMaterial({color:0x6ac85a,transparent:true,opacity:.55,fog:true,depthWrite:false}));sm.position.y=.25;g.add(sm);m.shell=sm}
    root.add(g);m.parts[pt[0]]=g});
  const sc=(m.size||1)*(m.baby?.5:1);root.scale.setScalar(sc);return root}
const woolHex=c=>{const r=CRGB[c||'white'];return(r[0]<<16)|(r[1]<<8)|r[2]};
// ---------- spawning a mob ----------
function spawnMob(type,x,y,z,o={}){const M=MOBS[type];if(!M)return null;
  const m={kind:'mob',type,p:new THREE.Vector3(x,y,z),v:new THREE.Vector3(),hp:M.hp,maxHp:M.hp,hw:M.w/2,h:M.h,age:0,yaw:rand()*6.28,head:0,walk:0,think:0,path:null,pi:0,target:null,
    atk:0,hurt:0,fire:o.fire||0,dying:0,noTick:0,tame:o.tame||0,sit:o.sit||0,col:o.col,sheared:o.sheared||0,baby:o.baby||0,love:0,breedCd:0,size:o.size||(type==='slime'?[1,2,4][ri(0,2)]:1),
    anger:0,fuse:-1,name:o.name||'',persist:o.persist||0,eggT:ri(6000,12000),lastHitBy:0};
  if(type==='sheep'&&!m.col){const r=rand();m.col=r<.81?'white':r<.86?'light_gray':r<.91?'gray':r<.96?'black':r<.99?'brown':'pink'}
  if(type==='slime'){m.hp=m.maxHp=m.size*m.size;m.hw=.26*m.size;m.h=.52*m.size}
  if(m.baby){m.hw*=.5;m.h*=.5}
  m.obj=buildModel(m);m.obj.position.copy(m.p);addEnt(m);if(m.name)nameTag(m);return m}
function nameTag(m){if(m.tag){freeObj(m.tag);m.tag=null}if(!m.name)return;const t=textPlane([m.name],{w:1.6,h:.3,bg:'rgba(0,0,0,.45)',fg:'#fff',font:'700 52px Archivo, sans-serif',px:384});
  t.material.depthWrite=false;m.tag=t;ENTROOT.add(t)}
// ---------- pathfinding: A* over standable voxels, with steps up, drops, and swimming ----------
function canStand(x,y,z,hh,swim){if(!loaded(x,z))return false;for(let i=0;i<hh;i++){const id=getB(x,y+i,z);if(SOLIDT[id]||FLUID[id]===2||IDEF[id]&&(IDEF[id].fire||IDEF[id].hurt||IDEF[id].hurtSlow))return false}
  const b=getB(x,y-1,z);if(SOLIDT[b])return!(IDEF[b]&&(IDEF[b].hot||IDEF[b].hurt))||b===255;return swim&&FLUID[getB(x,y,z)]===1||FLUID[b]===1&&swim}
function findPath(m,tx,ty,tz,max=380){const hh=Math.ceil(m.h-.01),sx=fl(m.p.x),sy=fl(m.p.y+.01),sz=fl(m.p.z);tx=fl(tx);ty=fl(ty);tz=fl(tz);const swim=!!MOBS[m.type].swim||true;
  const open=[[0,sx,sy,sz]],came=new Map(),g=new Map(),K=(x,y,z)=>PK(x,y,z);g.set(K(sx,sy,sz),0);let best=null,bestH=1e9,n=0;
  while(open.length&&n<max){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const[,x,y,z]=open.splice(bi,1)[0];n++;
    const h=Math.abs(x-tx)+Math.abs(y-ty)*1.5+Math.abs(z-tz);if(h<bestH){bestH=h;best=[x,y,z]}if(h<1.5)break;
    const gc=g.get(K(x,y,z));
    for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      if(dx&&dz&&(!canStand(x+dx,y,z,hh,swim)||!canStand(x,y,z+dz,hh,swim)))continue;
      for(const dy of[0,1,-1,-2,-3]){const nx=x+dx,ny=y+dy,nz=z+dz;if(dy===1&&SOLIDT[getB(x,y+hh,z)])continue;if(!canStand(nx,ny,nz,hh,swim))continue;
        if(dy<0){let clear=true;for(let yy=ny+1;yy<=y;yy++)for(let i=0;i<hh;i++)if(SOLIDT[getB(nx,yy+i,nz)])clear=false;if(!clear)continue}
        const k=K(nx,ny,nz),c=gc+(dx&&dz?1.42:1)+(dy>0?.8:0)+(dy<-1?.5:0)+(FLUID[getB(nx,ny,nz)]?1.5:0);
        if(!g.has(k)||c<g.get(k)){g.set(k,c);came.set(k,[x,y,z]);open.push([c+Math.abs(nx-tx)+Math.abs(ny-ty)+Math.abs(nz-tz),nx,ny,nz])}break}}}
  if(!best)return null;const path=[];let cur=best;while(cur){path.unshift(cur);const pr=came.get(K(...cur));cur=pr}return path.length>1?path.slice(1):null}
let pathBudget=0;
// ---------- AI and movement ----------
const sees=(m,t)=>!rayBlocked(m.p.x,m.p.y+m.h*.85,m.p.z,t.x,t.y+1.5,t.z);
function wantTarget(m){const M=MOBS[m.type];if(S.mode==='creative'||P.dead)return null;const d=m.p.distanceTo(player.p);
  const range=lvl('invisibility')?8:M.ai==='slime'?16:24;
  // hostiles notice the player by sight and remember for 8 s after losing sight (or until far away once they were hit)
  if(M.hostile&&d>range*1.5)m.target=0;
  if(M.hostile&&d<range){if(sees(m,player.p))m.seen=S.t;if(m.target||S.t-(m.seen??-99)<8){if(M.ai==='spider'&&dayLight()>.5&&!m.anger)return null;return player.p}}
  if((M.neutral||M.ai==='wolf')&&m.anger>0&&d<32)return player.p;return null}
const dayLight=()=>smooth(-.08,.3,Math.sin(W2.time/24000*Math.PI*2));
function stepMob(m,dt){const M=MOBS[m.type];m.age+=dt;
  if(m.dying>0){m.dying-=dt;m.obj.rotation.z=Math.min(Math.PI/2,(1-m.dying)*3);m.mat.color.setRGB(1,.4,.4);if(m.dying<=0){m.dead=true;particles(m.p.x,m.p.y+.5,m.p.z,[230,230,230],12,.4)}return}
  if(!loaded(m.p.x,m.p.z)||m.p.distanceTo(player.p)>R+16){m.obj.visible=false;if(!m.persist&&!m.tame&&!m.name&&M.hostile&&m.p.distanceTo(player.p)>128)m.dead=true;return}
  m.obj.visible=true;m.hurt=Math.max(0,m.hurt-dt);m.atk=Math.max(0,m.atk-dt);m.breedCd=Math.max(0,m.breedCd-dt);m.love=Math.max(0,m.love-dt);if(m.baby>0){m.baby-=dt;if(m.baby<=0){m.baby=0;rebuild(m)}}
  // think: choose a goal a few times a second; pathfinding is budgeted per frame
  m.think-=dt;const pp=player.p,dist=m.p.distanceTo(pp);let goal=null,speed=M.spd,chase=false;
  const tgt=m.huntMob&&!m.huntMob.dead?m.huntMob.p:wantTarget(m);
  if(m.panic>0){m.panic-=dt;speed*=1.6}
  if(m.leash){if(dist>4)goal=pp;if(dist>12){m.leash=0;spawnItem({id:'lead',n:1},m.p.x,m.p.y+.5,m.p.z)}}
  else if((M.ai==='wolf'||M.ai==='cat')&&m.tame&&!tgt){if(m.sit){m.path=null}else if(dist>24&&loaded(pp.x,pp.z)){m.p.set(pp.x+rand()-.5,pp.y,pp.z+rand()-.5)}else if(dist>4)goal=pp,speed*=1.4}
  else if(tgt){goal=tgt;chase=true;speed*=M.ai==='spider'?1.1:1.15}
  else if(M.food&&!m.panic&&(M.food.includes(held()?.id)&&dist<10)){goal=pp}
  else if(m.love>0){const mate=ENTS.find(o=>o!==m&&o.kind==='mob'&&o.type===m.type&&o.love>0&&!o.baby&&o.p.distanceTo(m.p)<8);if(mate){goal=mate.p;if(m.p.distanceTo(mate.p)<1.4&&m.breedCd<=0){breed(m,mate)}}}
  // per-type behaviour
  if(M.ai==='ranged'&&tgt){const d=m.p.distanceTo(tgt);if(d<7&&sees(m,tgt))goal=null;if(m.atk<=0&&d<16&&sees(m,tgt)){m.atk=RULES.difficulty===3?1:2;skelShoot(m,tgt)}}
  if(M.ai==='witch'&&tgt){const d=m.p.distanceTo(tgt);if(d<6)goal=null;if(m.atk<=0&&d<10&&sees(m,tgt)){m.atk=3;witchThrow(m,tgt)}if(m.hp<m.maxHp*.5&&m.atk<1&&rand()<.01){m.hp=Math.min(m.maxHp,m.hp+4);snd('drink',0,m.p)}}
  if(M.ai==='creeper'){if(tgt&&m.p.distanceTo(tgt)<3&&sees(m,tgt)){if(m.fuse<0){m.fuse=1.5;snd('fuse',0,m.p)}}else if(m.fuse>=0&&(!tgt||m.p.distanceTo(tgt)>7))m.fuse=-1;
    if(m.fuse>=0){goal=null;m.fuse-=dt;const f=1-m.fuse/1.5;m.obj.scale.setScalar(1+f*.25);m.mat.color.setScalar((m.fuse*8|0)%2?1.8:1);if(m.fuse<=0){m.dead=true;explode(m.p.x,m.p.y+.8,m.p.z,m.charged?6:3,{byMob:1,src:m});return}}}
  if(M.ai==='enderman'){if(!m.anger&&dist<64&&!P.dead&&S.mode!=='creative'){const eye=camera.position,dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion),to=m.p.clone().setY(m.p.y+2.6).sub(eye);const L=to.length();
      if(to.normalize().dot(dir)>1-.025/L*8&&!rayBlocked(eye.x,eye.y,eye.z,m.p.x,m.p.y+2.6,m.p.z)){m.anger=30;snd('enderman',0,m.p)}}
    if(m.inWater||(W2.rain>.5&&skyOpen(m.p.x,m.p.y+2,m.p.z)))teleportMob(m);if(m.anger>0)m.anger-=dt}
  if(M.ai==='wolf'&&m.anger>0)m.anger-=dt;
  if(m.huntMob&&(m.huntMob.dead||m.huntMob.dying)){m.huntMob=null}
  if(!goal&&!chase&&m.think<=0&&!m.sit){m.think=2+rand()*5;if(rand()<.5||m.panic>0){const a=rand()*6.28,r=3+rand()*7;m.wander=[m.p.x+Math.cos(a)*r,m.p.y,m.p.z+Math.sin(a)*r]}else m.wander=null;m.path=null}
  if(!goal&&m.wander&&!m.sit){goal={x:m.wander[0],y:m.wander[1],z:m.wander[2]};speed*=.6}
  if(goal&&M.shy&&!m.tame&&dist<6&&goal===pp&&!M.food?.includes(held()?.id)){goal={x:m.p.x*2-pp.x,y:m.p.y,z:m.p.z*2-pp.z};speed*=1.4}
  // follow a path toward the goal
  let mx=0,mz=0;
  if(goal){const gd=Math.hypot(goal.x-m.p.x,goal.z-m.p.z);
    if(gd<1.2&&Math.abs(goal.y-m.p.y)<1.5){m.path=null}
    else{const need=!m.path||m.pi>=m.path.length||(chase&&(m.repath-=dt)<=0)||m.stuck>1;
      if(need&&pathBudget>0){pathBudget--;m.path=findPath(m,goal.x,goal.y,goal.z,chase?420:180);m.pi=0;m.repath=.9+rand()*.4;m.stuck=0}
      const w=m.path&&m.path[m.pi];
      if(w){const wx=w[0]+.5-m.p.x,wz=w[2]+.5-m.p.z,wd=Math.hypot(wx,wz);if(wd<.35&&Math.abs(w[1]-m.p.y)<1.2){m.pi++}else{mx=wx/wd;mz=wz/wd;if(w[1]>m.p.y+.5&&(m.ground||m.inWater))m.jump=1}}
      else if(gd<16){mx=(goal.x-m.p.x)/gd;mz=(goal.z-m.p.z)/gd}}}
  // melee
  if(chase&&tgt===pp&&m.atk<=0&&!P.dead&&(M.ai==='melee'||M.ai==='spider'||M.ai==='wolf'||M.ai==='enderman'||M.ai==='slime'&&m.size>1)){
    const reach=M.w*.5+.9,dy=pp.y-m.p.y;if(Math.hypot(pp.x-m.p.x,pp.z-m.p.z)<reach+.3&&dy>-1.5&&dy<m.h){m.atk=1;let d=M.dmg*(m.size>1?m.size/2:1);d=RULES.difficulty===1?Math.min(d/2+1,d):RULES.difficulty===3?d*1.5:d;
      if(RULES.difficulty>0||M.ai==='wolf'){const k=new THREE.Vector3(pp.x-m.p.x,0,pp.z-m.p.z).normalize();hurtPlayer(d,'mob',{kb:[k.x*.5,.35,k.z*.5],from:m.p,attacker:m,by:(m.name||'a '+M.n)});
        if(m.type==='zombie'&&m.fire>0)P.fire=Math.max(P.fire,60);snd(M.snd,0,m.p);swingArm(m)}}}
  if(m.huntMob&&!m.huntMob.dead&&m.atk<=0&&m.p.distanceTo(m.huntMob.p)<1.6){m.atk=1;damageEnt(m.huntMob,M.dmg||4,{src:m,kb:[m.huntMob.p.x-m.p.x,.3,m.huntMob.p.z-m.p.z]})}
  // movement and physics
  const swim=M.swim||M.ai==='passive'||true,vy0=m.v.y;
  if(mx||mz){const ty=Math.atan2(-mx,-mz);let dy=ty-m.yaw;while(dy>Math.PI)dy-=6.28;while(dy<-Math.PI)dy+=6.28;m.yaw+=dy*Math.min(1,dt*8)}
  const rate=m.ground?10:2;const hop=M.hop&&(mx||mz);
  if(hop){if(m.ground&&m.think2<=0){m.v.y=M.ai==='slime'?6+m.size:5;m.think2=M.ai==='slime'?1+rand():.3;if(M.ai==='slime')snd('slime',0,m.p);m.v.x=mx*speed*1.3;m.v.z=mz*speed*1.3}m.think2=(m.think2||0)-dt;if(m.ground){m.v.x*=.5;m.v.z*=.5}}
  else{m.v.x+=(mx*speed-m.v.x)*Math.min(1,dt*rate);m.v.z+=(mz*speed-m.v.z)*Math.min(1,dt*rate)}
  if(m.inWater&&(M.swim?chase&&pp.y>m.p.y:true))m.v.y+=(M.swim&&chase?(pp.y>m.p.y?6:-6):9)*dt;
  if(m.jump&&m.ground){m.v.y=8.4;m.jump=0}
  if(M.climb&&(m.hx||m.hz)&&(mx||mz))m.v.y=3;
  if(M.flutter&&m.v.y<-2)m.v.y=-2;
  const ox=m.p.x,oz=m.p.z;const vy=entPhysics(m,dt,{walk:1,swim:1,swimUp:!M.swim});
  if((m.hx||m.hz)&&m.ground&&(mx||mz)){if(!hitsAt(m.p.x,m.p.y+1.05,m.p.z,m.hw,m.h)&&!M.hop)m.v.y=8.4;m.stuck=(m.stuck||0)+dt}else if(mx||mz)m.stuck=0;
  // fall damage, fire, drowning, sunlight
  if(m.ground&&vy<-13&&!M.flutter&&M.ai!=='slime'&&!m.inWater)damageEnt(m,Math.ceil((vy*vy)/64-3),{});
  if(m.inLava){m.fire=Math.max(m.fire,300);if(S.tick%10===0)damageEnt(m,4,{})}
  if(M.burns&&dayLight()>.6&&!m.inWater&&W2.rain<.5&&S.tick%20===0&&skyOpen(m.p.x,m.p.y+m.h,m.p.z))m.fire=Math.max(m.fire,160);
  if(m.fire>0){m.fire--;if(m.inWater)m.fire=0;if(S.tick%20===0)damageEnt(m,1,{});if(S.tick%4===0)particles(m.p.x,m.p.y+m.h*.6,m.p.z,[250,150,40],1,.3,{up:1.5,v:.5})}
  if(m.poison>0){m.poison--;if(S.tick%25===0&&m.hp>1)damageEnt(m,1,{})}
  if(cellsOf(m.p,m.hw,m.h,id=>IDEF[id]&&IDEF[id].hurt)&&S.tick%10===0)damageEnt(m,1,{});
  if(!M.swim&&FLUID[getB(m.p.x,m.p.y+m.h*.9,m.p.z)]===1&&!['chicken'].includes(m.type)){m.air=(m.air??300)-1;if(m.air<-20){m.air=0;damageEnt(m,2,{})}}else m.air=300;
  plateAt(fl(m.p.x),fl(m.p.y+.05),fl(m.p.z),'mob');
  // chickens lay eggs, sheep eat grass to regrow wool
  if(m.type==='chicken'&&!m.baby&&(m.eggT-=1)<=0){m.eggT=ri(6000,12000);spawnItem({id:'egg',n:1},m.p.x,m.p.y+.3,m.p.z);snd('pop',0,m.p)}
  if(m.type==='sheep'&&m.sheared&&rand()<dt/40&&nameAt(fl(m.p.x),fl(m.p.y-.1),fl(m.p.z))==='grass_block'){setBlock(fl(m.p.x),fl(m.p.y-.1),fl(m.p.z),'dirt');m.sheared=0;rebuild(m)}
  if(rand()<dt/14&&dist<20)snd(M.snd,0,m.p);
  // animate
  const sp=Math.hypot(m.p.x-ox,m.p.z-oz)/Math.max(dt,1e-3);m.walk+=sp*dt*3.2;const sw=Math.sin(m.walk)*Math.min(.9,sp*.35);
  for(const[k,g]of Object.entries(m.parts)){if(/^leg/.test(k)){const odd=/^leg[12]/.test(k)||/^leg1[st]/.test(k);if(M.ai==='spider')g.rotation.y=sw*(odd?.4:-.4);else g.rotation.x=odd?-sw:sw}
    if(/^arm/.test(k)){if(M.armsUp&&(chase||M.ai==='melee'))g.rotation.x=-1.45+(m.swing>0?Math.sin(m.swing*10)*.5:0);else if(M.flutter)g.rotation.z=(k==='arm0'?1:-1)*(m.ground?0:Math.abs(Math.sin(m.age*20)));else g.rotation.x=k==='arm0'?sw:-sw}}
  if(m.parts.head){const look=(goal===pp||dist<6)&&!m.sit;const want=look?Math.atan2(-(pp.x-m.p.x),-(pp.z-m.p.z))-m.yaw:0;let d=want;while(d>Math.PI)d-=6.28;while(d<-Math.PI)d+=6.28;m.head+=(cl(d,-1,1)-m.head)*Math.min(1,dt*5);m.parts.head.rotation.y=m.head}
  if(m.swing>0)m.swing-=dt;
  m.obj.position.copy(m.p);m.obj.rotation.y=m.yaw;if(m.sit)m.obj.position.y-=.2;
  if(m.shell){m.shell.scale.y=1+(m.ground?0:.1)}
  if(m.tag){m.tag.position.set(m.p.x,m.p.y+m.h+.4,m.p.z);m.tag.quaternion.copy(camera.quaternion)}
  if(m.leash&&!m.line){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,0],3));m.line=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x8a6a40}));ENTROOT.add(m.line)}
  if(m.line){if(!m.leash){freeObj(m.line);m.line=null}else{const a=m.line.geometry.attributes.position;a.setXYZ(0,pp.x,pp.y+1,pp.z);a.setXYZ(1,m.p.x,m.p.y+m.h*.7,m.p.z);a.needsUpdate=true}}
  const lt=(m.lt??1);if(S.tick%10===0||m.lt==null)m.lt=lightAt(fl(m.p.x),fl(m.p.y+.5),fl(m.p.z))/15;
  const f=.25+.75*lt;if(m.hurt>0)m.mat.color.setRGB(1,.45,.45);else if(m.fuse<0||M.ai!=='creeper')m.mat.color.setRGB(entLight.r*f,entLight.g*f,entLight.b*f)}
function rebuild(m){const o=m.obj;ENTROOT.remove(o);m.obj=buildModel(m);m.obj.position.copy(m.p);ENTROOT.add(m.obj);if(m.baby){m.hw=MOBS[m.type].w/4;m.h=MOBS[m.type].h/2}else{m.hw=MOBS[m.type].w/2;m.h=MOBS[m.type].h}}
function swingArm(m){m.swing=.3}
function teleportMob(m){for(let i=0;i<16;i++){const x=fl(m.p.x+ri(-16,16)),z=fl(m.p.z+ri(-16,16));if(!loaded(x,z))continue;let y=fl(m.p.y)+8;while(y>Y0&&!SOLIDT[getB(x,y-1,z)])y--;
  if(canStand(x,y,z,3,false)&&!FLUID[getB(x,y,z)]){particles(m.p.x,m.p.y+1.5,m.p.z,[170,60,220],20,.5);m.p.set(x+.5,y,z+.5);m.path=null;snd('enderman',0,m.p);return}}}
function skelShoot(m,t){const from=m.p.clone().setY(m.p.y+1.5),to=new THREE.Vector3(t.x,t.y+1.2,t.z),d=to.clone().sub(from),dist=d.length();d.y+=dist*.08;d.normalize();
  d.x+=(rand()-.5)*.08*(4-RULES.difficulty);d.z+=(rand()-.5)*.08*(4-RULES.difficulty);shootArrow(from.addScaledVector(d,.6),d,32,{dmg:2+RULES.difficulty*.5,owner:m,pickup:false});snd('bow',0,m.p)}
function witchThrow(m,t){const from=m.p.clone().setY(m.p.y+1.6),to=new THREE.Vector3(t.x,t.y+1,t.z),d=to.clone().sub(from),dist=d.length();d.y+=dist*.25;d.normalize();
  const pot=P.eff.poison?'harming':rand()<.5?'poison':rand()<.5?'slowness':'harming';throwItem('splash_potion',from,d,12,{owner:m,data:{id:'splash_potion',pot}});snd('witch',0,m.p)}
function breed(a,b){a.love=b.love=0;a.breedCd=b.breedCd=300;const c=spawnMob(a.type,(a.p.x+b.p.x)/2,a.p.y,(a.p.z+b.p.z)/2,{baby:1200,col:a.type==='sheep'?(rand()<.5?a.col:b.col):undefined});
  particles(c.p.x,c.p.y+.6,c.p.z,[255,120,140],10,.4);spawnXp(c.p.x,c.p.y+.5,c.p.z,ri(1,7))}
// ---------- damage and death ----------
function damageEnt(e,amt,o={}){if(e.dead||e.dying)return;
  if(e.kind!=='mob'){return}
  const M=MOBS[e.type];if(e.hurt>0&&!o.arrow)return;
  if(o.src==='player'||o.src&&o.src.kind==='mob'&&o.src.tame)e.lastHitBy=S.t;
  e.hp-=amt;e.hurt=.5;snd('mobHurt',0,e.p);
  if(o.kb){const k=Math.hypot(o.kb[0],o.kb[2])||1;e.v.x+=o.kb[0]/k*6*(o.kbMul||1);e.v.z+=o.kb[2]/k*6*(o.kbMul||1);e.v.y=Math.max(e.v.y,4)}
  if(o.fire)e.fire=Math.max(e.fire,o.fire*20);
  if(M.ai==='passive'||M.ai==='cat'){e.panic=5;e.path=null}
  if(o.src==='player'){if(M.neutral||M.ai==='wolf'&&!e.tame)e.anger=30;for(const w of ENTS)if(w.kind==='mob'&&w.tame&&w.type==='wolf'&&!w.sit&&w!==e)w.huntMob=e;
    if(M.hostile||M.neutral)e.target=1}
  if(o.src&&o.src.kind==='mob'&&o.src!==e&&M.ai==='wolf'&&e.tame)e.huntMob=o.src;
  if(e.type==='enderman'&&o.arrow){e.hp+=amt;teleportMob(e);return}
  if(e.hp<=0)killMob(e,o)}
function killMob(e,o){const M=MOBS[e.type];e.dying=1;e.path=null;snd(M.snd,0,e.p);
  const byPlayer=S.t-e.lastHitBy<5;const loot=byPlayer?(held()?.ench?.looting||0):0;
  if(!e.baby)for(const[id,a,b,p=1]of M.drops){if(rand()>p+loot*.01)continue;let n=ri(a,b+loot);if(n<=0)continue;const cooked=e.fire>0&&ITEMS['cooked_'+id]?'cooked_'+id:id;spawnItem({id:cooked,n},e.p.x,e.p.y+.5,e.p.z)}
  if(e.type==='sheep'&&!e.sheared&&!e.baby)spawnItem({id:(e.col||'white')+'_wool',n:1},e.p.x,e.p.y+.5,e.p.z);
  if(byPlayer&&!e.baby)spawnXp(e.p.x,e.p.y+.5,e.p.z,ri(M.xp[0],M.xp[1])*(e.type==='slime'?e.size:1));
  if(e.type==='slime'&&e.size>1)for(let i=0;i<ri(2,4);i++)spawnMob('slime',e.p.x+(rand()-.5),e.p.y+.5,e.p.z+(rand()-.5),{size:e.size/2});
  if(e.tag){freeObj(e.tag);e.tag=null}if(e.leash){e.leash=0;spawnItem({id:'lead',n:1},e.p.x,e.p.y+.5,e.p.z)}
  emitGame('survival:kill',{mob:e.type,byPlayer})}
// ---------- natural spawning: hostile mobs in the dark, animals on the lawns ----------
// a cave: the campus only has open space underground where the player dug into the buried ground (id 255),
// so buried ground overhead marks a cave; building floors and roofs (often plain stone) do not
function underground(x,y,z){for(let yy=y+2;yy<Math.min(Y0+H,y+18);yy++)if(getB(x,yy,z)===255)return true;return false}
// the player dug here: the campus has no natural caves, and sealed hollows under raised ground are not reachable
function dugNear(x,y,z){for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const E=EDIT.get(tileKey(x+dx,z+dz));if(!E)continue;for(let dy=-1;dy<=2;dy++)if(E.has(tileIndex(x+dx,y+dy,z+dz)))return true}return false}
// where a hostile mob may appear: no block light; outdoors only when the sky is dark; in dug caves at any hour;
// inside buildings only at night (and the caller keeps that rare), so the campus buildings work as shelters
function hostileSpot(x,y,z){if(lightNear(x,y,z,14)>0)return false;if(skyOpen(x,y,z))return skyLight()<=7;if(underground(x,y,z))return dugNear(x,y,z);return dayLight()<.2}
function spawnTick(){if(S.mode==='creative'&&!SETTINGS.creativeSpawns)return;const rate=SETTINGS.spawnRate;if(rate<=0)return;
  let hostile=0,passive=0;for(const e of ENTS)if(e.kind==='mob'&&!e.dead){if(MOBS[e.type].hostile)hostile++;else passive++}
  if(RULES.difficulty===0){for(const e of ENTS)if(e.kind==='mob'&&MOBS[e.type].hostile&&!e.name)e.dead=true;hostile=99}
  const hostCap=Math.round(8*rate*(RULES.difficulty>=3?1.25:1)),passCap=Math.round(10*rate);
  for(let tries=0;tries<4;tries++){const a=rand()*6.28,r=24+rand()*32,x=fl(player.p.x+Math.cos(a)*r),z=fl(player.p.z+Math.sin(a)*r);if(!loaded(x,z)||!chunks.has(fl((x-X0)/32)+','+fl((z-Z0)/32)))continue;
    // search the column near the player's height for a spot to stand
    const y0=fl(player.p.y)+ri(-12,12);let y=null;for(let yy=Math.min(Y0+H-3,y0+8);yy>Math.max(Y0+1,y0-16);yy--){if(canStand(x,yy,z,2,false)){y=yy;break}}
    if(y==null)continue;const below=nameAt(x,y-1,z),inWater=FLUID[getB(x,y,z)]===1,sky=skyOpen(x,y,z),bl=lightNear(x,y,z,14),sl=sky?skyLight():0;
    const deep=!sky&&underground(x,y,z),indoorOk=sky||deep||rand()<.25;
    if(hostile<hostCap&&RULES.difficulty>0&&indoorOk&&hostileSpot(x,y,z)){const pool=inWater?['drowned']:deep?['zombie','skeleton','spider','creeper','slime','zombie','skeleton']:['zombie','zombie','skeleton','skeleton','spider','creeper','creeper','enderman','witch'];
      const t=pool[ri(0,pool.length-1)],M=MOBS[t];if(M.rare&&rand()>M.rare)continue;if(t==='slime'&&!deep)continue;
      for(let i=0;i<ri(M.grp[0],M.grp[1]);i++){const sx=x+ri(-2,2),sz=z+ri(-2,2);if(canStand(sx,y,sz,Math.ceil(M.h),t==='drowned')&&loaded(sx,sz)&&hostileSpot(sx,y,sz))spawnMob(t,sx+.5,y,sz+.5)}hostile++;break}
    if(passive<passCap&&below==='grass_block'&&sky&&dayLight()>.4&&rand()<.08){
      const pool=['cow','pig','sheep','chicken','sheep','cow','pig','chicken','rabbit','horse','wolf','cat'];const t=pool[ri(0,pool.length-1)],M=MOBS[t];if(M.rare&&rand()>M.rare)continue;
      for(let i=0;i<ri(M.grp[0],M.grp[1]);i++){const sx=x+ri(-3,3),sz=z+ri(-3,3);if(canStand(sx,y,sz,Math.ceil(M.h),false)&&nameAt(sx,y-1,sz)==='grass_block'){const m=spawnMob(t,sx+.5,y,sz+.5);if(m)m.persist=1}}passive++;break}}
  // despawn far or idle hostiles
  for(const e of ENTS)if(e.kind==='mob'&&MOBS[e.type].hostile&&!e.name&&!e.persist){const d=e.p.distanceTo(player.p);if(d>128||(d>40&&rand()<.01))e.dead=true}}
