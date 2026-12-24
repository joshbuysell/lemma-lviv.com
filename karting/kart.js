/* Модель прокатного карта й пілота. Локальні осі: +x вперед, +y вгору, +z праворуч */
window.buildKart = function (THREE, low) {
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), L = (a, b, t) => a + (b - a) * t, sg = low ? 14 : 26;
  const std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m || 0 }, o));
  // поверхня за функцією (u,v) → точка
  function surf(f, nu, nv) {
    const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(j / nv, i / nu); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  // плавна інтерполяція таблиці перерізів
  const prof = (rows, t) => { const n = rows.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), k = f - i, g = j => rows[Math.max(0, Math.min(n, j))]; return rows[0].map((_, c) => { const a = g(i - 1)[c], b = g(i)[c], d = g(i + 1)[c], e = g(i + 2)[c]; return .5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k); }); };
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const poly = (g, c, p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill(); };
  const OR = '#f0441c', BK = '#0e0f12', WH = '#eceae4';
  const panelT = num => canvasTex(256, 512, (g, w, h) => { g.fillStyle = BK; g.fillRect(0, 0, w, h); poly(g, OR, [[60, 0], [196, 0], [226, 330], [128, 420], [30, 330]].map(([x, y]) => [x, h - y - 1])); poly(g, WH, [[34, 20], [46, 20], [22, 300], [10, 300]].map(([x, y]) => [x, h - y])); poly(g, WH, [[222, 20], [210, 20], [234, 300], [246, 300]].map(([x, y]) => [x, h - y])); poly(g, BK, [[40, 26], [216, 26], [222, 150], [128, 216], [34, 150]]); poly(g, WH, [[50, 36], [206, 36], [211, 145], [128, 202], [45, 145]]); g.fillStyle = BK; g.font = '800 118px "Sofia Sans Extra Condensed",Arial'; g.textAlign = 'center'; g.fillText(num, 128, 148); });
  const noseT = () => canvasTex(512, 256, (g, w, h) => { g.fillStyle = BK; g.fillRect(0, 0, w, h); for (const s of [0, 1]) { g.save(); if (s) { g.translate(w, 0); g.scale(-1, 1); } poly(g, OR, [[30, 60], [190, 120], [206, 190], [60, 140]]); poly(g, WH, [[20, 160], [150, 196], [140, 232], [30, 200]]); poly(g, OR, [[215, 0], [256, 0], [256, 256], [236, 256]]); g.restore(); } });
  const sideT = () => canvasTex(512, 128, (g, w, h) => { g.fillStyle = BK; g.fillRect(0, 0, w, h); poly(g, OR, [[60, 128], [170, 0], [330, 0], [220, 128]]); poly(g, WH, [[240, 128], [350, 0], [384, 0], [274, 128]]); poly(g, OR, [[300, 128], [410, 0], [424, 0], [314, 128]]); });

  return function (color, ghost) {
    const G = new THREE.Group(), gm = ghost && new THREE.MeshStandardMaterial({ color, transparent: true, opacity: .3, roughness: .5, depthWrite: false, emissive: color, emissiveIntensity: .25 });
    const M = (c, r, m, o) => gm || std(c, r, m, o);
    const plast = M(0x111216, .34, 0), rub = M(0x17171a, .82), metal = M(0xb9bcc2, .28, .95), dark = M(0x26282e, .5, .6), seatM = M(0x15161a, .55, 0, { side: 2 }), tank = M(0xa98a45, .38, .2), suit = M(0x1b1e27, .85), suit2 = M(0xe2411c, .8), glove = M(0xc22f18, .75), helm = M(0xf1efe9, .16, .05), visor = M(0x0a0c12, .06, .5), shoe = M(0xe9e7e1, .7), ora = M(0xf0441c, .3);
    const add = (g, m, p, r, to) => { const q = new THREE.Mesh(g, m); if (p) q.position.set(...p); if (r) q.rotation.set(...r); q.castShadow = !ghost; q.receiveShadow = !ghost; (to || G).add(q); return q; };
    // периметр-бампер
    const half = [[.955, 0], [.94, .28], [.85, .5], [.66, .635], [.42, .655], [.16, .6], [-.1, .615], [-.5, .655], [-.78, .65], [-.92, .52], [-.955, .25]];
    const ring = k => { const p = half.map(([x, z]) => [x - Math.sign(x) * k * Math.abs(x) / .955, z - k * z / .655]), all = p.concat(p.slice(1).reverse().map(([x, z]) => [x, -z])); return new THREE.CatmullRomCurve3(all.map(([x, z]) => V3(x, z, 0)), true, 'centripetal').getPoints(low ? 48 : 96).map(q => new THREE.Vector2(q.x, q.y)); };
    const sh = new THREE.Shape(ring(0)); sh.holes.push(new THREE.Path(ring(.13)));
    const bg = new THREE.ExtrudeGeometry(sh, { depth: .11, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 4, steps: 1 }); bg.rotateX(Math.PI / 2); add(bg, plast, [0, .19, 0]);
    const fs = new THREE.ExtrudeGeometry(new THREE.Shape(ring(.12)), { depth: .012, bevelEnabled: false }); fs.rotateX(Math.PI / 2); add(fs, dark, [0, .075, 0]);
    // ніс: x, пів-ширина, висота гребеня, висота краю
    const nose = [[.96, .4, .17, .15], [.9, .5, .235, .17], [.76, .56, .285, .19], [.6, .55, .3, .2], [.47, .46, .27, .2]];
    add(surf((u, v) => { const [x, w, c, e] = prof(nose, u), a = (v * 2 - 1); return [x - .16 * a * a * (1 - u * .6), e + (c - e) * Math.sqrt(Math.max(0, 1 - a * a * .98)), a * w]; }, 14, sg), gm || std(0xffffff, .28, 0, { map: noseT(), side: 2 }));
    // передня панель з номером
    const pan = [[.86, .09, .24, .02], [.7, .115, .36, .035], [.52, .14, .5, .045], [.37, .17, .62, .05], [.27, .165, .7, .045], [.23, .12, .715, .03]];
    add(surf((u, v) => { const [x, w, y, d] = prof(pan, u), a = 1 - v * 2; return [x - d * 1.4 * a * a, y - d * a * a * .9, a * w]; }, 18, 12), gm || std(0xffffff, .26, 0, { map: panelT('24'), side: 2 }));
    // бокові понтони
    for (const s of [-1, 1]) { const pod = [[.34, .05, .2], [.22, .1, .27], [0, .125, .31], [-.3, .13, .33], [-.55, .11, .3], [-.68, .05, .22]]; add(surf((u, v) => { const [x, w, h] = prof(pod, u), a = Math.PI * v; return [x, .15 + (h - .15) * Math.pow(Math.sin(a), .7), s * (.53 + Math.cos(a) * w)]; }, 16, 14), gm || std(0xffffff, .3, 0, { map: (() => { const t = sideT(); t.center.set(.5, .5); t.rotation = Math.PI / 2; return t; })(), side: 2 })); }
    // рама
    const tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 20, r, 8), m || dark);
    for (const s of [-1, 1]) { tube([[.75, .12, s * .24], [.3, .12, s * .27], [-.3, .12, s * .33], [-.75, .13, s * .3]], .016); tube([[.6, .16, s * .15], [.5, .2, s * .12], [.2, .47, 0]], .012); }
    add(new THREE.CylinderGeometry(.018, .018, 1.02, 12), metal, [-.52, .14, 0], [Math.PI / 2, 0, 0]);
    // сидіння-ківш і висока спинка
    const st = [[-.02, .17, .2, .03], [-.16, .13, .2, .1], [-.32, .13, .2, .15], [-.45, .24, .2, .16], [-.53, .42, .2, .14], [-.58, .62, .19, .08], [-.6, .7, .16, .03]];
    add(surf((u, v) => { const [x, y, w, d] = prof(st, u), a = v * 2 - 1, k = a * a * a * a; return [x + d * k * (u > .45 ? 1.1 : .2), y + d * k * (u > .45 ? .1 : 1), a * w]; }, 20, 16), seatM);
    const head = new THREE.Group(); { const s = new THREE.Shape(); s.moveTo(-.13, 0); s.bezierCurveTo(-.13, .1, -.1, .15, -.09, .19); s.quadraticCurveTo(-.085, .24, 0, .24); s.quadraticCurveTo(.085, .24, .09, .19); s.bezierCurveTo(.1, .15, .13, .1, .13, 0); s.closePath(); const o = new THREE.Path(); o.absellipse(0, .15, .028, .055, 0, 7, true); s.holes.push(o); const g = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 14 }); add(g, plast, [-.6, .6, 0], [0, Math.PI / 2, 0], head).rotation.set(0, -Math.PI / 2, 0); head.children[0].rotation.x = 0; } G.add(head);
    // двигун, бак, вихлоп
    const rb = (w, h, d, r, m, p, to) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); const g = new THREE.ExtrudeGeometry(s, { depth: d - .02, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(d - .02) / 2); return add(g, m, p, null, to); };
    rb(.26, .2, .2, .05, dark, [-.36, .27, .42]); for (let i = 0; i < 5; i++) rb(.17, .012, .17, .004, metal, [-.33, .36 + i * .022, .41]); rb(.2, .06, .15, .025, plast, [-.35, .49, .41]); add(new THREE.CylinderGeometry(.055, .055, .24, 18), metal, [-.62, .31, .42], [Math.PI / 2, 0, 0]);
    add(new THREE.SphereGeometry(.1, 20, 14), tank, [.13, .24, 0]).scale.set(1.15, .95, .95); add(new THREE.CylinderGeometry(.036, .036, .03, 18), plast, [.13, .345, 0]);
    // колеса
    const wheel = (x, z, r, w, front) => {
      const g = new THREE.Group(), sp = new THREE.Group(); g.position.set(x, r, z); g.add(sp); const h = w / 2, p = [[r * .55, -h * .8], [r * .75, -h], [r * .93, -h * .92], [r, -h * .66], [r, h * .66], [r * .93, h * .92], [r * .75, h], [r * .55, h * .8]].map(q => new THREE.Vector2(...q)); const t = new THREE.LatheGeometry(p, sg); t.rotateX(Math.PI / 2); add(t, rub, null, null, sp);
      const rim = new THREE.LatheGeometry([[r * .58, -h * .8], [r * .5, -h * .6], [r * .46, 0], [r * .5, h * .6], [r * .58, h * .8]].map(q => new THREE.Vector2(...q)), sg); rim.rotateX(Math.PI / 2); add(rim, gm || std(0xb9bcc2, .28, .95, { side: 2 }), null, null, sp); for (let i = 0; i < 3; i++) { const b = add(new THREE.BoxGeometry(r * .95, .022, .02), metal, [0, 0, Math.sign(z) * h * .45], [0, 0, i * Math.PI / 3], sp); b.castShadow = false; } G.add(g); return { g, sp, r, front };
    };
    const wh = [wheel(.53, .5, .128, .125, 1), wheel(.53, -.5, .128, .125, 1), wheel(-.52, .5, .14, .19), wheel(-.52, -.5, .14, .19)];
    // кермо
    const col = new THREE.Group(), tilt = new THREE.Group(), sw = new THREE.Group(); col.position.set(.2, .56, 0); col.rotation.y = -Math.PI / 2; tilt.rotation.x = -.72; col.add(tilt); tilt.add(sw); G.add(col);
    const rp = [[-.1, .105], [0, .11], [.1, .105], [.15, .06], [.155, -.02], [.125, -.09], [.07, -.108], [-.07, -.108], [-.125, -.09], [-.155, -.02], [-.15, .06]]; add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp.map(([x, y]) => V3(x, y, 0)), true), 60, .0165, 10, true), rub, null, null, sw);
    { const s = new THREE.Shape(); s.moveTo(-.1, .1); s.lineTo(.1, .1); s.quadraticCurveTo(.05, .02, .12, -.03); s.lineTo(.1, -.1); s.quadraticCurveTo(0, -.03, -.1, -.1); s.lineTo(-.12, -.03); s.quadraticCurveTo(-.05, .02, -.1, .1); add(new THREE.ExtrudeGeometry(s, { depth: .008, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }), plast, [0, 0, -.006], null, sw); } add(new THREE.CylinderGeometry(.02, .02, .016, 16), metal, [0, 0, .008], [Math.PI / 2, 0, 0], sw); rb(.05, .018, .012, .006, ora, [0, .075, .008], sw);
    // пілот
    const dr = new THREE.Group(); G.add(dr); dr.add(head);
    const tor = [[-.36, .2, .15, .12], [-.38, .34, .15, .12], [-.4, .5, .17, .125], [-.41, .64, .195, .12], [-.4, .72, .17, .1], [-.38, .775, .075, .07], [-.375, .82, .06, .06]]; add(surf((u, v) => { const [x, y, w, d] = prof(tor, u), a = v * 2 * Math.PI; return [x + Math.cos(a) * d, y, Math.sin(a) * w]; }, 18, sg), suit, null, null, dr);
    add(surf((u, v) => { const [x, y, w, d] = prof(tor, .42 + u * .1), a = v * 2 * Math.PI; return [x + Math.cos(a) * (d + .004), y, Math.sin(a) * (w + .004)]; }, 3, sg), suit2, null, null, dr);
    const hd = new THREE.Group(); hd.position.set(-.35, .935, 0); dr.add(hd); add(new THREE.SphereGeometry(.142, sg + 6, sg), helm, null, null, hd).scale.set(1.1, 1.04, .95); add(new THREE.SphereGeometry(.1, sg, 16), helm, [.055, -.065, 0], null, hd).scale.set(1.08, .74, .98); { const v = new THREE.SphereGeometry(.146, sg, 12, Math.PI - 1.12, 2.24, 1.22, .56); add(v, visor, null, null, hd).scale.set(1.1, 1.04, .97); const s = new THREE.TorusGeometry(.1435, .007, 6, sg, Math.PI * 1.98); add(s, suit2, null, [0, 0, 0], hd).scale.set(1.1, 1.04, 1); }
    const capG = new THREE.CapsuleGeometry(1, 1, 6, 14), up = V3(0, 1, 0), d = V3(0, 0, 0); const limb = (r, m) => { const q = add(new THREE.CylinderGeometry(r * .86, r, 1, 14), m); return q; }, joint = (r, m) => add(new THREE.SphereGeometry(r, 16, 12), m);
    const place = (q, a, b) => { d.subVectors(b, a); const l = d.length(); q.position.copy(a).addScaledVector(d, .5); q.scale.set(1, l, 1); q.quaternion.setFromUnitVectors(up, d.multiplyScalar(1 / l)); };
    for (const s of [-1, 1]) { const hip = V3(-.24, .27, s * .1), kn = V3(.17, .43, s * .2), ft = V3(.56, .2, s * .15); place(limb(.078, suit), hip, kn); place(limb(.058, suit), kn, ft); joint(.066, suit).position.copy(kn); joint(.08, suit).position.copy(hip); const b = add(new THREE.SphereGeometry(.055, 16, 12), shoe, [.61, .22, s * .15], [0, 0, .75]); b.scale.set(1.9, .85, .8); }
    const arms = [-1, 1].map(s => { const sh = V3(-.38, .69, s * .19), a = { s, sh, u: limb(.05, suit), f: limb(.041, suit), e: joint(.048, suit), h: joint(.043, glove) }; const j = joint(.066, suit); j.position.copy(sh); dr.add(j); a.h.scale.set(1.15, .9, .9); return a; });
    const hand = V3(0, 0, 0), el = V3(0, 0, 0); let ang = 0, spin = 0, sway = 0;
    const pose = () => { sw.rotation.z = -ang; col.updateMatrix(); tilt.updateMatrix(); sw.updateMatrix(); for (const a of arms) { hand.set(a.s * .153, .02, .012).applyMatrix4(sw.matrix).applyMatrix4(tilt.matrix).applyMatrix4(col.matrix); el.copy(a.sh).lerp(hand, .5); el.z += a.s * .1; el.y -= .1; place(a.u, a.sh, el); place(a.f, el, hand); a.e.position.copy(el); a.h.position.copy(hand); } }; pose();
    if (ghost) G.traverse(o => { o.renderOrder = 5; });
    return { G, dr, set(x, y, z, psi, steer, slope, v, dt) { G.position.set(x, y, z); G.rotation.set(0, -psi, 0); G.rotateZ(Math.atan(slope || 0)); ang += (Math.max(-1.7, Math.min(1.7, steer * 3.4)) - ang) * Math.min(1, dt * 20); spin -= v * dt; for (const w of wh) { w.sp.rotation.z = spin / w.r; if (w.front) w.g.rotation.y = -steer; } sway += (Math.max(-.12, Math.min(.12, steer * v * .035)) - sway) * Math.min(1, dt * 6); hd.rotation.x = sway * .9; hd.rotation.y = -steer * .5; pose(); } };
  };
};
