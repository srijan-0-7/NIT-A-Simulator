// Ad-hoc probe: start a fresh Survival (or Creative) world, then run each snippet in PROBE (a file of
// "---"-separated JS bodies evaluated in the page's script scope via nitaDbg.ev). "sleep N" pauses N ms; "shot NAME" saves a screenshot.
import { readFileSync } from 'node:fs';
export default async function (t) {
  const mode = process.env.MODE || 'survival';
  await t.wait("document.getElementById('svSurvival') && !document.getElementById('svSurvival').disabled", 120000);
  if (!process.env.KEEP) await t.ev("new Promise(r=>{const q=indexedDB.deleteDatabase('nita-survival');q.onsuccess=q.onerror=()=>r(1)})");
  await t.ev(`document.getElementById('${mode === 'creative' ? 'svCreative' : 'svSurvival'}').click()`);
  await t.wait("nitaDbg.SV.debug.S.ready", 60000);
  for (const raw of readFileSync(process.env.PROBE, 'utf8').split(/^---$/m)) {
    const s = raw.trim(); if (!s) continue;
    if (/^sleep \d+$/.test(s)) { await t.sleep(+s.slice(6)); continue }
    if (/^shot \w+$/.test(s)) { await t.shot(`dev/tests/out/${s.slice(5)}.png`); continue }
    try { const v = await t.ev(`(async()=>{const r=await nitaDbg.ev(${JSON.stringify('(async()=>{' + s + '})()')});return JSON.stringify(r)})()`); console.log('> ' + s.split('\n')[0].slice(0, 80) + '\n  ' + String(v).slice(0, 1500)) }
    catch (e) { console.log('> ' + s.slice(0, 80) + '\n  ERR ' + e.message.slice(0, 600)) }
  }
}
