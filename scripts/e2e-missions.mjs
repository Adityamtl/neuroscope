// End-to-end mission click-through against a running build (headless Chrome via CDP).
// Usage:
//   npm run build && npm run preview -- --host 127.0.0.1 --port 4173   (separate terminal)
//   npm run test:e2e                                                    (localhost default)
//   BASE_URL=https://adityamtl.github.io/neuroscope/ npm run test:e2e  (live site)
// Chrome is found via $CHROME_PATH or common install locations/names.
// Exits non-zero unless all 6 missions complete in a fresh browser profile.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'google-chrome',
  'chromium',
  'chromium-browser',
  'chrome',
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + (process.pid % 500);
const profile = mkdtempSync(join(tmpdir(), 'neuroscope-e2e-'));

async function launch(chromePath) {
  const proc = spawn(chromePath, [
    '--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`, '--no-first-run', 'about:blank',
  ], { stdio: 'ignore' });
  for (let i = 0; i < 24; i++) {
    await sleep(250);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const target = list.find((t) => t.type === 'page');
      if (target) return { proc, target };
    } catch { /* not up yet */ }
  }
  proc.kill();
  return null;
}

let launched = null;
for (const c of CANDIDATES) {
  try { launched = await launch(c); } catch { launched = null; }
  if (launched) break;
}
if (!launched) {
  console.error('FAIL  could not launch Chrome (set CHROME_PATH)');
  process.exit(1);
}
const { proc, target } = launched;

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res) => ws.addEventListener('open', res));
let id = 0; const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id; pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;

const clickText = async (substr, scopeSel = 'button') => {
  const out = await ev(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(scopeSel)})];
    const el = els.find(e => e.textContent.includes(${JSON.stringify(substr)}));
    if (!el) return 'NOTFOUND';
    el.scrollIntoView({behavior:'instant', block:'center'});
    el.click();
    return 'clicked: ' + el.textContent.trim().slice(0, 60);
  })()`);
  await sleep(450);
  return out;
};
const setRange = async (labelIncludes, val) => {
  const out = await ev(`(() => {
    const labels = [...document.querySelectorAll('label')];
    const lab = labels.find(l => l.textContent.includes(${JSON.stringify(labelIncludes)}));
    if (!lab) return 'NOTFOUND';
    const input = lab.querySelector('input[type=range]');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, ${JSON.stringify(String(val))});
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return 'set ' + ${JSON.stringify(labelIncludes)} + ' = ' + input.value;
  })()`);
  await sleep(900);
  return out;
};
const progress = async () => ev(`document.querySelector('.nav-progress')?.textContent`);

const log = [];
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE_URL });
await sleep(3000);
log.push(['initial', await progress()]);
log.push(['start', await clickText('Start Mission 1')]);
log.push(['spike sub', await clickText('Subthreshold')]);
log.push(['after sub', await progress()]);
log.push(['spike strong', await clickText('Strong pulse')]);
log.push(['after strong', await progress()]);
log.push(['tab synapse', await clickText('Synapse Lab')]);
log.push(['syn LFS', await clickText('LFS')]);
log.push(['after LFS (HFS was default on mount)', await progress()]);
log.push(['tab memory', await clickText('Memory Net Lab')]);
await sleep(2000);
log.push(['after memory default', await progress()]);
log.push(['tab replay', await clickText('Forgetting')]);
await sleep(7000); // Lab 4 sweeps (both schedules + robustness) take a few seconds
log.push(['replay focus->2', await setRange('Replay effort to test', 2)]);
log.push(['after replay sweet', await progress()]);
log.push(['tab timing', await clickText('Timing Lab')]);
await sleep(1200);
log.push(['timing anti-causal', await clickText('Anti-causal')]);
log.push(['after timing (causal was default on mount)', await progress()]);
log.push(['scroll quiz', await ev(`document.getElementById('quiz')?.scrollIntoView({behavior:'instant'}); 'ok'`)]);
await sleep(400);
for (const answer of [
  'K⁺ and leak currents overcome',
  'Accumulated Ca²⁺',
  'Lower receptor availability scaling',
  'Synapses are bounded',
  'spurious attractor',
  'Only the millisecond ordering',
]) {
  log.push([`quiz: ${answer.slice(0, 28)}`, await clickText(answer)]);
}
const finalProgress = await progress();
const stored = await ev(`localStorage.getItem('neuroscope-missions')`);
const banner = await ev(`!![...document.querySelectorAll('strong')].find(e => e.textContent.includes('Mission 6 complete'))`);
log.push(['final', finalProgress]);
log.push(['localStorage', stored]);
log.push(['quiz complete banner', banner]);
for (const [k, v] of log) console.log(k, '=>', v);

const ok = !!finalProgress?.includes('6/6') && banner === true;
console.log(ok ? '\nE2E PASS: 6/6 missions completed against ' + BASE_URL : '\nE2E FAIL against ' + BASE_URL);
proc.kill();
process.exit(ok ? 0 : 1);
