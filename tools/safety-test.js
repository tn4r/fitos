/* FIT-OS safety test. Run before every publish:
     npm i --no-save playwright-core     (once, anywhere on the path)
     node tools/safety-test.js
   It never touches a real GitHub account: every call to api.github.com is answered by a fake
   in-memory GitHub inside this script. It tests a temporary copy of the app (deleted at the end)
   that only adds one line, so the test can read the app's data. Exit code 0 = all checks passed. */
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(f => fs.existsSync(f));

// ---- temporary copy of the app with a test hook
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fitos-test-'));
for (const f of fs.readdirSync(ROOT)) if (fs.statSync(path.join(ROOT, f)).isFile()) fs.copyFileSync(path.join(ROOT, f), path.join(TMP, f));
let html = fs.readFileSync(path.join(TMP, 'IronLog.html'), 'utf8');
const anchor = '  flush()})();\r\n}\r\n';
if (!html.includes(anchor)) { console.error('Could not add the test hook: the end of the main script changed.'); process.exit(2); }
html = html.replace(anchor, '  flush()})();\r\nwindow.T={get S(){return S},mark,clone,bustW,ghConnect,get gs(){return gs},get gState(){return gState}};\r\n}\r\n');
fs.writeFileSync(path.join(TMP, 'IronLog.html'), html);
const TYPES = { html: 'text/html', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png', bin: 'application/octet-stream', txt: 'text/plain' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'; const p = path.join(TMP, f);
  if (!p.startsWith(TMP) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });

// ---- fake GitHub
const gists = {}; let gid = 0, ghDown = false;
async function fakeGH(route) {
  const r = route.request(), u = new URL(r.url()), m = r.method();
  const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  if (ghDown) return j(500, {});
  if (r.headers()['authorization'] !== 'Bearer test-key') return j(401, {});
  const put = (g, files) => { for (const [k, f] of Object.entries(files)) g.files[k] = { filename: k, content: f.content, truncated: false }; };
  if (u.pathname === '/gists' && m === 'GET') return j(200, Object.values(gists));
  if (u.pathname === '/gists' && m === 'POST') { const id = 'g' + (++gid); gists[id] = { id, files: {} }; put(gists[id], JSON.parse(r.postData()).files); return j(201, gists[id]); }
  const g = gists[u.pathname.split('/')[2]]; if (!g) return j(404, {});
  if (m === 'PATCH') put(g, JSON.parse(r.postData()).files);
  return j(200, g);
}
const cloud = () => { const g = Object.values(gists)[0]; return g && JSON.parse(g.files['fitos-backup.json'].content); };

// ---- checks
let fails = 0;
const ok = (cond, what) => { console.log((cond ? '  PASS  ' : '  FAIL  ') + what); if (!cond) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await wait(250); } return false; }

