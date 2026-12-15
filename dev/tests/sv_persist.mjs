import { X, startWorld } from './sv_lib.mjs';
export default async function (t) {
  await startWorld(t, 'survival', true);
  console.log(await X(t, `setBlock(fl(player.p.x)+2,fl(player.p.y),fl(player.p.z),'oak_planks');P.inv[0]={id:'stone',n:5};try{await saveWorld(true)}catch(e){return 'ERR '+e}return {keys:await dbKeys(),dirty:S.dirty,ready:S.ready}`));
  await t.ev('location.reload()');
  await t.wait("document.getElementById('svSurvival') && !document.getElementById('svSurvival').disabled", 120000);
  console.log(await t.ev(`new Promise(r=>{const q=indexedDB.open('nita-survival');q.onsuccess=()=>{const d=q.result;const g=d.transaction('kv').objectStore('kv').getAllKeys();g.onsuccess=()=>r(JSON.stringify(g.result))};q.onerror=()=>r('err')})`));
  console.log(await t.ev(`document.getElementById('svSurvival').textContent`));
}
