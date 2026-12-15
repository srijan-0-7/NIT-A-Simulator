// Difficulty simulations. Paste into the browser console on a page served with
// `python dev/serve.py --debug`, after the campus has loaded (about 10 s).
// Each sim steps a game in fixed 1/60 s ticks (much faster than real time) with a bot whose
// timing error is Gaussian with standard deviation `sig` seconds. A typical player is ~0.04-0.07 s.
//
//   simCricket(1, .05, 30)   -> {win, avg runs, gap between balls}
//   simHoops(2, .03, 12)     -> {win}
//   simPens(1, .05, 15)      -> {scoreRate of your kicks}

const gs = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()) };
const venue = k => nitaDbg.VENUES.find(q => q.k === k);

function simCricket(lv, sig, N) {
  let wins = 0, runs = 0; const gaps = [];
  for (let n = 0; n < N; n++) {
    nitaDbg.startGame(venue('cricket'), lv); const G = nitaDbg.game; let planned = null, lastRel = null;
    for (let s = 0; s < 20000 && G.state !== 'over'; s++) {
      const dt = 1 / 60; G.t += dt; G.step(dt);
      if (G.phase === 'ball' && planned === null) { planned = G.ball.arrive + gs() * sig; if (lastRel !== null) gaps.push(G.t - lastRel); lastRel = G.t }
      if (planned !== null && planned !== -1 && G.t >= planned) { G.down('hit'); planned = -1 }
      if (G.phase !== 'ball' && planned === -1) planned = null;
    }
    if (G.runs >= G.target) wins++; runs += G.runs; nitaDbg.endGame(true);
  }
  return { lv, sig, win: wins / N, avg: runs / N, gap: gaps.length ? +(gaps.reduce((a, b) => a + b) / gaps.length).toFixed(2) : 0 };
}

function simHoops(lv, sig, N) {
  let wins = 0; const per = [.78, .64, .56][lv];           // keep in step with the meter period in sp_hoops_pens.js
  for (let n = 0; n < N; n++) {
    nitaDbg.startGame(venue('hoops'), lv); const G = nitaDbg.game; G.state = 'play'; let rel = null;  // skip the real-time countdown
    for (let s = 0; s < 40000 && G.state !== 'over'; s++) {
      const dt = 1 / 60; G.t += dt; G.step(dt);
      if (!G.holding && rel === null) { G.down('hit'); if (G.holding) rel = G.t + per * G.p0 + gs() * sig }
      if (G.holding && rel !== null && G.t >= rel) { G.up('hit'); rel = null }
      if (!G.holding) rel = null;
    }
    if (G.score >= G.target) wins++; nitaDbg.endGame(true);
  }
  return { lv, sig, win: wins / N };
}

function simPens(lv, sig, N) {
  let my = 0, tot = 0; const per = [.72, .58, .48][lv];
  for (let n = 0; n < N; n++) {
    nitaDbg.startGame(venue('pens'), lv); const G = nitaDbg.game; let rel = null;
    for (let s = 0; s < 20000 && G.state !== 'over'; s++) {
      const dt = 1 / 60; G.t += dt; G.step(dt);
      if (G.phase === 'aim' && !G.holding && rel === null) { G.aimP = [(Math.random() < .5 ? -1 : 1) * 2.4, 1.3]; G.down('hit'); rel = G.t + per * .7 + gs() * sig }
      if (G.holding && rel !== null && G.t >= rel) { G.up('hit'); rel = null }
      if (G.phase !== 'aim') rel = null;
    }
    my += G.you.filter(x => x).length; tot += G.you.length; nitaDbg.endGame(true);
  }
  return { lv, sig, scoreRate: +(my / tot).toFixed(2) };
}

// Memory check: start and stop every game a few times; geometries/textures should stay flat.
async function memCheck(rounds = 3) {
  const ks = ['bad', 'tt', 'hoops', 'pens', 'swim', 'bench', 'tread', 'cricket', 'volley'], R = nitaDbg.renderer, out = [];
  for (let r = 0; r < rounds; r++) {
    for (const k of ks) { nitaDbg.startGame(venue(k), 1); await new Promise(f => setTimeout(f, 600)); nitaDbg.endGame(true) }
    out.push({ ...R.info.memory });
  }
  return out;
}
