"""Matchmaking and relay tests for Lockdown. They never open sockets: send() is captured."""
import unittest
import lockdown


class FakeRoom:
    def __init__(self, n):
        self.p = {f'ws{k}': dict(id=f'p{k}', name=f'Player{k}', color=k % 6, cap=0, party='') for k in range(n)}
        self.live = {}

    def find(self, i):
        return next((w for w, p in self.p.items() if p['id'] == i), None)

    def match(self, i):
        return None


class LobbyTest(unittest.TestCase):
    def setUp(self):
        self.out = []
        self.orig = lockdown.send
        lockdown.send = lambda socks, t, **d: self.out.extend((w, t, d) for w in socks if w)
        self.room = FakeRoom(4)
        self.lobby = lockdown.Lobby(self.room)

    def tearDown(self):
        lockdown.send = self.orig

    def act(self, k, t, now=0, **d):
        w = f'ws{k}'
        self.lobby.act(w, self.room.p[w], t, dict(t=t, **d), now)

    def sent(self, t):
        return [(w, d) for w, tt, d in self.out if tt == t]

    def test_quick_match_waits_then_fills_with_bots(self):
        self.act(0, 'lkq', 0, opts={'size': 6, 'map': 'cse'})
        self.act(1, 'lkq', 100, opts={})
        self.lobby.tick(5000)
        self.assertFalse(self.sent('lkb'))
        self.lobby.tick(lockdown.QUICK_WAIT + 10)
        begins = self.sent('lkb')
        self.assertEqual({w for w, _ in begins}, {'ws0', 'ws1'})
        cfg = begins[0][1]['cfg']
        self.assertEqual(len(cfg['players']), 6)
        self.assertEqual(sum(p['bot'] for p in cfg['players']), 4)
        self.assertEqual(cfg['map'], 'cse')
        self.assertEqual(begins[0][1]['host'], 'p0')
        self.assertEqual(len({p['color'] for p in cfg['players']}), 6)

    def test_relay_host_to_peer_and_peer_to_host(self):
        self.act(0, 'lkq', 0, opts={})
        self.act(1, 'lkq', 0, opts={})
        self.lobby.tick(lockdown.QUICK_WAIT)
        mid = self.sent('lkb')[0][1]['mid']
        self.act(0, 'lkh', 1, mid=mid, v={'p1': {'v': {'ph': 'play'}, 'ev': [{'t': 'start'}]}, 'p3': {'v': {}}})
        got = self.sent('lks')
        self.assertEqual([w for w, _ in got], ['ws1'])  # p3 is not in the match
        self.assertEqual(got[0][1]['v'], {'ph': 'play'})
        self.act(1, 'lki', 2, mid=mid, act={'a': 'move', 'x': 1, 'y': 2})
        fwd = self.sent('lki')
        self.assertEqual(fwd[0][0], 'ws0')
        self.assertEqual(fwd[0][1]['from'], 'p1')
        # a peer cannot pretend to be the host
        self.act(1, 'lkh', 3, mid=mid, v={'p0': {'v': {}}})
        self.assertEqual(len(self.sent('lks')), 1)

    def test_host_leaving_ends_match_and_peer_leaving_tells_host(self):
        for k in range(3):
            self.act(k, 'lkq', 0, opts={})
        self.lobby.tick(lockdown.QUICK_WAIT)
        mid = self.sent('lkb')[0][1]['mid']
        self.lobby.gone('p2')
        self.assertEqual(self.sent('lkgone')[0][1]['id'], 'p2')
        self.lobby.gone('p0')
        self.assertEqual([w for w, _ in self.sent('lkx')], ['ws1'])
        self.assertFalse(self.lobby.matches)

    def test_party_start_and_option_limits(self):
        for k in range(3):
            self.room.p[f'ws{k}']['party'] = 'abc'
        self.act(0, 'lkparty', 0, opts={'size': 99, 'impostors': 9, 'killCd': 1, 'map': 'nowhere'})
        cfg = self.sent('lkb')[0][1]['cfg']
        self.assertEqual(len(cfg['players']), lockdown.MAX_PLAYERS)
        self.assertEqual(cfg['impostors'], 3)
        self.assertEqual(cfg['killCd'], 10)
        self.assertIn(cfg['map'], lockdown.MAPS)
        self.assertEqual(len([p for p in cfg['players'] if not p['bot']]), 3)

    def test_party_needed(self):
        self.act(0, 'lkparty', 0, opts={})
        self.assertFalse(self.sent('lkb'))
        self.assertIn('party', self.sent('lkq')[0][1]['text'])


if __name__ == '__main__':
    unittest.main()
