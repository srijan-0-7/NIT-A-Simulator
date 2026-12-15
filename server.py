"""NITA After Hours. Single-process, in-memory social rooms and live courts."""
import tree
import asyncio, base64, json, math, secrets, time, re, os, mimetypes, sys
from pathlib import Path
from urllib.parse import urlsplit
from websockets.asyncio.server import serve,broadcast
from websockets.exceptions import ConnectionClosed
from websockets.http11 import Response
from websockets.datastructures import Headers
ROOT=Path(__file__).parent/'site'
import lockdown, lightsout
rooms={}
clock=lambda: int(time.monotonic()*1000)
LIVE={'bad','volley','tt'}
LIMIT={'swim':90,'hoops':300,'pens':30,'cricket':72,'bench':500,'tread':3000}
def send(socks,t,**data):
    broadcast(list(socks),json.dumps(dict(t=t,**data),separators=(',',':')))
def asset(ws,req):
    path=urlsplit(req.path).path
    if path in ('/live','/tree'):
        if urlsplit(req.headers.get('Origin','')).netloc!=req.headers.get('Host'):return ws.respond(403,'Origin')
        return
    name=path[1:] or 'index.html'
    if not re.fullmatch(r'index\.html|three\.js|world\.json|map\.jpg|tiles/t_[0-7]_[0-7]\.txt',name):return ws.respond(404,'Missing')
    file=ROOT/name
    if not file.is_file():return ws.respond(404,'Missing')
    raw=file.read_bytes()
    mime=mimetypes.guess_type(name)[0] or 'application/octet-stream'
    if name.endswith('.js'):mime='application/javascript'
    if name.startswith('tiles/'):raw=base64.b64decode(raw);mime='application/octet-stream'
    h=Headers({'Content-Type':mime,'Content-Length':str(len(raw)),'Cache-Control':'no-cache' if name=='index.html' else 'public, max-age=3600'})
    return Response(200,'OK',h,raw)
