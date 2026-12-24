// Пошук найшвидшої лінії: node tools/optimize.js  → line.js
const T = require('../track.js'), P = require('../physics.js'), fs = require('fs');
const M = 100, step = T.N / M, N = T.N, half = P.P.half + 0.14;
const p = { ...P.P };
const lo = [], hi = []; for (let i = 0; i < N; i++) { lo[i] = -(T.wl[i] - half); hi[i] = T.wr[i] - half; }
const W = []; for (let d = 0; d < step; d++) { const t = d / step; W.push([(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]); }
const c = new Float64Array(M), n = new Float64Array(N);
const ex = () => { for (let i = 0; i < N; i++) { const a = Math.floor(i / step), w = W[i - a * step]; const q = w[0] * c[(a + M - 1) % M] + w[1] * c[a] + w[2] * c[(a + 1) % M] + w[3] * c[(a + 2) % M]; n[i] = Math.max(lo[i], Math.min(hi[i], q)); } return n; };
const curv = () => { const r = P.profile(ex(), p); let q = 0; for (let i = 0; i < N; i++) q += r.kap[i] ** 2; return q; };
const cost = () => { const r = P.profile(ex(), p); let q = 0; for (let i = 0; i < N; i++) q += (r.kap[(i + 2) % N] - r.kap[i]) ** 2; return r.time + 0.02 * q; };
const t0 = Date.now(); console.log('осьова', P.profile(n, p).time.toFixed(2));
const hann = m => Array.from({ length: m }, (_, i) => Math.sin(Math.PI * (i + 1) / (m + 1)) ** 2);
const shapes = [[1], [1, 1], hann(3), hann(5), hann(9), hann(15)];
function descend(f, steps) { for (const h of steps) { let best = f(); for (let it = 0; it < 30; it++) { const b0 = best; for (let k = 0; k < M; k++) for (const w of shapes) for (const d of [h, -h]) { const old = w.map((_, j) => c[(k + j) % M]); w.forEach((q, j) => { c[(k + j) % M] = Math.max(-9, Math.min(3, c[(k + j) % M] + q * d)); }); const v = f(); if (v < best - 1e-6) best = v; else w.forEach((q, j) => { c[(k + j) % M] = old[j]; }); } if (b0 - best < 1e-3) break; } } return f(); }
// старти: осьова, притиснута до внутрішнього краю, мінімум кривини
let bestV = 1e9, bestC; for (const start of ['осьова', 'внутрішня', 'кривина']) { c.fill(0); if (start === 'внутрішня') for (let i = 0; i < M; i++) c[i] = Math.max(-2, Math.min(2, T.k[i * step] * 30)); if (start === 'кривина') descend(curv, [1.5, .5]); const v = descend(cost, [1.6, .8, .4, .2, .1, .05]); console.log(start, v.toFixed(3), ((Date.now() - t0) / 1000).toFixed(0) + 'с'); if (v < bestV) { bestV = v; bestC = c.slice(); } }
c.set(bestC); descend(cost, [.05, .02]); ex(); console.log('ідеальна', P.profile(n, p).time.toFixed(2));
fs.writeFileSync(__dirname + '/../line.js', '/* Згенеровано tools/optimize.js: зсув ідеальної лінії від осьової, крок 0.5 м */\n(function(G){const L=[' + [...n].map(v => +v.toFixed(3)).join(',') + '];G.IdealLine=L;if(typeof module!=="undefined")module.exports=L;})(typeof window!=="undefined"?window:globalThis);\n');
