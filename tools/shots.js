// Chụp màn hình + kiểm lỗi. Cần playwright-core (NODE_PATH) và CHS = chrome-headless-shell. B = địa chỉ web, O = thư mục ảnh
const { chromium } = require('playwright-core'); const B = process.env.B || 'http://127.0.0.1:8123', O = process.env.O || '.';
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'], executablePath: process.env.CHS }); const errs = [];
  const mk = async (w, h) => { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message)); p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url())); return p; };
  const p = await mk(720, 1280); await p.goto(B + '/tet/play.html?manual=1&im=1'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const g = window.game; g.step(1); for (let i = 0; i < 15; i++) g.feed({ ...Live.fakeUser(i), type: 'chat', text: 'gói' }); g.feed({ ...Live.fakeUser(2), type: 'chat', text: 'chúc cả nhà năm mới an khang' }); g.feed({ ...Live.fakeUser(3), type: 'gift', gift: 'Rose', coins: 1, count: 1 }); g.step(78); }); await p.screenshot({ path: O + '/goi.png' });
  await p.evaluate(() => { const g = window.game; g.feed({ ...Live.fakeUser(5), type: 'gift', gift: 'x', coins: 20, count: 1 }); g.feed({ ...Live.fakeUser(6), type: 'like', count: 400 }); g.step(200); }); await p.screenshot({ path: O + '/luoc.png' });
  await p.evaluate(() => { const g = window.game; g.feed({ ...Live.fakeUser(7), type: 'like', count: 400 }); g.step(620); }); await p.screenshot({ path: O + '/giaothua.png' });
  await p.evaluate(() => window.game.feed({ ...Live.fakeUser(8), type: 'gift', gift: 'x', coins: 500, count: 1 })); await p.waitForTimeout(1900); await p.evaluate(() => window.game.step(75)); await p.screenshot({ path: O + '/lixi.png' });
  const perf = await p.evaluate(() => { const a = []; for (let i = 0; i < 120; i++) { const t = performance.now(); window.game.step(1); a.push(performance.now() - t); } a.sort((x, y) => x - y); return { phase: window.game.logic.phase, med: a[60], p95: a[114], ...window.game.counts }; });
  const s = await mk(1920, 1080); await s.goto(B + '/tet/'); await s.waitForTimeout(1500); for (const k of ['chat', 'wish', '2']) await s.click(`[data-t="${k}"]`); await s.waitForTimeout(1500); await s.screenshot({ path: O + '/panel.png' });
  await s.fill('[name=cakes]', '12'); await s.waitForTimeout(900); const href = await s.getAttribute('#open', 'href');
  await s.goto(B + '/'); await s.waitForTimeout(600); await s.screenshot({ path: O + '/home.png' });
  const m = await mk(390, 844), ov = {}; for (const u of ['/', '/tet/']) { await m.goto(B + u); await m.waitForTimeout(500); ov[u] = await m.evaluate(() => document.documentElement.scrollWidth); } await m.screenshot({ path: O + '/m.png' });
  console.log(JSON.stringify({ errs, perf, href, ov })); await b.close();
})();