class Room:
    def __init__(self):
        self.p={};self.lk=lockdown.Lobby(self);self.lo=lightsout.Rounds(self);self.matches={};self.cups={};self.week=time.strftime('%G-W%V',time.gmtime());self.rank={};self.inv={};self.party={};self.last={}
    def emit(self,t,**data):send(self.p,t,**data)
    def roster(self):
        self.emit('roster',players=list(self.p.values()),matches=list(self.matches.values()),rank=self.rank)
    def find(self,i):return next((w for w,p in self.p.items() if p['id']==i),None)
    def match(self,i):return next((m for m in self.matches.values() if i in m['ids']),None)
    def stop(self,m,msg,winners=()):
        self.matches.pop(m['id'],None)
        for i in winners:
            w=self.find(i)
            if not w:continue
            p=self.p[w]
            for key in [p['dept'],p['hostel']]:
                self.rank[key]=self.rank.get(key,0)+1
            p['streak']+=1;p['wins']+=1
        if winners:
            for w,p in self.p.items():
                if p['id'] in m['ids'] and p['id'] not in winners:p['streak']=0
        self.emit('end',mid=m['id'],text=msg,winners=winners)
        key=m['cup']
        if key and key in self.cups:
            cup=self.cups[key]
            if not winners or m['stage']=='Final':
                self.cups.pop(key)
                if winners:self.emit('note',text='Cup champion · '+self.p[self.find(winners[0])]['name'])
                else:self.emit('note',text='Cup cancelled · player left')
            else:
                cup.append(winners[0])
                if len(cup)==2:
                    if all(self.find(j) and not self.match(j) for j in cup):
                        self.start(m['k'],cup,key,'Final')
                    else:
                        del self.cups[key]
                        self.emit('note',text='Cup ended · finalist unavailable')
                else:self.emit('note',text='One finalist through · waiting for the second court')
        self.roster()
    def start(self,k,ids,cup='',stage=''):
        if any(not self.find(i) or self.match(i) for i in ids):return
        m=dict(id=secrets.token_hex(4),k=k,ids=ids,s=[0,0],n=0,turn=0,at=clock()+4000,x=0,prev=0,short=False,results={},began=clock(),ready=[],cup=cup,stage=stage)
        self.matches[m['id']]=m
        self.roster()
    def rally(self,m):
        self.emit('rally',m=m,now=clock())
    def tick(self):
        now=clock()
        week=time.strftime('%G-W%V',time.gmtime())
        if self.week!=week:self.rank.clear();self.week=week;self.roster()
        self.lk.tick(now);self.lo.tick(now)
        for key,v in list(self.inv.items()):
            if now>v['expiry']:self.inv.pop(key)
        for m in list(self.matches.values()):
            if len(m['ready'])<len(m['ids']):
                if now-m['began']>45000:self.stop(m,'Court loading timed out. Try again.')
                continue
            if m['k'] not in LIVE:
                if now-m['at']>240000:self.stop(m,'Challenge expired')
                continue
            if now<=m['at']+(8000 if not m['n'] else 300):continue
            side=1-m['turn']%2;m['s'][side]+=1
            if m['s'][side]>=7:
                self.stop(m,'Final  '+ ' – '.join(map(str,m['s'])),m['ids'][side::2]);continue
            m.update(turn=side+(2 if len(m['ids'])==4 and sum(m['s'])%2 else 0),n=0,at=now+1400,x=0,prev=0,short=False)
            self.rally(m)
    def act(self,w,d):
        a=self.p[w];i=a['id'];t=d.get('t');now=clock()
        if not isinstance(t,str):return
        if t in lockdown.TYPES:return self.lk.act(w,a,t,d,now)
        if t in lightsout.TYPES:return self.lo.act(w,a,t,d,now)
        if now-self.last.get((i,t),-10000)<{'move':55,'chat':700,'invite':700,'hit':100,'snow':240,'snowhit':200}.get(t,180):return
        if t not in ('move','chat','invite','hit','accept','leave','emote','ready','result','quitparty','ping','snow','snowhit'):return
        self.last[i,t]=now
        m=self.match(i)
        if t=='ping':return send([w],'pong',now=now,stamp=d.get('stamp'))
        if t=='snow':
            o,v=d.get('o'),d.get('v')
            ok=lambda q,lim:isinstance(q,list) and len(q)==3 and all(type(x) in (int,float) and abs(x)<lim for x in q)
            if ok(o,5000) and ok(v,60) and math.dist(o,a['v'][:3])<8:
                send([b for b,p in self.p.items() if b!=w and math.dist(p['v'][:3],o)<90],'snow',i=i,o=o,v=v)
            return
        if t=='snowhit':
            b=self.find(d.get('to'))
            if b and b!=w and math.dist(self.p[b]['v'][:3],a['v'][:3])<60:send([b],'snowhit',by=a['name'])
            return
        if t=='move':
            v=d.get('v')
            if isinstance(v,list) and len(v)==4 and all(type(x) in (int,float) and abs(x)<5000 for x in v):a['v']=v
        if t=='chat':
            text=str(d.get('text','')).strip()[:180];ch=d.get('ch')
            if text:send([b for b,p in self.p.items() if ch=='Room' or ch=='Nearby' and math.dist(p['v'][:3],a['v'][:3])<40 or ch=='Party' and a['party'] and p['party']==a['party']],'chat',name=a['name'],ch=ch,text=text)
        if t=='emote' and d.get('e') in ['Wave','Dance','Sit','High five']:self.emit('emote',i=i,e=d['e'])
        if t=='quitparty':a['party']='';self.roster()
        if t=='invite':
            b=self.find(d.get('to'));k=d.get('k');size=d.get('size',2)
            if not b or b==w or not isinstance(k,str) or k not in LIVE|set(LIMIT)|{'visit','party'}:return
            cup=size==8 and k in LIVE
            if cup:size=4
            elif size!=4 or k not in ('bad','volley','swim'):size=2
            ids=[i,self.p[b]['id']]
            if size==4:
                if not a['party'] or self.p[b]['party']!=a['party']:return send([w],'note',text='Invite a party member for doubles.')
                ids=[i]+[p['id'] for p in self.p.values() if p['party']==a['party'] and p!=a]
                if len(ids)!=4:return send([w],'note',text='Build a party of four first.')
            key=secrets.token_hex(5)
            self.inv[key]=dict(ids=ids,k=k,yes=[i],cup=cup,expiry=now+30000)
            send([self.find(j) for j in ids[1:]],'invite',key=key,k=k,name=a['name'],size=size,cup=cup)
            send([w],'note',text='Invitation sent · expires in 30s')
        if t=='accept':
            key=str(d.get('key'));v=self.inv.get(key)
            if not v or i not in v['ids'] or i in v['yes'] or now>v['expiry']:return send([w],'note',text='Invitation expired')
            v['yes'].append(i)
            if len(v['yes'])!=len(v['ids']):return send([w],'note',text='Waiting for the other players')
            del self.inv[key]
            b=self.find(v['ids'][0])
            if not b:return
            p=self.p[b]
            if v['k']=='visit':send([b],'visit',v=a['v'])
            elif v['k']=='party':
                group=p['party'] or secrets.token_hex(3)
                if sum(q['party']==group for q in self.p.values())<4:a['party']=p['party']=group;self.roster()
            elif any(not self.find(j) or self.match(j) for j in v['ids']):send([w],'note',text='A player is unavailable')
            elif v['cup']:
                self.cups[key]=[]
                self.start(v['k'],v['ids'][:2],key,'Semifinal A')
                self.start(v['k'],v['ids'][2:],key,'Semifinal B')
            else:self.start(v['k'],v['ids'])
        if not m or m['id']!=d.get('mid'):return
        if t=='leave':return self.stop(m,a['name']+' left the match')
        if t=='ready' and i not in m['ready']:
            m['ready'].append(i)
            if len(m['ready'])==len(m['ids']):m['at']=now+2500;self.rally(m)
        if len(m['ready'])!=len(m['ids']):return
        if t=='hit' and m['k'] in LIVE and m['ids'][m['turn']]==i:
            delta=now-m['at']
            if delta<(-275 if m['n'] else -60) or delta>(300 if m['n'] else 8000):return
            x=d.get('x',0)
            if x not in (-1,0,1):return
            side=m['turn']%2
            short=bool(d.get('short'))
            speed={'bad':1280,'volley':1530,'tt':1070}[m['k']]
            # A well-timed wide shot forces a quicker return. Late contacts lose pace.
            accuracy=max(0,1-abs(delta)/300) if m['n'] else 0
            duration=max(760,speed-min(m['n']*35,285)-(100 if short else 0)-int(accuracy*(70+60*abs(x))))
            turn=1-side
            if len(m['ids'])==4:turn=(m['turn']+1)%4
            m.update(n=m['n']+1,turn=turn,prev=m['x'],x=x*(1 if not side else -1),short=short,at=now+duration,duration=duration,fromIdx=m['turn'],oldShort=m['short'])
            self.rally(m)
        if t=='result' and m['k'] in LIMIT and i not in m['results'] and now>m['at']:
            x=d.get('score')
            if type(x) not in (int,float) or not 0<=x<=LIMIT[m['k']]:return
            m['results'][i]=round(x,2)
            if len(m['results'])==len(m['ids']):
                r=m['results'];best=(min if m['k']=='swim' else max)(r.values())
                self.stop(m,'  ·  '.join(self.p[self.find(j)]['name']+' '+str(r[j]) for j in m['ids']),[j for j in r if r[j]==best])
            else:self.rally(m)

