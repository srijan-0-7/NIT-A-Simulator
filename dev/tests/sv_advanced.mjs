// Advanced survival systems on a test platform: farming, armour, bows, shields, explosions and protection,
// enchanting, anvils, redstone, doors, beds, ladders, light, saplings, lava and weather.
import { X, startWorld } from './sv_lib.mjs';
export default async function (t) {
  await startWorld(t, 'survival', true);
  const A = await X(t, `return QA.arena()`);
  const [ax, ay, az] = A, fy = ay + 1;   // fy: the first air layer above the floor
  const reset = `player.p.set(${ax}+.5,${fy}+.02,${az}+.5);player.v.set(0,0,0);P.fall=0;P.hp=20;P.hurtT=0;P.food=20;closeUI(true);for(const e of ENTS)if(e.kind==='mob'&&!e.persist)e.dead=true;`;
  let r;

  // ---- farming: till, plant, bone meal to ripe, harvest
  r = await X(t, `${reset}const x=${ax}+2,z=${az};setBlock(x,${ay},z,'dirt');setBlock(x+1,${ay},z,'water');QA.run(.3);
    P.inv[0]={id:'wooden_hoe',n:1};P.sel=0;QA.aim(x,${ay},z,.5,.98,.5);lastPlace=0;rightClick();const tilled=nameAt(x,${ay},z);
    P.inv[0]={id:'wheat_seeds',n:3};QA.aim(x,${ay},z,.5,.98,.5);lastPlace=0;rightClick();const planted=nameAt(x,${fy},z);
    P.inv[0]={id:'bone_meal',n:16};let bm=0;for(let i=0;i<16&&nameAt(x,${fy},z)!=='wheat_ripe';i++){QA.aim(x,${fy},z,.5,.2,.5);lastPlace=0;rightClick();bm++}
    const ripe=nameAt(x,${fy},z);P.inv[0]=null;QA.aim(x,${fy},z,.5,.2,.5);lmb=true;QA.run(.3);lmb=false;QA.toItems();QA.run(1.5);
    return {tilled,planted,ripe,bm,wheat:count('wheat'),seeds:count('wheat_seeds'),wet:hydrated(x,${ay},z)}`);
  t.ok(r.tilled === 'farmland', 'a hoe tills dirt into farmland: ' + r.tilled);
  t.ok(r.planted === 'wheat', 'seeds plant on farmland: ' + r.planted);
  t.ok(r.ripe === 'wheat_ripe' && r.bm <= 6, 'bone meal grows wheat to ripe: ' + JSON.stringify(r));
  t.ok(r.wheat >= 1, 'harvesting ripe wheat gives wheat (and seeds): ' + JSON.stringify(r));
  r = await X(t, `const x=${ax}+2,z=${az}+2;setBlock(x,${ay},z,'farmland');setBlock(x,${fy},z,'carrots');const t0=S.tick;let g=0;W2.time=6000;RULES.doDaylightCycle=false;
    for(let i=0;i<400&&nameAt(x,${fy},z)!=='carrots_ripe';i++){for(let k=0;k<20;k++)randomTick(PK(x,${fy},z))}return {now:nameAt(x,${fy},z),soil:nameAt(x,${ay},z)}`);
  t.ok(r.now === 'carrots_ripe', 'crops grow on random ticks: ' + JSON.stringify(r));

  // ---- armour reduces damage; the shield blocks a frontal hit
  r = await X(t, `${reset}P.arm=[null,null,null,null];hurtPlayer(10,'mob');const bare=20-P.hp;P.hp=20;P.hurtT=0;P.arm=[{id:'diamond_helmet',n:1},{id:'diamond_chestplate',n:1},{id:'diamond_leggings',n:1},{id:'diamond_boots',n:1}];
    hurtPlayer(10,'mob');const armd=20-P.hp;const wear=P.arm[1].dmg;P.arm=[null,null,null,null];return {bare,armd,wear,pts:(P.arm=[{id:'iron_chestplate',n:1},null,null,null],armorPts()[0])}`);
  t.ok(r.bare === 10 && r.armd < 4 && r.wear > 0, 'full diamond armour cuts a 10-point hit to ' + r.armd + ' and wears the armour: ' + JSON.stringify(r));
  r = await X(t, `${reset}P.arm=[null,null,null,null];P.off={id:'shield',n:1};rmb=true;startUse('shield');QA.run(.5);const fwd=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
    const from=player.p.clone().addScaledVector(fwd,2);const hit=hurtPlayer(6,'mob',{from});rmb=false;stopUse(false);return {blocked:!hit,hp:P.hp,shield:P.off&&P.off.dmg}`);
  t.ok(r.blocked && r.hp === 20 && r.shield > 0, 'a raised shield blocks a hit from the front: ' + JSON.stringify(r));

  // ---- bow: charge and release fires an arrow that damages a mob
  r = await X(t, `${reset}P.off=null;P.inv[0]={id:'bow',n:1};P.inv[1]={id:'arrow',n:5};P.sel=0;const m=spawnMob('pig',player.p.x,player.p.y,player.p.z-8);m.persist=1;m.think=99;
    QA.aim(fl(m.p.x),fl(m.p.y),fl(m.p.z),.0,.6,.0);rmb=true;rightClick();QA.run(1.2,()=>{m.v.set(0,0,0);m.p.set(player.p.x,${fy},player.p.z-8);QA.aim(fl(m.p.x),fl(m.p.y),fl(m.p.z),0,.6,0)});rmb=false;stopUse(true);
    QA.run(1.5,()=>{m.v.set(0,m.v.y,0)});return {arrows:count('arrow'),hp:m.hp,max:m.maxHp,bow:P.inv[0]&&P.inv[0].dmg}`);
  t.ok(r.arrows === 4 && r.bow === 1, 'drawing and releasing the bow uses an arrow and bow durability: ' + JSON.stringify(r));
  t.ok(r.hp < r.max, 'the arrow hits the pig: ' + JSON.stringify(r));

  // ---- creeper: explodes next to the player, breaks blocks, never inside protected campus zones
  r = await X(t, `${reset}W2.time=18000;RULES.mobGriefing=true;const x=${ax}+6,z=${az}+6;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)setBlock(x+dx,${fy},z+dz,'oak_planks');
    player.p.set(x+.5,${fy}+1.02,z+3.5);const c=spawnMob('creeper',x+.5,${fy}+1,z+1.5);c.persist=1;let minHp=P.hp,boom=false;QA.run(6,()=>{if(c.dead)boom=true;minHp=Math.min(minHp,P.hp)});
    let left=0;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(nameAt(x+dx,${fy},z+dz)==='oak_planks')left++;return {boom,left,hp:minHp}`);
  t.ok(r.boom && r.left < 9 && r.hp < 20, 'a creeper hisses, explodes, breaks blocks and hurts the player: ' + JSON.stringify(r));
  r = await X(t, `const v=VENUES[0];const x=Math.round(v.cx),y=v.y+1,z=Math.round(v.cz);const before=nameAt(x,y-1,z);explode(x+.5,y+.5,z+.5,4,{byMob:1});QA.run(.2);
    return {zone:protectedAt(x,y,z,true),before,after:nameAt(x,y-1,z)}`);
  t.ok(r.zone && r.before === r.after, 'an explosion inside a protected campus venue changes nothing: ' + JSON.stringify(r));

  // ---- enchanting table and anvil
  r = await X(t, `${reset}P.xpL=30;const o=enchantOffers({id:'diamond_sword',n:1},15,12345);return o&&o.map(x=>x&&[x.cost,x.list])`);
  t.ok(r && r[2] && r[2][0] >= 20 && r[2][1].length, 'with 15 bookshelves the enchanting table offers level-30-class enchantments: ' + JSON.stringify(r));
  r = await X(t, `${reset}const x=${ax}-3,z=${az}-3;setBlock(x,${fy},z,'enchanting_table');QA.aim(x,${fy},z);lastPlace=0;rightClick();const k=S.ui&&S.ui.kind;S.ui.box[0]={id:'iron_pickaxe',n:1};S.ui.box[1]={id:'lapis_lazuli',n:3};P.xpL=10;refresh();
    const b=document.querySelector('#svOffers [data-o="0"]');b&&b.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));const it=S.ui.box[0];closeUI(true);return {k,ench:it&&it.ench,lvl:P.xpL,pick:count('iron_pickaxe')}`);
  t.ok(r.k === 'enchant' && r.ench && Object.keys(r.ench).length && r.lvl < 10, 'enchanting a pickaxe spends levels and lapis: ' + JSON.stringify(r));
  r = await X(t, `const a={id:'iron_sword',n:1,dmg:200},b={id:'iron_sword',n:1,dmg:100};const res=anvilResult(a,b,null);const named=anvilResult({id:'iron_sword',n:1},null,'Campus Blade');
    const book=anvilResult({id:'diamond_pickaxe',n:1},{id:'enchanted_book',n:1,ench:{efficiency:4}},null);return {rep:res&&[res.dmg,res.cost],name:named&&named.name,book:book&&book.ench}`);
  t.ok(r.rep && r.rep[0] < 100 && r.name === 'Campus Blade' && r.book && r.book.efficiency === 4, 'the anvil repairs, renames and applies books: ' + JSON.stringify(r));

  // ---- redstone: lever powers a lamp through dust; a piston pushes a block
  r = await X(t, `${reset}const x=${ax}-6,z=${az}+4,y=${fy};setBlock(x,y,z,'lever');setBlock(x+1,y,z,'redstone_wire');setBlock(x+2,y,z,'redstone_wire');setBlock(x+3,y,z,'redstone_lamp');QA.run(.3);
    const off=nameAt(x+3,y,z);player.p.set(x+.5,y+.02,z-1.6);QA.aim(x,y,z,.5,.1,.5);lastPlace=0;rightClick();QA.run(.6);const on=nameAt(x+3,y,z);const wire=nameAt(x+1,y,z);
    lastPlace=0;QA.aim(x,y,z,.5,.1,.5);rightClick();QA.run(.6);return {off,on,wire,again:nameAt(x+3,y,z)}`);
  t.ok(r.off === 'redstone_lamp' && r.on === 'redstone_lamp_on' && r.again === 'redstone_lamp', 'a lever lights a lamp through redstone dust and turns it off again: ' + JSON.stringify(r));
  r = await X(t, `const x=${ax}-6,z=${az}-4,y=${fy};setBlock(x,y,z,'piston',{state:{f:0}});setBlock(x+1,y,z,'cobblestone');setBlock(x-1,y,z,'redstone_block');QA.run(.6);return {head:nameAt(x+1,y,z),moved:nameAt(x+2,y,z)}`);
  t.ok(r.moved === 'cobblestone', 'a powered piston pushes the block in front: ' + JSON.stringify(r));

  // ---- door, bed, ladder
  r = await X(t, `${reset}const x=${ax}+4,z=${az}-4;P.inv[0]={id:'oak_door',n:1};P.sel=0;player.p.set(x+.5,${fy}+.02,z+2.5);QA.aim(x,${ay},z,.5,.98,.5);lastPlace=0;rightClick();
    const placed=[nameAt(x,${fy},z),nameAt(x,${fy}+1,z)];const solid0=!!hitsAt(x+.5,${fy},z+.5,.3,1.8);QA.aim(x,${fy},z,.5,.5,.5);lastPlace=0;rightClick();const s=st(x,${fy},z);const solid1=!!hitsAt(x+.5,${fy},z+.5,.3,1.8);return {placed,open:s&&s.open,solid0,solid1}`);
  t.ok(r.placed[0] === 'oak_door' && r.placed[1] === 'oak_door' && r.open, 'a door places two blocks tall and right click opens it: ' + JSON.stringify(r));
  r = await X(t, `${reset}const x=${ax}-2,z=${az}+8;setBlock(x,${fy},z,'red_bed');W2.time=18000;player.p.set(x+.5,${fy}+.02,z-1.5);QA.aim(x,${fy},z,.5,.4,.5);lastPlace=0;rightClick();QA.run(5);return {time:W2.time,bed:P.bed}`);
  t.ok((r.time < 2000 || r.time >= 23000) && r.bed, 'sleeping in a bed at night skips to morning and sets the spawn point: ' + JSON.stringify(r));
  r = await X(t, `${reset}const x=${ax}+8,z=${az}+8;for(let i=0;i<5;i++){setBlock(x,${fy}+i,z,'stone');setBlock(x,${fy}+i,z-1,'ladder',{shape:15})}player.p.set(x+.5,${fy}+.02,z-.5);K[SETTINGS.binds.forward]=true;player.yaw=Math.PI;QA.run(2.5);K[SETTINGS.binds.forward]=false;return {y:player.p.y-${fy},ladder:nameAt(x,${fy},z-1)}`);
  t.ok(r.y > 2, 'walking into a ladder climbs it: ' + JSON.stringify(r));

  // ---- block light, saplings, lava, weather
  r = await X(t, `const x=${ax}-8,z=${az}-8;const l0=lightNear(x,${fy},z+2,14);setBlock(x,${fy},z,'torch');QA.run(.1);return {l0,l1:lightNear(x,${fy},z+2,14),lum:LUMT[getB(x,${fy},z)]}`);
  t.ok(r.lum === 14 && r.l1 > r.l0, 'a torch emits light: ' + JSON.stringify(r));
  r = await X(t, `const x=${ax}+10,z=${az}-10;setBlock(x,${ay},z,'grass_block');setBlock(x,${fy},z,'oak_sapling');let n=0;for(;n<20&&nameAt(x,${fy},z)==='oak_sapling';n++)boneMeal(x,${fy},z);return {now:nameAt(x,${fy},z),top:nameAt(x,${fy}+3,z),n}`);
  t.ok(r.now === 'oak_log', 'bone meal grows a sapling into a tree: ' + JSON.stringify(r));
  r = await X(t, `${reset}const x=${ax}-10,z=${az}+10;setBlock(x,${fy},z,'lava');player.p.set(x+.5,${fy}+.02,z+.5);QA.run(1.5);const hp=P.hp,fire=P.fire;player.p.set(${ax}+.5,${fy}+.02,${az}+.5);return {hp,fire,cause:P.cause}`);
  t.ok(r.hp < 16 && r.fire > 0, 'lava burns: ' + JSON.stringify(r));
  r = await X(t, `${reset}P.fire=0;W2.weather='rain';W2.weatherLeft=2000;QA.run(8);return {rain:W2.rain,sky:skyLight()}`);
  t.ok(r.rain > .5, 'rain sets in: ' + JSON.stringify(r));
  await t.shot('dev/tests/out/sv_advanced.png');
}
