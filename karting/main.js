/* Режими, керування, тренер */
(async function () {
  const $ = q => document.getElementById(q), T = Track, N = T.N, F = Phys, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ix = s => T.mod(Math.round(s / T.DS)), kmh = v => Math.round(v * 3.6), f1 = v => v.toFixed(1).replace('.', ','), f2 = v => v.toFixed(2).replace('.', ',');
  let THREE; try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.module.js'); } catch (e) { $('err').hidden = false; $('err').textContent = 'Не вдалося завантажити 3D-бібліотеку. Перевірте інтернет і оновіть сторінку.'; return; }
  let W; try { W = buildScene(THREE, $('gl')); } catch (e) { console.error(e); $('err').hidden = false; $('err').textContent = 'Браузер не зміг запустити 3D (WebGL). Увімкніть апаратне прискорення.'; return; }
  const me = W.kart(0xf0441c), gh = W.kart(0x37a8ff, true);
  const TIPS = [
    'Заходьте від лівої стіни. Тут полотно ширше, ніж здається: скиньте швидкість ще до повороту, притисніться до носа й одразу розкривайте кермо, бо далі короткий розгін.',
    'Не женіться за швидкістю. Поворот лише готує до «язика»: важливо вийти з нього так, щоб лишилося місце для лівого розвороту.',
    'Найповільніше місце кола. Проходьте впритул до внутрішніх шин ліворуч, повертайте одним плавним рухом і рано готуйтеся до виходу на міст.',
    'Найважливіший вихід на трасі: далі підйом і найдовша пряма. Краще трохи повільніше зайти, але раніше й рівно стати на газ.',
    'Три блоки шин: ліворуч, праворуч, ліворуч. Не обʼїжджайте кожен окремо, а ведіть одну плавну хвилю. Дивіться на наступний блок, а не на той, що поруч.',
    'Перед ним спуск, тому карт гальмує гірше. Гальмуйте раніше, на прямих колесах, і тримайтеся внутрішнього краю до кінця дуги.',
    'Широкий швидкий правий. Кермо тримайте рівно, без підрулювань: кожен зайвий рух тут гальмує карт.',
    'Відразу після правого. Перекладіть карт плавно, зачепіть внутрішній край ліворуч і одразу готуйтеся до шикани: перший блок шин стоїть ліворуч.',
    'Різка звʼязка: спершу шини ліворуч, одразу за ними праворуч. Скиньте швидкість ще до першого блоку, пройдіть його впритул справа й перекладайте кермо раніше, ніж здається.',
    'Розворот наприкінці тунелю. Заходьте з правого краю, гальмуйте до повороту керма, апекс беріть біля середини дуги або трохи пізніше.',
    'Дзеркальний до попереднього: заходьте з лівого краю. Вихід важливіший за вхід, бо далі довга пряма до хайпіна.',
    'Перша частина зв’язки «право — ліво — право». Зріжте праворуч ближче до шин і не розганяйтесь: одразу потрібне ліве кермо.',
    'Обʼїжджайте острівець впритул. Уся зв’язка їдеться майже прямою лінією всередині полотна, а не по центру дороги.',
    'Рано відкривайте газ: від цього виходу залежить уся фінішна пряма і початок наступного кола.'
  ];
  let P, id, zones, opt = {};
  try { opt = JSON.parse(localStorage.apexSim || '{}'); } catch (e) { }
  for (const k of ['oMu', 'oKg']) if (opt[k]) $(k).value = opt[k]; for (const k of ['oLine', 'oGhost', 'oAbs', 'oSnd']) if (k in opt) $(k).checked = opt[k];
  let lineMesh;
  function setup() {
    const kg = clamp(+$('oKg').value || 75, 35, 140); $('oKg').value = kg; P = { ...F.P, mu: +$('oMu').value, driver: kg };
    id = F.profile(IdealLine, P); id.act = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const lat = id.v[i] ** 2 * Math.abs(id.kap[i]) / (P.mu * 9.81); id.act[i] = id.acc[i] < -1.3 ? 2 : id.acc[i] < 0.12 && id.v[i] < P.vmax - 1.5 || lat > .93 ? 1 : 0; }
    for (let r = 0; r < 2; r++) for (const w of [3, 5]) for (let i = 0; i < N; i++) if (id.act[i] !== id.act[T.mod(i - 1)]) { let l = 0; while (l < w && id.act[T.mod(i + l)] === id.act[i]) l++; if (l < w) for (let q = 0; q < l; q++) id.act[T.mod(i + q)] = id.act[T.mod(i - 1)]; }
    zones = T.corners.map(c => { const sd = c.dir === 'П' ? 1 : -1; let mi = 0, mv = 1e9, ap = 0, an = -1e9; for (let s = c.s0; s <= c.s1; s += T.DS) { const i = ix(s); if (id.v[i] < mv) { mv = id.v[i]; mi = i; } if (IdealLine[i] * sd > an + .02) { an = IdealLine[i] * sd; ap = s; } }
      let b = null; for (let s = c.s1; s > c.s0 - 26; s -= T.DS) if (id.act[ix(s)] === 2) { b = s; while (id.act[ix(b - T.DS)] === 2) b -= T.DS; break; }
      if (b !== null && T.corners.some(o => o.id === c.id - 1 && b < o.s && c.s0 - o.s1 < 12)) b = null;
      return { ...c, sd, vin: id.v[ix(c.s0)], vmin: mv, vout: id.v[ix(c.s1)], ap, an, brake: b, dt: (id.t[ix(c.s1)] - id.t[ix(c.s0)] + id.time) % id.time }; });
    lineMesh = W.setLine(id); lineMesh.visible = $('oLine').checked; $('ideal').textContent = f2(id.time);
    opt = { oMu: $('oMu').value, oKg: kg }; for (const k of ['oLine', 'oGhost', 'oAbs', 'oSnd']) opt[k] = $(k).checked; try { localStorage.apexSim = JSON.stringify(opt); } catch (e) { }
    const key = P.mu + '|' + kg; if (key !== bestKey) { best = null; bestKey = key; lastTr = null; $('best').textContent = $('last').textContent = '—'; }
  }
  let bestKey, best = null, lastTr = null;
  /* ── стан ── */
  let mode = 'menu', kart = null, lapT = 0, lapOn = false, clean = true, tr = null, drill = null, drillWait = 0, showT = 0, slow = 1, camMode = 0, raf = 0, prev = 0, acc = 0, total = 0, corner = 0, res = {}, stuck = 0;
  const newTrace = () => ({ v: new Float32Array(N), n: new Float32Array(N), t: new Float32Array(N).fill(-1), brk: new Float32Array(N), thr: new Float32Array(N), slip: new Float32Array(N), hit: new Float32Array(N) });
  function start(m, d) {
    setup(); drill = d || null; mode = m; $('menu').hidden = $('map').hidden = true; $('hud').hidden = false; $('bSlow').hidden = m !== 'show'; $('bReset').hidden = m === 'show'; $('hud').classList.toggle('noTouch', m === 'show'); $('verdict').classList.remove('on'); $('lap').textContent = '0,00'; $('delta').textContent = ''; $('cue').className = 'cue';
    kart = new F.Kart(P); tr = newTrace(); total = 0; lapT = 0; drillWait = 0; clean = true;
    if (m === 'show') { showT = id.time - 2.5; slow = 1; $('bSlow').textContent = 'Швидкість 1×'; }
    else if (drill) { const s = drillStart(); kart.reset(s, IdealLine[ix(s)], id.v[ix(s)] * .97); lapOn = false; }
    else { kart.reset(2, 0, 0); lapOn = false; }   // прогрівальне коло: відлік іде з першого перетину фінішу
    camInit = true; keys.clear(); if ($('oSnd').checked) sound(); document.activeElement && document.activeElement.blur();
  }
  const drillStart = () => { const z = zones[drill.id - 1]; return (Math.min(z.brake === null ? z.s0 : z.brake, z.s0) - 16 + T.LEN) % T.LEN; };
  function toMenu() { mode = 'menu'; $('menu').hidden = false; $('hud').hidden = $('map').hidden = true; hush(); }
  /* ── керування ── */
  const keys = new Set(), touch = { s: 0, g: 0, b: 0 }; let kSteer = 0;
  const MAP = { ArrowUp: 'g', KeyW: 'g', ArrowDown: 'b', KeyS: 'b', Space: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && mode !== 'menu') return toMenu(); if (mode !== 'drive' && mode !== 'show') return;
    if (MAP[e.code]) { keys.add(MAP[e.code]); e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyC') cycle(); if (e.code === 'KeyR') recover();
  });
  addEventListener('keyup', e => MAP[e.code] && keys.delete(MAP[e.code])); addEventListener('blur', () => keys.clear());
  const ts = $('tSteer'); const mv = e => { const r = ts.getBoundingClientRect(); touch.s = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2 - 36), -1, 1); ts.firstElementChild.style.transform = `translateX(${touch.s * (r.width / 2 - 46)}px)`; };
  ts.onpointerdown = e => { ts.setPointerCapture(e.pointerId); mv(e); }; ts.onpointermove = e => e.buttons && mv(e); ts.onpointerup = ts.onpointercancel = () => { touch.s = 0; ts.firstElementChild.style.transform = ''; };
  for (const [q, k] of [['tG', 'g'], ['tB', 'b']]) { $(q).onpointerdown = e => { touch[k] = 1; $(q).setPointerCapture(e.pointerId); }; $(q).onpointerup = $(q).onpointercancel = () => touch[k] = 0; }
  function input(dt) {
    let st = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), g = keys.has('g') ? 1 : 0, b = keys.has('b') ? 1 : 0, analog = false;
    if (touch.s) { st = touch.s; analog = true; } g = Math.max(g, touch.g); b = Math.max(b, touch.b);
    const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (pad && pad.axes.length) { const a = pad.axes[0]; if (Math.abs(a) > .06) { st = Math.sign(a) * Math.abs(a) ** 1.4; analog = true; } g = Math.max(g, pad.buttons[7] ? pad.buttons[7].value : 0); b = Math.max(b, pad.buttons[6] ? pad.buttons[6].value : 0); }
    const v = Math.max(kart.vx, 2), lim = Math.min(1, (Math.atan(1.05 * P.mu * 9.81 / (v * v)) + .17) / .62), rate = st === 0 || st * kSteer < 0 ? 7 : analog ? 9 : 3.4;
    kSteer += clamp(st * lim - kSteer, -rate * dt, rate * dt); let out = kSteer; const ab = $('oAbs').checked;
    if (ab && kart.vx > 3) { const o = Math.abs(kart.slip) - .16; if (o > 0) out += Math.sign(kart.slip) * o * 1.6; } // контркермо
    return { steer: clamp(out, -1, 1), throttle: b > .05 ? 0 : g, brake: b, abs: ab };
  }
  function recover() { if (mode !== 'drive') return; if (drill) return again(); const s = kart.s; kart.reset(s, clamp(IdealLine[ix(s)], -1.5, 1.5), 2); clean = false; camInit = true; }
  function again() { const s = drillStart(); kart.reset(s, IdealLine[ix(s)], id.v[ix(s)] * .97); tr = newTrace(); total = 0; drillWait = 0; kSteer = 0; camInit = true; $('verdict').classList.remove('on'); }
  const CAMS = 3; function cycle() { camMode = (camMode + 1) % CAMS; camInit = true; }
  /* ── оцінка повороту ── */
  function judge(z) {
    const a = [], at = (k, s) => tr[k][ix(s)]; let hit = 0, vm = 1e9, sl = 0, ap = -9, aps = 0, b = null, thrS = null;
    for (let s = z.s0; s <= z.s1; s += T.DS) { hit = Math.max(hit, at('hit', s)); if (at('v', s) < vm) vm = at('v', s); sl = Math.max(sl, Math.abs(at('slip', s))); if (at('n', s) * z.sd > ap + .02) { ap = at('n', s) * z.sd; aps = s; } }
    if (z.brake !== null) for (let s = z.brake - 14; s <= z.s1; s += T.DS) if (at('brk', s) > .2) { b = s; break; }
    const t0 = at('t', z.s0), t1 = at('t', z.s1); if (t0 < 0 || t1 < 0) return null; const loss = t1 - t0 - z.dt, vo = at('v', z.s1), vi = at('v', z.s0);
    let msg; const miss = z.an - ap;
    if (hit > .8) msg = 'Торкнулися шин. ' + (vi > z.vin + .6 ? `Зайшли на ${kmh(vi)} км/год, а треба близько ${kmh(z.vin)}.` : 'Дивіться на вихід, а не на бар’єр, і повертайте плавніше.');
    else if (z.chic && sl <= .34) msg = loss < .15 ? 'Чисто пройшли шикану.' : vi > z.vin + 1 && vo < z.vout - .7 ? `Зайшли зашвидко (${kmh(vi)} замість ${kmh(z.vin)} км/год) і втратили на виході.` : vm < z.vmin - .8 ? `Занадто скинули: ${kmh(vm)} км/год, а шикана їдеться на ${kmh(z.vmin)}.` : 'Ведіть карт плавніше: чим пряміша хвиля між шинами, тим вища швидкість.';
    else if (sl > .34) msg = `Карт зірвало в занос. ${b !== null && b > z.s0 ? 'Закінчуйте гальмувати до повороту керма.' : 'Крутіть кермо м’якше й додавайте газ пізніше.'}`;
    else if (loss < .1) msg = 'Чисто, майже ідеально.';
    else if (z.brake !== null && b !== null && b < z.brake - 3.5 && loss > .08) msg = `Загальмували зарано, на ${f1(z.brake - b)} м раніше за ідеал.`;
    else if (vi > z.vin + 1 && miss > .5) msg = `Зайшли зашвидко: ${kmh(vi)} замість ${kmh(z.vin)} км/год. Через це карт не дістав до апекса.`;
    else if (miss > .7) msg = `Проїхали за ${f1(miss)} м від апекса. Притискайтеся ближче до шин ${z.sd > 0 ? 'праворуч' : 'ліворуч'}.`;
    else if (aps < z.ap - 4 && vo < z.vout - .5) msg = `Апекс зарано, на ${f1(z.ap - aps)} м. Почекайте з поворотом керма, тоді вихід буде ширшим.`;
    else if (vm < z.vmin - .8 && loss > .06) msg = `Занадто скинули: ${kmh(vm)} км/год, а карт тримає ${kmh(z.vmin)}.`;
    else if (vo < z.vout - .7) msg = `Повільний вихід: ${kmh(vo)} замість ${kmh(z.vout)} км/год. Раніше ставайте на газ.`;
    else msg = loss < .12 ? 'Чисто, майже ідеально.' : 'Добра лінія. Лишилося тримати вищу швидкість.';
    return { loss, msg, vi, vm, vo, b, miss, hit };
  }
  let vT = 0;
  function verdict(z, r) { res[z.id] = r; const v = $('verdict'); v.innerHTML = `<h3><span>${z.id}. ${z.name}</span><span>${r.loss >= 0 ? '+' : '−'}${f2(Math.abs(r.loss))} с</span></h3><p>${r.msg}</p>`; v.classList.add('on'); vT = 4.2; }
  /* ── підказка попереду ── */
  function cue(s, v) {
    const a = id.act, i = ix(s), el = $('cue'); let cls = 'gas', cmd = 'Газ', txt = ''; const look = Math.round((v * .9 + 4) / T.DS);
    const z = zones.find(q => { const d = (q.s1 - s + T.LEN) % T.LEN; return d < 60; }) || zones.reduce((m, q) => ((q.s1 - s + T.LEN) % T.LEN) < ((m.s1 - s + T.LEN) % T.LEN) ? q : m), d = (z.s0 - s + T.LEN) % T.LEN, inside = d > T.LEN / 2; const arrow = z.dir === 'П' ? 'праворуч' : 'ліворуч';
    if (a[i] === 2 && v > id.v[i] - 1) { cls = 'brake'; cmd = 'Гальмо'; }
    else { let k = 0; while (k < look && a[T.mod(i + k)] !== 2) k++; if (k < look && a[i] !== 2) { cls = 'brake'; cmd = `Гальмо через ${Math.max(1, Math.round(k * T.DS))} м`; } else if (v > id.v[i] + 1.4) { cls = 'brake'; cmd = 'Скиньте швидкість'; } else if (inside && a[i] !== 0) { cls = 'turn'; cmd = 'Тримайте ' + (z.dir === 'П' ? 'правіше' : 'лівіше'); } }
    const bl = z.chic && T.blocks.find(b => b.s > s - 1 && b.s - s < 13); if (bl && cls !== 'brake') { cls = 'turn'; cmd = bl.side < 0 ? 'Обʼїзд праворуч' : 'Обʼїзд ліворуч'; }
    txt = z.chic ? `${z.id}. ${z.name}` + (inside ? '' : ` через ${Math.round(d)} м`) : inside ? `${z.id}. ${z.name}` : `${z.id}. ${z.name}, ${arrow} через ${Math.round(d)} м`;
    el.className = 'cue ' + cls; $('cueCmd').textContent = cmd; $('cueTxt').textContent = txt;
  }
  /* ── кадр симуляції ── */
  function record(k, u) { const i = k.i; tr.v[i] = Math.hypot(k.vx, k.vy); tr.n[i] = k.n; tr.t[i] = total; tr.brk[i] = u.brake; tr.thr[i] = u.throttle; tr.slip[i] = k.vx > 3 ? k.slip : 0; tr.hit[i] = Math.max(k.hit, tr.hitAcc || 0); tr.hitAcc = 0; }
  const H = 1 / 240; let u = { steer: 0, throttle: 0, brake: 0 }, fast = null;
  function sim(dt) {
    acc += dt; while (acc >= H) {
      acc -= H; const s0 = kart.s, i0 = kart.i; u = auto ? F.pilot(kart, id, .95) : input(H); if (drillWait > 0) u = { steer: 0, throttle: 0, brake: .5, abs: true };
      kart.step(u, H); total += H; if (lapOn) lapT += H; if (kart.hit > .4) { thump(kart.hit); tr.hitAcc = Math.max(tr.hitAcc || 0, kart.hit); }
      if (kart.i !== i0) { let n = T.mod(kart.i - i0); if (n > N / 2) n = 0; const h = tr.hitAcc; for (let q = 1; q <= n; q++) { const sv = kart.i; kart.i = T.mod(i0 + q); tr.hitAcc = h; record(kart, u); kart.i = sv; } }
      const d = kart.s - s0; if (drillWait <= 0 && Math.abs(d) < 50) for (const z of zones) if (s0 < z.s1 && kart.s >= z.s1 && (!drill || z.id === drill.id)) { const r = judge(z); if (r) { verdict(z, r); if (drill) { drillWait = 3; vT = 9; } } }
      if (d < -300) cross(); else if (d > 300) { lapOn = false; }
      if (drillWait > 0 && (drillWait -= H) <= 0) return again();
    }
  }
  function cross() {
    if (drill) return; if (lapOn && lapT > 20) { lastTr = tr; lastTr.time = lapT; $('last').textContent = f2(lapT); if (!best || lapT < best) { best = lapT; $('best').textContent = f2(best); fast = tr; } laps.push(+lapT.toFixed(3)); }
    const old = tr; tr = newTrace(); for (let i = N - 80; i < N; i++) for (const k in tr) tr[k][i] = old[k][i]; lapT = 0; lapOn = true; clean = true;
  }
  const laps = []; let auto = false;
  /* ── камера ── */
  let camInit = true; const cp = W.up(0, 0, 0), cl = W.up(0, 0, 0);
  function camera(x, y, z, psi, v, dt) {
    const c = Math.cos(psi), s = Math.sin(psi); me.dr.visible = camMode !== 1 ; let p, l, fov = 66;
    if (camMode === 1) { p = W.up(x - c * .36, y + .97, z - s * .36); l = W.up(x + c * 4, y + .28, z + s * 4); fov = 80; }
    else if (camMode === 2) { p = W.up(x - c * 1, y + 26, z - s * 1); l = W.up(x + c * 4, y, z + s * 4); fov = 50; }
    else { p = W.up(x - c * 3.1, y + 1.5, z - s * 3.1); l = W.up(x + c * 4, y + .45, z + s * 4); fov = 66 + v * .6; }
    W.top(camMode === 2); W.S.fog.far = camMode === 2 ? 400 : 150; W.S.fog.near = camMode === 2 ? 200 : 45; W.cam.near = camMode === 2 ? 20 : .08;
    const k = camInit || camMode === 1 ? 1 : 1 - Math.exp(-dt * (camMode === 2 ? 6 : 9)); cp.lerp(p, k); cl.lerp(l, camInit || camMode === 1 ? 1 : 1 - Math.exp(-dt * 14)); camInit = false; W.cam.position.copy(cp); W.cam.lookAt(cl); if (Math.abs(W.cam.fov - fov) > .3 || camMode === 2) { W.cam.fov = fov; } W.cam.updateProjectionMatrix();
  }
  const pose = t => { t = ((t % id.time) + id.time) % id.time; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; id.t[m] <= t ? a = m : b = m; } const j = (a + 1) % N, f = (t - id.t[a]) / (id.t[a + 1] - id.t[a]), p = T.mod(a - 2), q = T.mod(a + 3); const h0 = Math.atan2(id.Z[T.mod(p + 4)] - id.Z[p], id.X[T.mod(p + 4)] - id.X[p]), h1 = Math.atan2(id.Z[q] - id.Z[T.mod(q - 4)], id.X[q] - id.X[T.mod(q - 4)]); return { i: a, s: (a + f) * T.DS, x: id.X[a] + (id.X[j] - id.X[a]) * f, z: id.Z[a] + (id.Z[j] - id.Z[a]) * f, y: T.y[a] + (T.y[j] - T.y[a]) * f, psi: h0 + T.wrap(h1 - h0) * f, v: id.v[a], k: id.kap[a], act: id.act[a] }; };
  /* ── мінікарта ── */
  const bb = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (let i = 0; i < N; i++) { bb.x0 = Math.min(bb.x0, T.x[i] - 5); bb.x1 = Math.max(bb.x1, T.x[i] + 5); bb.z0 = Math.min(bb.z0, T.z[i] - 5); bb.z1 = Math.max(bb.z1, T.z[i] + 5); }
  const mapper = (w, h, pad) => { const k = Math.min((w - 2 * pad) / (bb.x1 - bb.x0), (h - 2 * pad) / (bb.z1 - bb.z0)), ox = (w - k * (bb.x1 - bb.x0)) / 2, oy = (h - k * (bb.z1 - bb.z0)) / 2; const m = (x, z) => [ox + (x - bb.x0) * k, oy + (z - bb.z0) * k]; m.k = k; return m; };
  const cones = (g, m) => { g.fillStyle = '#ff6a45'; for (const b of T.stacks) { g.beginPath(); g.arc(...m(b.x, b.z), Math.max(1.6, .34 * m.k), 0, 7); g.fill(); } };
  function road(g, m, order) { g.lineCap = 'butt'; for (const pass of order || [0, 1]) for (const e of [1, 0]) { g.strokeStyle = e ? '#59606f' : pass ? '#4b4235' : '#30343f'; for (let i = 0; i < N; i++) { const hi = T.y[i] > .6 ? 1 : 0; if (hi !== pass) continue; const j = T.mod(i + 1), of = (T.wr[i] - T.wl[i]) / 2, sx = -Math.sin(T.psi[i]) * of, sz = Math.cos(T.psi[i]) * of; const dx = (T.x[j] - T.x[i]) * .4, dz = (T.z[j] - T.z[i]) * .4; g.lineWidth = (T.wl[i] + T.wr[i] + (e ? .7 : 0)) * m.k; g.beginPath(); g.moveTo(...m(T.x[i] + sx - dx, T.z[i] + sz - dz)); g.lineTo(...m(T.x[j] + sx + dx, T.z[j] + sz + dz)); g.stroke(); } } }
  const mini = $('mini'), mg = mini.getContext('2d'), mm = mapper(180, 600, 8), mb = document.createElement('canvas'); mb.width = 180; mb.height = 600; road(mb.getContext('2d'), mm); cones(mb.getContext('2d'), mm);
  function drawMini(p, g) { mg.clearRect(0, 0, 180, 600); mg.drawImage(mb, 0, 0); const dot = (q, c, r) => { const [x, y] = mm(q.x, q.z); mg.fillStyle = c; mg.strokeStyle = '#14161c'; mg.lineWidth = 3; mg.beginPath(); mg.arc(x, y, r, 0, 7); mg.fill(); mg.stroke(); }; if (g) dot(g, '#37a8ff', 7); dot(p, '#fff', 9); }
  /* ── звук ── */
  let ac, osc, gain, lp; function sound() { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); osc = ac.createOscillator(); osc.type = 'sawtooth'; const o2 = ac.createOscillator(); o2.type = 'square'; lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; gain = ac.createGain(); gain.gain.value = 0; osc.connect(lp); o2.connect(lp); lp.connect(gain); gain.connect(ac.destination); osc.start(); o2.start(); osc.o2 = o2; } ac.resume(); } catch (e) { } }
  function engine(v, th) { if (!ac) return; const f = 28 + v * 4.6 + th * 4; osc.frequency.setTargetAtTime(f, ac.currentTime, .05); osc.o2.frequency.setTargetAtTime(f / 2, ac.currentTime, .05); lp.frequency.setTargetAtTime(260 + v * 40 + th * 400, ac.currentTime, .05); gain.gain.setTargetAtTime($('oSnd').checked ? .035 + th * .04 : 0, ac.currentTime, .06); }
  function hush() { if (ac) gain.gain.setTargetAtTime(0, ac.currentTime, .05); }
  let lastTh = 0; function thump(v) { if (!ac || !$('oSnd').checked || ac.currentTime - lastTh < .2) return; lastTh = ac.currentTime; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(110, ac.currentTime); o.frequency.exponentialRampToValueAtTime(35, ac.currentTime + .15); g.gain.setValueAtTime(Math.min(.4, v * .08), ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .2); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .22); }
  /* ── головний цикл ── */
  let menuT = 0, fSum = 0, fN = 0;
  // якщо телефон не встигає, зменшуємо роздільність, а потім вимикаємо тіні
  function tune(ms) {
    if (document.hidden || mode === 'map' || !(ms > 0 && ms < 250)) return; fSum += ms; if (++fN < 90) return; const avg = fSum / fN; fSum = fN = 0; if (avg < 24) return;
    const r = W.R.getPixelRatio(); if (r > .8) { W.R.setPixelRatio(Math.max(.75, r * .8)); W.resize(); } else if (W.R.shadowMap.autoUpdate) W.noShadows();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); const raw = now - prev, dt = Math.min(.05, raw / 1000 || 0); prev = now; tune(raw); tick(dt); if (mode !== 'map') W.R.render(W.S, W.cam);
  }
  function tick(dt) {
    if (mode === 'map') return; if (mode === 'menu') { W.top(false); W.S.fog.near = 45; W.S.fog.far = 150; menuT += dt; const p = pose(menuT * .8 + 8); me.set(p.x, p.y, p.z, p.psi, Math.atan(p.k * 1.05), T.slope(p.i), p.v, dt); gh.G.visible = false; me.dr.visible = true; const a = p.psi + .5 + menuT * .22, e = innerWidth > 900 ? 1.1 : 0; W.cam.position.set(p.x - Math.cos(a) * 3.7, p.y + 1.35, p.z - Math.sin(a) * 3.7); W.cam.near = .08; W.cam.fov = 60; W.cam.updateProjectionMatrix(); W.cam.lookAt(p.x + Math.sin(a) * e, p.y + .55, p.z - Math.cos(a) * e); camInit = true; return; }
    if (vT > 0 && (vT -= dt) <= 0) $('verdict').classList.remove('on');
    let p, th, br;
    if (mode === 'show') {
      showT += dt * slow; p = pose(showT); gh.G.visible = false; th = p.act === 0 ? 1 : 0; br = p.act === 2 ? 1 : 0; me.set(p.x, p.y, p.z, p.psi, Math.atan(p.k * 1.05), T.slope(p.i), p.v, dt); camera(p.x, p.y, p.z, p.psi, p.v, dt); const lt = showT % id.time; $('lap').textContent = f2(lt); cue(p.s, p.v);
      const z = zones.find(q => { const s = p.s; const a = q.s0 - 9; return s >= a && s < q.s1; }); if (z && corner !== z.id) { corner = z.id; $('verdict').innerHTML = `<h3><span>${z.id}. ${z.name}</span></h3><p>${TIPS[z.id - 1]}</p>`; $('verdict').classList.add('on'); vT = 0; }
    } else {
      sim(dt); p = kart; th = u.throttle; br = u.brake; me.set(p.x, p.y, p.z, p.psi, p.steer, T.slope(p.i) * Math.cos(T.wrap(p.psi - T.psi[p.i])), p.vx, dt); camera(p.x, p.y, p.z, p.psi, p.vx, dt);
      let g = null; if (lapOn && $('oGhost').checked && !drill) { g = pose(Math.min(lapT, id.time * 3)); gh.G.visible = Math.hypot(g.x - p.x, g.z - p.z) > 1.6; gh.set(g.x, g.y, g.z, g.psi, Math.atan(g.k * 1.05), T.slope(g.i), g.v, dt); } else gh.G.visible = false; p.g = g;
      if (!drill && !lapOn) { $('lap').textContent = 'Прогрів'; $('delta').className = 'delta'; $('delta').textContent = `Відлік через ${Math.max(0, Math.ceil((T.LEN - p.s) / 10) * 10)} м`; } else if (!drill) { $('lap').textContent = f2(lapT); if (lapOn) { const d = lapT - id.t[p.i]; $('delta').textContent = (d >= 0 ? '+' : '−') + f2(Math.abs(d)) + ' до ідеалу'; $('delta').className = 'delta ' + (d > 0 ? 'p' : 'm'); } } else $('lap').textContent = drill.id + '. ' + drill.name;
      if (drillWait <= 0) cue(p.s, p.vx); const rel = Math.cos(T.wrap(p.psi - T.psi[p.i])); if (rel < -.3 && p.vx > 1) { $('cue').className = 'cue brake'; $('cueCmd').textContent = 'Не в той бік'; $('cueTxt').textContent = 'R — повернути на трасу'; }
      stuck = p.vx < .5 && u.throttle > .3 ? stuck + dt : 0; if (stuck > 1.5) { stuck = 0; recover(); }
    }
    const v = mode === 'show' ? p.v : p.vx; $('spd').textContent = kmh(v); $('spdI').textContent = mode === 'show' ? '' : `ідеал ${kmh(id.v[p.i])}`; $('pT').style.height = th * 100 + '%'; $('pB').style.height = br * 100 + '%'; engine(v, th); drawMini(p, p.g);
  }
  /* ── розбір ── */
  let sel = 0, bm; const big = $('big'), chart = $('chart');
  const COL = ['#58c36b', '#f0c23b', '#ff4a3d'];
  function fit(c) { const r = c.getBoundingClientRect(), d = devicePixelRatio || 1; c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d'); g.scale(d, d); return [g, r.width, r.height]; }
  function openMap(i) { setup(); hush(); mode = 'map'; $('menu').hidden = $('hud').hidden = true; $('map').hidden = false; if (i !== undefined) sel = i; drawMap(); }
  function drawMap() {
    const z = zones[sel], [g, w, h] = fit(big); bm = mapper(w, h, 18); road(g, bm); cones(g, bm);
    const path = (i0, i1, X, Zz) => { g.beginPath(); for (let q = i0; q <= i1; q++) { const i = T.mod(q); g[q === i0 ? 'moveTo' : 'lineTo'](...bm(X(i), Zz(i))); } g.stroke(); };
    for (const hi of [0, 1]) for (let i = 0; i < N; i++) { if ((T.y[i] > .6 ? 1 : 0) !== hi) continue; g.strokeStyle = COL[id.act[i]]; g.lineWidth = 3.2; path(i, i + 1, q => id.X[q], q => id.Z[q]); }
    if (lastTr) { g.strokeStyle = '#fff'; g.lineWidth = 1.6; path(0, N - 1, i => T.x[i] - Math.sin(T.psi[i]) * lastTr.n[i], i => T.z[i] + Math.cos(T.psi[i]) * lastTr.n[i]); }
    zones.forEach((q, j) => { const a = T.at(q.s + (q.id === 2 ? -3 : q.id === 4 ? 4 : 0), -q.sd * (T.HW + 2.1)), [x, y] = bm(a.x, a.z); g.fillStyle = j === sel ? '#f0c23b' : '#e6e2d8'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.fillStyle = '#14161c'; g.font = '700 13px "Sofia Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.id, x, y + 1); q.px = [x, y]; });
    const ap = T.at(z.ap, IdealLine[ix(z.ap)]), [ax, ay] = bm(ap.x, ap.z); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(ax, ay, 6, 0, 7); g.stroke();
    $('cName').textContent = `${z.id}. ${z.name}`; $('cTip').textContent = TIPS[sel];
    let me2 = null; if (lastTr) { const sv = tr; tr = lastTr; me2 = judge(z); tr = sv; } const row = (a, b, c) => `<tr><th>${a}</th><td>${b}</td>${me2 ? `<td>${c}</td>` : ''}</tr>`;
    const bi = z.brake === null ? 'не потрібне' : z.brake < z.ap ? `за ${Math.round(z.ap - z.brake)} м до апекса` : '—';
    $('cTab').innerHTML = `<thead><tr><th></th><th>Ідеал</th>${me2 ? '<th>Ваше останнє коло</th>' : ''}</tr></thead>` + row('Гальмування', bi, me2 && me2.b !== null ? (me2.b < z.ap ? `за ${Math.round(z.ap - me2.b)} м до апекса` : 'після апекса') : 'не гальмували') + row('На вході', kmh(z.vin) + ' км/год', me2 && kmh(me2.vi) + ' км/год') + row('Найменша швидкість', kmh(z.vmin) + ' км/год', me2 && kmh(me2.vm) + ' км/год') + row('На виході', kmh(z.vout) + ' км/год', me2 && kmh(me2.vo) + ' км/год') + row('Час у повороті', f2(z.dt) + ' с', me2 && f2(z.dt + me2.loss) + ' с');
    $('cList').innerHTML = zones.map((q, j) => `<li><button class="${j === sel ? 'on' : ''}" data-i="${j}">${q.id}. ${q.name}</button></li>`).join('');
    const [c, cw, chh] = fit(chart), X = i => 34 + i / N * (cw - 40), Y = v => chh - 20 - v * 3.6 / 62 * (chh - 34); c.font = '13px "Sofia Sans",sans-serif'; c.fillStyle = '#3a3a24'; c.fillRect(X(z.s0 / T.DS), 6, X(z.s1 / T.DS) - X(z.s0 / T.DS), chh - 26); for (const v of [20, 40, 60]) { c.strokeStyle = '#353944'; c.beginPath(); c.moveTo(34, Y(v / 3.6)); c.lineTo(cw - 6, Y(v / 3.6)); c.stroke(); c.fillStyle = '#cbc7bc'; c.fillText(v, 8, Y(v / 3.6) + 4); } c.fillText('Швидкість за коло, км/год', 34, chh - 4);
    c.lineWidth = 2.6; for (let i = 0; i < N - 1; i++) { c.strokeStyle = COL[id.act[i]]; c.beginPath(); c.moveTo(X(i), Y(id.v[i])); c.lineTo(X(i + 1.3), Y(id.v[i + 1])); c.stroke(); } if (lastTr) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < N; i++) c[i ? 'lineTo' : 'moveTo'](X(i), Y(lastTr.v[i])); c.stroke(); }
  }
  big.onclick = e => { const r = big.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = 0, d = 1e9; zones.forEach((q, j) => { const l = Math.hypot(q.px[0] - x, q.px[1] - y); if (l < d) { d = l; b = j; } }); if (d < 60) { sel = b; drawMap(); } };
  $('cList').onclick = e => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.i; drawMap(); document.querySelector('.right').scrollTop = 0; } }; addEventListener('resize', () => mode === 'map' && drawMap());
  $('mDrive').onclick = () => start('drive'); $('mShow').onclick = () => { corner = 0; start('show'); }; $('mMap').onclick = () => openMap(); $('mapBack').onclick = toMenu; $('cDrill').onclick = () => start('drive', zones[sel]);
  $('bMenu').onclick = () => drill ? openMap(drill.id - 1) : toMenu(); $('bCam').onclick = cycle; $('bReset').onclick = recover; $('bSlow').onclick = () => { slow = slow === 1 ? .5 : slow === .5 ? .25 : 1; $('bSlow').textContent = `Швидкість ${String(slow).replace('.', ',')}×`; };
  for (const q of ['oLine', 'oMu', 'oKg']) $(q).onchange = setup;
  setup();
  window.SIM = { tick, get kart() { return kart; }, get mode() { return mode; }, get zones() { return zones; }, get res() { return res; }, laps, set auto(v) { auto = v; }, keys, run(t) { for (let i = 0; i < t * 60; i++) tick(1 / 60); W.R.render(W.S, W.cam); }, cam(n) { camMode = n; camInit = true; }, info: () => W.R.info.render, idealTime: () => id.time };
  requestAnimationFrame(frame);
})();
