from pathlib import Path
import re
def integrate(s,root):
    def src(name):return (Path(root)/'src'/name).read_text(encoding='utf8')
    def sub(a,b):
        nonlocal s
        assert s.count(a)==1,a
        s=s.replace(a,b)
    s=re.sub('<link [^>]*>','',s)
    sub('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','three.js')
    sub('THREE.DataTexture2DArray','THREE.DataArrayTexture')
    sub('fogFar,fogDepth','fogFar,vFogDepth')
    sub('setupBloom();','')
    sub('</style>',src('club.css')+src('tree.css')+'</style>')
    s=s[:s.index('<div id="intro"')]+src('club.html')+s[s.index('<div id="keys">'):]
    sub('</div>\n</div>\n<div id="gHud">','</div>\n</details></div>'+src('lobby.html')+src('tree.html')+'<div id="gHud">')
    sub('<div id="tools">','<div id="tools"><button id="network" title="O">Online</button><button id="more">More</button>')
    sub('function status(t)',src('club.js')+src('tree.js')+'\nfunction status(t)')
    sub("function panelOpen(){return ","function panelOpen(){return kp.opened()||club.open||")
    sub("if(e.target.tagName==='SELECT')return;", """if(club.open)return;
  if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
  if(current&&e.code==='Escape'){quitLive();return}
  if(current&&!game)return;
  if(!game&&ready&&(e.code==='KeyO'||e.code==='Enter')&&e.target.tagName!=='BUTTON'){e.preventDefault();openClub(e.code==='Enter'?'messages':'squad');return}
  if($('intro').classList.contains('show'))return;""")
    sub('function endGame(quiet){const G=game;',"""function endGame(quiet){if(current){quitLive();return}$('gOut').textContent='Leave court';const G=game;""")
    sub("if(game)startGame(game.v,game.lv)","if(game&&!current)startGame(game.v,game.lv)")
    sub('else if(started&&!panelOpen()||started&&isTouch)update(dt);','else if(started&&!panelOpen()&&!current&&terrainReady())update(dt);')
    sub('if(!ready&&chunks.size>24){ready=true;',"""if(!ready&&chunks.size>=24&&terrainReady(1)){ready=true;$('socialStart').disabled=false;$('track').hidden=true;if(invited)setTimeout(()=>openClub(),0);""")
    sub('if(frame++%4===0||(!ready&&inflight<3))manage();',"""if(frame++%4===0||(!ready&&inflight<3))manage();
  socialFrame(now,dt);kp.frame(now,dt);if(frame%5===0)terrainFrame(now);""")
    sub("if(!ready)return;\n    if(hits(p))","if(!ready||!terrainReady())return;\n    if(hits(p))")
    sub('const b64=(await res.text()).trim(),bin=atob(b64);let buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);',"""let buf=new Uint8Array(await res.arrayBuffer());
    if(buf[0]!==31&&buf.length!==T*T*H){const bin=atob(new TextDecoder().decode(buf).trim());buf=Uint8Array.from(bin,c=>c.charCodeAt(0))}""")
    sub('tiles.set(k,buf);loadedBytes+=buf.length;',"""if(buf.length!==T*T*H)throw Error('Incomplete terrain tile');
    tiles.set(k,buf);loadedBytes+=buf.length;""")
    sub('fetch(`tiles/t_${tx}_${tz}.txt`)','fetch(`tiles/t_${tx}_${tz}.txt`,{signal:AbortSignal.timeout(14000)})')
    sub('if(inflight>=3)break;', 'if(inflight>=(worker?4:1))break;')
    sub("else{let wait=false;for(const k of ts)if(!tiles.has(k)){", "else{let wait=false;for(const k of ts)if(!tiles.has(k)&&!tileLoading.has(k)&&tileLoading.size<4){")
    sub('if(!wait)break}', 'if(tileLoading.size>=4)break}')
    sub('if(n>2)status(', 'if(n>2)note(')
    sub("if(frame++%4===0||(!ready&&inflight<3))manage();","""if(frame++%3===0||(!ready&&inflight<3)){
    const stamp=[Math.floor(player.p.x/8),Math.floor(player.p.z/8),R,tiles.size,chunks.size].join('/');
    if(stamp!==manage.stamp||now-(manage.last||0)>450){manage.stamp=stamp;manage.last=now;manage()}
  }""")
    sub("if(!started)player.yaw+=dt*0.03","if(!started&&!matchMedia('(prefers-reduced-motion: reduce)').matches)player.yaw+=dt*0.03")
    sub("function resize(){renderer.setPixelRatio(pixelRatio());renderer.setSize(innerWidth,innerHeight,false);","function resize(){renderer.setDrawingBufferSize(innerWidth,innerHeight,pixelRatio());")
    sub('function loop(now){',"""function loop(now){
  if(document.hidden){last=now;requestAnimationFrame(loop);return}""")
    sub("if(started&&frame%3===0){","if(started&&!game&&frame%6===0){")
    sub("target=player.fly&&!locked?null:ray(7);","target=locked||isTouch?ray(7):null;")
    sub('function checkVenue(){','function checkVenue(){if(current)return;')
    sub("worker.onmessage=e=>onMesh(e.data)", "worker.onmessage=e=>meshQueue.push(e.data)")
    sub("function fallback(){worker=null;", "function fallback(){if(worker)worker.terminate();meshQueue.length=0;worker=null;")
    sub('function onMesh(d){','const meshQueue=[];function onMesh(d){')
    sub("  if(ready)adapt(now-last);",'''
  const frameStart=performance.now();
  while(meshQueue.length&&performance.now()-frameStart<2.5)onMesh(meshQueue.shift());
  updateStats(now);
  if(ready)adapt(now-last);''')
    sub("if(!ready)return;if(h==='tour')","if(!ready||current)return;if(h==='tour')")
    sub("if(!locked&&started&&!isTouch&&!panelOpen()&&!game&&!tour)", "if(!locked&&started&&!isTouch&&!panelOpen()&&!game&&!tour&&!current)")
    sub("if(locked){act(e.button);return}", "if(current)return;if(locked){act(e.button);return}")
    sub("if(!ready&&chunks.size>=24&&terrainReady(1)){ready=true;", "if(!ready&&chunks.size>=24&&terrainReady(1)){ready=true;$('quick').hidden=false;")
    sub('id="quick"','id="quick" hidden')
    sub("if(!started&&!matchMedia('(prefers-reduced-motion: reduce)').matches)", "if(!started&&!reduceMotion)")
    sub('if((areaReady()&&tour.t>.9)||tour.t>9)', 'if(terrainReady(1)&&((areaReady()&&tour.t>.9)||tour.t>9))')
    sub('function stepGame(dt){const G=game;', 'function stepGame(dt){const G=game;if(!G.online&&!terrainReady())return;')
    sub('function startGame(v,lv){', 'function startGame(v,lv){sel.visible=false;')
    sub('function showIntro(v){', "function showIntro(v){if(v&&started)$('tag').textContent='Resume your session or choose a new destination.';")
    return s.replace('�','·')

