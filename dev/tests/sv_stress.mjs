// Stress: long simulated play, heavy block edits, a mob flood, explosions, big saves and real-time frame rate.
// Checks that the mob cap holds, memory comes back down, saves stay fast, and nothing throws.
import { X, startWorld } from './sv_lib.mjs';
const mem = t => t.ev("(()=>{const m=nitaDbg.renderer.info.memory;return {geo:m.geometries,tex:m.textures,heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):0}})()");
const fps = async (t, ms) => t.ev(`new Promise(r=>{let n=0,worst=0,last=performance.now();const t0=last;function f(now){n++;worst=Math.max(worst,now-last);last=now;if(now-t0<${ms})requestAnimationFrame(f);else r({fps:Math.round(n*1000/(now-t0)),worst:Math.round(worst)})}requestAnimationFrame(f)})`);

export default async function (t) {
  await startWorld(t, 'survival', true);
  await t.sleep(4000);
  const m0 = await mem(t);
  // headless Chrome renders in software, so frame rates are compared with this baseline rather than a fixed number
  const f0 = await fps(t, 3000);
  console.log('baseline', JSON.stringify(m0), JSON.stringify(f0));

  // 1. three in-game days at 20 TPS (72 000 ticks), with natural spawning, day and night
  let r = await X(t, `const t0=performance.now();P.god=true;const counts=[];
    for(let d=0;d<6;d++){QA.run(600,()=>{P.hp=20;P.food=20;P.air=300});counts.push(ENTS.filter(e=>e.kind==='mob'&&!e.dead).length)}
    return {ms:Math.round(performance.now()-t0),counts,time:W2.time,day:W2.day}`);
  const cap = Math.max(...r.counts);
  t.ok(cap <= 40, `mob population stays under the cap over 3 simulated days (max ${cap}): ` + JSON.stringify(r));

  // 2. 4 000 block edits around the player, then a full remesh
  r = await X(t, `const t0=performance.now();const c=[fl(player.p.x),fl(player.p.z)];let n=0;
    for(let dx=-20;dx<20;dx++)for(let dz=-20;dz<20;dz++)for(let y=110;y<112;y++){if(setBlock(c[0]+dx,y,c[1]+dz,(dx+dz)&1?'cobblestone':'glowstone',{quiet:true}))n++}
    for(let dx=-20;dx<20;dx++)for(let dz=-20;dz<20;dz++){if(setBlock(c[0]+dx,111,c[1]+dz,0,{quiet:true}))n++}
    flushRemesh();return {n,ms:Math.round(performance.now()-t0),edits:EDIT.size??Object.keys(EDIT).length}`);
  t.ok(r.n >= 4000 && r.ms < 8000, `4 000 edits apply and remesh quickly: ` + JSON.stringify(r));
  await t.sleep(3000);
  const f1 = await fps(t, 3000);
  t.ok(f1.fps >= f0.fps * .6, 'frame rate holds after the edits and glowstone light: ' + JSON.stringify(f1));

  // 3. a mob flood: 120 zombies and skeletons around the player at night, simulated for 30 s
  r = await X(t, `W2.time=18000;const p=player.p;let s=0;for(let i=0;i<120;i++){const a=i/120*6.283,rr=6+i%10;if(spawnMob(i&1?'zombie':'skeleton',p.x+Math.cos(a)*rr,p.y+1,p.z+Math.sin(a)*rr))s++}
    const t0=performance.now();QA.run(30,()=>{P.hp=20;P.food=20});const ms=performance.now()-t0;
    return {spawned:s,alive:ENTS.filter(e=>e.kind==='mob'&&!e.dead).length,msPerTick:+(ms/600).toFixed(2),hp:P.hp}`);
  t.ok(r.spawned >= 100 && r.msPerTick < 25, '120 hostile mobs simulate under 25 ms a tick: ' + JSON.stringify(r));
  const f2 = await fps(t, 3000);
  t.ok(f2.fps >= f0.fps * .4, 'frame rate holds with the mob flood on screen: ' + JSON.stringify(f2));

  // 4. explosions: 25 blasts off the campus landmarks
  r = await X(t, `const p=player.p;const t0=performance.now();for(let i=0;i<25;i++)explode(p.x+30+(i%5)*6,p.y,p.z+30+fl(i/5)*6,4,{});QA.run(2,()=>{P.hp=20});flushRemesh();return {ms:Math.round(performance.now()-t0),hp:P.hp,dead:P.dead}`);
  t.ok(!r.dead && r.ms < 10000, '25 explosions resolve: ' + JSON.stringify(r));

  // 5. clear the mobs and check that GPU memory comes back
  await X(t, `for(const e of ENTS)if(e.kind==='mob')e.dead=true;QA.run(5);return 1`);
  await t.sleep(3000);
  const m1 = await mem(t);
  t.ok(m1.geo <= m0.geo * 1.6 + 200 && m1.tex <= m0.tex + 40, `GPU memory returns after the flood: ${JSON.stringify(m0)} -> ${JSON.stringify(m1)}`);

  // 6. saving a large world stays quick and round-trips
  r = await X(t, `const t0=performance.now();await saveWorld(true);const ms=performance.now()-t0;const n=EDIT.size??Object.keys(EDIT).length;const ok=await loadWorld();return {ms:Math.round(ms),edits:n,ok}`);
  t.ok(r.ok && r.ms < 5000, 'the big world saves and loads: ' + JSON.stringify(r));

  // 7. repeated opening and closing of every screen
  r = await X(t, `for(let i=0;i<40;i++){openUI('inv');closeUI(true);pause(true);pause(false)}return document.querySelectorAll('#svScreen .svSlot').length`);
  t.ok(r < 200, 'screens do not pile up DOM nodes: ' + r);

  t.ok(t.errors.length === 0, 'no page errors: ' + t.errors.slice(0, 3).join(' | '));
  console.log('end', JSON.stringify(await mem(t)));
  await t.shot('dev/tests/out/sv_stress.png');
}
