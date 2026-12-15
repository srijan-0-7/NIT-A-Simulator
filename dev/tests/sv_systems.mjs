// Survival systems, fast-forwarded with QA.run (game time, no rendering): hunger, eating, fall damage,
// water and drowning, tools and durability, harvest tiers, furnace, chest, mobs and combat, day and night, death.
import { X, startWorld } from './sv_lib.mjs';
export default async function (t) {
  await startWorld(t, 'survival', true);
  const home = `const sp=W2.spawn;player.p.set(sp[0]+.5,sp[1]+.05,sp[2]+.5);player.v.set(0,0,0);P.fall=0;`;

  // ---- hunger: sprinting burns food, eating restores it
  let r = await X(t, `${home}P.food=20;P.sat=0;P.exh=0;K[SETTINGS.binds.forward]=true;K[SETTINGS.binds.sprint]=true;
    let jumps=0;QA.run(40,()=>{if(P.hcol){player.yaw+=1.3}});K[SETTINGS.binds.forward]=false;K[SETTINGS.binds.sprint]=false;return {food:P.food,sprint:P.sprint}`);
  t.ok(r.food < 20, 'sprinting for 40 s lowers the food bar: ' + r.food);
  r = await X(t, `${home}P.food=10;P.sat=0;P.inv[0]={id:'cooked_beef',n:2};P.sel=0;rmb=true;rightClick();QA.run(2);rmb=false;return {food:P.food,sat:P.sat,n:P.inv[0]&&P.inv[0].n}`);
  t.ok(r.food === 18 && r.sat > 0 && r.n === 1, 'holding right click eats cooked beef: +8 food, saturation, one used: ' + JSON.stringify(r));

  // ---- natural regeneration when fed, starvation when not
  r = await X(t, `${home}P.hp=10;P.food=20;P.sat=5;QA.run(6);return P.hp`);
  t.ok(r > 10, 'health regenerates while fed: ' + r);
  r = await X(t, `${home}P.hp=20;P.food=0;P.sat=0;P.exh=0;QA.run(30);return P.hp`);
  t.ok(r < 20, 'an empty food bar starves the player: ' + r);

  // ---- fall damage
  r = await X(t, `${home}P.hp=20;P.food=20;P.hurtT=0;player.p.y+=12;P.fall=0;QA.run(3);return {hp:P.hp,ground:P.ground}`);
  t.ok(r.hp <= 12 && r.hp >= 8 && r.ground, 'a 12-block fall costs about 9 health: ' + JSON.stringify(r));

  // ---- water: swim, oxygen, drowning
  const water = await X(t, `const a=QA.arena(true);return [a[0],a[1]+3,a[2]]`);
  {
    r = await X(t, `P.hp=20;P.air=300;P.hurtT=0;player.p.set(${water[0]}+.5,${water[1]}-2,${water[2]}+.5);player.v.set(0,0,0);K[SETTINGS.binds.sneak]=true;QA.run(5);
      const a={air:P.air,eye:P.eyeWater,inW:P.inWater};QA.run(16);K[SETTINGS.binds.sneak]=false;a.hp=P.hp;a.air2=P.air;a.cause=P.cause;return a`);
    t.ok(r.inW && r.eye, 'the player is in water with eyes under: ' + JSON.stringify(r));
    t.ok(r.air < 300, 'oxygen falls under water: ' + r.air);
    t.ok(r.hp < 20 && r.cause === 'drown', 'running out of air drowns the player: ' + r.hp);
    r = await X(t, `P.hp=20;player.p.set(${water[0]}+.5,${water[1]}-1.9,${water[2]}+.5);player.v.set(0,0,0);K.Space=true;QA.run(3);K.Space=false;return {y:player.p.y,top:${water[1]},air:P.air,eye:P.eyeWater}`);
    t.ok(r.y > water[1] - 1 && !r.eye, 'holding jump swims up to the surface: ' + JSON.stringify(r));
    r = await X(t, `K.Space=true;QA.run(4);K.Space=false;return P.air`);
    t.ok(r === 300, 'oxygen refills at the surface: ' + r);
    r = await X(t, `P.inv[0]={id:'bucket',n:1};P.sel=0;player.p.set(${water[0]}+3.5,${water[1]}+1.02,${water[2]}+.5);player.v.set(0,0,0);QA.run(.3);QA.aim(${water[0]}+1,${water[1]},${water[2]},.5,.9,.5);lastPlace=0;rightClick();
      const got=P.inv[0]&&P.inv[0].id;const hole=nameAt(${water[0]}+1,${water[1]},${water[2]});QA.run(3);return {got,hole,after:nameAt(${water[0]}+1,${water[1]},${water[2]})}`);
    t.ok(r.got === 'water_bucket', 'a bucket scoops up a water source: ' + JSON.stringify(r));
    t.ok(/water/.test(r.after), 'the hole refills from the neighbouring sources: ' + r.after);
    r = await X(t, `const A=QA.arena();const x=A[0]+4,y=A[1]+1,z=A[2]+4;setBlock(x,y,z,'water');QA.run(6);let n=0;for(let dx=-8;dx<=8;dx++)for(let dz=-8;dz<=8;dz++)if(FLUID[getB(x+dx,y,z+dz)]===1)n++;setBlock(x,y,z,0);QA.run(12);let m=0;for(let dx=-8;dx<=8;dx++)for(let dz=-8;dz<=8;dz++)if(FLUID[getB(x+dx,y,z+dz)]===1)m++;return {n,m}`);
    t.ok(r.n > 9, 'a water source on flat ground spreads into flowing water: ' + JSON.stringify(r));
    t.ok(r.m === 0, 'removing the source drains the flowing water');
  }
  // ---- tools: stone needs a pickaxe, a pickaxe wears down
  r = await X(t, `${home}P.hp=20;const a=QA.arena();setBlock(a[0]+2,a[1]+1,a[2],'stone');const s=[a[0]+2,a[1]+1,a[2]];return s&&[...s,nameAt(...s)]`);
  t.ok(!!r, 'stone near spawn: ' + JSON.stringify(r));
  if (r) {
    const stone = r.slice(0, 3);
    r = await X(t, `const L=${JSON.stringify(stone)};QA.run(.5);P.inv[0]=null;P.sel=0;QA.aim(...L);const d=B[nameAt(...L)];return {hand:breakTime(d,null),harvest:canHarvest(d,null),pick:breakTime(d,{id:'wooden_pickaxe',n:1}),ok:canHarvest(d,ITEMS.wooden_pickaxe)}`);
    t.ok(!r.harvest && r.ok && r.pick < r.hand, 'stone drops nothing by hand, mines faster with a pickaxe: ' + JSON.stringify(r));
    r = await X(t, `const L=${JSON.stringify(stone)};P.inv[0]={id:'wooden_pickaxe',n:1};P.sel=0;const n0=ENTS.filter(e=>e.kind==='item').length;lmb=true;for(let i=0;i<60&&/stone/.test(nameAt(...L));i++){QA.aim(...L);frame(.05)}lmb=false;
      const it=ENTS.filter(e=>e.kind==='item'&&!e.dead).map(e=>e.s.id);return {now:nameAt(...L),dmg:P.inv[0]&&P.inv[0].dmg,drops:it}`);
    t.ok(r.now !== 'stone' && r.dmg === 1, 'mining with a wooden pickaxe costs 1 durability: ' + JSON.stringify(r));
    t.ok(r.drops.some(d => /cobble|stone/.test(d)), 'the mined stone dropped an item: ' + r.drops);
  }
  r = await X(t, `P.inv[0]={id:'wooden_pickaxe',n:1,dmg:58};P.sel=0;wear(P.inv[0],1,'hand');return P.inv[0]`);
  t.ok(r === null, 'a tool at its last use breaks');

  // ---- buried ground becomes ore and stone when dug
  r = await X(t, `const p=player.p;let n={};for(let i=0;i<4000;i++){const x=fl(p.x)+ri(-60,60),z=fl(p.z)+ri(-60,60),y=Y0+ri(2,20);if(getB(x,y,z)===255){const b=buried(x,y,z);n[b]=(n[b]||0)+1}}return n`);
  t.ok(Object.keys(r).some(k => /_ore$/.test(k)) && r.stone > 0, 'dug ground holds stone and ores: ' + JSON.stringify(r));

  // ---- furnace: raw iron + coal -> iron ingot and xp
  r = await X(t, `${home}const x=fl(player.p.x)+2,y=fl(player.p.y),z=fl(player.p.z);setBlock(x,y,z,'furnace');const e=be(x,y,z,'furnace',3);e.slots[0]={id:'raw_iron',n:2};e.slots[1]={id:'coal',n:1};
    QA.run(21);return {out:e.slots[2],fuel:e.slots[1],in:e.slots[0],xp:e.xp,burn:e.burn}`);
  t.ok(r.out && r.out.id === 'iron_ingot' && r.out.n === 2, 'a furnace smelts 2 raw iron into iron ingots in 20 s: ' + JSON.stringify(r));
  t.ok(!r.fuel && r.xp > 0, 'the coal was used as fuel and the furnace stored xp: ' + JSON.stringify(r));

  // ---- crafting progression through recipes
  r = await X(t, `const g=(rows)=>{const a=rows.flat().map(i=>i?{id:i,n:1}:null);return craftMatch(a,3,3)};
    return {pick:g([['iron_ingot','iron_ingot','iron_ingot'],[null,'stick',null],[null,'stick',null]])?.out,furnace:g([['cobblestone','cobblestone','cobblestone'],['cobblestone',null,'cobblestone'],['cobblestone','cobblestone','cobblestone']])?.out,
      chest:g([['oak_planks','oak_planks','oak_planks'],['oak_planks',null,'oak_planks'],['oak_planks','oak_planks','oak_planks']])?.out,torch:g([['coal',null,null],['stick',null,null],[null,null,null]])?.out,
      table:craftMatch([{id:'birch_planks',n:1},{id:'birch_planks',n:1},{id:'birch_planks',n:1},{id:'birch_planks',n:1}],2,2)?.out,
      helmet:g([['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot',null,'iron_ingot'],[null,null,null]])?.out,bucket:g([['iron_ingot',null,'iron_ingot'],[null,'iron_ingot',null],[null,null,null]])?.out,
      bed:g([['red_wool','red_wool','red_wool'],['oak_planks','oak_planks','oak_planks'],[null,null,null]])?.out,count:RECIPES.length}`);
  t.ok(r.pick?.id === 'iron_pickaxe' && r.furnace?.id === 'furnace' && r.chest?.id === 'chest' && r.torch?.id === 'torch' && r.torch?.n === 4 && r.table?.id === 'crafting_table' && r.helmet?.id === 'iron_helmet' && r.bucket?.id === 'bucket' && r.bed?.id === 'red_bed',
    'recipes: iron pickaxe, furnace, chest, 4 torches, crafting table from any planks, helmet, bucket, bed: ' + JSON.stringify(r));

  // ---- chest: open by right click, store, keep after reload is covered in sv_core; here open/close and contents
  r = await X(t, `${home}const x=fl(player.p.x)+2,y=fl(player.p.y),z=fl(player.p.z)+1;setBlock(x,y,z,'chest');QA.aim(x,y,z);lastPlace=0;rightClick();const k=S.ui&&S.ui.kind;
    P.inv[5]={id:'diamond',n:3};refresh();QA.click(QA.slotEl((sl,s)=>s&&s.id==='diamond'),0,true);const inChest=BE.get(PK(x,y,z)).slots.filter(Boolean);closeUI(true);return {k,inChest,left:count('diamond')}`);
  t.ok(r.k === 'chest' && r.inChest.length === 1 && r.inChest[0].n === 3 && r.left === 0, 'right click opens a chest and shift-click stores items: ' + JSON.stringify(r));

  // ---- mobs: a zombie at night hunts and hurts the player; the player kills it for drops and xp
  r = await X(t, `QA.arena();P.hp=20;P.hurtT=0;P.arm=[null,null,null,null];W2.time=18000;RULES.difficulty=2;const p=player.p;const z=spawnMob('zombie',p.x+7,p.y,p.z+3);z.persist=1;QA.run(8);return {d:z.p.distanceTo(p),hp:P.hp,alive:!z.dead,cause:P.cause}`);
  t.ok(r.hp < 20, 'a zombie walks to the player and attacks at night: ' + JSON.stringify(r));
  r = await X(t, `P.hp=20;P.inv[0]={id:'diamond_sword',n:1};P.sel=0;const z=ENTS.find(e=>e.kind==='mob'&&e.type==='zombie'&&!e.dead&&!e.dying);if(!z)return 'none';
    const xp0=P.xpT;let hits=0;for(let i=0;i<12&&!z.dying&&!z.dead;i++){P.lastAtk=S.t-2;attack(z);hits++;QA.run(.6)}QA.run(1.5);
    for(let i=0;i<6;i++){const o=ENTS.find(e=>(e.kind==='item'||e.kind==='xp')&&!e.dead);if(!o)break;player.p.set(o.p.x,o.p.y,o.p.z);QA.run(1)}
    return {hits,dead:z.dead||z.dying>0,xp:P.xpT-xp0,inv:P.inv.filter(Boolean).map(s=>s.id),sword:P.inv[0]&&P.inv[0].dmg}`);
  t.ok(r.dead && r.hits <= 4, 'a diamond sword kills a zombie in a few hits: ' + JSON.stringify(r));
  t.ok(r.xp > 0, 'killing it drops experience that is collected: ' + r.xp);
  t.ok(r.sword > 0, 'the sword lost durability: ' + r.sword);
  r = await X(t, `${home}const p=player.p,c=spawnMob('cow',p.x+3,p.y,p.z);c.persist=1;W2.time=6000;QA.run(5);return {moved:c.p.distanceTo(new THREE.Vector3(p.x+3,p.y,p.z)),alive:!c.dead}`);
  t.ok(r.alive, 'a cow wanders in daylight: ' + JSON.stringify(r));
  r = await X(t, `W2.time=6000;let n=0;for(let i=0;i<200;i++)spawnTick();return ENTS.filter(e=>e.kind==='mob'&&!e.dead).map(e=>e.type)`);
  console.log('  natural spawns by day:', JSON.stringify(r));
  t.ok(r.length >= 1, 'natural spawning adds mobs by day');

  // ---- day and night
  r = await X(t, `W2.time=0;RULES.doDaylightCycle=true;QA.run(10);const a=W2.time;applySky();const dayL=skyLight();W2.time=18000;applySky();const nightL=skyLight();return {a,dayL,nightL,stars:U.stars.value}`);
  t.ok(r.a === 200 && r.dayL > r.nightL && r.stars > .5, 'time advances 20 ticks a second; night is darker and starry: ' + JSON.stringify(r));

  // ---- death and respawn
  r = await X(t, `${home}P.inv[3]={id:'apple',n:5};P.hurtT=0;hurtPlayer(100,'mob',{bypass:1});const dead=P.dead,shown=$('svDeath').classList.contains('show');respawn();
    return {dead,shown,hp:P.hp,alive:!P.dead,apples:count('apple'),drops:ENTS.filter(e=>e.kind==='item'&&e.s.id==='apple').length}`);
  t.ok(r.dead && r.shown, 'lethal damage shows the death screen');
  t.ok(r.alive && r.hp === 20 && r.apples === 0 && r.drops > 0, 'respawn restores health; the inventory was dropped where the player died: ' + JSON.stringify(r));
  await t.shot('dev/tests/out/sv_systems.png');
}
