export default async function (t) {
  await t.wait("document.getElementById('svSurvival') && !document.getElementById('svSurvival').disabled", 120000);
  await t.ev("new Promise(r=>{const q=indexedDB.deleteDatabase('nita-survival');q.onsuccess=q.onerror=q.onblocked=()=>r(1)})");
  await t.ev("document.getElementById('svSurvival').click()");
  await t.wait("nitaDbg.SV.debug.S.ready", 60000);
  for (let i = 0; i < 6; i++) {
    await t.sleep(5000);
    console.log(await t.ev("JSON.stringify({term:document.getElementById('terrain').hidden?'':document.getElementById('terrain').textContent,y:nitaDbg.player.p.y.toFixed(2),g:nitaDbg.SV.debug.P.ground})"));
  }
  await t.shot('dev/tests/out/sv_probe.png');
}
