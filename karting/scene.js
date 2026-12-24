/* Зал, траса й карти у three.js */
window.buildScene = function (THREE, canvas) {
  const T = Track, K = T.K, N = T.N, up = (x, y, z) => new THREE.Vector3(x, y, z);
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const S = new THREE.Scene(); S.background = new THREE.Color(0x0d0f14); S.fog = new THREE.Fog(0x15171c, 45, 150);
  const cam = new THREE.PerspectiveCamera(68, 1, 0.08, 260);
  S.add(new THREE.HemisphereLight(0xfff6e4, 0x6b665c, 2.1)); const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(12, 30, -20); S.add(sun);
  const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o)), glow = c => new THREE.MeshBasicMaterial({ color: c, fog: true });
  const tex = (w, h, f, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t; };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const x0 = -11.5 * K, x1 = 17.5 * K, z0 = -73 * K, z1 = 53 * K, H = 7.2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // полірований бетон
  const conc = tex(512, 512, (g, w, h) => { g.fillStyle = '#a39f92'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '225,220,205' : '80,76,68'},${rnd() * .06})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 70, 4 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); } for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(40,38,34,${rnd() * .16})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } g.strokeStyle = 'rgba(50,48,42,.4)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, (x1 - x0) / 6, (z1 - z0) / 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat(0xffffff, { map: conc })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, cz); S.add(fl);
  // стіни, неон, ферми
  const box = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); S.add(q); return q; };
  const wm = mat(0x2b2f3a, { emissive: 0x14161d }), neon = glow(0xff3a18), steel = mat(0xc9c6bd, { emissive: 0x3a3833 }), lamp = glow(0xffffff);
  box(.3, H, z1 - z0, wm, x0, H / 2, cz); box(.3, H, z1 - z0, wm, x1, H / 2, cz); box(x1 - x0, H, .3, wm, cx, H / 2, z0); box(x1 - x0, H, .3, wm, cx, H / 2, z1);
  box(x1 - x0, .1, z1 - z0, mat(0x8f8a7e, { emissive: 0x2c2a26 }), cx, H + 1.4, cz);
  for (let z = z0 + 3; z < z1; z += 6) {
    for (const x of [x0 + .2, x1 - .2]) box(.07, H - 1, .07, neon, x, H / 2 + .3, z);
    box(x1 - x0, .14, .25, steel, cx, H, z); box(x1 - x0, .14, .25, steel, cx, H + 1.1, z);
    for (let x = x0 + 1; x < x1; x += 2.2) { const b = box(.08, 1.5, .08, steel, x + .5, H + .55, z); b.rotation.z = (Math.round((x - x0) / 2.2) % 2 ? 1 : -1) * .72; }
    for (const x of [cx - 8, cx, cx + 8]) box(.35, .06, 2.2, lamp, x, H - .15, z + 3);
  }
  for (const x of [x0 + .2, x1 - .2]) box(.06, .06, z1 - z0, neon, x, H - .3, cz);
  // стрічка вздовж траси
  function ribbon(a, b, off, m, i0, i1, colors) {
    const P = [], U = [], I = [], C = [], n = i1 - i0; let d = 0;
    for (let q = 0; q <= n; q++) { const i = T.mod(i0 + q), s = Math.sin(T.psi[i]), c = Math.cos(T.psi[i]); for (const o of [a(i), b(i)]) { P.push(T.x[i] - s * o, T.y[i] + off, T.z[i] + c * o); U.push(o / 2.4, d / 2.4); if (colors) C.push(...colors(i)); } d += T.DS; if (q < n) { const k = q * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const q = new THREE.Mesh(g, m); S.add(q); return q;
  }
  const n = i => IdealLine[i];
  ribbon(i => n(i) - .8, i => n(i) + .8, .012, new THREE.MeshBasicMaterial({ color: 0x1a1815, transparent: true, opacity: .2, depthWrite: false, side: 2 }), 0, N);
  // дощатий міст
  const wood = tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = ['#b48a58', '#a97f4e', '#bb9463', '#ae8653'][i]; g.fillRect(0, i * 64, w, 64); g.fillStyle = '#5d432755'; g.fillRect(0, i * 64, w, 2); } for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,45,20,${rnd() * .14})`; g.fillRect(rnd() * w, rnd() * h, 30 + rnd() * 90, 1); } }, 1, 1);
  const u0 = T.up0, u1 = T.dn1, w0 = i => -(T.wl[i] + .35), w1 = i => T.wr[i] + .35;
  ribbon(w0, w1, .008, mat(0xffffff, { map: wood, side: 2 }), u0, u1); ribbon(w0, w1, -.22, mat(0x6b5333, { side: 2 }), T.up1 - 12, T.dn0 + 10);
  const clear = (x, z, y, own, pad) => { for (let i = 0; i < N; i++) { if (Math.abs(T.y[i] - y) > 1.2) continue; const d = Math.abs(i - own); if (Math.min(d, N - d) < 6) continue; const dx = x - T.x[i], dz = z - T.z[i]; if (dx * dx + dz * dz < 100) { const c = Math.cos(T.psi[i]), s = Math.sin(T.psi[i]), l = dx * c + dz * s, o = -dx * s + dz * c; if (Math.abs(l) < .3 && o < T.wr[i] + pad && o > -T.wl[i] - pad) return false; } } return true; };
  for (let i = T.up1; i <= T.dn0; i += 14) for (const o of [-T.HW - .25, T.HW + .25]) { const x = T.x[i] - Math.sin(T.psi[i]) * o, z = T.z[i] + Math.cos(T.psi[i]) * o; if (clear(x, z, 0, -99, .2)) box(.16, T.DECK, .16, mat(0x2b2d33), x, T.DECK / 2, z); }
  // шини: чорні в залі, червоно-білі біля старту, півколеса вздовж мосту
  const tg = new THREE.TorusGeometry(.215, .095, 7, 12); tg.rotateX(Math.PI / 2); const st = [], arch = [];
  const boardM = mat(0x3a2a1c);
  for (const sd of [-1, 1]) { let px = 1e9, pz = 1e9, cnt = 0; for (let i = 0; i < N; i++) { const o = sd * ((sd < 0 ? T.wl[i] : T.wr[i]) + .3), x = T.x[i] - Math.sin(T.psi[i]) * o, z = T.z[i] + Math.cos(T.psi[i]) * o; if (Math.hypot(x - px, z - pz) < .6) continue; const br = i > u0 && i < u1; if (!clear(x, z, T.y[i], i, .12)) continue; if (Math.abs(T.wrap(T.psi[T.mod(i + 1)] - T.psi[T.mod(i - 1)])) > .25 && sd * T.k[i] > 0 && rnd() < .4) continue; px = x; pz = z; cnt++; (br ? arch : st).push([x, T.y[i], z, T.psi[i], T.z[i] < -16 * K && !br ? (cnt % 2 ? 1 : 2) : 0]); } }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = up(1, 1, 1), col = [new THREE.Color(0x24252a), new THREE.Color(0xc42a1c), new THREE.Color(0xe9e5da)];
  const im = new THREE.InstancedMesh(tg, mat(0xffffff), st.length * 3); let a = 0; for (const t of st) for (let l = 0; l < 3; l++) { Q.setFromAxisAngle(up(0, 1, 0), rnd() * 6); M4.compose(up(t[0] + (rnd() - .5) * .05, .1 + l * .185, t[2] + (rnd() - .5) * .05), Q, one); im.setMatrixAt(a, M4); im.setColorAt(a++, col[t[4]]); } im.frustumCulled = false; S.add(im);
  const ag = new THREE.TorusGeometry(.24, .1, 7, 12), ia = new THREE.InstancedMesh(ag, mat(0x24252a), arch.length); arch.forEach((t, j) => { Q.setFromAxisAngle(up(0, 1, 0), -t[3]); M4.compose(up(t[0], t[1] + .2, t[2]), Q, one); ia.setMatrixAt(j, M4); }); ia.frustumCulled = false; S.add(ia);
  for (const sd of [-1, 1]) { const o = i => sd * (T.HW + .2), g = []; const P = [], I = []; for (let q = u0; q <= u1; q++) { const s = Math.sin(T.psi[q]), c = Math.cos(T.psi[q]); P.push(T.x[q] - s * o(q), T.y[q] - .1, T.z[q] + c * o(q), T.x[q] - s * o(q), T.y[q] + .22, T.z[q] + c * o(q)); const k = (q - u0) * 2; if (q < u1) I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); S.add(new THREE.Mesh(b, mat(0x3a2a1c, { side: 2 }))); }
  // старт/фініш
  const ch = tex(64, 16, g => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#eee'; g.fillRect(i * 4, j * 4, 4, 4); } }, 1, 1); const sf = new THREE.Mesh(new THREE.PlaneGeometry(T.HW * 2, 1.2), new THREE.MeshLambertMaterial({ map: ch })); sf.rotation.x = -Math.PI / 2; sf.position.set(T.x[0], .014, T.z[0]); S.add(sf);
  // кольорова лінія
  let line; const setLine = id => { if (line) { S.remove(line); line.geometry.dispose(); } const c = i => id.act[i] === 2 ? [1, .1, .06] : id.act[i] === 1 ? [.95, .62, .06] : [.1, .7, .2]; line = ribbon(i => n(i) - .13, i => n(i) + .13, .03, new THREE.MeshBasicMaterial({ vertexColors: true, side: 2, transparent: true, opacity: .85, toneMapped: false }), 0, N, c); return line; };
  // карт: ніс уздовж +x
  function kart(body, ghost) {
    const G = new THREE.Group(), o = ghost ? { transparent: true, opacity: .38, depthWrite: false } : {}, B = mat(body, o), D = mat(0x17181c, o), W = mat(0xe9e7e0, o), Me = mat(0x8d8f95, o);
    const add = (w, h, d, m, x, y, z, rz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); if (rz) q.rotation.z = rz; G.add(q); return q; };
    add(1.5, .06, .62, D, -.05, .1, 0); add(.3, .17, 1.2, B, .82, .15, 0); add(.42, .1, .34, W, .7, .3, 0, -.35); add(.85, .2, .2, B, 0, .17, .56); add(.85, .2, .2, B, 0, .17, -.56); add(.2, .22, 1.3, B, -.86, .2, 0); add(.3, .24, .3, Me, -.42, .3, .44);
    const seat = add(.42, .1, .42, D, -.3, .2, 0); const back = add(.1, .5, .44, D, -.52, .42, 0, .25);
    const wg = new THREE.CylinderGeometry(.14, .14, .19, 14); wg.rotateX(Math.PI / 2); const wh = []; for (const [x, z] of [[.55, .52], [.55, -.52], [-.5, .56], [-.5, -.56]]) { const q = new THREE.Mesh(wg, D); q.position.set(x, .14, z); G.add(q); wh.push(q); }
    const sw = new THREE.Group(); const rim = new THREE.Mesh(new THREE.TorusGeometry(.15, .017, 8, 24), D); sw.add(rim); const sp = new THREE.Mesh(new THREE.BoxGeometry(.27, .05, .02), Me); sw.add(sp); const mk = new THREE.Mesh(new THREE.BoxGeometry(.03, .05, .04), glow(0xff4a26)); mk.position.y = .15; sw.add(mk); const col = new THREE.Group(); col.position.set(.16, .52, 0); col.rotation.set(0, -Math.PI / 2, 0); const tilt = new THREE.Group(); tilt.rotation.x = .75; tilt.add(sw); col.add(tilt); G.add(col);
    const dr = new THREE.Group(); const suit = mat(ghost ? body : 0x2a3550, o); const t = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .3, 4, 10), suit); t.position.set(-.33, .55, 0); t.rotation.z = .2; dr.add(t); const he = new THREE.Mesh(new THREE.SphereGeometry(.155, 18, 14), W); he.position.set(-.32, .98, 0); dr.add(he); const vi = new THREE.Mesh(new THREE.BoxGeometry(.1, .08, .22), D); vi.position.set(-.2, .99, 0); dr.add(vi); G.add(dr);
    const arms = new THREE.Group(); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.045, .4, 3, 8), suit); m.position.set(-.06, .56, s * .19); m.rotation.set(0, s * .22, -1.45); arms.add(m); } G.add(arms);
    if (!ghost) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.5), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .33, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .018; G.add(sh); }
    S.add(G); let spin = 0;
    return { G, dr, set(x, y, z, psi, steer, slope, v, dt) { G.position.set(x, y, z); G.rotation.set(0, -psi, 0); G.rotateZ(Math.atan(slope || 0)); wh[0].rotation.y = wh[1].rotation.y = -steer; sw.rotation.z = steer * 3.2 * -1; spin -= v * dt / .14; } };
  }
  const resize = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
  return { R, S, cam, kart, setLine, up };
};
