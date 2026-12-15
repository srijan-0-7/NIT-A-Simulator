// Core survival loop: mine a log by hand, pick it up, craft planks in the 2x2 grid with real slot clicks,
// place a block, then reload the page and check the world edit and the inventory were saved.
import { X, startWorld, installHelpers } from './sv_lib.mjs';
export default async function (t) {
  await startWorld(t, 'survival', true);
  const log = await X(t, `return QA.find('_log$',40)`);
  t.ok(!!log, 'a log is in reach of spawn: ' + JSON.stringify(log));
  if (!log) return;
  await X(t, `QA.goTo(...${JSON.stringify(log)});return QA.aim(...${JSON.stringify(log)})`);
  await X(t, `QA.run(1);return 1`);
  const aimed = await X(t, `QA.aim(...${JSON.stringify(log)});return tgt&&[tgt.x,tgt.y,tgt.z,nameAt(tgt.x,tgt.y,tgt.z)]`);
  t.ok(aimed && aimed[0] === log[0] && aimed[1] === log[1] && aimed[2] === log[2], 'the crosshair targets the log: ' + JSON.stringify(aimed));
  const bt = await X(t, `return breakTime(B[nameAt(...${JSON.stringify(log)})],held())`);
  t.ok(bt > 2 && bt < 4, 'a log takes about 3 s by hand: ' + bt);
  const t0 = await X(t, `return S.t`);
  const res = await X(t, `const L=${JSON.stringify(log)};let crack0=false;lmb=true;QA.run(6,()=>{QA.aim(...L);if(crack.visible)crack0=true});lmb=false;return {n:nameAt(...L),crack0,t:S.t}`);
  t.ok(!/_log$/.test(res.n), `the log broke within 6 s of game time (now ${res.n})`);
  t.ok(res.crack0, 'the crack overlay showed while mining');
  const picked = await X(t, `QA.toItems();QA.run(1.5);return P.inv.filter(Boolean).map(s=>s.id+':'+s.n)`);
  const inv = picked;
  t.ok(inv.some(s => /_log:/.test(s)), 'walking onto the drop picks it up: ' + inv.join(','));
  const logId = (inv.find(s => /_log:/.test(s)) || '').split(':')[0];

  // craft planks with real clicks on the inventory screen
  await X(t, `QA.key('KeyE');return 1`);
  const kind = await X(t, `return S.ui&&S.ui.kind`);
  t.ok(kind === 'inv', 'E opens the inventory: ' + kind);
  await X(t, `QA.click(QA.slotEl((sl,s)=>s&&/_log$/.test(s.id)));return CUR&&CUR.id`);
  await X(t, `QA.click(QA.slotEl(sl=>sl.sec==='grid'),2);return 1`);   // right click: one log into the grid
  const out = await X(t, `const o=SL.find(sl=>sl.out);const r=o&&o.get();return r&&r.id+':'+r.n`);
  t.ok(/_planks:4$/.test(out || ''), 'one log in the grid shows 4 planks: ' + out);
  await X(t, `QA.click(QA.slotEl(sl=>sl.out),0,true);return 1`);      // shift-click the output
  const planks = await X(t, `return count(${JSON.stringify(logId.replace(/_log$/, '_planks'))})`);
  t.ok(planks === 4, 'shift-click crafted 4 planks into the inventory: ' + planks);
  await X(t, `QA.key('Escape');return 1`);
  const closed = await X(t, `return !S.ui&&P.inv.filter(Boolean).map(s=>s.id+':'+s.n)`);
  t.ok(!!closed, 'Escape closes the inventory and returns grid items: ' + JSON.stringify(closed));

  // place a plank on the ground in front of the player
  const sel = await X(t, `const i=P.inv.findIndex(s=>s&&/_planks$/.test(s.id));if(i>8){const a=P.inv[0];P.inv[0]=P.inv[i];P.inv[i]=a;P.sel=0}else P.sel=i;return held()&&held().id`);
  const ground = await X(t, `const sp=W2.spawn;player.p.set(sp[0]+.5,sp[1]+.05,sp[2]+.5);player.v.set(0,0,0);QA.run(.5);const p=player.p;for(let r=2;r<=3;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)for(const dy of[-1,-2,0]){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const x=fl(p.x)+dx,z=fl(p.z)+dz,y=fl(p.y)+dy;if(OPQ[getB(x,y,z)]&&!getB(x,y+1,z)&&!getB(x,y+2,z)&&!protectedAt(x,y+1,z))return[x,y,z]}return null`);
  t.ok(!!ground, 'free ground near the player: ' + JSON.stringify(ground));
  if (ground) {
    const tg = await X(t, `QA.aim(${ground[0]},${ground[1]},${ground[2]},.5,.97,.5);const r=tgt&&[tgt.px,tgt.py,tgt.pz];lastPlace=0;mouse({button:2},true);mouse({button:2},false);return r`);
    ground.splice(0, 3, tg[0], tg[1] - 1, tg[2]);
    const placed = await X(t, `return nameAt(${tg[0]},${tg[1]},${tg[2]})`);
    t.ok(/_planks$/.test(placed), 'right click placed a plank against the targeted face: ' + placed + ' at ' + tg);
    const left = await X(t, `return count(${JSON.stringify(sel)})`);
    t.ok(left === 3, 'placing used one plank: ' + left);
  }
  // persistence: save, reload, continue
  await X(t, `await saveWorld(true);return 1`);
  await t.ev('location.reload()');
  await t.sleep(3000);
  await startWorld(t, 'survival', false);
  if (ground) {
    const again = await X(t, `return nameAt(${ground[0]},${ground[1] + 1},${ground[2]})`);
    t.ok(/_planks$/.test(again), 'the placed plank is still there after a reload: ' + again);
  }
  const inv2 = await X(t, `return P.inv.filter(Boolean).map(s=>s.id+':'+s.n)`);
  t.ok(inv2.some(s => /_planks:3$/.test(s)), 'the inventory was restored: ' + inv2.join(','));
  const logAgain = await X(t, `return nameAt(...${JSON.stringify(log)})`);
  t.ok(!/_log$/.test(logAgain), 'the mined log stays mined after a reload: ' + logAgain);
  await t.shot('dev/tests/out/sv_core.png');
}
