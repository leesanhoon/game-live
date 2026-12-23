// TikFinity giả: phát sự kiện đúng dạng của TikFinity qua ws://127.0.0.1:<cổng>, mở màn phát thật và kiểm game nhận đúng
const { chromium } = require('playwright-core'), { WebSocketServer } = require('ws'), assert = require('assert');
const B = process.env.B || 'http://127.0.0.1:8123', PORT = 21299;
(async () => {
  let wss = new WebSocketServer({ host: '127.0.0.1', port: PORT }); const all = m => wss.clients.forEach(c => c.send(JSON.stringify(m)));
  const b = await chromium.launch({ args: ['--no-sandbox'], executablePath: process.env.CHS }), p = await b.newPage({ viewport: { width: 540, height: 960 } }), errs = []; if (process.env.QUYEN) await p.context().grantPermissions(process.env.QUYEN.split(',')); p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + '/tet/play.html?cong=' + PORT); await p.waitForTimeout(1500); assert.equal(wss.clients.size, 1, 'chưa nối');
  const u = { uniqueId: 'an.nguyen', userId: '1', nickname: 'An Nguyễn', profilePictureUrl: '' };
  all({ event: 'config', data: {} }); all({ event: 'chat', data: { ...u, comment: 'Gói' } });
  for (const [rc, end] of [[1, false], [3, false], [3, true]]) all({ event: 'gift', data: { ...u, giftId: 5655, giftName: 'Rose', giftType: 1, diamondCount: 1, repeatCount: rc, repeatEnd: end } });
  wss.clients.forEach(c => c.send('rác không phải json')); await p.waitForTimeout(700);
  const st = () => p.evaluate(() => { const g = window.game.logic; return { phase: g.phase, cakes: g.cakes, heat: g.heat, names: [...g.players.values()].map(x => x.name) }; });
  let s = await st(); console.log(s); assert.equal(s.cakes, 4); assert.deepEqual(s.names, ['An Nguyễn']);
  all({ event: 'gift', data: { ...u, giftId: 1, giftName: 'Galaxy', giftType: 2, diamondCount: 1000, repeatCount: 1, repeatEnd: true } }); all({ event: 'like', data: { ...u, likeCount: 15 } }); await p.waitForTimeout(600);
  s = await st(); console.log(s); assert.equal(s.phase, 'luoc'); assert.equal(s.heat, 15);
  wss.clients.forEach(c => c.terminate()); await new Promise(r => wss.close(r)); await p.waitForTimeout(400); wss = new WebSocketServer({ host: '127.0.0.1', port: PORT }); await p.waitForTimeout(5000); assert.equal(wss.clients.size, 1, 'không tự nối lại');
  assert.deepEqual(errs, []); console.log('OK: nhận chat/quà/tim, combo không đếm trùng, rớt mạng tự nối lại'); await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