tree_store=None
def get_tree():
    global tree_store
    if tree_store is None:tree_store=tree.database()
    return tree_store

async def connect(ws):
    if urlsplit(ws.request.path).path=='/tree':
        return await get_tree().session(ws)
    room=None
    try:
        d=json.loads(await asyncio.wait_for(ws.recv(),8))
        code=str(d['room']).upper()
        if not re.fullmatch('[A-Z0-9]{4,12}',code):return
        room=rooms.setdefault(code,Room())
        if len(room.p)>=24:return send([ws],'note',text='Room full')
        clean=lambda k,n:re.sub(r'[^a-zA-Z0-9 _-]','',str(d.get(k,'')))[:n].strip()
        i=secrets.token_hex(4)
        room.p[ws]=dict(id=i,name=clean('name',16) or 'Guest '+i[:3],dept=clean('dept',10) or 'Open',hostel='Hall '+(clean('hostel',12) or 'Day'),color=int(d.get('color',0))%6,cap=int(d.get('cap',0))%4,v=[571,126,1340,0],party='',wins=0,streak=0)
        send([ws],'hello',i=i,room=code,now=clock());room.roster()
        async for raw in ws:
            d=json.loads(raw)
            if isinstance(d,dict):room.act(ws,d)
    except (ValueError,KeyError,TypeError,TimeoutError,ConnectionClosed,OverflowError):pass
    finally:
        if room and ws in room.p:
            room.lk.gone(room.p[ws]['id']);room.lo.gone(room.p[ws]['id'])
            i=room.p.pop(ws)['id'];m=room.match(i)
            if m:room.stop(m,'Player disconnected')
            room.last={k:v for k,v in room.last.items() if k[0]!=i}
            room.roster()
            if not room.p:rooms.pop(code,None)
async def run():
    port=int(os.environ.get('PORT',8765))
    async with serve(connect,os.environ.get('HOST','127.0.0.1'),port,process_request=asset,max_size=65536,compression=None,ping_interval=15,ping_timeout=15):
        print('Campus running at http://127.0.0.1:'+str(port),flush=True)
        while True:
            await asyncio.sleep(.08)
            if tree_store and tree_store.peers and tree_store.rev!=tree_store.version():
                tree_store.rev=tree_store.version()
                tree_store.refresh()
            for room in list(rooms.values()):
                room.tick()
                if len(room.p)>1:room.emit('positions',v={p['id']:p['v'] for p in room.p.values()})
if __name__=='__main__':asyncio.run(run())

