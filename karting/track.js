/* Геометрія траси APEX Картинг Арена (Львів, Широка 1Б).
   Осьова лінія — за публічною 3D-схемою арени, масштаб підігнано під заявлені ~400 м.
   Висота мосту (DECK) і форма пандусів — оцінка з відео, не обмір.
   Осі: x — схід, z — південь, y — вгору. Зсув n: + праворуч від руху. */
(function (G) {
  const DECK = 2.8, LEN = 400, DS = 0.5;
  const raw = [];
  const V = (x, z) => raw.push([x, z]);
  const arc = (cx, cz, r, a0, a1) => {
    const n = Math.max(6, Math.round(Math.abs(a1 - a0) * Math.PI / 180 * r / 0.5));
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; V(cx + r * Math.cos(a), cz + r * Math.sin(a)); }
  };
  V(-6, -44);
  arc(2, -53.43, 8, 180, 207); arc(3, -62, 5, 207, 333); arc(4, -53.43, 8, 333, 360);
  arc(8, -52, 4, 0, 90); arc(5.5, -45, 3, 270, 180); arc(5.5, -44, 3, 180, 90); arc(8.5, -37.5, 3.5, 270, 360);
  arc(3, 38, 9, 0, 180); arc(5, 32, 11, 180, 270); arc(6.5, 15.5, 5.5, 90, 0);
  arc(7.5, -12, 4.5, 0, -180); arc(-1.5, 7.5, 4.5, 0, 180);
  arc(-1.5, -19.5, 4.5, 180, 270); arc(-1.5, -28.5, 4.5, 90, -90); arc(-1.5, -37.5, 4.5, 90, 180);

  // пандус: рівний ухил із заокругленими кінцями
  const smooth = t => { t = Math.max(0, Math.min(1, t)); const e = 0.2, m = 1 / (1 - e); return t < e ? m * t * t / (2 * e) : t > 1 - e ? 1 - m * (1 - t) * (1 - t) / (2 * e) : m * (t - e / 2); };
  // рівномірна вибірка замкненої ламаної + згладжування: на відео «язик» і хайпін м'якші, ніж на схемі
  function resample(P, N) {
    const c = [0]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; c.push(c[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = c[P.length], out = []; let k = 0;
    for (let i = 0; i < N; i++) { const s = L * i / N; while (c[k + 1] <= s) k++; const t = (s - c[k]) / (c[k + 1] - c[k] || 1), a = P[k], b = P[(k + 1) % P.length]; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    return { out, L };
  }
  const N = Math.round(LEN / DS);
  let R = resample(raw, N).out;
  for (let k = 0; k < 60; k++) R = R.map((p, i) => { const a = R[(i + N - 1) % N], b = R[(i + 1) % N]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  const rs = resample(R, N), K = LEN / rs.L;
  const x = new Float64Array(N), z = new Float64Array(N), y = new Float64Array(N), psi = new Float64Array(N), k = new Float64Array(N), wl = new Float64Array(N), wr = new Float64Array(N);
  // пів-ширина, зі слів пілота: на мосту два карти не розминуться, під мостом щонайбільше двоє, решта теж вузька
  const HW = 1.9, BW = 1.6, TW = 2, OLD = 3.5;
  rs.out.forEach((p, i) => { x[i] = p[0] * K; z[i] = p[1] * K; });
  const mod = i => ((i % N) + N) % N;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  for (let i = 0; i < N; i++) psi[i] = Math.atan2(z[mod(i + 1)] - z[mod(i - 1)], x[mod(i + 1)] - x[mod(i - 1)]);
  for (let i = 0; i < N; i++) k[i] = wrap(psi[mod(i + 1)] - psi[mod(i - 1)]) / (2 * DS);
  const near = (X, Z, i0, i1) => { let b = 1e9, j = 0; for (let i = i0 || 0; i < (i1 || N); i++) { const d = Math.hypot(x[i] - X * K, z[i] - Z * K); if (d < b) { b = d; j = i; } } return j; };
  // міст: між виходом з «язика» та нижнім розворотом
  const up0 = near(12, -37, 0, N / 2), up1 = near(12, -20, 0, N / 2), dn0 = near(12, 24.5, 0, N / 2), dn1 = near(12, 38, 0, N / 2);
  for (let i = up0; i <= dn1; i++) y[i] = DECK * (i < up1 ? smooth((i - up0) / (up1 - up0)) : i > dn0 ? 1 - smooth((i - dn0) / (dn1 - dn0)) : 1);
  for (let i = 0; i < N; i++) {
    const out = i < up0 ? up0 - i : i > dn1 ? i - dn1 : 0, e = Math.max(0, 1 - out * DS / 5); // звуження до мосту за 5 м
    wl[i] = wr[i] = HW + (BW - HW) * e * e * (3 - 2 * e);
    if (z[i] / K <= -53.43) { // верхній розворот розширено назовні до «стадіону»
      const nx = Math.sin(psi[i]), nz = -Math.cos(psi[i]);
      let w = OLD; while (w < 12) { const px = x[i] / K + nx * w / K, pz = z[i] / K + nz * w / K; if (Math.hypot(px - 3, pz - Math.max(pz, -58)) >= 11.5) break; w += 0.05; }
      wl[i] = HW + (w - OLD) * 0.4;
    }
  }
  { const a = near(12, 19, N / 2), b = near(12, -9, N / 2); for (let i = a; i <= b; i++) { const e = Math.min(1, Math.min(i - a, b - i) * DS / 4); wl[i] = wr[i] = HW + (TW - HW) * e; } }
  const T = { N, DS, LEN, K, HW, BW, TW, DECK, x, y, z, psi, k, wl, wr, mod, wrap, near, up0, up1, dn0, dn1 };
  T.at = (s, n) => { const f = ((s % LEN) + LEN) % LEN / DS, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f); const p = psi[i] + wrap(psi[j] - psi[i]) * t; n = n || 0; return { x: x[i] + (x[j] - x[i]) * t - Math.sin(p) * n, z: z[i] + (z[j] - z[i]) * t + Math.cos(p) * n, y: y[i] + (y[j] - y[i]) * t, psi: p, i, t }; };
  // проєкція точки на осьову поблизу попереднього індексу (тому міст і тунель не плутаються)
  T.project = (X, Z, hint, span) => {
    span = span || 10; let b = 1e9, j = hint;
    for (let d = -span; d <= span; d++) { const i = mod(hint + d), q = (x[i] - X) ** 2 + (z[i] - Z) ** 2; if (q < b) { b = q; j = i; } }
    const dx = X - x[j], dz = Z - z[j], c = Math.cos(psi[j]), q = Math.sin(psi[j]);
    return { i: j, s: ((j * DS + Math.max(-DS, Math.min(DS, dx * c + dz * q))) + LEN) % LEN, n: -dx * q + dz * c };
  };
  T.slope = i => (y[mod(i + 1)] - y[mod(i - 1)]) / (2 * DS);
  /* ШИКАНИ з шин (зі слів пілота, грудень 2026). s — метри від старту, side: −1 ліворуч, 1 праворуч,
     w — на скільки метрів шини виступають від краю, l — довжина косого ряду (на відео з карта шини на мосту стоять навскоси). Після зміни: node tools/optimize.js */
  T.blocks = [
    { s: 115, side: -1, w: 1.2, l: 3 }, { s: 130, side: 1, w: 1.2, l: 3 }, { s: 145, side: -1, w: 1.2, l: 3 },   // міст
    { s: 229.5, side: -1, w: 2.1 }, { s: 234.5, side: 1, w: 2.1 }                            // ПЕРЕД заїздом під міст (міст починається на s ≈ 237)
  ];
  T.stackR = 0.31; T.stacks = [];
  for (const b of T.blocks) {
    const i = mod(Math.round(b.s / DS)), e = b.side < 0 ? wl[i] : wr[i], len = b.l || 0, m = Math.ceil(Math.hypot(b.w, len) / 0.62); b.i = i; b.edge = b.side * (e - b.w);
    for (let q = 0; q <= m; q++) { const n = b.side * (e - b.w + T.stackR + b.w * q / m), ss = b.s - len * q / m, p = T.at(ss, n); T.stacks.push({ s: ss, n, i: mod(Math.round(ss / DS)), x: p.x, z: p.z, y: p.y, c: b.l ? 1 + q % 2 : 0 }); }
  }
  // межі для центру карта з урахуванням шикан (half — пів-ширина із запасом)
  T.limits = half => { const lo = new Float64Array(N), hi = new Float64Array(N); for (let i = 0; i < N; i++) { lo[i] = half - wl[i]; hi[i] = wr[i] - half; for (const b of T.blocks) { const f = i * DS - b.s, l = b.l || 0, d = Math.abs(f); if (d > 2.4 && !(f < 0 && f > -l)) continue; const e = Math.min(d > 2.4 ? 99 : Math.max(0, d - 1) * 1.1, l && f < 0 ? Math.max(0, -f - 1) * b.w / l : 99); if (b.side < 0) lo[i] = Math.max(lo[i], b.edge + half - e); else hi[i] = Math.min(hi[i], b.edge - half + e); } } return [lo, hi]; };
  // повороти: ax,az — середина в одиницях схеми
  T.corners = [
    { name: 'Верхній розворот', dir: 'П', at: [3, -67], a: 13, b: 13 },
    { name: 'Вхід у «язик»', dir: 'П', at: [10.8, -49.2], a: 5, b: 4 },
    { name: '«Язик»', dir: 'Л', at: [2.5, -44.5], a: 5, b: 5 },
    { name: 'Вихід на міст', dir: 'П', at: [11, -40], a: 5, b: 6 },
    { name: 'Розворот після спуску', dir: 'П', at: [3, 47], a: 18, b: 15 },
    { name: 'Довгий правий', dir: 'П', at: [-2.8, 24.2], a: 10, b: 0 },
    { name: 'Заїзд під міст', dir: 'Л', chic: true, at: [10.4, 19.4], a: 17, b: 8 },
    { name: 'Тунельний розворот', dir: 'Л', at: [7.5, -16.5], a: 11, b: 10 },
    { name: 'Нижній розворот', dir: 'П', at: [-1.5, 12], a: 11, b: 11 },
    { name: 'Хайпін: вхід', dir: 'П', at: [-4.7, -22.7], a: 6, b: 4 },
    { name: 'Хайпін: ніс', dir: 'Л', at: [3, -28.5], a: 5.5, b: 5.5 },
    { name: 'Хайпін: вихід на фініш', dir: 'П', at: [-4.7, -34.3], a: 4, b: 7 }
  ].map((c, i) => { const lo = [0, 0, 0, 0, .35, .35, .4, .45, .55, .6, .6, .6][i]; const m = near(c.at[0], c.at[1], Math.floor(lo * N), i < 4 ? Math.floor(N * .4) : N); return { ...c, id: i + 1, s: m * DS, s0: m * DS - c.a, s1: m * DS + c.b }; });
  T.corners.push({ name: 'Шикана на мосту', dir: 'П', chic: true, s: 130, s0: 106, s1: 151 });
  T.corners.sort((a, b) => a.s - b.s).forEach((c, i) => { c.id = i + 1; });
  G.Track = T; if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
