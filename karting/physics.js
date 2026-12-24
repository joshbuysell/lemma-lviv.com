/* Фізика прокатного карта Sodi SR4 (GX270). Паспортне: 148 кг, 1914×1332 мм.
   База 1.05 м, розподіл ваги, потужність на колесах — оцінка.
   Зчеплення (mu) підібрано так, щоб ідеальне коло збігалося з найкращим реальним часом 29,682 с.
   Це підгінне число, а не виміряне: на вузькій трасі воно виходить більшим за справжнє зчеплення шин. */
(function (G) {
  const T = G.Track || require('./track.js'), g = 9.81;
  const P = { kart: 148, driver: 75, L: 1.05, a: 0.61, b: 0.44, h: 0.27, power: 5600, fmax: 700, vmax: 16.7, roll: 0.022, cda: 0.45, mu: 2.33, half: 0.66, len: 1.9 };
  const mass = p => p.kart + p.driver;
  const drive = (p, v) => Math.min(p.fmax, p.power / Math.max(v, 1)) * Math.max(0, Math.min(1, (p.vmax + 0.3 - v) / 1.2));
  const resist = (p, v) => p.roll * mass(p) * g + p.cda * v * v;
  const brakeMax = p => p.mu * g * (p.a / p.L) / (1 + p.mu * p.h / p.L); // гальма лише на задній осі

  /* Найшвидший профіль швидкості вздовж заданої лінії n[i] */
  function profile(n, p) {
    const N = T.N, X = new Float64Array(N), Z = new Float64Array(N), ds = new Float64Array(N), kap = new Float64Array(N), v = new Float64Array(N), sl = new Float64Array(N);
    for (let i = 0; i < N; i++) { X[i] = T.x[i] - Math.sin(T.psi[i]) * n[i]; Z[i] = T.z[i] + Math.cos(T.psi[i]) * n[i]; }
    const M = mass(p), amax = p.mu * g * 0.97, bm = brakeMax(p) * 0.92; let m = 0, vm = 1e9;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N; ds[i] = Math.hypot(X[j] - X[i], Z[j] - Z[i]); sl[i] = (T.y[j] - T.y[i]) / T.DS;
      const h = (i + N - 3) % N, q = (i + 3) % N, ax = X[i] - X[h], az = Z[i] - Z[h], bx = X[q] - X[i], bz = Z[q] - Z[i], cx = X[q] - X[h], cz = Z[q] - Z[h];
      kap[i] = 2 * (ax * bz - az * bx) / (Math.hypot(ax, az) * Math.hypot(bx, bz) * Math.hypot(cx, cz) + 1e-9);
      v[i] = Math.min(p.vmax, Math.sqrt(amax / Math.max(Math.abs(kap[i]), 1e-4))); if (v[i] < vm) { vm = v[i]; m = i; }
    }
    for (let c = 0; c < N; c++) { const i = (m + c) % N, j = (i + 1) % N, u = v[i], lat = u * u * Math.abs(kap[i]) / amax, tr = Math.sqrt(Math.max(0, 1 - lat * lat)) * p.mu * g * p.a / p.L; const a = Math.min(drive(p, u) / M, tr) - resist(p, u) / M - g * sl[i] - 0.35 * lat * lat; v[j] = Math.min(v[j], Math.sqrt(Math.max(1, u * u + 2 * a * ds[i]))); }
    for (let c = 0; c < N; c++) { const j = (m - c + N) % N, i = (j - 1 + N) % N, u = v[j], lat = Math.min(1, u * u * Math.abs(kap[j]) / amax); const a = Math.sqrt(1 - lat * lat) * bm + resist(p, u) / M + g * sl[i]; v[i] = Math.min(v[i], Math.sqrt(Math.max(1, u * u + 2 * a * ds[i]))); }
    const t = new Float64Array(N + 1), acc = new Float64Array(N); for (let i = 0; i < N; i++) { const j = (i + 1) % N; t[i + 1] = t[i] + 2 * ds[i] / (v[i] + v[j]); acc[i] = (v[j] * v[j] - v[i] * v[i]) / (2 * ds[i]); }
    return { n, X, Z, v, kap, t, acc, ds, time: t[N] };
  }

  const curve = a => Math.sin(1.45 * Math.atan(9 * a)); // бічна сила від кута відведення, пік ≈12°
  class Kart {
    constructor(p) { this.p = Object.assign({}, P, p); this.reset(0, 0, 0); }
    reset(s, n, v) { const q = T.at(s, n); Object.assign(this, { x: q.x, z: q.z, y: q.y, psi: q.psi, vx: v, vy: 0, w: 0, steer: 0, ax: 0, i: q.i, s, n, hit: 0, slip: 0, slipF: 0, thr: 0, brk: 0, ay: 0 }); }
    /* u: {steer −1..1, throttle 0..1, brake 0..1, abs:bool} */
    step(u, dt) {
      const p = this.p, M = mass(p), I = M * 0.2, mu = p.mu;
      const target = u.steer * 0.62; this.steer += Math.max(-4.5 * dt, Math.min(4.5 * dt, target - this.steer)); const d = this.steer;
      const v = Math.max(this.vx, 0.05), slope = T.slope(this.i) * Math.cos(T.wrap(this.psi - T.psi[this.i]));
      const Fzr = M * (g * p.a + this.ax * p.h) / p.L, Fzf = M * g - Fzr;
      let Fx = u.brake > 0.02 ? -u.brake * mu * Fzr * (u.abs ? 0.86 : 1.25) : u.throttle * drive(p, v);
      const cap = mu * Fzr; if (Math.abs(Fx) > cap) Fx = Math.sign(Fx) * cap;
      const aF = Math.atan2(this.vy + p.a * this.w, Math.max(v, 1)) - d, aR = Math.atan2(this.vy - p.b * this.w, Math.max(v, 1));
      const FyF = -mu * Fzf * curve(aF);
      let room = Math.sqrt(Math.max(0.04, 1 - (Fx / cap) ** 2));
      if (u.abs && u.brake > 0.02) { const need = Math.min(1, Math.abs(curve(aR))); const b = Math.sqrt(Math.max(0.05, 1 - need * need)); if (Math.abs(Fx) > b * cap) Fx = -b * cap; room = Math.sqrt(Math.max(0.04, 1 - (Fx / cap) ** 2)); }
      const FyR = -mu * Fzr * curve(aR) * room;
      const res = this.vx > 0.05 ? resist(p, v) : 0;
      const ax = (Fx - res - FyF * Math.sin(d)) / M - g * slope;
      this.ax += (ax - this.ax) * Math.min(1, dt * 12); this.ay = (FyF * Math.cos(d) + FyR) / M;
      this.vx += (ax + this.vy * this.w) * dt; this.vy += (this.ay - this.vx * this.w) * dt; this.w += (p.a * FyF * Math.cos(d) - p.b * FyR) / I * dt;
      if (this.vx < 0) this.vx = 0; if (u.brake > 0.02 && this.vx < 0.15) this.vx = 0;
      const kb = Math.max(0, Math.min(1, (3 - this.vx) / 2)); // біля нуля — кінематична модель
      if (kb > 0) { const wk = this.vx * Math.tan(d) / p.L; this.w += (wk - this.w) * kb * Math.min(1, dt * 30); this.vy += (p.b * wk - this.vy) * kb * Math.min(1, dt * 30); }
      this.psi += this.w * dt; const c = Math.cos(this.psi), s = Math.sin(this.psi);
      this.x += (c * this.vx - s * this.vy) * dt; this.z += (s * this.vx + c * this.vy) * dt;
      this.slip = aR; this.slipF = aF; this.thr = u.throttle; this.brk = u.brake;
      this.wall(); return this;
    }
    // удар об стос шин шикани: карт — три кола вздовж корпусу
    bump() {
      this.hit = 0; const c = Math.cos(this.psi), s = Math.sin(this.psi), rr = T.stackR + 0.6;
      for (const t of T.stacks) { if (Math.abs(t.s - this.s) > 4) continue; for (const o of [0.36, 0, -0.36]) {
        const dx = this.x + c * o - t.x, dz = this.z + s * o - t.z, d = Math.hypot(dx, dz); if (d >= rr || d < 1e-6) continue; const nx = dx / d, nz = dz / d; this.x += nx * (rr - d); this.z += nz * (rr - d);
        let VX = c * this.vx - s * this.vy, VZ = s * this.vx + c * this.vy; const vn = VX * nx + VZ * nz; if (vn >= 0) continue; this.hit = Math.max(this.hit, -vn); VX -= 1.2 * vn * nx; VZ -= 1.2 * vn * nz; const f = Math.max(0.6, 1 + 0.05 * vn); VX *= f; VZ *= f;
        this.vx = Math.max(0, c * VX + s * VZ); this.vy = -s * VX + c * VZ; this.w += (c * o * nz - s * o * nx) * -vn * 0.8;
      } }
    }
    wall() {
      this.bump(); const q = T.project(this.x, this.z, this.i); this.i = q.i; this.s = q.s; this.n = q.n; this.y = T.at(q.s).y;
      const tp = T.psi[q.i], rel = T.wrap(this.psi - tp), ext = this.p.half + Math.abs(Math.sin(rel)) * 0.35, R = T.wr[q.i] - ext + 0.1, L = -(T.wl[q.i] - ext + 0.1);
      const lim = q.n > R ? R : q.n < L ? L : null; if (lim === null) return;
      const nx = -Math.sin(tp), nz = Math.cos(tp); this.x += nx * (lim - q.n); this.z += nz * (lim - q.n); this.n = lim;
      const c = Math.cos(this.psi), s = Math.sin(this.psi); let VX = c * this.vx - s * this.vy, VZ = s * this.vx + c * this.vy;
      const vn = VX * nx + VZ * nz; if (vn * Math.sign(q.n) > 0) {
        this.hit = Math.max(this.hit, Math.abs(vn)); VX -= 1.25 * vn * nx; VZ -= 1.25 * vn * nz; const f = Math.max(0.55, 1 - 0.09 * Math.abs(vn)) ; VX *= f; VZ *= f;
        this.vx = Math.max(0, c * VX + s * VZ); this.vy = -s * VX + c * VZ; this.w = this.w * 0.5 - Math.sign(q.n) * Math.min(1.5, Math.abs(vn) * 0.4) * (Math.cos(rel) > 0 ? 1 : -1);
      }
    }
  }
  /* Автопілот: їде тією самою фізикою за ідеальною лінією (для перевірки й показу) */
  function pilot(k, id, margin) {
    const N = T.N, sp = Math.hypot(k.vx, k.vy), la = 0.8 + sp * 0.18, j = T.mod(Math.round((k.s + la) / T.DS)), dx = id.X[j] - k.x, dz = id.Z[j] - k.z;
    const al = T.wrap(Math.atan2(dz, dx) - k.psi), kk = 2 * Math.sin(al) / Math.hypot(dx, dz);
    let st = Math.atan(kk * k.p.L) + 0.012 * kk * sp * sp * 0.9 - 0.25 * Math.max(-0.4, Math.min(0.4, k.slip + k.p.b * kk * 0)) * (Math.abs(k.slip) > 0.16 ? 1 : 0);
    const f = T.mod(Math.round((k.s + sp * 0.06) / T.DS)), tv = id.v[f] * margin, e = tv - sp;
    return { steer: Math.max(-1, Math.min(1, st / 0.62)), throttle: e > -0.05 ? Math.min(1, 0.35 + e * 2.5) : 0, brake: e < -0.35 ? Math.min(1, -e * 0.9) : 0, abs: true };
  }
  G.Phys = { P, Kart, profile, pilot, mass, g }; if (typeof module !== 'undefined') module.exports = G.Phys;
})(typeof window !== 'undefined' ? window : globalThis);
