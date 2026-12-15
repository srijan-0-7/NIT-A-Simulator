import sys
f, mod = sys.argv[1], sys.argv[2]
s = open(f, encoding="utf8").read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90])
    s = s.replace(a, b)

rep("@media(max-width:600px){#hud{font-size:12px}",
r"""#gHud,#gMsg,#gHelp,#gBtns,#gLeave{display:none}
body.gaming #gHud,body.gaming #gHelp,body.gaming #gLeave,body.gaming #gMsg{display:block}
body.gaming.touch #gBtns{display:flex}body.gaming.touch #gHelp{display:none}
#gHud{position:fixed;left:50%;top:12px;transform:translateX(-50%);background:var(--pan);border:1px solid var(--line);border-radius:12px;padding:8px 18px;text-align:center;pointer-events:none;max-width:calc(100vw - 140px)}
#gScore{font:800 26px/1.1 Archivo,sans-serif;display:block;white-space:pre}
#gInfo{font-size:12px;color:var(--dim)}
#gMsg{position:fixed;left:50%;top:32%;transform:translate(-50%,-50%);font:800 clamp(28px,6vw,48px)/1.05 Archivo,sans-serif;color:#fff;text-shadow:0 3px 16px rgba(0,0,0,.6);pointer-events:none;text-align:center;opacity:0;transition:opacity .25s;width:max-content;max-width:92vw}
#gMsg.on{opacity:1}
#gHelp{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);background:var(--pan);border-radius:10px;padding:8px 14px;font-size:13px;color:#dfe6ee;white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis;pointer-events:none}
#gBtns{position:fixed;right:18px;bottom:26px;gap:14px;align-items:flex-end}
#gBtns button{border-radius:50%;border:2px solid rgba(255,255,255,.55);font:800 17px Archivo,sans-serif;color:#fff;touch-action:none}
#gHit{width:108px;height:108px;background:rgba(232,104,42,.88)}
#gDrop{width:78px;height:78px;background:rgba(14,28,44,.72)}
#gLeave{position:fixed;right:12px;top:12px;background:var(--pan);border:1px solid var(--line);border-radius:8px;height:40px;padding:0 14px;font:600 14px Archivo,sans-serif;color:var(--ink)}
#playPrompt{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);display:none;background:var(--acc);color:#fff;border:0;border-radius:10px;height:48px;padding:0 20px;font:800 16px Archivo,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.35)}
#playPrompt.show{display:block}
#gStart,#gOver{left:50%;top:50%;transform:translate(-50%,-50%);width:min(470px,calc(100vw - 24px));padding:22px 24px;max-height:calc(100vh - 24px);overflow:auto}
#gStart h2,#gOver h2{font:800 30px/1.1 Archivo,sans-serif;margin:0 0 10px}
#gStart p,#gOver p{margin:0 0 16px;color:#dfe6ee;font-size:15px}
.lv{display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.lv button,#gAgain,#gOut,#gCancel{height:48px;border-radius:10px;padding:0 18px;font:800 16px Archivo,sans-serif;border:1px solid var(--line);background:rgba(255,255,255,.08);color:var(--ink)}
.lv button,#gAgain{background:var(--acc);border-color:var(--acc);color:#fff;flex:1}
#gOver div{display:flex;gap:8px;flex-wrap:wrap}
@media(max-width:600px){#hud{font-size:12px}""")

rep('<div id="fade"></div>',
"""<div id="gHud"><span id="gScore"></span><small id="gInfo"></small></div>
<div id="gMsg"></div>
<div id="gHelp">Space or click: hit when the ring turns green · Shift or right click: drop · A / D: aim · Esc: leave</div>
<div id="gBtns"><button id="gDrop">Drop</button><button id="gHit">Hit</button></div>
<button id="gLeave">Leave court</button>
<button id="playPrompt"></button>
<div id="gStart" class="panel"><h2 id="gTitle"></h2><p id="gDesc"></p><div class="lv"><button data-lv="0">Easy</button><button data-lv="1">Normal</button><button data-lv="2">Hard</button></div><button id="gCancel">Not now</button></div>
<div id="gOver" class="panel"><h2 id="gOverT"></h2><p id="gOverP"></p><div><button id="gAgain">Play again</button><button id="gOut">Leave court</button></div></div>
<div id="fade"></div>""")

rep('<kbd>V / L / H</kbd>',
    '<kbd>E</kbd><span>Play badminton or table tennis in the ABV hall (it is in Places)</span>\n    <kbd>V / L / H</kbd>')

rep("function toggleTex(){", open(mod, encoding="utf8").read() + "\nfunction toggleTex(){")
rep("  keys[e.code]=true;\n", "  keys[e.code]=true;\n  if(game){gameKey(e);return}\n  if(e.code==='Escape'&&$('gStart').classList.contains('show')){$('gStart').classList.remove('show');return}\n")
rep("else if(e.code==='KeyH')photo();", "else if(e.code==='KeyH')photo();\n  else if(e.code==='KeyE'&&nearV)openStart(nearV);")
rep("canvas.addEventListener('mousedown',e=>{\n", "canvas.addEventListener('mousedown',e=>{\n  if(game){if(game.state!=='over')press(e.button===2?'drop':'hit');return}\n")
rep("  if(tour){stepTour(dt);", "  if(game)stepGame(dt);\n  else if(tour){stepTour(dt);")
rep("if(!locked&&!isTouch)target=null;", "if(!locked&&!isTouch||game)target=null;\n    checkVenue();")
rep("$('intro').classList.contains('show')}", "$('intro').classList.contains('show')||$('gStart').classList.contains('show')||$('gOver').classList.contains('show')}")
rep("buildPeople(W.people||[]);buildSigns(W.signs||[]);applyTime();",
    "buildPeople(W.people||[]);buildSigns(W.signs||[]);applyTime();\n  buildHall();W.places.push(['ABV hall: badminton and table tennis',1068,76,306]);")
rep("share a link to an exact spot, and break or place blocks.",
    "share a link to an exact spot, play badminton or table tennis against the computer in the sports hall, and break or place blocks.")
open(f, "w", encoding="utf8").write(s)
print("ok")
