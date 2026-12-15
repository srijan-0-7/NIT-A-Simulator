// Creative mode: item palette, no damage, instant breaking, flight, and switching modes keeps separate inventories.
import { X, startWorld } from './sv_lib.mjs';
export default async function (t) {
  await startWorld(t, 'creative', true);
  let r = await X(t, `return {mode:S.mode,hurt:hurtPlayer(10,'mob'),hp:P.hp}`);
  t.ok(r.mode === 'creative' && !r.hurt && r.hp === 20, 'Creative: no damage: ' + JSON.stringify(r));
  r = await X(t, `QA.key('KeyE');const k=S.ui&&S.ui.kind;const n=S.ui&&S.ui.pal&&S.ui.pal.length;return {k,n}`);
  t.ok(r.k === 'creative' && r.n > 50, 'E opens the Creative palette: ' + JSON.stringify(r));
  await t.sleep(500); await t.shot('dev/tests/out/ui_creative.png');
  r = await X(t, `const el=document.querySelector('#svPal .svSlot');const id=S.ui.pal[0].id;el.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,button:0}));const c=CUR&&CUR.id;
    QA.click(QA.slotEl(sl=>sl.sec==='hot'&&!sl.get()));return {id,c,hot:P.inv.slice(0,9).filter(Boolean).map(s=>s.id+':'+s.n)}`);
  t.ok(r.c === r.id && r.hot.length === 1, 'a palette item can be picked up and dropped into the hotbar: ' + JSON.stringify(r));
  r = await X(t, `const tabs=[...document.querySelectorAll('#svScreen [data-tab]')].map(b=>b.dataset.tab);document.querySelector('#svScreen [data-tab="search"]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));
    const s=$('svSearch');s.value='diamond';s.dispatchEvent(new Event('input'));return {tabs,found:S.ui.pal.map(x=>x.id).slice(0,8)}`);
  t.ok(r.found.length && r.found.every(id => /diamond/.test(id)), 'searching the palette filters items: ' + r.found.join(','));
  await X(t, `closeUI(true);return 1`);
  r = await X(t, `const a=QA.arena();setBlock(a[0]+2,a[1]+1,a[2],'obsidian');const L=[a[0]+2,a[1]+1,a[2]];QA.run(.3);P.inv[0]=null;P.sel=0;QA.aim(...L);lastPlace=0;lmb=true;frame(.05);lmb=false;return nameAt(...L)`);
  t.ok(r === 'air', 'Creative breaks even obsidian instantly: ' + r);
  r = await X(t, `const y0=player.p.y;QA.key('Space');frame(.05);QA.key('Space',false);frame(.05);QA.key('Space');frame(.05);const f=P.flying;K.Space=true;QA.run(1);K.Space=false;QA.key('Space',false);return {f,rise:player.p.y-y0}`);
  t.ok(r.f && r.rise > 3, 'double-tapping jump flies up: ' + JSON.stringify(r));
  r = await X(t, `P.inv[0]={id:'bedrock',n:64};await switchMode('survival');const a={mode:S.mode,inv:P.inv.filter(Boolean).map(s=>s.id)};await switchMode('creative');a.back=P.inv.filter(Boolean).map(s=>s.id);return a`);
  t.ok(r.mode === 'survival' && !r.inv.includes('bedrock') && r.back.includes('bedrock'), 'Survival and Creative keep separate inventories: ' + JSON.stringify(r));
}
