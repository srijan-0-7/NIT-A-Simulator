"""Lights Out rounds and snowball relay, without sockets."""
import unittest
import lightsout


class FakeRoom:
    def __init__(self, n):
        self.p = {f'ws{k}': dict(id=f'p{k}', name=f'Player{k}', v=[700 + k * 20, 78, 1250, 0]) for k in range(n)}

    def find(self, i):
        return next((w for w, p in self.p.items() if p['id'] == i), None)


class RoundTest(unittest.TestCase):
    def setUp(self):
        self.out = []
        self.orig = lightsout.send
        lightsout.send = lambda socks, t, **d: self.out.extend((w, t, d) for w in socks if w)
        self.room = FakeRoom(5)
        self.r = lightsout.Rounds(self.room)

    def tearDown(self):
        lightsout.send = self.orig

    def act(self, k, t, now, **d):
        w = f'ws{k}'
        self.r.act(w, self.room.p[w], t, dict(t=t, **d), now)

    def sent(self, t):
        return [(w, d) for w, tt, d in self.out if tt == t]

    def test_two_players_start_after_wait_and_four_start_at_once(self):
        self.act(0, 'loq', 0)
        self.r.tick(5000)
        self.assertFalse(self.sent('lostart'))
        self.act(1, 'loq', 6000)
        self.r.tick(lightsout.WAIT + 1)
        start = self.sent('lostart')
        self.assertEqual({w for w, _ in start}, {'ws0', 'ws1'})
        self.assertEqual(len(start[0][1]['seekers']), 1)

    def test_full_round_tags_sparkles_and_win(self):
        for k in range(4):
            self.act(k, 'loq', k)
        self.r.tick(10)
        d = self.sent('lostart')[0][1]
        seeker = d['seekers'][0]
        sk = int(seeker[1:])
        hiders = [i for i in d['ids'] if i != seeker]
        # no tags while hiding
        self.room.p[f'ws{sk}']['v'] = list(self.room.p['ws' + hiders[0][1:]]['v'])
        self.act(sk, 'lotag', 100)
        self.assertFalse(self.sent('lotagged'))
        self.r.tick(lightsout.HIDE + 20)
        self.assertEqual(self.r.round['phase'], 'seek')
        # too far: no tag
        self.room.p[f'ws{sk}']['v'] = [0, 0, 0, 0]
        self.act(sk, 'lotag', lightsout.HIDE + 500)
        self.assertFalse(self.sent('lotagged'))
        self.r.tick(lightsout.HIDE + 20 + lightsout.SPARKLE + 5)
        self.assertEqual(len(self.sent('losparkle')[0][1]['pts']), 3)
        # tag every hider in turn; tagged hiders become seekers
        t = lightsout.HIDE + lightsout.SPARKLE + 1000
        for h in hiders:
            self.room.p[f'ws{sk}']['v'] = [self.room.p['ws' + h[1:]]['v'][0] + 1, 78, 1250, 0]
            self.act(sk, 'lotag', t)
            t += 400
        self.assertEqual(len([1 for w, _ in self.sent('lotagged') if w == f'ws{sk}']), 3)
        over = self.sent('loover')[0][1]
        self.assertEqual(over['winner'], 'seekers')

    def test_time_runs_out_hiders_win_and_leaving(self):
        self.act(0, 'loq', 0)
        self.act(1, 'loq', 0)
        self.act(2, 'loq', 0)
        self.r.tick(lightsout.WAIT)
        ids = self.sent('lostart')[0][1]['ids']
        self.r.tick(lightsout.WAIT + lightsout.HIDE + 1)
        self.r.tick(lightsout.WAIT + lightsout.HIDE + lightsout.SEEK + 2)
        over = self.sent('loover')[0][1]
        self.assertEqual(over['winner'], 'hiders')
        self.assertEqual(len(over['hidden']), 2)
        # the finished round clears, and a new one can start
        self.r.tick(lightsout.WAIT + lightsout.HIDE + lightsout.SEEK + 4000)
        self.assertIsNone(self.r.round)

    def test_last_opponent_leaving_ends_round(self):
        self.act(0, 'loq', 0)
        self.act(1, 'loq', 0)
        self.r.tick(lightsout.WAIT)
        self.r.gone('p1')
        self.assertEqual(self.sent('loover')[0][1]['winner'], 'none')


if __name__ == '__main__':
    unittest.main()
