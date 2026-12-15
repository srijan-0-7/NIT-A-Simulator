"""Serve site/ on http://127.0.0.1:8765 for local testing.

    python dev/serve.py            # serves the page exactly as built
    python dev/serve.py --debug    # also exposes window.nitaDbg for test scripts (never ship this)

Browsers block fetch() from file://, so the page must be served over HTTP.
The --debug hook is injected on the fly; site/index.html on disk is never changed.
"""
import http.server, os, sys, functools

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
DEBUG = '--debug' in sys.argv
HOOK = ("window.nitaDbg={get game(){return game},startGame,endGame,VENUES,GAMES,setFestive,"
        "get composer(){return composer},DECOR,renderer,get SV(){return SV},get player(){return player},ev:s=>eval(s)};\n")
# Survival internals for dev/tests, spliced into the survival closure (never part of the shipped page).
SV_DEBUG = "API.debug=" + '{S,P,W2,RULES,B,ITEMS,ENTS,BE,STATE,EDIT,openUI,closeUI,setBlock,nameAt,giveOrDrop,spawnMob,saveWorld,hurtPlayer,addItem,breakBlock,craftMatch,LUMT,TERRT,SOLIDT,FLUID,RID,IDEF,rid,worldTick,saveWorld,loadWorld,RECIPES,SMELT,MOBS,ev:s=>eval(s),get tgt(){return tgt}}' + ";\n"


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        path = self.path.split('?')[0].split('#')[0]
        if DEBUG and path in ('/', '/index.html'):
            s = open(os.path.join(SITE, 'index.html'), encoding='utf8').read()
            marker = '\nfunction esc(s){'
            assert s.count(marker) == 1, 'debug hook marker not found'
            sv = '\nreturn API})();'
            if sv in s:
                assert s.count(sv) == 1, 'survival debug marker found more than once'
                s = s.replace(sv, '\n' + SV_DEBUG + 'return API})();')
            body = s.replace(marker, '\n' + HOOK + 'function esc(s){').encode('utf8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


if __name__ == '__main__':
    port = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8765
    print(f'Serving {SITE} on http://127.0.0.1:{port}' + (' (debug hook on)' if DEBUG else ''))
    http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Handler, directory=SITE)).serve_forever()
