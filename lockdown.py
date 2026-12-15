"""Lockdown matchmaking and relay.

The match host (a player's browser) runs the game simulation. This module groups players into
matches, fills empty seats with bots, and relays between the host and everyone else. It never sees
roles: those exist only in the host's simulation and in each player's private view.
"""
import json, random, secrets
from websockets.asyncio.server import broadcast

TYPES = {'lkq', 'lkcancel', 'lkparty', 'lkh', 'lki', 'lkleave', 'lkagain'}
MAPS = ['cse', 'library', 'admin', 'civil']
BOT_NAMES = ['Aarav', 'Riya', 'Kabir', 'Ananya', 'Ishaan', 'Meera', 'Arjun', 'Diya', 'Rohan', 'Sneha', 'Vihaan', 'Tanvi',
             'Dev', 'Priya', 'Nikhil', 'Aisha', 'Kunal', 'Pooja', 'Sahil', 'Neha', 'Yash', 'Trisha', 'Manav', 'Ritika']
QUICK_SIZE = 6          # quick matches fill to this many seats with bots
QUICK_WAIT = 12000      # ms before a quick match starts with whoever is queued
MAX_PLAYERS = 10
RATE = {'lkh': 45, 'lki': 25}  # ms between messages of a type from one player


def send(socks, t, **data):
    broadcast([w for w in socks if w is not None], json.dumps(dict(t=t, **data), separators=(',', ':')))


def clean_opts(o, humans):
    o = o if isinstance(o, dict) else {}
    num = lambda k, lo, hi, dv: max(lo, min(hi, int(o[k]))) if type(o.get(k)) in (int, float) else dv
    size = max(num('size', 4, MAX_PLAYERS, QUICK_SIZE), humans, 4)
    size = min(size, MAX_PLAYERS)
    imps = min(num('impostors', 1, 3, 1 if size < 7 else 2), max(1, (size - 1) // 3))
    m = o.get('map') if o.get('map') in MAPS else random.choice(MAPS)
    return dict(map=m, size=size, impostors=imps, botLevel=num('botLevel', 0, 2, 1), discuss=num('discuss', 0, 90, 30),
                vote=num('vote', 10, 90, 30), killCd=num('killCd', 10, 60, 30), tasks=num('tasks', 3, 8, 5))


class Lobby:
    def __init__(self, room):
        self.room = room
        self.queue = {}      # player id -> {'at': ms, 'opts': dict}
        self.matches = {}    # match id -> {'host', 'ids', 'opts'}
        self.last = {}
        self.said = 0

    def ws(self, i):
        return self.room.find(i)

    def match_of(self, i):
        return next((m for m in self.matches.values() if i in m['ids']), None)

    def act(self, w, a, t, d, now):
        i = a['id']
        if now - self.last.get((i, t), -10000) < RATE.get(t, 250):
            return
        self.last[i, t] = now
        if t == 'lkq':
            if self.match_of(i) or self.room.match(i):
                return
            self.queue[i] = dict(at=now, opts=d.get('opts'))
            self.status(now)
        elif t == 'lkcancel':
            self.queue.pop(i, None)
            send([w], 'lkq', text='')
        elif t == 'lkparty':
            if self.match_of(i):
                return
            if not a['party']:
                return send([w], 'lkq', text='Join a party first (People → Party invite).')
            ids = [i] + [p['id'] for p in self.room.p.values() if p['party'] == a['party'] and p['id'] != i and not self.match_of(p['id'])]
            for j in ids:
                self.queue.pop(j, None)
            self.start(ids, d.get('opts'))
        elif t == 'lkagain':
            m = self.matches.get(d.get('mid'))
            if m and m['host'] == i:
                ids = [j for j in m['ids'] if self.ws(j)]
                self.matches.pop(m['id'], None)
                self.start(ids, m['opts'])
        elif t == 'lkleave':
            self.leave(i, d.get('mid'))
        elif t == 'lkh':
            m = self.matches.get(d.get('mid'))
            v = d.get('v')
            if not m or m['host'] != i or not isinstance(v, dict):
                return
            for j, pack in v.items():
                if j in m['ids'] and j != i and isinstance(pack, dict):
                    send([self.ws(j)], 'lks', mid=m['id'], v=pack.get('v'), ev=pack.get('ev') or [])
        elif t == 'lki':
            m = self.matches.get(d.get('mid'))
            act = d.get('act')
            if m and i in m['ids'] and i != m['host'] and isinstance(act, dict):
                send([self.ws(m['host'])], 'lki', mid=m['id'], **{'from': i}, act=act)

    def start(self, ids, opts):
        ids = [j for j in ids if self.ws(j)][:MAX_PLAYERS]
        if not ids:
            return
        o = clean_opts(opts, len(ids))
        humans = [self.room.p[self.ws(j)] for j in ids]
        taken = {p['name'].lower() for p in humans}
        names = [n for n in BOT_NAMES if n.lower() not in taken]
        random.shuffle(names)
        used, players = set(), []
        for p in humans:
            c = p['color'] if p['color'] not in used else next(k for k in range(10) if k not in used)
            used.add(c)
            players.append(dict(id=p['id'], name=p['name'], color=c, cap=p['cap'], bot=False))
        for k in range(o['size'] - len(players)):
            c = next(x for x in range(10) if x not in used)
            used.add(c)
            players.append(dict(id='bot%d' % k, name=names[k % len(names)], color=c, cap=random.randrange(4), bot=True))
        mid = secrets.token_hex(4)
        cfg = dict(o, players=players, seed=random.randrange(1, 2**31))
        self.matches[mid] = dict(id=mid, host=ids[0], ids=ids, opts=o)
        send([self.ws(j) for j in ids], 'lkb', mid=mid, host=ids[0], cfg=cfg)

    def leave(self, i, mid=None):
        m = self.match_of(i)
        if not m or (mid and m['id'] != mid):
            return
        if i == m['host']:
            self.matches.pop(m['id'], None)
            send([self.ws(j) for j in m['ids'] if j != i], 'lkx', mid=m['id'], text='The host left, so the match ended.')
        else:
            m['ids'].remove(i)
            send([self.ws(m['host'])], 'lkgone', mid=m['id'], id=i)

    def gone(self, i):
        self.queue.pop(i, None)
        self.leave(i)
        self.last = {k: v for k, v in self.last.items() if k[0] != i}

    def status(self, now):
        if not self.queue:
            return
        oldest = min(q['at'] for q in self.queue.values())
        left = max(0, (QUICK_WAIT - (now - oldest)) // 1000)
        n = len(self.queue)
        text = f'Looking for players… {n} found · starting in {left}s, bots fill the empty seats'
        send([self.ws(j) for j in self.queue], 'lkq', text=text)

    def tick(self, now):
        for j in [j for j in self.queue if not self.ws(j)]:
            self.queue.pop(j)
        if not self.queue:
            return
        oldest = min(q['at'] for q in self.queue.values())
        if len(self.queue) >= QUICK_SIZE or now - oldest >= QUICK_WAIT:
            ids = sorted(self.queue, key=lambda j: self.queue[j]['at'])[:MAX_PLAYERS]
            opts = self.queue[ids[0]]['opts']
            for j in ids:
                self.queue.pop(j)
            self.start(ids, opts)
        elif now - self.said >= 1000:
            self.said = now
            self.status(now)
