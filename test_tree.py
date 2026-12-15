import asyncio,json,tempfile,time,unittest
from pathlib import Path
from datetime import datetime
from websockets.asyncio.client import connect
import tree,server

class TreeTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.path=Path(self.temp.name)/'test.sqlite3'
        self.t=tree.Tree(self.path)
        self.now=datetime(2026,12,31,23,59,59,tzinfo=tree.IST).timestamp()
    def tearDown(self):
        self.t.db.close()
        self.temp.cleanup()
    def add(self,k=0,actor='one',body='Good luck',anon=False):
        return self.t.change(actor,dict(op='add',kind=k,anon=anon,author='Private Name',body=body,branch='CSE'),self.now)
    def view(self,actor='two',yr=0,page=0,after=0):
        return self.t.view(actor,yr,page,self.now+after)
    def test_archive_and_restart(self):
        i=self.add()
        self.t.db.close()
        self.t=tree.Tree(self.path)
        self.assertEqual(self.view()['notes'][0]['author'],'Private Name')
        self.assertEqual(self.view(after=1)['years'],[2027,2026])
        self.assertEqual(self.view(after=1)['notes'],[])
        self.assertEqual(self.view(yr=2026,after=1)['notes'][0]['id'],i)
        with self.assertRaises(ValueError):self.t.change('two',dict(op='vote',id=i,vote=1),self.now+2)
    def test_privacy(self):
        self.add(6);self.add(1,'other','Hello',True)
        for note in self.view()['notes']:
            self.assertEqual(note['author'],'')
            self.assertNotIn('owner',note)
            self.assertFalse(note['mine'])
        self.assertFalse(self.t.db.execute("SELECT 1 FROM notes WHERE author!=''").fetchone())
    def test_spam(self):
        self.add()
        for text in ['second','', 'x'*181,'https://bad.test','a'*15]:
            with self.assertRaises(ValueError):self.add(body=text)
        with self.assertRaises(ValueError):self.add(actor='duplicate')
    def test_reactions(self):
        i=self.add()
        for vote in [1,1,2]:self.t.change('two',dict(op='vote',id=i,vote=vote),self.now)
        self.assertEqual(self.view()['notes'][0]['votes'],[0,0,1])
        self.assertEqual(self.view('one')['notes'][0]['vote'],-1)
        self.t.change('two',dict(op='vote',id=i,vote=-1),self.now)
        self.assertEqual(self.view()['notes'][0]['votes'],[0,0,0])
    def test_reports_and_delete(self):
        i=self.add()
        for a in ['a','a','b','c']:
            self.assertEqual(self.view()['count'],1)
            self.t.change(a,dict(op='report',id=i,reason='Spam'),self.now)
        self.assertEqual(self.view()['count'],0)
        self.t.moderate(i,'live')
        self.assertEqual(self.view()['count'],1)
        with self.assertRaises(ValueError):self.t.change('two',dict(op='remove',id=i),self.now)
        self.t.change('one',dict(op='remove',id=i),self.now)
        self.t.moderate(i,'live')
        self.assertEqual(self.view()['count'],0)
    def test_name_choice_and_branch(self):
        base=dict(op='add',kind=0,body='Hello campus')
        with self.assertRaises(ValueError):self.t.change('a',dict(base,anon=False,author='Riya'),self.now)
        with self.assertRaises(ValueError):self.t.change('a',dict(base,branch='CSE',author='Riya'),self.now)
        with self.assertRaises(ValueError):self.t.change('a',dict(base,branch='Underwater',anon=True),self.now)
        with self.assertRaises(ValueError):self.t.change('a',dict(base,branch='CSE',anon=False,author=''),self.now)
        self.t.change('a',dict(base,branch='ME',anon=False,author='Riya'),self.now)
        self.t.change('b',dict(base,body='Second',branch='Alumni',anon=True),self.now)
        notes=self.view()['notes']
        self.assertEqual([(n['author'],n['branch']) for n in notes],[('','Alumni'),('Riya','ME')])
    def test_old_database_gets_branch_column(self):
        import sqlite3
        p=Path(self.temp.name)/'old.sqlite3';db=sqlite3.connect(p)
        db.executescript("CREATE TABLE notes(id INTEGER PRIMARY KEY,yr INTEGER,stamp INTEGER,kind INTEGER,body TEXT,author TEXT,owner TEXT,state TEXT DEFAULT 'live');")
        db.execute("INSERT INTO notes(yr,stamp,kind,body,author,owner) VALUES(2026,?,0,'Old wish','Old','x')",(int(self.now),));db.commit();db.close()
        t=tree.Tree(p)
        try:self.assertEqual(t.view('y',0,0,self.now)['notes'][0]['branch'],'')
        finally:t.db.close()
    def test_pages(self):
        for i in range(75):self.add(i%7,str(i),'Note '+str(i))
        self.assertEqual(len(self.view()['notes']),72)
        self.assertEqual(len(self.view(page=1)['notes']),3)

class SharedTests(unittest.IsolatedAsyncioTestCase):
    async def test_two_clients(self):
        server.tree_store=tree.Tree(':memory:')
        try:
            async with server.serve(server.connect,'127.0.0.1',0,process_request=server.asset,max_size=2048) as s:
                host='127.0.0.1:'+str(s.sockets[0].getsockname()[1])
                def open_tree():return connect('ws://'+host+'/tree',origin='http://'+host,proxy=None)
                async with open_tree() as a,open_tree() as b,asyncio.timeout(5):
                    for ws,key in [(a,'a'),(b,'b')]:
                        await ws.send(json.dumps({'key':key*48}));await ws.recv()
                    await a.send(json.dumps(dict(op='add',kind=0,body='Test wish',anon=True,author='PERSONAL',branch='ECE')))
                    self.assertEqual(json.loads(await a.recv())['ok'],'add')
                    self.assertTrue(json.loads(await a.recv())['notes'][0]['mine'])
                    text=await b.recv()
                    self.assertNotIn('PERSONAL',text)
                    note=json.loads(text)['notes'][0]
                    self.assertFalse(note['mine'])
                    await b.send(json.dumps(dict(op='vote',id=note['id'],vote=1)))
                    self.assertEqual(json.loads(await a.recv())['notes'][0]['votes'],[0,1,0])
        finally:
            server.tree_store.db.close()
            server.tree_store=None

if __name__=='__main__':unittest.main()
