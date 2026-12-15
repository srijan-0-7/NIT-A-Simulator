"""Splice the survival / creative layer (src/survival/sv_*.js + sv.css + sv.html) into the built page.

Called from build.py after the online client (club.py) is integrated, so it patches the final page.
Every hook is gated on SV.on, which is false in Viewer mode, so the explorer behaves exactly as before.
The layer is one closure:  const SV=(()=>{ <modules in FILES order> ; return API })();
Later modules use names from earlier ones (core -> registry -> world -> player -> entities -> mobs -> interact -> redstone -> ui).
"""
from pathlib import Path

FILES = ['core', 'registry', 'recipes', 'world', 'player', 'entities', 'mobs', 'interact', 'redstone', 'ui']


def integrate(s, root):
    src = Path(root) / 'src' / 'survival'

    def sub(a, b, n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise SystemExit(f'survival hook count {c} for: {a[:100]}')
        s = s.replace(a, b)

    body = '\n'.join((src / f'sv_{m}.js').read_text(encoding='utf8') for m in FILES)
    layer = '// ======== survival and creative modes (src/survival) ========\nconst SV=(()=>{\n' + body + '\nreturn API})();\n'
    sub('function status(t)', layer + 'function status(t)')
    sub('</style>', (src / 'sv.css').read_text(encoding='utf8') + '</style>')
    sub('<div id="terrain" hidden>', (src / 'sv.html').read_text(encoding='utf8') + '<div id="terrain" hidden>')
    # title screen: Survival and Creative next to Explore
    sub('<button id="socialStart" disabled>Play with friends</button>',
        '<button id="socialStart" disabled>Play with friends</button><button id="svSurvival" class="svMode" disabled>Survival</button><button id="svCreative" class="svMode" disabled>Creative</button><button id="svNew" hidden>New world</button>')
    sub("$('socialStart').disabled=false;", "$('socialStart').disabled=false;SV.ready();")
    # panels, frame, pointer lock, mouse, look, block target, teleport, tiles
    sub('function panelOpen(){return ', 'function panelOpen(){return SV.ui()||')
    sub('else if(started&&!panelOpen()&&!current&&terrainReady())update(dt);',
        'else if(SV.on&&started&&!current)SV.frame(dt);\n  else if(started&&!panelOpen()&&!current&&terrainReady())update(dt);')
    sub('if(!locked&&started&&!isTouch&&!panelOpen()&&!game&&!tour&&!current)showIntro(true)',
        'if(!locked&&started&&!isTouch&&!panelOpen()&&!game&&!tour&&!current)(SV.on?SV.pause(true):showIntro(true))')
    sub('if(current)return;if(locked){act(e.button);return}', 'if(current)return;if(SV.on){SV.mouse(e,true);return}if(locked){act(e.button);return}')
    sub('function look(dx,dy){player.yaw-=dx*0.0024;player.pitch=Math.max(-1.55,Math.min(1.55,player.pitch-dy*0.0024))}',
        'function look(dx,dy){const k=SV.on?0.0024*SV.sens():0.0024;player.yaw-=dx*k;player.pitch=Math.max(-1.55,Math.min(1.55,player.pitch-dy*k*(SV.on&&SV.invertY()?-1:1)))}')
    sub('target=locked||isTouch?ray(7):null;', 'target=SV.on?null:locked||isTouch?ray(7):null;')
    sub('function teleport(x,y,z,fly){', 'function teleport(x,y,z,fly){if(SV.on&&!SV.canTeleport())return;')
    sub("if(buf.length!==T*T*H)throw Error('Incomplete terrain tile');\n    tiles.set(k,buf);",
        "if(buf.length!==T*T*H)throw Error('Incomplete terrain tile');\n    if(SV.on)SV.patchTile(k,buf);tiles.set(k,buf);")
    sub('const meshQueue=[];function onMesh(d){', 'const meshQueue=[];function onMesh(d){if(SV.on)SV.meshed(d);')
    sub("  if(composer&&festive&&useGlow())composer.render();else renderer.render(scene,camera);",
        "  if(SV.on)SV.draw(dt);\n  if(composer&&festive&&useGlow())composer.render();else renderer.render(scene,camera);")
    # the Places list and the map only teleport in Creative; games and the tour pause survival
    sub("function showIntro(v){", "function showIntro(v){if(v&&SV.on){SV.pause(true);return}")
    return s
