// Minimal headless-Chrome driver over the DevTools protocol, with no npm dependencies (Node 22+ has WebSocket).
//
//   node dev/cdp.mjs dev/tests/survival.mjs [--headed] [--url http://127.0.0.1:8765/]
//
// The test module exports `default async function(t)`. `t` offers:
//   t.ev(expr)            evaluate an expression in the page (awaits promises) and return its JSON value
//   t.wait(expr, ms)      poll until expr is truthy
//   t.sleep(ms)           real-time pause
//   t.shot(file)          save a PNG screenshot
//   t.key(code, down)     dispatch a key event through the page (window listeners)
//   t.ok(cond, msg)       record a check; failures are listed at the end and set the exit code
//   t.errors              console errors and uncaught exceptions seen so far
// Serve the site first: python dev/serve.py --debug
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const testFile = args.find(a => !a.startsWith('--'));
const headed = args.includes('--headed');
const url = (args[args.indexOf('--url') + 1] && args.includes('--url')) ? args[args.indexOf('--url') + 1] : 'http://127.0.0.1:8765/';
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
if (!CHROME) { console.error('No Chrome or Edge found'); process.exit(2) }

const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'nita-cdp-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, headed ? '' : '--headless=new',
  '--no-first-run', '--no-default-browser-check', '--window-size=1280,800', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  '--autoplay-policy=no-user-gesture-required', 'about:blank'].filter(Boolean), { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, seq = 0; const waiting = new Map(); const errors = []; const logs = [];
async function connect() {
  for (let i = 0; i < 80; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl } catch { }
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}
function send(method, params = {}) {
  const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => waiting.set(id, { res, rej }));
}
const fails = [];
const t = {
  errors, logs,
  async ev(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n  in: ' + expr.slice(0, 200));
    return r.result.value;
  },
  async wait(expr, ms = 30000, every = 200) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { try { if (await t.ev(expr)) return true } catch (e) { } await sleep(every) }
    throw new Error('timed out waiting for: ' + expr);
  },
  sleep,
  async shot(file) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(file, Buffer.from(r.data, 'base64')); },
  ok(cond, msg) { console.log((cond ? '  ok   ' : '  FAIL ') + msg); if (!cond) fails.push(msg) },
  send,
};

try {
  ws = new WebSocket(await connect());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); return }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled') {
      const txt = m.params.args.map(a => a.value ?? a.description ?? '').join(' ');
      if (m.params.type === 'error') errors.push(txt); else logs.push(txt);
      if (process.env.CDP_LOG) console.log('  [page]', txt.slice(0, 300));
    }
  };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => { });
  await send('Page.navigate', { url });
  const mod = await import(pathToFileURL(resolve(testFile)).href);
  await mod.default(t);
} catch (e) {
  console.error('ERROR', e.message); fails.push(e.message);
} finally {
  if (errors.length) { console.log('\nPage errors:'); for (const e of [...new Set(errors)].slice(0, 20)) console.log('  ' + e.split('\n').slice(0, 3).join('\n  ')) }
  console.log(`\n${fails.length ? fails.length + ' FAILED' : 'all checks passed'}`);
  try { ws?.close() } catch { } chrome.kill();
  await sleep(500); try { rmSync(profile, { recursive: true, force: true }) } catch { }
  process.exit(fails.length ? 1 : 0);
}
