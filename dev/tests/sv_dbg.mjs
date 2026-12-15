import { X, startWorld } from './sv_lib.mjs';
import { readFileSync } from 'node:fs';
export default async function (t) {
  await startWorld(t, process.env.MODE || 'survival', !process.env.KEEP);
  for (const raw of readFileSync(process.env.PROBE, 'utf8').split(/^---$/m)) { const s = raw.trim(); if (!s) continue;
    if (/^sleep \d+$/.test(s)) { await t.sleep(+s.slice(6)); continue }
    if (/^shot \w+$/.test(s)) { await t.shot(`dev/tests/out/${s.slice(5)}.png`); continue }
    try { console.log('> ' + s.split('\n')[0].slice(0, 70) + '\n  ' + JSON.stringify(await X(t, s)).slice(0, 1500)) } catch (e) { console.log('> ' + s.slice(0, 70) + '\n  ERR ' + e.message.split('\n')[0].slice(0, 300)) } }
}
