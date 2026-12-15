import { readFileSync } from 'node:fs';
export default async function (t) {
  await t.wait("document.getElementById('go') && !document.getElementById('go').disabled", 120000);
  await t.ev("document.getElementById('go').click()");
  await t.sleep(3000);
  for (const raw of readFileSync(process.env.PROBE, 'utf8').split(/^---$/m)) { const s = raw.trim(); if (!s) continue;
    if (/^sleep \d+$/.test(s)) { await t.sleep(+s.slice(6)); continue }
    try { console.log('  ' + await t.ev(`(async()=>JSON.stringify(await nitaDbg.ev(${JSON.stringify('(async()=>{' + s + '})()')})))()`)) } catch (e) { console.log('ERR ' + e.message.slice(0, 400)) } }
}
