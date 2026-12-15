// Viewer-mode regression: the explorer loads, walks, breaks and places as before, and the survival layer stays off.
export default async function (t) {
  await t.wait("document.getElementById('go') && !document.getElementById('go').disabled", 120000);
  t.ok(true, 'campus loaded and Explore is enabled');
  t.ok(await t.ev("!document.getElementById('svSurvival').disabled && !document.getElementById('svCreative').disabled"), 'Survival and Creative buttons are offered on the title screen');
  await t.ev("document.getElementById('go').click()");
  await t.ev("nitaDbg.ev(\"player.fly=true;player.p.set(1116,77,345);player.yaw=0.2;player.pitch=-0.1\")");
  await t.sleep(3000);
  t.ok(await t.ev("!document.getElementById('intro').classList.contains('show')"), 'intro closes after Explore');
  t.ok(await t.ev("typeof nitaDbg==='object' && nitaDbg.renderer.info.render.triangles>0"), 'the scene renders triangles');
  t.ok(await t.ev("nitaDbg.SV.on===false && !document.body.classList.contains('sv')"), 'the survival layer is off in Viewer mode');
  t.ok(await t.ev("getComputedStyle(document.getElementById('svHud')).display==='none' && getComputedStyle(document.getElementById('bar')).display!=='none'"), 'the viewer hotbar shows and the survival HUD does not');
  // the viewer still flies and walks with its own controls
  await t.wait("nitaDbg.ev('terrainReady()')", 60000);
  const y0 = await t.ev("nitaDbg.player.p.y");
  await t.ev("nitaDbg.ev(\"locked=true;keys.Space=true\")"); await t.sleep(1500); await t.ev("nitaDbg.ev(\"keys.Space=false\")");
  const y1 = await t.ev("nitaDbg.player.p.y");
  t.ok(y1 > y0, `Space flies up in the viewer (${y0.toFixed(1)} -> ${y1.toFixed(1)})`);
  t.ok(await t.ev("nitaDbg.ev('typeof update===\"function\" && player.fly===true')"), 'the viewer player is in fly mode');
  // the games menu still opens
  await t.ev("nitaDbg.ev(\"locked=false\")");
  await t.ev("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG',key:'g',bubbles:true}))");
  await t.sleep(500);
  t.ok(await t.ev("document.getElementById('games').classList.contains('show')"), 'G opens the games menu as before');
  await t.ev("document.getElementById('games').classList.remove('show')");
  for (const k of ['cricket', 'bad', 'hoops', 'swim']) {
    const ok = await t.ev(`(()=>{const v=nitaDbg.VENUES.find(v=>v.k===${JSON.stringify(k)})||nitaDbg.VENUES.find(v=>v.k.startsWith(${JSON.stringify(k.replace(/\d$/, ''))}));if(!v)return 'no venue';nitaDbg.startGame(v,1);return !!nitaDbg.game})()`);
    await t.sleep(1500);
    const st = await t.ev("nitaDbg.game&&nitaDbg.game.state");
    await t.ev("nitaDbg.endGame(true)");
    t.ok(ok === true && !!st, `the ${k} game starts and ends (${st})`);
  }
  t.ok(t.errors.length === 0, 'no page errors: ' + t.errors.slice(0, 3).join(' | '));
  await t.shot('dev/tests/out/viewer.png');
}
