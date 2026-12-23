/* Phần dùng chung cho mọi game LIVE: nhận sự kiện từ TikFinity (ws trên chính máy đang live),
   chuẩn hoá về một dạng, lọc tên/bình luận, và giả lập người xem để chạy thử.
   Sự kiện chuẩn: {type:'chat'|'like'|'gift'|'follow'|'share', uid, name, avatar, text, count, coins, gift} */
(function (root) {
  const noMark = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

  // Từ tục: so nguyên từ. Từ có dấu so đúng dấu để không chặn nhầm từ lành.
  const BAD_RAW = ['địt', 'đụ', 'lồn', 'cặc', 'buồi', 'đĩ', 'đéo', 'đcm', 'vcl', 'vkl', 'dmm', 'đmm', 'clgt', 'fuck', 'shit', 'bitch'];
  const BAD_AD = /(https?:|www\.|\.com\b|\.vn\b|\.net\b|zalo|telegram|(?:\d[\s.\-]?){9,})/i;
  function isBad(s, extra) {
    s = String(s || '').normalize('NFC').toLowerCase();
    if (BAD_AD.test(s)) return true;
    const words = s.split(/[^\p{L}\p{N}]+/u);
    if (words.some(w => BAD_RAW.includes(w))) return true;
    return (extra || []).some(w => w && (' ' + words.join(' ') + ' ').includes(' ' + w.toLowerCase() + ' '));
  }
  const clip = (s, n) => { const a = [...String(s || '').replace(/\s+/g, ' ').trim()]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join(''); };
  const num = (v, d) => { v = Number(v); return Number.isFinite(v) && v >= 0 ? v : d; };

  /* Quà bấm liên tục (combo) gửi về nhiều lần với số cộng dồn: chỉ tính phần tăng thêm. */
  class Normalizer {
    constructor(extraBad) { this.streak = new Map(); this.extraBad = extraBad || []; }
    convert(msg, now) {
      if (!msg || typeof msg !== 'object') return null;
      const d = msg.data || {}, u = d.user || {}, ev = msg.event;
      const uid = String(d.uniqueId || u.uniqueId || d.userId || u.userId || '');
      if (!uid) return null;
      let name = clip(d.nickname || u.nickname || uid, 16);
      if (isBad(name, this.extraBad)) name = 'Khách';
      const pic = d.profilePictureUrl || u.profilePictureUrl || '';
      const base = { uid, name, avatar: /^https:\/\//.test(pic) ? pic : '' };
      if (ev === 'chat') return { ...base, type: 'chat', text: clip(d.comment, 80) };
      if (ev === 'like') return { ...base, type: 'like', count: Math.min(500, num(d.likeCount, 1) || 1) };
      if (ev === 'follow' || ev === 'share') return { ...base, type: ev };
      if (ev === 'gift') {
        const rc = num(d.repeatCount, 1) || 1;
        const coins = num(d.diamondCount, 1);
        const gift = clip(d.giftName || 'Quà', 20);
        let count = rc;
        if (Number(d.giftType) === 1) {
          const key = uid + '|' + (d.giftId || gift) + '|' + (d.groupId || '');
          const last = this.streak.get(key);
          const prev = last && now - last.t < 30000 && rc >= last.n ? last.n : 0;
          count = rc - prev;
          if (d.repeatEnd) this.streak.delete(key); else this.streak.set(key, { n: rc, t: now });
          if (this.streak.size > 500) this.streak.delete(this.streak.keys().next().value);
          if (count <= 0) return null;
        }
        return { ...base, type: 'gift', gift, coins, count: Math.min(count, 9999) };
      }
      return null;
    }
  }

  /* Tự nối lại khi rớt. onState: 'connecting' | 'on' | 'off' */
  function connect({ url, onEvent, onState, extraBad }) {
    const nz = new Normalizer(extraBad);
    let ws, stop = false, wait = 1500, timer;
    const open = () => {
      if (stop) return;
      onState('connecting');
      try { ws = new WebSocket(url || 'ws://127.0.0.1:21213/'); } catch (e) { onState('off'); return; }
      ws.onopen = () => { wait = 1500; onState('on'); };
      ws.onmessage = m => { let j; try { j = JSON.parse(m.data); } catch (e) { return; } const e = nz.convert(j, Date.now()); if (e) onEvent(e); };
      ws.onclose = () => { if (stop) return; onState('off'); timer = setTimeout(open, wait); wait = Math.min(wait * 1.6, 15000); };
    };
    open();
    return { close() { stop = true; clearTimeout(timer); if (ws) ws.close(); } };
  }

  const NAMES = ['Bé Na', 'Tuấn Kiệt', 'Cô Ba Sài Gòn', 'Minh Thư', 'Anh Tư', 'Hải Đăng', 'Lan Chi', 'Bống', 'Quốc Bảo', 'Mẹ Bắp', 'Gia Hân', 'Đức Huy', 'Thảo My', 'Út Lành', 'Khánh Vy', 'Phúc An', 'Bà Năm', 'Tí Sún', 'Ngọc Mai', 'Hoàng Long', 'Thu Hà', 'Nhật Nam'];
  function fakeUser(i) { i = i == null ? Math.floor(Math.random() * NAMES.length) : i % NAMES.length; return { uid: 'thu_' + i, name: NAMES[i], avatar: '' }; }
  /* say: danh sách bình luận mẫu của từng game */
  function demo({ onEvent, say, speed }) {
    const id = setInterval(() => {
      const u = fakeUser(), r = Math.random();
      if (r < .52) onEvent({ ...u, type: 'chat', text: say[Math.floor(Math.random() * say.length)] });
      else if (r < .88) onEvent({ ...u, type: 'like', count: 3 + Math.floor(Math.random() * 13) });
      else if (r < .92) onEvent({ ...u, type: 'follow' });
      else { const c = [1, 1, 1, 5, 10, 30, 99, 199][Math.floor(Math.random() * 8)]; onEvent({ ...u, type: 'gift', gift: 'Quà thử', coins: c, count: 1 }); }
    }, speed || 650);
    return { close() { clearInterval(id); } };
  }

  const api = { noMark, isBad, clip, Normalizer, connect, demo, fakeUser, NAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Live = api;
})(typeof window !== 'undefined' ? window : globalThis);
