'use strict';
/* ===== 🏎️ Gran Premio 3D =====
   Carretera pseudo-3D (curvas y lomas) adaptada de "javascript-racer" de Jake Gordon
   (https://github.com/jakesgordon/javascript-racer, licencia MIT; ver licenses/javascript-racer-LICENSE.txt).
   De ese proyecto se adapta la técnica y el código de proyección/segmentos de la carretera; los carros,
   paisajes y efectos se dibujan aquí por código (no se usa ninguna imagen ni música del proyecto original). */
const R3 = {
  limit: (v, a, b) => Math.max(a, Math.min(v, b)), lerp: (a, b, p) => a + (b - a) * p,
  easeIn: (a, b, p) => a + (b - a) * p * p, easeInOut: (a, b, p) => a + (b - a) * ((-Math.cos(p * Math.PI) / 2) + .5),
  fog: (d, dens) => 1 / Math.pow(Math.E, d * d * dens),
  overlap(x1, w1, x2, w2, pct) { const h = (pct || 1) / 2; return !((x1 + w1 * h) < (x2 - w2 * h) || (x1 - w1 * h) > (x2 + w2 * h)); },
  project(p, cx, cy, cz, depth, W, H, roadW) { p.cam.x = (p.world.x || 0) - cx; p.cam.y = (p.world.y || 0) - cy; p.cam.z = (p.world.z || 0) - cz; p.scr.scale = depth / p.cam.z; p.scr.x = Math.round(W / 2 + p.scr.scale * p.cam.x * W / 2); p.scr.y = Math.round(H / 2 - p.scr.scale * p.cam.y * H / 2); p.scr.w = Math.round(p.scr.scale * roadW * W / 2); }
};
function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill(); }
/* Carro visto desde atrás, dibujado por código con el color (y número) de cada carrito */
function drawRear(ctx, x, y, w, c, o) {
  o = o || {}; const h = HINTS[c.id] || {}, col = h.col || COLORS[c.color] || '#e53935', dk = shade(col, -.4), lt = shade(col, .35), ht = w * .62, tilt = o.tilt || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt * .06);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, w * .56, w * .09, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#15171f'; const ww = w * .17, wh = ht * .36; ctx.fillRect(-w * .5, -wh, ww, wh); ctx.fillRect(w * .5 - ww, -wh, ww, wh);
  const g = ctx.createLinearGradient(0, -ht, 0, 0); g.addColorStop(0, lt); g.addColorStop(.5, col); g.addColorStop(1, dk);
  const body = (x0, y0, bw, bh, r) => { ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.lineTo(x0 + bw - r, y0); ctx.quadraticCurveTo(x0 + bw, y0, x0 + bw, y0 + r); ctx.lineTo(x0 + bw, y0 + bh); ctx.lineTo(x0, y0 + bh); ctx.lineTo(x0, y0 + r); ctx.quadraticCurveTo(x0, y0, x0 + r, y0); ctx.closePath(); };
  ctx.fillStyle = g; body(-w * .44, -ht * .66, w * .88, ht * .56, w * .1); ctx.fill(); ctx.strokeStyle = dk; ctx.lineWidth = Math.max(1, w * .02); ctx.stroke();
  ctx.fillStyle = g; body(-w * .31 + tilt * w * .03, -ht, w * .62, ht * .4, w * .12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = h.win || '#9fd8ff'; body(-w * .25 + tilt * w * .03, -ht * .93, w * .5, ht * .26, w * .08); ctx.fill();
  if (h.deco === 'stripe' || h.deco === 'num') { ctx.fillStyle = h.c2 || '#fff'; ctx.fillRect(-w * .07, -ht * .66, w * .14, ht * .56); }
  ctx.fillStyle = '#ff3b30'; ctx.fillRect(-w * .4, -ht * .5, w * .16, ht * .12); ctx.fillRect(w * .24, -ht * .5, w * .16, ht * .12);
  if (o.brake) { ctx.fillStyle = 'rgba(255,80,60,.55)'; ctx.beginPath(); ctx.arc(-w * .32, -ht * .44, w * .12, 0, 6.283); ctx.arc(w * .32, -ht * .44, w * .12, 0, 6.283); ctx.fill(); }
  ctx.fillStyle = '#2b2f3a'; ctx.fillRect(-w * .4, -ht * .2, w * .8, ht * .1);
  if (h.n != null && w > 26) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -ht * .4, w * .11, 0, 6.283); ctx.fill(); ctx.fillStyle = '#14213d'; ctx.font = `700 ${Math.round(w * .13)}px Fredoka,sans-serif`; ctx.textAlign = 'center'; ctx.fillText(h.n, 0, -ht * .4 + w * .045); }
  if (c.tipo === 'sport' || c.tipo === 'f1' || c.tipo === 'fantasy') { ctx.fillStyle = dk; ctx.fillRect(-w * .46, -ht * .78, w * .92, ht * .07); ctx.fillRect(-w * .36, -ht * .78, w * .04, ht * .14); ctx.fillRect(w * .32, -ht * .78, w * .04, ht * .14); }
  ctx.restore();
}
function race3dGame() {
  const me = selCar(), pool = shuffle(cars().filter(c => c.id !== me.id && !['boat', 'jet'].includes(c.tipo))).slice(0, 7);
  openStage('🏎️ Gran Premio 3D', body => {
    body.innerHTML = `<div class="row" style="justify-content:center"><span class="pill" id="g3pos">🏁 8º</span><span class="pill" id="g3star">⭐ 0</span><span class="pill" id="g3kmh">0 km/h</span></div><div class="semaforo" id="sem"><i></i><i></i><i></i></div><canvas class="cv" id="cv" width="640" height="400"></canvas><div class="prog" style="width:100%;max-width:760px"><i id="g3prog" style="width:0"></i></div><div class="row" style="width:100%;max-width:760px"><button class="bigbtn grow" id="bL" style="font-size:36px;padding:16px">◀</button><button class="bigbtn grow" id="bR" style="font-size:36px;padding:16px">▶</button></div><div class="hint">El carro acelera solo. Gira con ◀ ▶, pasa a los demás, agarra ⭐ y pisa ⚡ para el turbo</div>`;
    const cv = $('#cv'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, lamps = $$('#sem i'), parts = mkParts(), eng = engine();
    const segLen = 200, rumble = 3, roadW = 2000, lanes = 3, camH = 1000, drawDist = 110, fogDens = 4, camDepth = 1 / Math.tan(50 * Math.PI / 180), playerZ = camH * camDepth, maxSpeed = segLen * 52, accel = maxSpeed / 4, offDecel = -maxSpeed / 2, offLimit = maxSpeed * .55, centrifugal = .13, CARW = 620, pW = CARW / roadW;
    const CL = { L: { road: '#6b6f7a', grass: '#3fae4a', rumble: '#e5383b', lane: '#f4f4f4' }, D: { road: '#666a75', grass: '#39a144', rumble: '#f4f4f4' }, F: { road: '#fff', grass: '#fff', rumble: '#fff' }, F2: { road: '#111', grass: '#111', rumble: '#111' } };
    let segs = [], trackLen = 0, position = 0, speed = 0, px = 0, left = false, right = false, state = 'count', raf, last = 0, dead = false, time = 0, stars = 0, traveled = 0, shake = 0, hillOff = 0, skyOff = 0, bumpT = 0, boostT = 0;
    const lastY = () => segs.length ? segs[segs.length - 1].p2.world.y : 0;
    function addSeg(curve, y) { const n = segs.length; segs.push({ index: n, p1: { world: { y: lastY(), z: n * segLen }, cam: {}, scr: {} }, p2: { world: { y, z: (n + 1) * segLen }, cam: {}, scr: {} }, curve, color: Math.floor(n / rumble) % 2 ? CL.D : CL.L, items: [], clip: 0 }); }
    function addRoad(en, ho, le, curve, y) { const sy = lastY(), ey = sy + (y || 0) * segLen, tot = en + ho + le; for (let n = 0; n < en; n++) addSeg(R3.easeIn(0, curve, n / en), R3.easeInOut(sy, ey, n / tot)); for (let n = 0; n < ho; n++) addSeg(curve, R3.easeInOut(sy, ey, (en + n) / tot)); for (let n = 0; n < le; n++) addSeg(R3.easeInOut(curve, 0, n / le), R3.easeInOut(sy, ey, (en + ho + n) / tot)); }
    // pista: rectas, lomas y curvas suaves pensadas para un niño pequeño (≈ 50 s)
    addRoad(20, 20, 20, 0, 0); addRoad(25, 25, 25, 0, 20); addRoad(40, 40, 40, 2, 10); addRoad(25, 25, 25, 0, -20); addRoad(50, 50, 50, -3, 20); addRoad(25, 25, 25, 0, 0);
    addRoad(40, 40, 40, 3, -15); addRoad(30, 30, 30, 0, 30); addRoad(50, 50, 50, -2, -20); addRoad(40, 40, 40, 4, 10); addRoad(30, 30, 30, 0, 0); addRoad(60, 60, 60, -2, -lastY() / segLen);
    const NS = segs.length; trackLen = NS * segLen; const find = z => segs[Math.floor(z / segLen) % NS];
    for (let n = 0; n < 6; n++) segs[NS - 1 - n].color = n % 2 ? CL.F : CL.F2;
    for (let n = 30; n < NS - 20; n += 9) { const s = segs[n], r = hash(n * 7 + 3) % 10; s.items.push({ kind: r < 6 ? 'tree' : r < 8 ? 'bush' : 'sign', off: (hash(n) % 2 ? 1 : -1) * (1.35 + (hash(n * 3) % 10) / 14) }); }
    for (let n = 60; n < NS - 30; n += 22) segs[n].items.push({ kind: 'star', off: [-.62, 0, .62][hash(n * 5) % 3] });
    for (let n = 150; n < NS - 80; n += 190) segs[n].items.push({ kind: 'bolt', off: [-.62, 0, .62][hash(n * 11) % 3] });
    const rivals = pool.map((c, i) => ({ c, off: [-.62, 0, .62][i % 3], z: (26 + i * 34) * segLen, speed: maxSpeed * Math.min(.92, (.5 + (stats(c).sp * .03) + (i % 3) * .05) * DK()), dist: (26 + i * 34) * segLen, bob: i }));
    function update(dt) {
      const ps = find(position + playerZ), sp = speed / maxSpeed, dx = dt * 1.8 * Math.max(.25, sp);
      position += dt * speed; traveled += dt * speed; if (position >= trackLen) position -= trackLen;
      hillOff += ps.curve * sp * dt * .12; skyOff += ps.curve * sp * dt * .04;
      if (left) px -= dx; else if (right) px += dx;
      px -= dx * sp * ps.curve * centrifugal;
      boostT = Math.max(0, boostT - dt); speed += accel * dt * (boostT > 0 ? 3 : 1); if ((px < -1 || px > 1) && speed > offLimit) { speed += offDecel * dt * .9; if (Math.random() < .5) parts.add({ x: W / 2 + rnd(-40, 40), y: H - 40, vx: rnd(-60, 60), vy: rnd(-60, -10), life: .5, t: .5, col: '#8d6e4a', size: 6, grow: 1, a: .6 }); }
      px = R3.limit(px, -1.25, 1.25); speed = R3.limit(speed, 0, maxSpeed * (boostT > 0 ? 1.3 : 1)); bumpT = Math.max(0, bumpT - dt);
      rivals.forEach(r => { r.z += dt * r.speed; r.dist += dt * r.speed; if (r.z >= trackLen) r.z -= trackLen; const rs = find(r.z); if (rs === ps || rs.index === (ps.index + 1) % NS) { if (speed > r.speed && R3.overlap(px, pW, r.off, pW, .85) && bumpT <= 0 && boostT > 0) { bumpT = .4; parts.burst(W / 2, H - 90, 12, FLAME, 240, .4, 5); sfx.star(); px += (px >= r.off ? .4 : -.4); } else if (speed > r.speed && R3.overlap(px, pW, r.off, pW, .85) && bumpT <= 0) { speed = r.speed * .8; bumpT = .6; shake = 6; sfx.hit(); parts.burst(W / 2, H - 90, 16, ['#fff', '#ffd400', '#ff9a00'], 220, .5, 5); px += (px >= r.off ? .34 : -.34); } } });
      ps.items.forEach(it => { if (it.kind === 'bolt' && !it.taken && R3.overlap(px, pW, it.off, .4, 1)) { it.taken = true; boostT = 2.6; shake = 5; beep(180, .5, 'sawtooth', .08, 700); say('¡Turbo!'); } if (it.kind === 'star' && !it.taken && R3.overlap(px, pW, it.off, .34, 1)) { it.taken = true; stars++; sfx.star(); parts.burst(W / 2 + (it.off - px) * 60, H - 110, 14, ['#ffd400', '#fff3a0', '#fff'], 200, .5, 5); } });
      eng.set(.15 + sp * .85);
      if (traveled >= trackLen - playerZ) finish();
    }
    function hills(yBase, amp, col, off, k) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 16) { const a = (x / W + off) * 6.283 * k; ctx.lineTo(x, yBase - Math.sin(a) * amp - Math.sin(a * 2.3 + 1) * amp * .5); } ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); }
    function drawItem(it, x, y, sc, clip) {
      const s = sc * W / 2; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clip); ctx.clip();
      if (it.kind === 'tree') { const w = s * 900, h = w * 1.5; ctx.fillStyle = '#6d4c41'; ctx.fillRect(x - w * .07, y - h * .4, w * .14, h * .4); ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(x, y - h * .62, w * .42, 0, 6.283); ctx.fill(); ctx.fillStyle = '#43a047'; ctx.beginPath(); ctx.arc(x - w * .12, y - h * .72, w * .24, 0, 6.283); ctx.fill(); }
      else if (it.kind === 'bush') { const w = s * 600; ctx.fillStyle = '#388e3c'; ctx.beginPath(); ctx.arc(x - w * .2, y - w * .2, w * .26, 0, 6.283); ctx.arc(x + w * .15, y - w * .24, w * .3, 0, 6.283); ctx.fill(); }
      else if (it.kind === 'sign') { const w = s * 1100, h = w * .5; ctx.fillStyle = '#6b7488'; ctx.fillRect(x - w * .36, y - h * .9, w * .05, h * .9); ctx.fillRect(x + w * .31, y - h * .9, w * .05, h * .9); ctx.fillStyle = '#ffd400'; ctx.fillRect(x - w * .5, y - h * 1.7, w, h * .85); ctx.strokeStyle = '#14213d'; ctx.lineWidth = Math.max(1, w * .02); ctx.strokeRect(x - w * .5, y - h * 1.7, w, h * .85); if (w > 40) { ctx.fillStyle = '#e5383b'; ctx.font = `italic 700 ${Math.round(h * .42)}px "Racing Sans One",Fredoka,sans-serif`; ctx.textAlign = 'center'; ctx.fillText('¡VAMOS!', x, y - h * 1.13); } }
      else if (it.kind === 'bolt' && !it.taken) { const w = s * 520; ctx.fillStyle = 'rgba(90,200,250,.45)'; ctx.beginPath(); ctx.ellipse(x, y - w * .05, w * .7, w * .16, 0, 0, 6.283); ctx.fill(); ctx.font = `${Math.max(6, Math.round(w))}px serif`; ctx.textAlign = 'center'; ctx.shadowColor = '#5ac8fa'; ctx.shadowBlur = 14; ctx.fillText('⚡', x, y - w * .2); }
      else if (it.kind === 'star' && !it.taken) { const w = s * 420; ctx.font = `${Math.max(6, Math.round(w))}px serif`; ctx.textAlign = 'center'; ctx.shadowColor = '#ffd400'; ctx.shadowBlur = 12; ctx.fillText('⭐', x, y - w * .25 - Math.abs(Math.sin(time * 5)) * w * .2); }
      ctx.restore();
    }
    function render(dt) {
      const base = find(position), bp = (position % segLen) / segLen, ps = find(position + playerZ), pp = ((position + playerZ) % segLen) / segLen, pY = R3.lerp(ps.p1.world.y, ps.p2.world.y, pp);
      let maxy = H, x = 0, dx = -(base.curve * bp);
      ctx.save(); if (shake > 0) ctx.translate(rnd(-shake, shake), rnd(-shake, shake));
      const sky = ctx.createLinearGradient(0, 0, 0, H * .6); sky.addColorStop(0, '#3fa9ff'); sky.addColorStop(1, '#d6f0ff'); ctx.fillStyle = sky; ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(W * .78 - skyOff * W, 60, 30, 0, 6.283); ctx.fill();
      const lift = pY * .004; hills(H * .5 + lift, 34, '#8fc7e8', skyOff * .5, 1.5); hills(H * .56 + lift, 26, '#5fae6a', hillOff, 2.5);
      const perSeg = {}; rivals.forEach(r => { const i = find(r.z).index; (perSeg[i] = perSeg[i] || []).push(r); });
      for (let n = 0; n < drawDist; n++) {
        const s = segs[(base.index + n) % NS], looped = s.index < base.index; s.fogv = R3.fog(n / drawDist, fogDens); s.clip = maxy;
        R3.project(s.p1, px * roadW - x, pY + camH, position - (looped ? trackLen : 0), camDepth, W, H, roadW); R3.project(s.p2, px * roadW - x - dx, pY + camH, position - (looped ? trackLen : 0), camDepth, W, H, roadW);
        x += dx; dx += s.curve;
        if (s.p1.cam.z <= camDepth || s.p2.scr.y >= s.p1.scr.y || s.p2.scr.y >= maxy) continue;
        const a = s.p1.scr, b = s.p2.scr, c = s.color, r1 = a.w / Math.max(6, 2 * lanes), r2 = b.w / Math.max(6, 2 * lanes);
        ctx.fillStyle = c.grass; ctx.fillRect(0, b.y, W, a.y - b.y);
        poly(ctx, a.x - a.w - r1, a.y, a.x - a.w, a.y, b.x - b.w, b.y, b.x - b.w - r2, b.y, c.rumble); poly(ctx, a.x + a.w + r1, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x + b.w + r2, b.y, c.rumble); poly(ctx, a.x - a.w, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x - b.w, b.y, c.road);
        if (c.lane) { const l1 = a.w / 32, l2 = b.w / 32, lw1 = a.w * 2 / lanes, lw2 = b.w * 2 / lanes; let lx1 = a.x - a.w + lw1, lx2 = b.x - b.w + lw2; for (let l = 1; l < lanes; lx1 += lw1, lx2 += lw2, l++) poly(ctx, lx1 - l1 / 2, a.y, lx1 + l1 / 2, a.y, lx2 + l2 / 2, b.y, lx2 - l2 / 2, b.y, c.lane); }
        if (s.fogv < 1) { ctx.globalAlpha = 1 - s.fogv; ctx.fillStyle = '#d6f0ff'; ctx.fillRect(0, b.y, W, a.y - b.y); ctx.globalAlpha = 1; }
        maxy = b.y;
      }
      for (let n = drawDist - 1; n > 0; n--) {
        const s = segs[(base.index + n) % NS]; if (!s.p1.scr.scale || s.p1.cam.z <= camDepth) continue;
        s.items.forEach(it => drawItem(it, s.p1.scr.x + s.p1.scr.scale * it.off * roadW * W / 2, s.p1.scr.y, s.p1.scr.scale, s.clip));
        (perSeg[s.index] || []).forEach(r => { const p = (r.z % segLen) / segLen, sc = R3.lerp(s.p1.scr.scale, s.p2.scr.scale, p), cx = R3.lerp(s.p1.scr.x, s.p2.scr.x, p) + sc * r.off * roadW * W / 2, cy = R3.lerp(s.p1.scr.y, s.p2.scr.y, p), w = sc * CARW * W / 2; if (w < 3) return; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, s.clip); ctx.clip(); drawRear(ctx, cx, cy, w, r.c, { tilt: R3.limit(s.curve * .4, -1, 1) }); ctx.restore(); });
      }
      const sp = speed / maxSpeed, pw = camDepth / playerZ * CARW * W / 2, py = H / 2 - camDepth / playerZ * R3.lerp(ps.p1.cam.y, ps.p2.cam.y, pp) * H / 2, bounce = Math.sin(time * 34) * 1.4 * sp;
      if (sp > .7) { ctx.strokeStyle = `rgba(255,255,255,${(sp - .65) * .7})`; ctx.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = (i * 137 + time * 400) % 360 * Math.PI / 180, r0 = 150 + (i * 53 + time * 600) % 160; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, H * .45 + Math.sin(a) * r0 * .6); ctx.lineTo(W / 2 + Math.cos(a) * (r0 + 40), H * .45 + Math.sin(a) * (r0 + 40) * .6); ctx.stroke(); } }
      if (state === 'go' && Math.random() < .6) parts.add({ x: W / 2 + rnd(-pw * .3, pw * .3), y: py - 6, vx: rnd(-30, 30), vy: rnd(-30, -5), life: .4, t: .4, col: '#e8edf5', size: 5, grow: 1, a: .4 });
      if (boostT > 0) for (let q = 0; q < 3; q++) parts.add({ x: W / 2 + rnd(-pw * .3, pw * .3), y: py - 4, vx: rnd(-40, 40), vy: rnd(40, 160), life: .3, t: .3, col: FLAME[Math.floor(Math.random() * 5)], size: 9 });
      drawRear(ctx, W / 2, py + bounce, pw, me, { tilt: left ? -1 : right ? 1 : 0, brake: bumpT > 0 });
      parts.step(ctx, dt); ctx.restore();
      const place = 1 + rivals.filter(r => r.dist > traveled + playerZ).length; $('#g3pos').textContent = '🏁 ' + place + 'º'; $('#g3star').textContent = '⭐ ' + stars; $('#g3kmh').textContent = Math.round(sp * 240) + ' km/h' + (boostT > 0 ? ' 🔥' : ''); $('#g3prog').style.width = Math.min(100, traveled / trackLen * 100) + '%';
    }
    function finish() {
      if (state === 'done') return; state = 'done'; eng.stop(); const place = clamp(1 + rivals.filter(r => r.dist > traveled + playerZ).length, 1, 8);
      S.st.races++; if (place === 1) S.st.wins++; if (!S.st.g3Best || place < S.st.g3Best) S.st.g3Best = place; const coins = Math.max(2, 14 - place * 2) + stars, med = place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🏁';
      if (place === 1) { sfx.win(); confetti(160); say('¡Ganaste el Gran Premio! ¡Campeón!'); } else { sfx.ok(); say(`¡Llegaste en el lugar ${place}! ¡Muy bien!`); }
      award(coins, coins + 3); setTimeout(() => resultCard(body, { medal: med, title: place === 1 ? '¡Primer lugar!' : `Lugar ${place}`, text: `Agarraste ${stars} estrellas en ${Math.round(time)} segundos.`, coins, again: race3dGame }), 700);
    }
    function loop(ts) {
      if (dead) return; const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; shake = Math.max(0, shake - dt * 20);
      if (state === 'go') { time += dt; update(dt); } else if (state === 'done') { speed = Math.max(0, speed - maxSpeed * dt); position = (position + speed * dt) % trackLen; }
      render(dt); raf = requestAnimationFrame(loop);
    }
    const hold = (el, on, off) => { el.addEventListener('pointerdown', e => { e.preventDefault(); on(); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => el.addEventListener(k, off)); };
    hold($('#bL'), () => left = true, () => left = false); hold($('#bR'), () => right = true, () => right = false);
    hold(cv, () => { }, () => { left = right = false; }); cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2) left = true; else right = true; });
    const kd = e => { if (e.key === 'ArrowLeft' || e.key === 'a') { left = true; e.preventDefault(); } if (e.key === 'ArrowRight' || e.key === 'd') { right = true; e.preventDefault(); } }, ku = e => { if (e.key === 'ArrowLeft' || e.key === 'a') left = false; if (e.key === 'ArrowRight' || e.key === 'd') right = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    say('¡Listos! ¡Preparados!'); let n = 0;
    const seq = setInterval(() => { if (n < 3) { lamps[n].className = 'r'; sfx.count(); n++; } else { clearInterval(seq); lamps.forEach(l => l.className = 'g'); sfx.go(); say('¡Ya!'); state = 'go'; setTimeout(() => { const s = $('#sem'); if (s) s.style.display = 'none'; }, 900); } }, 800);
    raf = requestAnimationFrame(loop);
    return () => { dead = true; eng.stop(); cancelAnimationFrame(raf); clearInterval(seq); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  });
}
ACTS.game = t => { sfx.tap(); ({ race: raceGame, run: runGame, find: findGame, mem: memGame, race3d: race3dGame })[t.dataset.v](); };
const _viewJugar = viewJugar;
viewJugar = function () { return _viewJugar().replace('<button class="gcard" data-act="game" data-v="race"', '<button class="gcard" data-act="game" data-v="race3d" style="background:linear-gradient(160deg,#14213d,#0a4bd6 60%,#ff6a00);grid-column:1/-1"><span class="e">🏎️</span><h3>Gran Premio 3D</h3><small>¡Maneja en la pista, pasa a todos y agarra estrellas!</small></button><button class="gcard" data-act="game" data-v="race"'); };

