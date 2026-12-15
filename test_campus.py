"""Campus chat: everyone on the server shares it, whatever room (or none) they are in."""
import unittest, asyncio, json
import server, campus
from websockets.asyncio.client import connect


class TestCampusChat(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        server.campus_chat = campus.Campus()
        self.s = await server.serve(server.connect, '127.0.0.1', 0, process_request=server.asset)
        self.port = self.s.sockets[0].getsockname()[1]
        self.open = []

    async def asyncTearDown(self):
        for w in self.open:
            await w.close()
        self.s.close(); await self.s.wait_closed()

    async def join(self, path='/campus'):
        w = await connect(f'ws://127.0.0.1:{self.port}{path}', origin=f'http://127.0.0.1:{self.port}')
        self.open.append(w)
        return w

    async def rx(self, w, t, wait=3):
        async with asyncio.timeout(wait):
            while True:
                d = json.loads(await w.recv())
                if d['t'] == t:
                    return d

    async def say(self, w, text):
        await w.send(json.dumps(dict(op='say', text=text)))

    async def test_everyone_hears_campus_across_rooms(self):
        # a player in room A, a player in room B and a solo explorer with no room
        a, b, solo = await self.join(), await self.join(), await self.join()
        for w in (a, b, solo):
            await self.rx(w, 'hist')
        room_a = await self.join('/live'); await room_a.send(json.dumps(dict(room='AAAA', name='Ann')))
        room_b = await self.join('/live'); await room_b.send(json.dumps(dict(room='BBBB', name='Bo')))
        await a.send(json.dumps(dict(op='name', name='Ann')))
        self.assertEqual((await self.rx(a, 'name'))['name'], 'Ann')
        await self.say(a, 'hello campus')
        for w in (a, b, solo):
            d = await self.rx(w, 'msg')
            self.assertEqual((d['name'], d['text']), ('Ann', 'hello campus'))
        # room chat stays inside its room
        await room_a.send(json.dumps(dict(t='chat', ch='Room', text='room only')))
        with self.assertRaises(TimeoutError):
            await self.rx(room_b, 'chat', .3)

    async def test_history_and_online_count(self):
        a = await self.join(); await self.rx(a, 'hist')
        await self.say(a, 'first')
        await self.rx(a, 'msg')
        b = await self.join()
        h = await self.rx(b, 'hist')
        self.assertEqual([l['text'] for l in h['lines']], ['first'])
        self.assertEqual(h['n'], 2)
        await b.close()
        async with asyncio.timeout(3):
            while (await self.rx(a, 'online'))['n'] != 1:
                pass

    async def test_rate_limit_links_and_names(self):
        a = await self.join(); await self.rx(a, 'hist')
        await self.say(a, 'one')
        await self.rx(a, 'msg')
        await self.say(a, 'two, too fast')
        self.assertIn('Slow down', (await self.rx(a, 'err'))['text'])
        await asyncio.sleep(1.05)
        await self.say(a, 'see https://example.com')
        self.assertIn('Links', (await self.rx(a, 'err'))['text'])
        await self.say(a, '   ')
        await self.rx(a, 'err')
        await a.send(json.dumps(dict(op='name', name='<b>Eve</b>!!' + 'x' * 30)))
        name = (await self.rx(a, 'name'))['name']
        self.assertTrue(name.startswith('bEveb') and len(name) <= 16)
        await a.send('not json'); await a.send('[1,2]')
        await asyncio.sleep(1.05)
        await self.say(a, 'still connected')
        self.assertEqual((await self.rx(a, 'msg'))['text'], 'still connected')

    async def test_wrong_origin_is_refused(self):
        with self.assertRaises(Exception):
            await connect(f'ws://127.0.0.1:{self.port}/campus', origin='http://evil.example')


if __name__ == '__main__':
    unittest.main()
