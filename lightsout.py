"""Lights Out: hide and seek at night on central campus.

The server owns rounds: who seeks, the hide and seek timers, tags and the 30-second sparkles.
It already receives every player's position, so tags are checked against those positions.
"""
import json, math, random, secrets, time
from websockets.asyncio.server import broadcast

TYPES = {'loq', 'locancel', 'lotag', 'loleave'}
HIDE = 45000          # ms hiders get before seekers move
SEEK = 300000         # ms of seeking
SPARKLE = 30000       # ms between hider sparkles
TAG = 3.5             # blocks
START_AT = 4          # queued players that start a round at once
WAIT = 15000          # otherwise start this long after the first joins, with at least 2
CENTER, RADIUS = (720, 1250), 160
RATE = {'lotag': 300}


def send(socks, t, **data):
    broadcast([w for w in socks if w is not None], json.dumps(dict(t=t, **data), separators=(',', ':')))


class Rounds:
    def __init__(self, room):
        self.room = room
        self.queue = {}
        self.round = None
        self.last = {}
        self.said = 0

    def ws(self, i):
        return self.room.find(i)

    def socks(self, ids):
        return [self.ws(i) for i in ids]

    def act(self, w, a, t, d, now):
        i = a['id']
        if now - self.last.get((i, t), -10000) < RATE.get(t, 250):
            return
        self.last[i, t] = now
        r = self.round
        if t == 'loq':
            if r and i in r['ids']:
                return
            self.queue[i] = now
            self.status(now, force=True)
        elif t == 'locancel':
            self.queue.pop(i, None)
            send([w], 'loq', text='')
        elif t == 'loleave':
            self.queue.pop(i, None)
            self.leave(i, now)
        elif t == 'lotag' and r and r['phase'] == 'seek' and i in r['seekers']:
            me = a['v']
            best, bd = None, TAG
            for j in r['ids']:
                if j in r['seekers']:
                    continue
                b = self.ws(j)
                if not b:
                    continue
                dist = math.dist(self.room.p[b]['v'][:3], me[:3])
                if dist <= bd:
                    best, bd = j, dist
            if best:
                r['seekers'].append(best)
                send(self.socks(r['ids']), 'lotagged', who=best, by=i, name=self.room.p[self.ws(best)]['name'], byname=a['name'])
                self.state(now)
                if not self.hiders():
                    self.end(now, 'seekers', 'Every hider was found.')

    def hiders(self):
        r = self.round
        return [j for j in r['ids'] if j not in r['seekers']] if r else []

    def start(self, ids, now):
        ids = [j for j in ids if self.ws(j)]
        if len(ids) < 2:
            return
        random.shuffle(ids)
        n = max(1, len(ids) // 4)
        self.round = r = dict(id=secrets.token_hex(4), ids=ids, seekers=ids[:n], phase='hide', end=now + HIDE, spark=0, over=0)
        names = {j: self.room.p[self.ws(j)]['name'] for j in ids}
        send(self.socks(ids), 'lostart', rid=r['id'], ids=ids, names=names, seekers=r['seekers'], left=HIDE,
             center=CENTER, radius=RADIUS, seek=SEEK, tag=TAG)

    def state(self, now):
        r = self.round
        send(self.socks(r['ids']), 'lostate', rid=r['id'], phase=r['phase'], left=max(0, r['end'] - now), seekers=r['seekers'], hiders=len(self.hiders()))

    def end(self, now, winner, text):
        r = self.round
        if not r or r['phase'] == 'over':
            return
        r['phase'] = 'over'
        r['over'] = now
        send(self.socks(r['ids']), 'loover', rid=r['id'], winner=winner, text=text,
             hidden=[self.room.p[self.ws(j)]['name'] for j in self.hiders() if self.ws(j)])

    def leave(self, i, now):
        r = self.round
        if not r or i not in r['ids']:
            return
        r['ids'].remove(i)
        if i in r['seekers']:
            r['seekers'].remove(i)
        if r['phase'] == 'over':
            return
        if len(r['ids']) < 2:
            self.end(now, 'none', 'Not enough players left.')
        elif not r['seekers']:
            r['seekers'].append(random.choice(r['ids']))
            self.state(now)
        elif not self.hiders():
            self.end(now, 'seekers', 'Every hider was found.')
        else:
            self.state(now)

    def gone(self, i):
        self.queue.pop(i, None)
        self.leave(i, int(time.monotonic() * 1000))
        self.last = {k: v for k, v in self.last.items() if k[0] != i}

    def status(self, now, force=False):
        if not self.queue or (not force and now - self.said < 1000):
            return
        self.said = now
        n = len(self.queue)
        busy = self.round and self.round['phase'] != 'over'
        oldest = min(self.queue.values())
        if busy:
            text = f'A round is running. You are in line ({n}).'
        elif n < 2:
            text = 'Waiting for at least one more player…'
        else:
            text = f'{n} players in · starting in {max(0, (WAIT - (now - oldest)) // 1000)}s'
        send(self.socks(self.queue), 'loq', text=text)

    def tick(self, now):
        for j in [j for j in self.queue if not self.ws(j)]:
            self.queue.pop(j)
        r = self.round
        if r:
            if r['phase'] == 'hide' and now >= r['end']:
                r['phase'] = 'seek'
                r['end'] = now + SEEK
                r['spark'] = now + SPARKLE
                self.state(now)
            elif r['phase'] == 'seek':
                if now >= r['spark']:
                    r['spark'] = now + SPARKLE
                    pts = [self.room.p[self.ws(j)]['v'][:3] for j in self.hiders() if self.ws(j)]
                    send(self.socks(r['ids']), 'losparkle', rid=r['id'], pts=pts)
                if now >= r['end']:
                    self.end(now, 'hiders', 'Time is up. The hiders survived the night.')
            elif r['phase'] == 'over' and now - r['over'] > 3000:
                self.round = None
        busy = self.round is not None
        if self.queue and not busy:
            oldest = min(self.queue.values())
            if len(self.queue) >= START_AT or (len(self.queue) >= 2 and now - oldest >= WAIT):
                ids = sorted(self.queue, key=self.queue.get)
                self.queue.clear()
                self.start(ids, now)
                return
        self.status(now)