/* ===== 🔎 Leer la base del carro: referencia exacta con una foto de cerca ===== */
const _openCarB = openCar;
openCar = function (id) {
  _openCarB(id); const c = CUR, b = $('#shBody'); if (!c || !b || c.conf === 'alta') return;
  const h = [...$$('#shBody h2.sec')].find(x => /Ficha de coleccionista/.test(x.textContent)); if (!h) return;
  h.insertAdjacentHTML('afterend', `<div class="card" style="padding:12px;margin-bottom:10px;background:#fff6d6"><b>🔎 Confirmar la referencia exacta</b><p class="sub" style="margin:4px 0 8px">Voltea el carrito y toma una foto de cerca de la base (donde vienen grabados el nombre y el año). La IA lee el texto y completa la ficha.</p><label class="btn sm orange">📸 Foto de la base<input type="file" accept="image/*" id="baseFile" class="sr"></label><div id="baseOut" style="margin-top:8px"></div></div>`);
};
document.addEventListener('change', async e => {
  if (e.target.id !== 'baseFile' || !e.target.files[0]) return; const c = CUR, out = $('#baseOut'), f = e.target.files[0]; e.target.value = '';
  if (!aiReady()) { out.innerHTML = '<div class="light y" style="font-size:14px">🔌 La IA no está disponible en esta vista. Puedes escribir el nombre con ✏️ Editar ficha.</div>'; return; }
  out.innerHTML = '<span class="spin"></span> <b>Leyendo la base…</b>';
  try {
    const im = await fileToImage(f), { blob } = await imgToBlob(im, 1600);
    const v = await aiJson(`Esta foto muestra la BASE (parte de abajo) de un carrito de juguete die-cast. Lee SOLO el texto grabado o impreso que realmente se vea. ${JSON_HINT}
Formato: {"legible":true|false,"marca":"Hot Wheels|Matchbox|Disney Pixar Cars (Mattel)|Die-Cast / Otros|Juguete Plástico o null","casting":"nombre del modelo tal como está escrito en la base, o null","anio":"año de copyright grabado (ej. 2016) o null","codigo":"código de fábrica o de producción si se ve (ej. una letra y dos números, o un código tipo ABC12) o null","pais":"país de fabricación si se lee o null","texto":"todo el texto que alcanzas a leer, tal cual"}
No adivines ni completes con lo que crees que debería decir: si un dato no se lee, pon null. Si no es la base de un carrito o no se lee nada, pon "legible":false.`, blob);
    if (!v || !v.legible || (!v.casting && !v.anio && !v.codigo)) { out.innerHTML = '<div class="light y" style="font-size:14px">🤔 No alcancé a leer el texto. Prueba con más luz, más cerca y sin reflejos.</div>'; return; }
    window._base = v; const row = (k, val) => val ? `<tr><td>${k}</td><td><b>${esc(val)}</b></td></tr>` : '';
    out.innerHTML = `<table class="sp">${row('Modelo', v.casting)}${row('Año en la base', v.anio)}${row('Código', v.codigo)}${row('Marca', v.marca)}${row('Hecho en', v.pais)}</table><p class="sub" style="margin:6px 2px">Texto leído: “${esc(String(v.texto || '').slice(0, 160))}”. El año de la base es el del molde, no siempre el del empaque.</p><button class="btn sm green" data-act="baseSave">✅ Guardar en la ficha</button>`;
  } catch (er) { aiError(out, er); }
});
ACTS.baseSave = () => {
  const c = CUR, v = window._base; if (!c || !v) return; const p = { conf: 'alta', verificado: true };
  if (v.casting) { p.casting = v.casting; p.busqueda = `${v.marca || c.marca} ${v.casting}${v.anio ? ' ' + v.anio : ''}`; } if (v.codigo || v.anio) p.codigo = [v.codigo, v.anio ? '© ' + v.anio : ''].filter(Boolean).join(' · '); if (v.marca && BRANDS.includes(v.marca)) p.marca = v.marca;
  if (c.custom) { const i = S.custom.findIndex(x => x.id === c.id); S.custom[i] = { ...S.custom[i], ...p }; } else S.edits[c.id] = { ...(S.edits[c.id] || {}), ...p };
  save(); sfx.win(); confetti(60); award(3, 3); toast('✅ Referencia confirmada'); openCar(c.id); render();
};
