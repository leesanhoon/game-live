/* Luật game "Gói Bánh Chưng Đón Tết". Không đụng tới màn hình nên chạy thử được bằng node.
   Vòng chơi: GÓI đủ bánh -> LUỘC (thả tim giữ lửa) -> GIAO THỪA (pháo hoa, vinh danh) -> nồi mới to hơn. */
(function (root) {
  const L = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('../shared/live.js') : root.Live;
  const DEF = { cakes: 20, hearts: 600, party: 25, tier2: 10, tier3: 99, seats: 15, grow: 1.25 };
  const RE = { goi: /(^|\s)(goi|banh|1)(\s|$)/, cui: /(^|\s)(cui|lua|2)(\s|$)/, phao: /(^|\s)(phao|no|3)(\s|$)/, chuc: /(^|\s)chuc(\s|$)/ };

  class TetGame {
    constructor(cfg, emit) {
      this.cfg = { ...DEF, ...cfg }; this.emit = emit || (() => {});
      this.t = 0; this.round = 1; this.total = 0;
      this.players = new Map(); this.seats = Array(this.cfg.seats).fill(null);
      this.startRound();
    }
    startRound() {
      const k = Math.min(4, Math.pow(this.cfg.grow, this.round - 1));
      this.phase = 'goi'; this.cakes = 0; this.heat = 0;
      this.needCakes = Math.round(this.cfg.cakes * k); this.needHeat = Math.round(this.cfg.hearts * k);
      this.partyLeft = 0;
      for (const p of this.players.values()) p.round = 0;
    }
    player(e) {
      let p = this.players.get(e.uid);
      if (!p) {
        if (this.players.size >= 3000) this.players.delete(this.players.keys().next().value);
        p = { uid: e.uid, name: e.name, avatar: e.avatar, cakes: 0, round: 0, seat: -1, last: this.t, cool: {}, look: [...e.uid].reduce((a, c) => a + c.charCodeAt(0), 0) % 4, act: 0 };
        this.players.set(e.uid, p);
      }
      p.name = e.name; if (e.avatar) p.avatar = e.avatar;
      p.last = this.t; return p;
    }
    sit(p) {
      if (p.seat >= 0) return;
      let i = this.seats.indexOf(null);
      if (i < 0) { // hết chỗ: người im lặng lâu nhất nhường chỗ
        i = 0; for (let k = 1; k < this.seats.length; k++) if (this.seats[k].last < this.seats[i].last) i = k;
        this.seats[i].seat = -1;
      }
      this.seats[i] = p; p.seat = i; p.act = 1; this.emit('sit', { p });
    }
    ready(p, key, sec) { if (this.t < (p.cool[key] || 0)) return false; p.cool[key] = this.t + sec; return true; }
    addCakes(p, n) {
      if (this.phase !== 'goi') return;
      n = Math.min(n, this.needCakes - this.cakes); if (n <= 0) return;
      this.cakes += n; this.total += n; p.cakes += n; p.round += n; p.act = 1;
      this.emit('cake', { p, n });
      if (this.cakes >= this.needCakes) { this.phase = 'luoc'; this.emit('phase', { phase: 'luoc' }); }
    }
    addHeat(p, n) {
      if (this.phase !== 'luoc') return;
      this.heat = Math.min(this.needHeat, this.heat + n); p.round += n / 40;
      if (this.heat >= this.needHeat) { this.phase = 'giaothua'; this.partyLeft = this.cfg.party; this.emit('phase', { phase: 'giaothua', top: this.top(3) }); }
    }
    top(n) { return [...this.players.values()].filter(p => p.round > 0).sort((a, b) => b.round - a.round).slice(0, n); }
    handle(e) {
      const p = this.player(e), c = this.cfg;
      if (e.type === 'chat') {
        this.sit(p);
        const s = L.noMark(e.text);
        if (RE.chuc.test(s)) {
          if (this.ready(p, 'chuc', 12) && !L.isBad(e.text, c.extraBad)) this.emit('wish', { p, text: L.clip(e.text, 46) });
        } else if (RE.phao.test(s)) { if (this.ready(p, 'phao', 6)) this.emit('fire', { p, size: 1, named: false }); }
        else if (RE.cui.test(s)) { if (this.ready(p, 'cui', 3)) { this.addHeat(p, 12); this.emit('wood', { p }); } }
        else if (RE.goi.test(s)) { if (this.ready(p, 'goi', 2.5)) this.addCakes(p, 1); }
      } else if (e.type === 'like') { this.addHeat(p, e.count); this.emit('like', { p, n: e.count }); }
      else if (e.type === 'follow') { this.sit(p); this.emit('fire', { p, size: 1, named: true, note: 'vừa theo dõi' }); }
      else if (e.type === 'share') { this.sit(p); this.addCakes(p, 1); }
      else if (e.type === 'gift') {
        this.sit(p);
        const tier = e.coins >= c.tier3 ? 3 : e.coins >= c.tier2 ? 2 : 1;
        const boost = Math.min([0, 1, 5, 20][tier] * e.count, 60);
        if (this.phase === 'goi') this.addCakes(p, boost); else this.addHeat(p, boost * 12);
        this.emit('gift', { p, tier, gift: e.gift, count: e.count });
      }
    }
    step(dt) {
      this.t += dt;
      for (const p of this.seats) if (p && p.act > 0) p.act = Math.max(0, p.act - dt * 1.4);
      if (this.phase === 'giaothua' && (this.partyLeft -= dt) <= 0) { this.round++; this.startRound(); this.emit('phase', { phase: 'goi' }); }
    }
  }
  const api = { TetGame, DEF };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tet = api;
})(typeof window !== 'undefined' ? window : globalThis);
