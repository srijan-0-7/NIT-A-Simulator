import unittest, asyncio, json, gzip, http.client
import server
from websockets.asyncio.client import connect
class TestCampus(unittest.IsolatedAsyncioTestCase):
 async def asyncSetUp(self):
    self.s=await server.serve(server.connect,'127.0.0.1',0,process_request=server.asset)
    self.port=self.s.sockets[0].getsockname()[1]
    self.w=[];self.ids=[]
    for i in range(5):
        w=await connect(f'ws://127.0.0.1:{self.port}/live',origin=f'http://127.0.0.1:{self.port}')
        self.w.append(w)
        await self.tx(i,'hello',room='TEST' if i<4 else 'OTHER',name='P'+str(i))
        self.ids.append((await self.rx(i,'hello'))['i'])
 async def asyncTearDown(self):
    for w in self.w:await w.close()
    self.s.close();await self.s.wait_closed()
 async def tx(self,i,t,**kw):await self.w[i].send(json.dumps(dict(t=t,**kw)))
 async def rx(self,i,t):
    async with asyncio.timeout(3):
        while True:
            d=json.loads(await self.w[i].recv())
            if d['t']==t:return d
 async def invite(self,j,k,size=2):
    await self.tx(0,'invite',k=k,to=self.ids[j],size=size)
    for i in (range(1,4) if size in (4,8) else [j]):
        msg=await self.rx(i,'invite')
        await self.tx(i,'accept',key=msg['key'])
    await asyncio.sleep(.04)
 async def start(self,k,size=2):
    await self.invite(1,k,size)
    m=next(iter(server.rooms['TEST'].matches.values()))
    for i in range(size):await self.tx(i,'ready',mid=m['id'])
    await self.rx(0,'rally')
    m['at']=server.clock()-1
    return m
 async def test_party_chat(self):
    await self.invite(1,'party')
    await self.tx(0,'chat',text='hello',ch='Party')
    self.assertEqual((await self.rx(1,'chat'))['text'],'hello')
    with self.assertRaises(TimeoutError):await asyncio.wait_for(self.rx(4,'chat'),.2)
 async def test_cup(self):
    for j in range(1,4):
        await self.invite(j,'party')
        await asyncio.sleep(.72)
    await self.invite(1,'tt',8)
    room=server.rooms['TEST']
    self.assertEqual(len(room.matches),2)
    for m in list(room.matches.values()):room.stop(m,'semi',[m['ids'][0]])
    final=next(iter(room.matches.values()))
    self.assertEqual(final['ids'],self.ids[::2][:2])
    self.assertEqual(final['stage'],'Final')
 async def test_doubles(self):
    for j in range(1,4):
        await self.invite(j,'party')
        await asyncio.sleep(.72)
    m=await self.start('volley',4)
    for i in range(4):
        m['at']=server.clock()
        await self.tx(i,'hit',mid=m['id'],x=1)
        self.assertEqual((await self.rx(0,'rally'))['m']['turn'],(i+1)%4)
    await self.w[2].close()
    self.assertEqual((await self.rx(0,'end'))['winners'],[])
 async def test_scores(self):
    m=await self.start('swim')
    for i in range(2):await self.tx(i,'result',mid=m['id'],score=50-i)
    self.assertEqual((await self.rx(0,'end'))['winners'],[self.ids[1]])
 async def test_court(self):
    m=await self.start('bad')
    await self.tx(1,'hit',mid=m['id'],x=-1)
    await asyncio.sleep(.05);self.assertEqual(m['n'],0)
    await self.tx(0,'hit',mid=m['id'],x=-1)
    self.assertEqual((await self.rx(0,'rally'))['m']['n'],1)
    m['s']=[6,0];m['at']=0
    server.rooms['TEST'].tick()
    self.assertEqual((await self.rx(0,'end'))['winners'],[self.ids[0]])
 async def test_tiles(self):
    def check():
        for x in range(8):
            for z in range(8):
                c=http.client.HTTPConnection('127.0.0.1',self.port)
                c.request('GET',f'/tiles/t_{x}_{z}.txt')
                self.assertEqual(len(gzip.decompress(c.getresponse().read())),256*256*80)
                c.close()
    await asyncio.to_thread(check)
if __name__=='__main__':unittest.main()