(async () => {
  await new Promise(r => srv.listen(0, r)); const URL0 = `http://localhost:${srv.address().port}/IronLog.html`;
  const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const errs = [];
  async function open(seedLS) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route('https://api.github.com/**', fakeGH);
    if (seedLS) await ctx.addInitScript(v => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('ironlog.v1', v); } }, seedLS);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/api\.github\.com|status of (401|500)/.test(m.text())) errs.push(m.text()); });
    await p.goto(URL0, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    return { ctx, p, ev: x => p.evaluate(x) };
  }
  try {
    console.log('1. Every tab opens with no errors');
    let { ctx, p, ev } = await open();
    for (const v of ['today', 'progress', 'body', 'plan']) { await p.click(`nav button[data-v="${v}"]`); await p.waitForTimeout(700); ok((await p.innerText('#app')).length > 50, `${v} tab shows content`); }
    await p.click('nav button.ctab'); await p.waitForTimeout(700); ok(true, 'coach opens');
    ok(errs.length === 0, 'no errors in the console' + (errs.length ? ': ' + errs.join(' | ') : ''));
    ok(await ev(`!!localStorage.getItem('ironlog.v1')`), 'data is saved under ironlog.v1');
    await ctx.close();

    console.log('2. Backup turns on and copies everything');
    ({ ctx, p, ev } = await open());
    await ev(`T.ghConnect('test-key')`);
    ok(await until(() => cloud() && Object.keys(cloud().months).length > 0), 'first backup made');
    ok(await ev(`localStorage.getItem('ironlog.ghtok')==='test-key' && !!JSON.parse(localStorage.getItem('ironlog.gs')).id`), 'key and sync state saved on the phone');

    console.log('3. Backs up during a workout, after a weigh-in, and after finishing');
    await p.click('nav button[data-v="today"]'); await p.waitForTimeout(400);
    if (!(await p.$('button[data-a="start"]'))) { await p.click('#tdays button[data-v="push"]'); await p.waitForTimeout(400); }
    await p.click('button[data-a="start"]'); await p.waitForTimeout(800);
    await p.click('button[data-a="log"]');
    ok(await until(() => { const c = cloud(); return c.active && c.active.ex.some(e => e.s.some(s => s.done)); }), 'a logged set reaches the backup within seconds');
    const woId = await ev(`T.S.active.id`);
    const MK = '2025-06', W = 's1751263834000';
    await ev(`(()=>{const w=T.clone(T.S.months['${MK}']['${W}']);w.ex[0].s[0].w=99;w.edited=Date.now();T.S.months['${MK}']={...T.S.months['${MK}'],['${W}']:w};T.mark('m:${MK}');
      T.S.body.e={...T.S.body.e,'2026-07-30':{...T.S.body.e['2026-07-30'],w:49.9},'2026-12-01':{w:54.2}};T.mark('body');T.bustW()})()`);
    ok(await until(() => { const c = cloud(); return c.body.e['2026-12-01'] && c.months[MK][W].ex[0].s[0].w === 99; }), 'a weigh-in and an edited workout reach the backup');
    const victim = await ev(`Object.keys(T.S.months['2025-07'])[0]`);
    await ev(`(()=>{T.S.config.delW=[...(T.S.config.delW||[]),'${victim}'];T.mark('config');const c={...T.S.months['2025-07']};delete c['${victim}'];T.S.months['2025-07']=c;T.mark('m:2025-07');
      T.S.config.delB=[...(T.S.config.delB||[]),'2026-07-31'];const e={...T.S.body.e};delete e['2026-07-31'];T.S.body.e=e;T.mark('body');T.bustW()})()`);
    ok(await until(() => { const c = cloud(); return !c.months['2025-07'][victim] && !c.body.e['2026-07-31']; }), 'deleted workout and weigh-in are gone from the backup');
    await ctx.close(); // the app is "deleted" mid-workout

    console.log('4. Reinstall: wipe the phone, paste the key, everything comes back');
    ({ ctx, p, ev } = await open());
    ok(await ev(`!localStorage.getItem('ironlog.ghtok')`), 'fresh phone has no key');
    await ev(`T.ghConnect('test-key')`); await wait(1500);
    const r = await ev(`({w:T.S.months['${MK}']['${W}'].ex[0].s[0].w,b:T.S.body.e['2026-07-30'].w,nb:!!T.S.body.e['2026-12-01'],dw:!(T.S.months['2025-07']||{})['${victim}'],db:!T.S.body.e['2026-07-31'],act:T.S.active&&T.S.active.id})`);
    ok(r.w === 99, 'edited workout keeps its edit');
    ok(r.b === 49.9, 'edited weigh-in keeps its edit');
    ok(r.nb, 'new weigh-in is back');
    ok(r.dw && r.db, 'deleted items stay deleted');
    ok(r.act === woId, 'unfinished workout is back');
    await wait(4000);
    ok(cloud().months[MK][W].ex[0].s[0].w === 99 && cloud().body.e['2026-07-30'].w === 49.9, 'the backup still has the edits afterwards');
    await p.click('button[data-a="wo-finish"]').catch(() => {}); await p.waitForTimeout(500); await p.click('button[data-a="wo-save"]').catch(() => {}); await p.waitForTimeout(500);
    ok(await until(() => { const c = cloud(); return !c.active && Object.values(c.months).some(m => m[woId]); }), 'finished workout is backed up');
    await ctx.close();

    console.log('5. GitHub down: nothing is lost');
    ({ ctx, p, ev } = await open());
    await ev(`T.ghConnect('test-key')`); await wait(1500); ghDown = true;
    await ev(`(()=>{T.S.body.e={...T.S.body.e,'2026-12-02':{w:54.4}};T.mark('body')})()`); await wait(3500);
    ok(await ev(`JSON.parse(localStorage.getItem('ironlog.v1')).S.body.e['2026-12-02'].w===54.4`), 'still saved on the phone');
    ok(await ev(`T.gState==='err'`), 'shows that the backup failed');
    ghDown = false; await ev(`dispatchEvent(new Event('online'))`);
    ok(await until(() => cloud().body.e['2026-12-02']), 'backs up once GitHub is back');
    await ctx.close();

    console.log('6. Wrong key is refused safely');
    ({ ctx, p, ev } = await open());
    await ev(`T.ghConnect('wrong')`); await wait(800);
    ok(await ev(`!localStorage.getItem('ironlog.ghtok') && !!localStorage.getItem('ironlog.v1')`), 'wrong key not kept, data untouched');
    await ctx.close();

    console.log('7. Old saved data (before the plan fix) still loads');
    const old = JSON.stringify({ S: { config: { gym: 'revo', seeded: true, bodySeeded: true, plans: { revo: { push: ['Bench Press (Barbell)'], pull: ['Pull Up', 'Seated Row (Machine)', 'T Bar Row'], legs: ['Seated Leg Press (Machine)', 'Romanian Deadlift (Barbell)'] }, anytime: { push: ['Bench Press (Barbell)'], pull: ['Pull Up', 'T Bar Row'], legs: ['Leg Press'] } } },
      months: { '2026-11': { w1: { id: 'w1', date: '2026-11-30', t: Date.parse('2026-11-30T08:00'), type: 'push', gym: 'revo', ex: [{ n: 'Bench Press (Barbell)', s: [{ w: 60, r: 8 }] }] } } }, body: { e: { '2026-11-30': { w: 53 } } }, active: null }, dirty: {} });
    ({ ctx, p, ev } = await open(old));
    for (const v of ['today', 'progress', 'body', 'plan']) { await p.click(`nav button[data-v="${v}"]`); await p.waitForTimeout(500); }
    const o = await ev(`({fix:T.S.config.planFix,pull:T.S.config.plans.revo.pull,legs:T.S.config.plans.revo.legs,w:!!T.S.months['2026-11'].w1,b:T.S.body.e['2026-11-30'].w})`);
    ok(o.fix === 1 && o.pull.includes('Romanian Deadlift (Barbell)') && !o.pull.includes('Seated Row (Machine)') && o.legs[0] === 'Leg Press', 'plan fix (migPlans) runs');
    ok(o.w && o.b === 53, 'old workouts and weigh-ins kept');
    await ctx.close();
    ok(errs.length === 0, 'no errors in the console overall' + (errs.length ? ': ' + errs.join(' | ') : ''));
  } catch (e) { console.log('  FAIL  test crashed: ' + e.message); fails++; }
  await b.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(fails ? `\n${fails} check(s) FAILED. Do not publish.` : '\nAll checks passed. Safe to publish.');
  process.exit(fails ? 1 : 0);
})();
