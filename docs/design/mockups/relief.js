/* Bàn soi nổi khối — canvas 2D isometric (mockup thay cho three.js InstancedMesh). */
(function () {
  const RAMPS = {
    dark: [[0, '#1C1B23'], [6, '#3B2F9E'], [22, '#7B5CFF'], [38, '#C6FF3D'], [68, '#E6FF8C'], [84, '#FF4040']],
    light: [[0, '#E4E5E0'], [6, '#B9AEF3'], [22, '#7B67E8'], [38, '#7FB800'], [68, '#A6D400'], [84, '#D11F1F']],
  };
  const LASER = { dark: '#7B5CFF', light: '#5B3FE0' };

  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`;
  }
  function pick(ramp, h) { let c = ramp[0][1]; for (const [t, col] of ramp) if (h >= t) c = col; return c; }
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);

  const KINDS = {
    bill(r) { // biên lai chuyển khoản bị sửa số tiền
      const C = 34, R = 22, h = [];
      for (let i = 0; i < C; i++) { h[i] = []; for (let j = 0; j < R; j++) {
        const paper = i >= 2 && i <= 31 && j >= 1 && j <= 20;
        let v = paper ? 1.2 + r() * 1.2 : 0;
        if (paper && [3, 5, 12, 14, 16, 18].includes(j) && (i * 7 + j * 3) % 11 > 2 && i < 26) v = 4 + r() * 2;
        if (j >= 2 && j <= 3 && i >= 3 && i <= 7) v = 7 + r() * 3;
        if (j >= 9 && j <= 10 && i >= 9 && i <= 27) v = 46 + r() * 50 * (1 - Math.abs(i - 18) / 10);
        if (j === 8 && i >= 12 && i <= 24) v = 20 + r() * 14;
        if (j >= 15 && j <= 19 && i >= 25 && i <= 30 && (i + j) % 2 === 0) v = 5 + r() * 2;
        h[i][j] = v; } }
      return { C, R, h, labels: [{ i: 18, j: 9, text: 'ELA 75/100 · vùng số tiền 8.500.000đ', dx: 70, dy: -70 }, { i: 5, j: 2, text: 'EXIF: Adobe Photoshop', dx: -40, dy: -60, tone: 'uv' }] };
    },
    chat(r) { // tin nhắn: cụm từ bị gắn cờ nổi lên
      const C = 30, R = 16, h = [];
      const hot = [[4, 3, 12, 50], [6, 15, 24, 88], [10, 6, 14, 64], [12, 16, 26, 72]];
      for (let i = 0; i < C; i++) { h[i] = []; for (let j = 0; j < R; j++) {
        const bubble = (j >= 2 && j <= 13) && i >= 2 && i <= 27;
        let v = bubble && j % 2 === 0 && (i * 5 + j) % 9 > 1 ? 3 + r() * 2 : bubble ? 1 : 0;
        for (const [row, a, b, peak] of hot) if (j === row && i >= a && i <= b) v = peak * (0.7 + r() * 0.3);
        h[i][j] = v; } }
      return { C, R, h, labels: [{ i: 19, j: 6, text: '“chuyển ngay trong 15 phút”', dx: 60, dy: -60 }, { i: 21, j: 12, text: 'Giả danh tổng đài', dx: 50, dy: -30, tone: 'uv' }] };
    },
    safe(r) {
      const C = 30, R = 18, h = [];
      for (let i = 0; i < C; i++) { h[i] = []; for (let j = 0; j < R; j++) {
        const paper = i >= 3 && i <= 26 && j >= 2 && j <= 15; h[i][j] = paper ? 1 + r() * (j % 3 === 0 ? 3 : 1.4) : 0; } }
      return { C, R, h, labels: [{ i: 15, j: 6, text: 'Không vùng nào nổi · lọc nhanh 0đ', dx: 50, dy: -50, tone: 'safe' }] };
    },
  };

  function Relief(canvas, opt) {
    opt = Object.assign({ kind: 'bill', theme: 'dark', seed: 7, sweepMs: 2600, delay: 300, loop: false, hold: 2600, labels: true }, opt || {});
    const r = rng(opt.seed);
    const data = KINDS[opt.kind](r);
    const ramp = RAMPS[opt.theme], laser = LASER[opt.theme];
    const ctx = canvas.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, cw = 10, ch = 6, ox = 0, oy = 0, start = performance.now() + opt.delay, heat = 1, heatTo = 1, heatFrom = 1, heatT0 = 0, heatDur = 0;

    function fit() {
      const rect = canvas.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
      W = rect.width; H = rect.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const span = data.C + data.R; cw = Math.min((W * 0.86) / span, (H * 0.9) / (span * 0.58 + 9)); ch = cw * 0.58;
      ox = W / 2 + (data.R - data.C) * cw / 2; oy = H / 2 - span * ch / 2 + cw * 3.2;
    }
    function prism(X, Y, hpx, top) {
      ctx.fillStyle = shade(top, .5); ctx.beginPath(); ctx.moveTo(X - cw, Y); ctx.lineTo(X, Y + ch); ctx.lineTo(X, Y + ch - hpx); ctx.lineTo(X - cw, Y - hpx); ctx.fill();
      ctx.fillStyle = shade(top, .72); ctx.beginPath(); ctx.moveTo(X + cw, Y); ctx.lineTo(X, Y + ch); ctx.lineTo(X, Y + ch - hpx); ctx.lineTo(X + cw, Y - hpx); ctx.fill();
      ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(X, Y - ch - hpx); ctx.lineTo(X + cw, Y - hpx); ctx.lineTo(X, Y + ch - hpx); ctx.lineTo(X - cw, Y - hpx); ctx.fill();
    }
    function frame(now) {
      ctx.clearRect(0, 0, W, H);
      const span = data.C + 6; let sweep = reduce ? span : ((now - start) / opt.sweepMs) * span - 3;
      if (opt.loop && !reduce && sweep > span + (opt.hold / opt.sweepMs) * span) start = now + 200;
      if (heatDur) { const k = Math.min(1, (now - heatT0) / heatDur); heat = heatFrom + (heatTo - heatFrom) * easeOut(k); }
      const unit = cw * 0.055;
      for (let s = 0; s < data.C + data.R; s++) for (let i = 0; i < data.C; i++) {
        const j = s - i; if (j < 0 || j >= data.R) continue;
        const raw = data.h[i][j]; const rev = Math.max(0, Math.min(1, (sweep - i) / 3));
        const v = raw <= 2.5 ? raw : raw * easeOut(rev) * (raw > 8 ? heat : 1);
        const X = ox + (i - j) * cw, Y = oy + (i + j) * ch;
        if (raw === 0) { ctx.fillStyle = opt.theme === 'dark' ? '#111115' : '#DCDDD8'; ctx.beginPath(); ctx.moveTo(X, Y - ch); ctx.lineTo(X + cw, Y); ctx.lineTo(X, Y + ch); ctx.lineTo(X - cw, Y); ctx.fill(); continue; }
        const top = pick(ramp, v);
        if (v > 36 && opt.theme === 'dark') { ctx.shadowColor = top; ctx.shadowBlur = 14; } else ctx.shadowBlur = 0;
        prism(X, Y, 1.5 + v * unit * 3.2, top);
      }
      ctx.shadowBlur = 0;
      if (!reduce && sweep > -1 && sweep < data.C + 1) { // tấm tia UV
        const a = { x: ox + sweep * cw, y: oy + sweep * ch }, b = { x: ox + (sweep - data.R) * cw, y: oy + (sweep + data.R) * ch }, hgt = cw * 9;
        ctx.fillStyle = opt.theme === 'dark' ? 'rgba(123,92,255,.14)' : 'rgba(91,63,224,.10)';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y - hgt); ctx.lineTo(a.x, a.y - hgt); ctx.fill();
        ctx.strokeStyle = laser; ctx.lineWidth = 2; ctx.shadowColor = laser; ctx.shadowBlur = 16; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.shadowBlur = 0;
      }
      if (opt.labels) for (const L of data.labels) {
        const rev = Math.max(0, Math.min(1, (sweep - L.i - 3) / 3)); if (rev <= 0) continue;
        const v = data.h[L.i][L.j] * heat; const X = ox + (L.i - L.j) * cw, Y = oy + (L.i + L.j) * ch - (1.5 + v * unit * 3.2) - ch;
        const col = L.tone === 'uv' ? (opt.theme === 'dark' ? '#A898FF' : '#4A2FD0') : L.tone === 'safe' ? (opt.theme === 'dark' ? '#9BE7FF' : '#0A6E8F') : (opt.theme === 'dark' ? '#C6FF3D' : '#3F6B00');
        ctx.font = '600 12.5px "JetBrains Mono", Consolas, monospace'; const w = ctx.measureText(L.text).width + 16;
        let dir = L.dx >= 0 ? 1 : -1, tx = X + L.dx; const ty = Y + L.dy;
        let bx = dir > 0 ? tx + 12 : tx - 12 - w;
        if (bx + w > W - 8 || bx < 8) { dir = -dir; tx = X - L.dx; bx = dir > 0 ? tx + 12 : tx - 12 - w; }
        bx = Math.max(8, Math.min(W - 8 - w, bx));
        ctx.globalAlpha = rev; ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(tx, ty); ctx.lineTo(tx + 12 * dir, ty); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X, Y, 3, 0, 7); ctx.fill();
        ctx.fillStyle = opt.theme === 'dark' ? 'rgba(10,10,11,.88)' : 'rgba(255,255,255,.94)'; ctx.strokeStyle = col; ctx.beginPath(); ctx.roundRect(bx, ty - 13, w, 26, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col; ctx.fillText(L.text, bx + 8, ty + 4.5); ctx.globalAlpha = 1;
      }
      if (!reduce || heatDur) requestAnimationFrame(frame);
    }
    fit(); new ResizeObserver(fit).observe(canvas); requestAnimationFrame(frame);
    return {
      replay() { start = performance.now() + 100; heat = 1; heatDur = 0; },
      cool(ms) { heatFrom = heat; heatTo = .12; heatT0 = performance.now(); heatDur = ms; if (reduce) requestAnimationFrame(frame); },
      warm() { heatFrom = heat; heatTo = 1; heatT0 = performance.now(); heatDur = 600; },
    };
  }
  window.Relief = Relief;
})();
