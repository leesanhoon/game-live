/* Màn phát 1080x1920. Mở bằng OBS / TikTok LIVE Studio hoặc trong khung xem trước. */
(function () {
  const Q = new URLSearchParams(location.search), qn = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) && v > 0 ? v : d; };
  const cfg = { cakes: qn('cakes', 20), hearts: qn('hearts', 600), party: qn('party', 25), tier2: qn('tier2', 10), tier3: qn('tier3', 99), extraBad: (Q.get('chan') || '').split(',').map(s => s.trim()).filter(Boolean) };
  const vol = Math.min(1, Q.has('vol') ? Math.max(0, +Q.get('vol') || 0) : .6), LITE = Q.get('nhe') === '1', DEMO = Q.get('demo') === '1', MUSIC = Q.get('nhac') !== '0';
  const W = 1080, H = 1920, TAU = Math.PI * 2, F = "'Be Vietnam Pro',sans-serif";
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  let scale = 1;
  function resize() {
    const s = Math.min(innerWidth / W, innerHeight / H), d = Math.min(devicePixelRatio || 1, 2);
    cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    scale = Math.min(s * d, LITE ? .67 : 1.34); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); bgCache = null;
  }
  let bgCache = null; addEventListener('resize', resize);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], cl = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- ảnh (thiếu ảnh nào thì vẽ bằng code)
  const IMG = {};
  for (const n of ['bg', 'char0', 'char1', 'char2', 'char3', 'cake', 'pot', 'lion', 'lixi']) { const i = new Image(); i.onload = () => { IMG[n] = i; if (n === 'bg') bgCache = null; }; i.src = 'img/' + n + '.webp?v=' + (window.VER || ''); }
  const avatars = new Map();
  function avatar(p) {
    if (!p.avatar) return null;
    let a = avatars.get(p.avatar);
    if (!a) { if (avatars.size > 200) avatars.delete(avatars.keys().next().value); a = new Image(); a.referrerPolicy = 'no-referrer'; a.src = p.avatar; avatars.set(p.avatar, a); }
    return a.complete && a.naturalWidth ? a : null;
  }

  // ---------- âm thanh
  let AC, master, noise;
  function audio() {
    if (AC || !vol) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    AC = new C(); master = AC.createGain(); master.gain.value = vol; const k = AC.createDynamicsCompressor(); master.connect(k); k.connect(AC.destination);
    noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  addEventListener('pointerdown', () => { audio(); AC && AC.resume(); });
  function tone(f, t, len, v, type, to) { if (!AC || AC.state !== 'running') return; const o = AC.createOscillator(), a = AC.createGain(), s = AC.currentTime + t; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len); a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(v, s + .008); a.gain.exponentialRampToValueAtTime(.0001, s + len); o.connect(a); a.connect(master); o.start(s); o.stop(s + len + .02); }
  function hiss(t, len, v, freq) { if (!AC || AC.state !== 'running') return; const b = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(), s = AC.currentTime + t; b.buffer = noise; b.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, s); f.frequency.exponentialRampToValueAtTime(120, s + len); a.gain.setValueAtTime(v, s); a.gain.exponentialRampToValueAtTime(.0001, s + len); b.connect(f); f.connect(a); a.connect(master); b.start(s, Math.random()); b.stop(s + len); }
  let lastBoom = 0;
  const snd = {
    cake() { tone(520, 0, .12, .12); tone(780, .06, .14, .1); },
    sit() { tone(392, 0, .1, .06, 'sine'); },
    launch() { tone(300, 0, .7, .03, 'sine', 1300); },
    boom(s) { const n = performance.now(); if (n - lastBoom < 70) return; lastBoom = n; hiss(0, .5 + s * .25, .22 + s * .08, 1400); tone(95, 0, .35, .25, 'sine', 40); },
    drum() { for (let i = 0; i < 24; i++) { const t = i * .19; tone(i % 4 ? 120 : 85, t, .22, i % 4 ? .22 : .4, 'sine', 50); if (i % 2) hiss(t, .09, .1, 6000); } },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .13, .5, .14)); }
  };
  // Giai điệu tự viết trên thang ngũ cung, tiếng gảy nhẹ
  const TUNE = [0, 2, 4, 5, 4, 2, 4, -1, 5, 7, 5, 4, 2, 4, 2, -1, 0, 2, 4, 2, 5, 4, 7, -1, 5, 4, 2, 0, 2, 1, 0, -1], SC = [0, 2, 4, 7, 9]; let beat = 0, beatT = 0;
  function music(dt) { if (!MUSIC || !AC || AC.state !== 'running') return; beatT -= dt; if (beatT > 0) return; beatT += .29; if (beatT < 0) beatT = .29; const n = TUNE[beat % TUNE.length]; if (n >= 0) { const f = 392 * Math.pow(2, (SC[n % 5] + 12 * Math.floor(n / 5)) / 12); tone(f, 0, .55, .05); tone(f * 2, 0, .25, .012, 'sine'); } if (beat % 8 === 0) tone(98, 0, .9, .06, 'sine'); beat++; }

  // ---------- hiệu ứng
  const parts = [], rockets = [], flying = [], lanterns = [], packets = [], sparks = [], petals = []; const MAXP = LITE ? 700 : 2200;
  let lion = null, banner = null; const queue = []; let shake = 0, wood = 0, partyT = 0;
  const COL = [['#ffd75e', '#fff3c0'], ['#ff6b5e', '#ffd0a0'], ['#7dffb0', '#eafff0'], ['#7cc8ff', '#eaf6ff'], ['#ff9ed0', '#fff0f8'], ['#ffb03a', '#fff']];
  for (let i = 0; i < (LITE ? 10 : 26); i++) petals.push({ x: rnd(0, W), y: rnd(0, H), s: rnd(6, 12), v: rnd(24, 55), p: rnd(0, 9), c: i % 2 ? '#ffb3cd' : '#ffdf63' });
  function launch(size, p, note) { if (rockets.length > 24) return; rockets.push({ x: rnd(180, W - 180), y: 1020, ty: rnd(400, 690), v: rnd(620, 760), size, p, note }); snd.launch(); }
  function burst(r) {
    const c = pick(COL), n = Math.round((LITE ? 34 : 70) * r.size), sp = 190 + 120 * r.size, ring = Math.random() < .35;
    for (let i = 0; i < n && parts.length < MAXP; i++) { const a = Math.random() * TAU, v = sp * (ring ? rnd(.9, 1) : Math.sqrt(Math.random())); parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: rnd(1, 1.9), c: Math.random() < .25 ? c[1] : c[0], s: rnd(5, 9) }); }
    parts.push({ flash: 1, x: r.x, y: r.y, l: 0, m: .4, s: 260 + 140 * r.size, c: c[0], vx: 0, vy: 0 });
    if (r.p) sparks.push({ x: cl(r.x, 270, W - 270), y: r.y, t: 0, name: r.p.name, note: r.note || '' });
    if (sparks.length > 5) sparks.shift();
    snd.boom(r.size);
  }
  // 4 người hai bên nồi, rồi 5, rồi 6
  const seatPos = i => i < 4 ? { x: [120, 285, 795, 960][i], y: 1212, k: .9 } : i < 9 ? { x: 140 + (i - 4) * 200, y: 1362, k: .94 } : { x: 105 + (i - 9) * 174, y: 1508, k: .98 };
  const POT = { x: 540, y: 1128 };
  const say = (big, small) => { if (queue.length < 4) queue.push({ big, small, t: 0 }); };

  const game = new Tet.TetGame(cfg, (k, d) => {
    if (k === 'sit') snd.sit();
    if (k === 'cake') { const s = d.p.seat >= 0 ? seatPos(d.p.seat) : { x: 540, y: 1500 }; for (let i = 0; i < Math.min(d.n, 8) && flying.length < 60; i++) flying.push({ x0: s.x, y0: s.y - 60, t: -i * .09, r: rnd(-2, 2) }); snd.cake(); }
    if (k === 'wood') wood = 1;
    if (k === 'like') wood = Math.min(1, wood + .15);
    if (k === 'fire') launch(d.size, d.named ? d.p : null, d.note);
    if (k === 'wish') { if (lanterns.length > 4) lanterns.shift(); lanterns.push({ x: pick([250, 830]), y: 1000, t: 0, name: d.p.name, text: d.text, ph: rnd(0, 6) }); }
    if (k === 'gift') {
      const x = d.count > 1 ? ' x' + d.count : '';
      if (d.tier === 1) for (let i = 0; i < Math.min(d.count, 5); i++) setTimeout(() => launch(1.1, d.p, i ? '' : 'bắn pháo hoa' + x), i * 220);
      if (d.tier === 2) { if (!lion) { lion = { t: 0, name: d.p.name }; snd.drum(); } launch(1.5, d.p, 'gọi múa lân' + x); }
      if (d.tier === 3) { for (let i = 0; i < (LITE ? 26 : 60); i++) packets.push({ x: rnd(40, W - 40), y: rnd(-900, -40), v: rnd(330, 560), a: rnd(0, 6), w: rnd(1, 3) }); for (let i = 0; i < 7; i++) setTimeout(() => launch(rnd(1.4, 2.1)), i * 260); say(d.p.name, 'gửi mưa lì xì cho cả phòng' + x); shake = 1; }
    }
    if (k === 'phase') {
      if (d.phase === 'luoc') { say('Đủ bánh rồi!', 'Thả tim giữ lửa luộc bánh'); snd.win(); }
      if (d.phase === 'giaothua') { say('Bánh chín rồi!', 'Chúc mừng năm mới'); snd.win(); partyT = 0; }
      if (d.phase === 'goi') say('Nồi bánh thứ ' + game.round, 'Bình luận "gói" để gói tiếp');
    }
  });

  // ---------- vẽ
  function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function text(s, x, y, size, col, o) { o = o || {}; g.font = (o.w || 800) + ' ' + size + 'px ' + F; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; if (o.max) { let z = size; while (g.measureText(s).width > o.max && z > 16) { z -= 2; g.font = (o.w || 800) + ' ' + z + 'px ' + F; } } if (o.st !== 0) { g.lineJoin = 'round'; g.lineWidth = o.st || size * .2; g.strokeStyle = o.sc || 'rgba(40,8,8,.88)'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
  function makeBg() {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const b = c.getContext('2d'); b.scale(scale, scale);
    if (IMG.bg) { const i = IMG.bg, s = Math.max(W / i.width, H / i.height); b.drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s); }
    else {
      let gr = b.createLinearGradient(0, 0, 0, 1050); gr.addColorStop(0, '#07122e'); gr.addColorStop(.6, '#1c3560'); gr.addColorStop(1, '#8a4a4a'); b.fillStyle = gr; b.fillRect(0, 0, W, 1060);
      for (let i = 0; i < 130; i++) { b.globalAlpha = .3 + (i % 7) / 10; b.fillStyle = '#fff'; b.beginPath(); b.arc((i * 379) % W, (i * 197) % 780, 1 + i % 3 * .7, 0, TAU); b.fill(); } b.globalAlpha = 1;
      // tre xa
      for (let k = 0; k < 2; k++) { b.fillStyle = ['#17304a', '#13263a'][k]; b.beginPath(); b.moveTo(0, 1060); for (let x = 0; x <= W; x += 12) b.lineTo(x, 850 + k * 55 + Math.sin(x * .011 + k * 2) * 38 + Math.sin(x * .05) * 10); b.lineTo(W, 1060); b.fill(); }
      // nhà
      b.fillStyle = '#d9a860'; b.fillRect(210, 830, 660, 220); b.fillStyle = '#b98642'; b.fillRect(210, 1020, 660, 30);
      for (let i = 0; i < 5; i++) { const x = 240 + i * 124; b.fillStyle = '#5b2a17'; b.fillRect(x, 870, 104, 165); const w = b.createLinearGradient(0, 880, 0, 1030); w.addColorStop(0, '#ffe9a0'); w.addColorStop(1, '#ffb347'); b.fillStyle = w; b.fillRect(x + 9, 880, 38, 146); b.fillRect(x + 57, 880, 38, 146); b.fillStyle = '#5b2a17'; for (let k = 1; k < 4; k++) b.fillRect(x, 880 + k * 36, 104, 5); }
      b.fillStyle = '#8e2f1f'; b.beginPath(); b.moveTo(140, 846); b.quadraticCurveTo(215, 815, 290, 690); b.lineTo(790, 690); b.quadraticCurveTo(865, 815, 940, 846); b.closePath(); b.fill();
      b.strokeStyle = 'rgba(60,14,8,.5)'; b.lineWidth = 4; for (let y = 715; y < 846; y += 21) { const k = (y - 690) / 156; b.beginPath(); for (let x = 290 - 130 * k; x < 790 + 130 * k; x += 26) b.arc(x + 13, y, 13, 0, Math.PI); b.stroke(); }
      b.fillStyle = '#6e2015'; b.fillRect(280, 678, 520, 18);
      // sân gạch
      gr = b.createLinearGradient(0, 1050, 0, H); gr.addColorStop(0, '#a5583a'); gr.addColorStop(1, '#4c2018'); b.fillStyle = gr; b.fillRect(0, 1050, W, H - 1050); b.strokeStyle = 'rgba(50,16,10,.35)'; b.lineWidth = 3;
      for (let i = 0, y = 1050; y < H; i++, y += 26 + i * 7) { b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); } for (let i = -14; i <= 14; i++) { b.beginPath(); b.moveTo(540 + i * 70, 1050); b.lineTo(540 + i * 190, H); b.stroke(); }
      // đào, mai
      const tree = (x, dir, cols) => { b.strokeStyle = '#3c2016'; b.lineCap = 'round'; const tips = []; const br = (x, y, a, l, w) => { const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; b.lineWidth = w; b.beginPath(); b.moveTo(x, y); b.lineTo(nx, ny); b.stroke(); if (l < 34) { tips.push([nx, ny]); return; } tips.push([nx, ny]); br(nx, ny, a - .45 + dir * .08, l * .74, w * .68); br(nx, ny, a + .4 + dir * .1, l * .7, w * .62); }; br(x, 1130, -Math.PI / 2 + dir * .12, 145, 26); tips.forEach(([tx, ty], i) => { for (let k = 0; k < 5; k++) { const a = i * 2.4 + k * 1.3, r = 6 + (i * k) % 22, fx = tx + Math.cos(a) * r, fy = ty + Math.sin(a) * r; b.fillStyle = cols[(i + k) % 2]; for (let q = 0; q < 5; q++) { b.beginPath(); b.arc(fx + Math.cos(q * TAU / 5) * 6, fy + Math.sin(q * TAU / 5) * 6, 5.4, 0, TAU); b.fill(); } b.fillStyle = '#b8323f'; b.beginPath(); b.arc(fx, fy, 2.6, 0, TAU); b.fill(); } }); };
      tree(70, 1, ['#ff9dbd', '#ffc6d8']); tree(W - 70, -1, ['#ffd73f', '#ffe98a']);
    }
    const v = b.createLinearGradient(0, 0, 0, 420); v.addColorStop(0, 'rgba(5,8,24,.65)'); v.addColorStop(1, 'rgba(5,8,24,0)'); b.fillStyle = v; b.fillRect(0, 0, W, 420);
    return c;
  }
  function cake(x, y, s, r) {
    g.save(); g.translate(x, y); g.rotate(r || 0);
    if (IMG.cake) g.drawImage(IMG.cake, -s * .6, -s * .6, s * 1.2, s * 1.2);
    else { g.fillStyle = '#1f5a2b'; rr(-s / 2, -s / 2 + s * .1, s, s, s * .12); g.fill(); g.fillStyle = '#3f8f3f'; rr(-s / 2, -s / 2, s, s, s * .12); g.fill(); g.strokeStyle = '#e8d28a'; g.lineWidth = s * .055; for (const k of [-.18, .18]) { g.beginPath(); g.moveTo(k * s, -s / 2); g.lineTo(k * s, s / 2); g.moveTo(-s / 2, k * s); g.lineTo(s / 2, k * s); g.stroke(); } }
    g.restore();
  }
  function flame(x, y, s, t) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const w = s * .3, h = s * (1.05 - Math.abs(i - 2) * .16 + .2 * Math.sin(t * 9 + i * 2)), fx = x + (i - 2) * s * .3; const gr = g.createLinearGradient(0, y, 0, y - h); gr.addColorStop(0, 'rgba(255,190,60,.95)'); gr.addColorStop(.5, 'rgba(255,90,20,.7)'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(fx - w, y); g.bezierCurveTo(fx - w * 1.5, y - h * .4, fx - w * .1, y - h * .55, fx + Math.sin(t * 7 + i) * 10, y - h); g.bezierCurveTo(fx + w * .2, y - h * .6, fx + w * 1.5, y - h * .4, fx + w, y); g.quadraticCurveTo(fx, y + s * .12, fx - w, y); g.fill(); } g.restore(); }
  function pot(t) {
    const { x, y } = POT, hot = game.phase !== 'goi', f = hot ? 60 + 70 * game.heat / game.needHeat + wood * 30 : 34;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 112, 190, 30, 0, 0, TAU); g.fill();
    if (hot) { const gl = g.createRadialGradient(x, y + 70, 10, x, y + 70, 330); gl.addColorStop(0, 'rgba(255,140,40,.45)'); gl.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gl; g.fillRect(x - 340, y - 270, 680, 680); }
    if (IMG.pot) g.drawImage(IMG.pot, x - 155, y - 175, 310, 310);
    else {
      g.fillStyle = '#7a3a26'; for (const k of [-110, 0, 110]) { rr(x + k - 32, y + 62, 64, 50, 8); g.fill(); }
      const gr = g.createLinearGradient(x - 130, 0, x + 130, 0); gr.addColorStop(0, '#20242c'); gr.addColorStop(.35, '#59616e'); gr.addColorStop(1, '#14171c'); g.fillStyle = gr; rr(x - 130, y - 95, 260, 165, 34); g.fill();
      g.fillStyle = '#3b414c'; g.beginPath(); g.ellipse(x, y - 95, 138, 30, 0, 0, TAU); g.fill(); g.fillStyle = '#6b7482'; g.beginPath(); g.ellipse(x, y - 102, 120, 22, 0, 0, TAU); g.fill(); g.fillStyle = '#22262e'; rr(x - 24, y - 138, 48, 22, 10); g.fill();
      g.strokeStyle = '#2b303a'; g.lineWidth = 12; for (const k of [-1, 1]) { g.beginPath(); g.arc(x + k * 138, y - 35, 24, 0, TAU); g.stroke(); }
    }
    flame(x, y + 112, f, t);
    if (hot) for (let i = 0; i < 5; i++) { const k = (t * .35 + i / 5) % 1; const sx = x + Math.sin(i * 3 + t) * 45, sy = y - 130 - k * 190, r = 34 + k * 70, gr = g.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, 'rgba(255,255,255,' + .3 * (1 - k) * Math.min(1, k * 6) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(sx - r, sy - r, r * 2, r * 2); } g.globalAlpha = 1;
  }
  const AO = ['#2f6fc4', '#cf2f3a', '#8a5a34', '#e2a91e'];
  function person(p, i, t) {
    const s = seatPos(i), hop = Math.sin(p.act * Math.PI) * 26, k = s.k, y = s.y - hop + (game.phase === 'giaothua' ? -Math.abs(Math.sin(t * 5 + i)) * 20 : 0);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(s.x, s.y + 48 * k, 72 * k, 14, 0, 0, TAU); g.fill();
    const im = IMG['char' + p.look], a = avatar(p);
    g.save(); g.translate(s.x, y); g.scale(k, k);
    if (im) { const h = 158, w = h * im.width / im.height; g.drawImage(im, -w / 2, -106, w, h); }
    else {
      g.fillStyle = AO[p.look]; g.beginPath(); g.moveTo(-62, 50); g.quadraticCurveTo(-58, -22, 0, -26); g.quadraticCurveTo(58, -22, 62, 50); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-22, 10, 12, 30, .3, 0, TAU); g.fill();
      g.fillStyle = '#f3c9a2'; g.beginPath(); g.arc(-26, 30, 12, 0, TAU); g.arc(26, 30, 12, 0, TAU); g.fill(); if (game.phase === 'goi') cake(0, 28, 38);
    }
    if (a || !im) { // ảnh đại diện làm mặt
      const cy = im ? -66 : -58, R = im ? 38 : 44; g.save(); g.beginPath(); g.arc(0, cy, R, 0, TAU); g.fillStyle = '#f6d0aa'; g.fill(); g.clip();
      if (a) g.drawImage(a, -R, cy - R, R * 2, R * 2);
      else { g.fillStyle = p.look === 2 ? '#e8e4df' : '#2a1a16'; g.beginPath(); g.arc(0, cy - 14, R, Math.PI, 0); g.fill(); g.fillStyle = '#2a1a16'; g.beginPath(); g.arc(-14, cy + 4, 5, 0, TAU); g.arc(14, cy + 4, 5, 0, TAU); g.fill(); g.strokeStyle = '#a3402f'; g.lineWidth = 4; g.beginPath(); g.arc(0, cy + 12, 10, .2, Math.PI - .2); g.stroke(); g.fillStyle = 'rgba(255,110,100,.35)'; g.beginPath(); g.arc(-25, cy + 14, 8, 0, TAU); g.arc(25, cy + 14, 8, 0, TAU); g.fill(); }
      g.restore(); g.strokeStyle = '#ffe08a'; g.lineWidth = 4; g.beginPath(); g.arc(0, cy, R, 0, TAU); g.stroke();
    }
    g.restore();
      }
  function bar(x, y, w, h, v, c1) { g.fillStyle = 'rgba(20,6,8,.72)'; rr(x, y, w, h, h / 2); g.fill(); if (v > 0) { g.fillStyle = c1; rr(x + 6, y + 6, Math.max(h - 12, (w - 12) * v), h - 12, h / 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; rr(x + 14, y + 9, Math.max(4, (w - 28) * v), (h - 12) * .3, 6); g.fill(); } }
  const TET = new Date('2027-02-06T00:00:00+07:00').getTime();
  function hud() {
    const ph = game.phase, left = TET - Date.now();
    text('GÓI BÁNH CHƯNG ĐÓN TẾT', 540, 150, 54, '#ffe08a', { max: 860 });
    const day = Math.floor(left / 864e5), sub = left > 864e5 ? 'Còn ' + day + ' ngày nữa là Tết' : left > 0 ? 'Giao thừa sau ' + new Date(left).toISOString().slice(11, 19) : 'Chúc mừng năm mới Đinh Mùi';
    text(sub, 540, 208, 32, '#fff', { w: 600 });
    if (ph === 'goi') { bar(170, 246, 740, 54, game.cakes / game.needCakes, '#3fa34a'); text('Nồi ' + game.round + ': ' + game.cakes + '/' + game.needCakes + ' bánh', 540, 274, 32, '#fff', { st: 7 }); }
    else if (ph === 'luoc') { bar(170, 246, 740, 54, game.heat / game.needHeat, '#e8542a'); text('Thả tim luộc bánh: ' + Math.floor(game.heat / game.needHeat * 100) + '%', 540, 274, 32, '#fff', { st: 7 }); }
    else text('Pháo hoa đêm giao thừa!', 540, 274, 40, '#ffe08a');
    const tp = game.top(3);
    if (ph === 'giaothua' && tp.length && game.partyLeft > cfg.party - 8) { g.fillStyle = 'rgba(94,12,18,.9)'; rr(170, 325, 740, 88 + tp.length * 62, 30); g.fill(); g.strokeStyle = '#ffd75e'; g.lineWidth = 4; g.stroke(); text('Góp sức nhiều nhất nồi này', 540, 370, 36, '#ffe08a', { st: 0 }); tp.forEach((p, i) => { text((i + 1) + '. ' + p.name, 215, 432 + i * 62, 36, '#fff', { a: 'left', st: 0, max: 440 }); text(Math.max(1, Math.round(p.round)) + ' điểm', 865, 432 + i * 62, 32, '#ffe08a', { a: 'right', st: 0, w: 600 }); }); }
    // hướng dẫn: nằm trên vùng bình luận của TikTok
    const tips = [['gói', 'gói bánh'], ['củi', 'thêm lửa'], ['pháo', 'bắn pháo'], ['chúc…', 'thả đèn trời']]; const w = 238, x0 = 540 - (w * 4 + 36) / 2;
    tips.forEach(([a, b], i) => { const x = x0 + i * (w + 12); g.fillStyle = 'rgba(94,12,18,.88)'; rr(x, 1588, w, 92, 22); g.fill(); text(a, x + w / 2, 1617, 36, '#ffe08a', { st: 0 }); text(b, x + w / 2, 1655, 26, '#fff', { st: 0, w: 600 }); });
    if (DEMO) { g.fillStyle = 'rgba(0,0,0,.6)'; rr(30, 40, 190, 46, 23); g.fill(); text('CHẠY THỬ', 125, 63, 26, '#fff', { st: 0 }); }
    else if (state !== 'on' && !Q.has('im') && Q.get('noi') !== '0') { g.fillStyle = 'rgba(0,0,0,.65)'; rr(30, 40, 330, 46, 23); g.fill(); text('Chưa nối TikFinity', 195, 63, 26, '#ffd0a0', { st: 0 }); }
  }
  let T = 0, state = 'off';
  function update(dt) {
    T += dt; game.step(dt); music(dt); wood = Math.max(0, wood - dt * .7); shake = Math.max(0, shake - dt * 1.6);
    if (game.phase === 'giaothua') { partyT -= dt; if (partyT <= 0) { launch(rnd(1, 1.9)); partyT = rnd(.25, .7); } }
    for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.y -= r.v * dt; if (parts.length < MAXP) parts.push({ x: r.x + rnd(-3, 3), y: r.y, vx: 0, vy: 60, l: 0, m: .4, c: '#ffd88a', s: 4 }); if (r.y <= r.ty) { rockets.splice(i, 1); burst(r); } }
    const drag = Math.pow(.32, dt); for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l += dt; if (p.l > p.m) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vx *= drag; p.vy = p.vy * drag + (p.flash ? 0 : 130 * dt); p.x += p.vx * dt; p.y += p.vy * dt; }
    const age = (a, m) => { for (let i = a.length - 1; i >= 0; i--) if ((a[i].t += dt) > m) a.splice(i, 1); }; age(sparks, 2.6); age(flying, .75); age(lanterns, 13);
    for (let i = packets.length - 1; i >= 0; i--) { const p = packets[i]; p.y += p.v * dt; p.a += p.w * dt; if (p.y > H + 60) packets.splice(i, 1); } if (packets.length > 240) packets.splice(0, packets.length - 240);
    for (const p of petals) { p.y += p.v * dt; p.x += Math.sin(T + p.p) * 22 * dt; if (p.y > H) { p.y = -20; p.x = rnd(0, W); } }
    if (lion && (lion.t += dt) > 6.5) lion = null;
    if (!banner && queue.length) banner = queue.shift(); if (banner && (banner.t += dt) > 3) banner = null;
  }
  function draw() {
    if (!bgCache) bgCache = makeBg();
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bgCache, 0, 0); g.setTransform(scale, 0, 0, scale, shake * rnd(-9, 9) * scale, shake * rnd(-9, 9) * scale);
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) { const k = 1 - p.l / p.m; if (p.flash) { const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s); gr.addColorStop(0, p.c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = k * .5; g.fillStyle = gr; g.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); } else { g.globalAlpha = k; g.strokeStyle = p.c; g.lineWidth = p.s * k + 1; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .09, p.y - p.vy * .09); g.stroke(); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    pot(T);
    for (const l of lanterns) { const y = 960 - l.t * 42, x = l.x + Math.sin(l.t * .7 + l.ph) * 24; g.globalAlpha = cl(Math.min(l.t * 2, (13 - l.t) * .7), 0, 1); const gr = g.createLinearGradient(0, y - 70, 0, y + 50); gr.addColorStop(0, '#e8542a'); gr.addColorStop(1, '#ffd873'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 36, y + 50); g.lineTo(x - 52, y - 45); g.quadraticCurveTo(x, y - 95, x + 52, y - 45); g.lineTo(x + 36, y + 50); g.closePath(); g.fill(); text(l.text, x < 400 ? Math.max(x, 260) : x > 680 ? Math.min(x, 820) : x, y + 84, 30, '#fff', { max: 480, st: 7 }); text(l.name, x, y + 120, 25, '#ffe08a', { max: 300, st: 6 }); g.globalAlpha = 1; }
    for (let i = 0; i < game.seats.length; i++) if (game.seats[i]) person(game.seats[i], i, T);
    game.seats.forEach((p, i) => { if (p) { const s = seatPos(i); text(p.name, s.x, s.y + 62 * s.k, 27, '#fff', { max: 166, st: 7 }); } });
    for (const f of flying) { if (f.t < 0) continue; const k = f.t / .75; cake(f.x0 + (POT.x - f.x0) * k, f.y0 + (POT.y - 110 - f.y0) * k - Math.sin(k * Math.PI) * 190, 62, f.r * k); }
    if (lion) { const k = lion.t / 6.5, x = -260 + k * (W + 520), y = 1270 - Math.abs(Math.sin(lion.t * 6)) * 46; if (IMG.lion) { const w = 430, h = w * IMG.lion.height / IMG.lion.width; g.save(); g.translate(x, y); g.rotate(Math.sin(lion.t * 6) * .06); g.drawImage(IMG.lion, -w / 2, -h / 2, w, h); g.restore(); } else drawLion(x, y, lion.t); text(lion.name + ' gọi múa lân', cl(x, 330, W - 330), y - 190, 36, '#ffe08a', { max: 600 }); }
    for (const p of packets) { g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(p.a) * .6); if (IMG.lixi) g.drawImage(IMG.lixi, -38, -50, 76, 100); else { g.fillStyle = '#d3222f'; rr(-26, -38, 52, 76, 6); g.fill(); g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.fillRect(-26, -22, 52, 4); } g.restore(); }
    for (const p of petals) { g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x, p.y, p.s, p.s * .55, T + p.p, 0, TAU); g.fill(); }
    for (const s of sparks) { g.globalAlpha = cl((2.6 - s.t) * 1.5, 0, 1); const z = Math.min(1, s.t * 5); text(s.name, s.x, s.y, 58 * z + 2, '#fff', { max: 500 }); if (s.note) text(s.note, s.x, s.y + 50, 32, '#ffe08a', { max: 480 }); g.globalAlpha = 1; }
    hud();
    if (banner) { const z = Math.min(1, banner.t * 6), a = cl((3 - banner.t) * 3, 0, 1); g.globalAlpha = a; g.fillStyle = 'rgba(150,18,28,.94)'; rr(540 - 440 * z, 640, 880 * z, 210, 36); g.fill(); g.strokeStyle = '#ffd75e'; g.lineWidth = 6; g.stroke(); if (z === 1) { text(banner.big, 540, 715, 74, '#ffe08a', { max: 800, st: 0 }); text(banner.small, 540, 792, 38, '#fff', { max: 800, st: 0, w: 600 }); } g.globalAlpha = 1; }
  }
  function drawLion(x, y, t) { g.save(); g.translate(x, y); for (let i = 5; i >= 0; i--) { g.fillStyle = i % 2 ? '#e8b021' : '#cf2430'; g.beginPath(); g.ellipse(-i * 44 - 30, 10 + Math.sin(t * 7 - i * .7) * 12, 56, 52, 0, 0, TAU); g.fill(); } g.fillStyle = '#2a2a33'; for (const k of [-230, -170, -20, 30]) g.fillRect(k, 50, 22, 62 + Math.sin(t * 12 + k) * 9); g.fillStyle = '#e02b36'; g.beginPath(); g.arc(50, -20, 82, 0, TAU); g.fill(); g.fillStyle = '#ffd75e'; g.beginPath(); g.moveTo(40, -98); g.lineTo(62, -145); g.lineTo(82, -92); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30, -40, 24, 0, TAU); g.arc(86, -40, 24, 0, TAU); g.fill(); g.fillStyle = '#17131a'; g.beginPath(); g.arc(36, -38, 11, 0, TAU); g.arc(92, -38, 11, 0, TAU); g.fill(); g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(62, -4, 16, 0, TAU); g.fill(); const m = 14 + Math.abs(Math.sin(t * 9)) * 18; g.fillStyle = '#5b0c14'; g.beginPath(); g.ellipse(60, 32, 48, m, 0, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.ellipse(60, 32, 52, m + 5, 0, 0, TAU); g.stroke(); g.restore(); }

  // ---------- nguồn sự kiện
  const feed = e => game.handle(e);
  const SAY = ['gói', 'gói', 'gói bánh', 'gói', 'củi', 'củi', 'pháo', 'chúc cả nhà năm mới an khang', 'chúc mọi người nhiều sức khoẻ', 'hello', 'chúc phòng live đông vui'];
  const tell = () => { if (parent !== window) parent.postMessage({ from: 'tet', state }, '*'); };
  addEventListener('message', m => { if (m.source !== parent || !m.data || m.data.to !== 'tet') return; audio(); if (AC) AC.resume(); if (m.data.ev) feed(m.data.ev); });
  if (Q.get('manual') !== '1') {
    if (DEMO) Live.demo({ onEvent: feed, say: SAY });
    else if (Q.get('noi') !== '0') Live.connect({ url: 'ws://127.0.0.1:' + Math.round(qn('cong', 21213)) + '/', onEvent: feed, extraBad: cfg.extraBad, onState: s => { state = s; tell(); } });
    let last = performance.now(); const loop = n => { let d = Math.min(.1, (n - last) / 1000); last = n; const k = Math.ceil(d / (1 / 60)) || 1; for (let i = 0; i < k; i++) update(d / k); draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  audio(); resize();
  window.game = { logic: game, feed, step(n, d) { for (let i = 0; i < n; i++) update(1 / 60); if (d !== false) draw(); }, get counts() { return { parts: parts.length, rockets: rockets.length, lanterns: lanterns.length, packets: packets.length }; } };
})();
