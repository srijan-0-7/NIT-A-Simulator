// Survival smoke test: the mode starts, the HUD draws, the player stands on the campus.
export default async function (t) {
  await t.wait("document.getElementById('svSurvival') && !document.getElementById('svSurvival').disabled", 120000);
  await t.ev("new Promise(r=>{const q=indexedDB.deleteDatabase('nita-survival');q.onsuccess=q.onerror=()=>r(1)})");
  await t.ev("document.getElementById('svSurvival').click()");
  await t.wait("nitaDbg.SV.debug.S.ready", 60000);
  t.ok(true, 'survival started');
  await t.sleep(4000);
  const st = await t.ev("(()=>{const D=nitaDbg.SV.debug,p=nitaDbg.player.p;return {mode:D.S.mode,hp:D.P.hp,food:D.P.food,pos:[p.x,p.y,p.z].map(v=>+v.toFixed(2)),ground:D.P.ground,ents:D.ENTS.length,spawn:D.W2.spawn}})()");
  console.log(JSON.stringify(st));
  t.ok(st.hp === 20 && st.food === 20, 'full health and food');
  t.ok(st.ground, 'player stands on the ground');
  await t.shot('dev/tests/out/sv_smoke.png');
}
