// node tools/sim-test.js : kiểm luật game và phần đọc sự kiện, không cần trình duyệt
const assert = require('assert'), L = require('../site/shared/live.js'), { TetGame } = require('../site/tet/logic.js');
const nz = new L.Normalizer(); const gift = (rc, end, o) => nz.convert({ event: 'gift', data: { uniqueId: 'a', nickname: 'An', giftId: 5655, giftName: 'Rose', giftType: 1, diamondCount: 1, repeatCount: rc, repeatEnd: end, ...o } }, 1000);
assert.equal(gift(1, false).count, 1); assert.equal(gift(4, false).count, 3); assert.equal(gift(4, true), null); assert.equal(gift(1, true).count, 1);
assert.equal(gift(1, true, { giftType: 2, diamondCount: 199 }).coins, 199);
assert.equal(nz.convert({ event: 'config', data: {} }, 0), null); assert.equal(nz.convert(null, 0), null);
assert.equal(nz.convert({ event: 'chat', data: { uniqueId: 'b', nickname: 'zalo 0901234567', comment: 'gói' } }, 0).name, 'Khách');
for (const s of ['Tết', 'Cúc', 'các bạn', 'đi chơi', 'lớn', 'chúc 2027 phát tài']) assert(!L.isBad(s), s); for (const s of ['vcl', 'ĐỊT', '0901 234 567', 'abc.com']) assert(L.isBad(s), s);
function run(viewers, perSec, sec) { const log = [], g = new TetGame({}, (k, d) => k === 'phase' && log.push([Math.round(g.t), d.phase])); const say = ['gói', 'gói', 'củi', 'pháo', 'chúc năm mới', 'alo']; let acc = 0; for (let i = 0; i < sec * 60; i++) { g.step(1 / 60); acc += perSec / 60; while (acc >= 1) { acc--; const n = Math.floor(Math.random() * viewers), u = { uid: 'u' + n, name: 'N' + n, avatar: '' }; g.handle(Math.random() < .5 ? { ...u, type: 'chat', text: say[Math.floor(Math.random() * 6)] } : { ...u, type: 'like', count: 10 }); } const s = g.seats.filter(Boolean); assert(new Set(s).size === s.length && s.every(p => g.seats[p.seat] === p)); } return { round: g.round, players: g.players.size, log: log.slice(0, 4) }; }
console.log('5 người, 1 lượt/giây, 15 phút', JSON.stringify(run(5, 1, 900))); console.log('300 người, 12 lượt/giây, 15 phút', JSON.stringify(run(300, 12, 900)));
const g = new TetGame({}, () => {}); g.handle({ uid: 'x', name: 'X', type: 'gift', gift: 'Big', coins: 500, count: 1 }); assert.equal(g.cakes, 20); console.log('OK');
