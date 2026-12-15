"""Build site/index.html: the base page + the game/Christmas modules, with the hooks patched in.

Run from anywhere:  python build/build.py
Reads  src/base/base.html and src/modules/sp_*.js (concatenated in MODULES order)
Writes site/index.html
Every patch is an exact string replacement that must match exactly once. If the base page changes
and a patch no longer matches, the build stops and prints which one.
"""
import sys, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODULES=['core','racket','hoops_pens','more','venues','xmas','polish']   # order matters: later modules use earlier ones
P=os.path.join(ROOT,'site','index.html')
SPORTS=''.join(open(os.path.join(ROOT,'src','modules',f'sp_{m}.js'),encoding='utf8').read() for m in MODULES)
s=open(os.path.join(ROOT,'src','base','base.html'),encoding='utf8').read()
def rep(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: sys.exit(f'count {c} for: {a[:90]}')
    s=s.replace(a,b)

# ---- the sports module
a=s.index('// ---------- sports: badminton and table tennis in the ABV hall ----------')
end="canvas.addEventListener('touchstart',e=>{if(game&&game.state!=='over')press('hit')},{passive:true});"
b=s.index(end)+len(end)
s=s[:a]+SPORTS+s[b:]

# ---- css
rep("#gHit{width:108px;height:108px;background:rgba(232,104,42,.88)}\n#gDrop{width:78px;height:78px;background:rgba(14,28,44,.72)}\n",
"""#gBtns button{width:84px;height:84px;background:rgba(14,28,44,.72);transition:transform .08s}
#gBtns button.p{width:108px;height:108px;background:rgba(232,104,42,.88)}
#gBtns button.dn{transform:scale(.92)}
#gBtns:empty{display:none!important}
#gMeter{position:fixed;right:28px;top:50%;transform:translateY(-50%);width:26px;height:min(240px,40vh);border-radius:13px;background:rgba(14,28,44,.7);border:2px solid rgba(255,255,255,.5);overflow:hidden;display:none}
#gMeter.on{display:block}
#gMeterZone{position:absolute;left:0;right:0;background:rgba(61,220,132,.55);border-top:2px solid #3ddc84;border-bottom:2px solid #3ddc84}
#gMeterFill{position:absolute;left:3px;right:3px;bottom:3px;border-radius:9px;background:linear-gradient(#ffd34d,#ef6a3a)}
body.touch #gMeter{right:auto;left:22px}
#games{left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;padding:20px 22px}
#games h2{font:800 28px/1.1 Archivo,sans-serif;margin:0 0 4px}
#games>p{margin:0 0 14px;color:var(--dim);font-size:14px}
#gList{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
#gList button{text-align:left;background:rgba(255,255,255,.06);border:1px solid var(--line);border-radius:12px;padding:12px 14px;min-height:76px;color:var(--ink)}
#gList button:hover,#gList button:focus-visible{background:rgba(239,106,58,.22);border-color:var(--acc)}
#gList b{display:block;font:800 16px/1.2 Archivo,sans-serif}
#gList small{display:block;color:var(--dim);font-size:12px;margin-top:3px}
#gList em{display:block;font-style:normal;color:#ffd34d;font-size:12px;margin-top:4px}
#vig{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity 1s;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(40,12,36,.38) 100%)}
body.festive #vig{opacity:1}
.badge{display:inline-block;font:800 12px Archivo,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#ffe7a3;background:linear-gradient(90deg,#8e1b1b,#b8321f);border-radius:999px;padding:4px 10px;margin-bottom:10px}
#intro{box-shadow:0 20px 60px rgba(0,0,0,.35)}
#tools button#bFest.on{background:#b8321f;border-color:#b8321f}
#tools button#bPlay{background:var(--acc);border-color:var(--acc);color:#fff}
""")

# ---- html
rep('<div id="gHelp">Space or click: hit when the ring turns green · Shift or right click: drop · A / D: aim · Esc: leave</div>\n<div id="gBtns"><button id="gDrop">Drop</button><button id="gHit">Hit</button></div>\n<button id="gLeave">Leave court</button>',
    '<div id="gHelp"></div>\n<div id="gBtns"></div>\n<div id="gMeter"><div id="gMeterZone"></div><div id="gMeterFill"></div></div>\n<button id="gLeave">Leave</button>')
rep('<div><button id="gAgain">Play again</button><button id="gOut">Leave court</button></div></div>',
    '<div><button id="gAgain">Play again</button><button id="gOut">Leave</button></div></div>\n<div id="games" class="panel"><h2>Games on campus</h2><p>Nine games at five venues. Pick one to go there and play.</p><div id="gList"></div></div>')
rep('<canvas id="c"></canvas>','<canvas id="c"></canvas>\n<div id="vig"></div>')
rep('  <button id="bFly" class="on" title="F">Flying</button>','  <button id="bPlay" title="G">Games</button>\n  <button id="bFly" class="on" title="F">Flying</button>')
rep('  <button id="bPhoto" title="H">Photo</button>','  <button id="bPhoto" title="H">Photo</button>\n  <button id="bFest" title="X">Festive</button>')
rep('  <h1>NIT Agartala, in your browser</h1>\n  <p>The whole campus from the NIT Agartala Minecraft world, about 1.9 by 2 km at one block per metre. Fly over it, walk the roads, and step inside the Library, the hostels and the auditoriums.</p>',
    '  <span class="badge">Christmas edition</span>\n  <h1>NIT Agartala, in your browser</h1>\n  <p>The whole campus from the NIT Agartala Minecraft world, about 1.9 by 2 km at one block per metre, dressed for Christmas. Fly over it at sunset, find the tree in Knowledge Park, and play seven sports at the ABV complex and the RNT ground.</p>')
rep('    <kbd>E</kbd><span>Play badminton or table tennis in the ABV hall (it is in Places)</span>',
    '    <kbd>G / E</kbd><span>Games: badminton, table tennis, basketball, penalties, swimming, the gym, cricket and volleyball. E plays the one you are standing at</span>\n    <kbd>X</kbd><span>Christmas lights, snow and glow on or off</span>')

# ---- input hooks
rep("  if(game){gameKey(e);return}\n  if(e.code==='Escape'&&$('gStart').classList.contains('show')){$('gStart').classList.remove('show');return}",
    "  if(game){gameKey(e,true);return}\n  if(e.code==='Escape'&&($('gStart').classList.contains('show')||$('games').classList.contains('show'))){$('gStart').classList.remove('show');$('games').classList.remove('show');return}")
rep("  else if(e.code==='KeyE'&&nearV)openStart(nearV);","  else if(e.code==='KeyE'&&nearV)openStart(nearV);\n  else if(e.code==='KeyG')toggleGames();\n  else if(e.code==='KeyX')setFestive(!festive);")
rep("addEventListener('keyup',e=>{keys[e.code]=false});","addEventListener('keyup',e=>{keys[e.code]=false;if(game)gameKey(e,false)});")
rep("  if(game){if(game.state!=='over')press(e.button===2?'drop':'hit');return}","  if(game){mouseGame(e,true);return}")
rep("function panelOpen(){return $('places').classList.contains('show')||","function panelOpen(){return $('games').classList.contains('show')||$('places').classList.contains('show')||")
rep("function closePanels(){for(const id of['places','mapbox'])$(id).classList.remove('show');","function closePanels(){for(const id of['places','mapbox','games'])$(id).classList.remove('show');")

# ---- festive lantern colours on chunk glow points
rep("c.g=new THREE.Points(g,glowMat);","g.setAttribute('color',new THREE.BufferAttribute(glowColours(d.r.e),3));c.g=new THREE.Points(g,festive?glowMatF:glowMat);")

# ---- time of day: sunset by default; overlays and festive glow follow the light
rep("let tod=0;","let tod=1;")
rep("  glowMat.opacity=t.lamp;glowMat.visible=t.lamp>0;","  glowMat.opacity=t.lamp;glowMat.visible=t.lamp>0;glowMatF.opacity=Math.min(1,t.lamp*1.15);glowMatF.visible=t.lamp>0;\n  if(typeof ovMats!=='undefined'){const ov=[1,.9,.58][tod];for(const m of ovMats)m.color.setScalar(ov)}")

# ---- init and loop
rep("  buildHall();W.places.push(['ABV hall: badminton and table tennis',1068,76,306]);",
    """  buildVenues();buildXmas();setupBloom();initPolish();
  W.places.push(['Christmas tree, Knowledge Park',578,75,1186],['ABV indoor hall: badminton and table tennis',1135,76,306],['ABV dome: basketball shootout',1212,75,343],
    ['ABV stadium: penalty shootout',984,73,262],['ABV aquatics centre',1083,76,306],['ABV gym',1118,76,347],['RNT ground: cricket and volleyball',1008,82,870]);
  buildGames();""")
rep("    checkVenue();\n","    checkVenue();\n    if(frame%30===0){applyEdits();placeSmallTrees()}\n")
rep("  renderer.render(scene,camera);\n  requestAnimationFrame(loop);","  try{stepXmas(now)}catch(e){console.warn(e)}\n  syncFog();if(frame%10===0)cullDecor();\n  if(composer&&festive&&useGlow())composer.render();else renderer.render(scene,camera);\n  requestAnimationFrame(loop);")
rep("  if(game)stepGame(dt);","  if(game){try{stepGame(dt)}catch(e){console.error(e);endGame();flash('Sorry, that game hit a problem and was stopped.',2500)}}")
rep("    else{for(const k of ts)if(!tiles.has(k))loadTile(k).catch(err=>status(err.message));break}",
    "    else{let wait=false;for(const k of ts)if(!tiles.has(k)){const f=tileFail.get(k);if(f&&performance.now()<f.at){wait=true;continue}loadTile(k).then(()=>tileFail.delete(k),err=>{const n=(tileFail.get(k)||{n:0}).n+1;tileFail.set(k,{n,at:performance.now()+Math.min(30000,1000*2**n)});if(n>2)status('Having trouble loading part of the campus. Retrying…')})}if(!wait)break}")
rep("let loadedBytes=0;","let loadedBytes=0;const tileFail=new Map();")

# ---- games menu and festive button
rep("function esc(s){return String(s).replace(","""function buildGames(){
  const order=['bad','tt','hoops','pens','swim','bench','tread','cricket','volley'],where={bad:'ABV indoor hall',tt:'ABV indoor hall',hoops:'ABV dome',pens:'ABV stadium',swim:'ABV aquatics',bench:'ABV gym',tread:'ABV gym',cricket:'RNT ground',volley:'RNT ground'};
  const UNITS={hoops:' pts',pens:' goals',swim:' s',bench:' kg',tread:' m',cricket:' runs'};
  const draw=()=>{$('gList').innerHTML=order.map(k=>{let best='';try{const b=localStorage.getItem('nita-best-'+k);if(b)best=`Best: ${b}${UNITS[k]||''}`}catch(e){}
    return `<button data-k="${k}"><b>${esc(GAMES[k].title)}</b><small>${esc(where[k])}</small>${best?`<em>${esc(best)}</em>`:''}</button>`}).join('')};
  draw();$('bPlay').addEventListener('click',e=>{toggleGames();e.currentTarget.blur()});
  $('gList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const v=VENUES.find(q=>q.k===b.dataset.k),ex=GAMES[v.k].exit||[0,0];
    if(game)endGame(true);if(tour)endTour();if(player.fly)toggleFly();player.p.set(v.cx+ex[0],v.y+.05,v.cz+ex[1]);player.v.set(0,0,0);player.yaw=Math.atan2(ex[0],ex[1]);player.pitch=-.2;
    started=true;showIntro(false);$('games').classList.remove('show');openStart(v)});
  $('bFest').addEventListener('click',e=>{setFestive(!festive);e.currentTarget.blur()});
  toggleGames.draw=draw}
function toggleGames(){const g=$('games'),on=!g.classList.contains('show');closePanels();if(on&&toggleGames.draw)toggleGames.draw();g.classList.toggle('show',on);if(on){showIntro(false);if(locked)document.exitPointerLock()}}
function esc(s){return String(s).replace(""")

# ---- search metadata
i=s.index('<meta name="claude:search" content="');j=s.index('">',i)
s=s[:i]+'<meta name="claude:search" content="A block-world explorer of the NIT Agartala campus that runs in a web browser, built from the NIT Agartala Minecraft world, in a Christmas edition. Walk or fly around the campus in first person at sunset with gentle snow, coloured lights, a glowing Christmas tree in Knowledge Park and Merry Christmas signs. Jump to buildings from a list or a map, switch between day, sunset and night, watch a sunset flyover tour, share a link to an exact spot, and play arcade mini-games against the computer: badminton and table tennis in the ABV indoor hall, a basketball shootout in the dome arena, a penalty shootout in the stadium, a 50 m swimming race, bench press and treadmill in the gym, and cricket batting and volleyball at the RNT ground. Voxel sandbox look with pixel-art block textures, a gradient sky, blocky clouds and soft glow.'+s[j:]
from club import integrate
s=integrate(s,ROOT)
open(P,'w',encoding='utf8').write(s)
print('ok',len(s))

