'use strict';
/* ===== v3: juegos con más efectos (partículas, parallax, turbo, sonido de motor) y generador de nombre en llamas ===== */
function engine() {
  if (!S.sound) return { set() { }, stop() { } };
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); o.start(); o2.start();
    return { set(k) { const t = AC.currentTime, hz = 55 + k * 120; o.frequency.setTargetAtTime(hz, t, .08); o2.frequency.setTargetAtTime(hz * .5, t, .08); f.frequency.setTargetAtTime(350 + k * 900, t, .1); g.gain.setTargetAtTime(.018 + k * .03, t, .1); }, stop() { try { g.gain.setTargetAtTime(0, AC.currentTime, .05); setTimeout(() => { o.stop(); o2.stop(); }, 300); } catch (e) { } } };
  } catch (e) { return { set() { }, stop() { } }; }
}
function mkParts() {
  const P = [];
  return {
    add(o) { if (P.length < 320) P.push(o); },
    burst(x, y, n, col, sp = 160, life = .6, size = 5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.3 + Math.random()); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, t: life, col: Array.isArray(col) ? col[i % col.length] : col, size: size * (.5 + Math.random()), g: 0 }); } },
    step(ctx, dt) { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t -= dt; if (p.t <= 0) { P.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; const k = p.t / p.life; ctx.globalAlpha = Math.min(1, k * 1.4) * (p.a || 1); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.grow ? (1.6 - k) : k), 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1; }
  };
}
const FLAME = ['#fff3a0', '#ffd400', '#ff9a00', '#ff5a00', '#e5383b'];

/* ---------------- 🏁 CARRERA v2 ---------------- */
raceGame = function () {
  const me = selCar(), rivals = shuffle(cars().filter(c => c.id !== me.id && c.tipo !== 'boat')).slice(0, 3), racers = [me, ...rivals];
  const lanes = racers.map((c, i) => ({ c, i, pos: 0, v: 0, fin: 0, t: 0, tgt: 0, bob: Math.random() * 6 }));
  openStage('🏁 ¡Carrera!', body => {
    body.innerHTML = `<div class="semaforo" id="sem"><i></i><i></i><i></i></div><canvas class="cv" id="cv" width="760" height="430"></canvas><div class="turbo"><span>🔥 TURBO</span><div class="tb"><i id="tbar"></i></div></div><button class="bigbtn" id="goBtn" disabled>¡ACELERA!</button><div class="hint" id="hint">Cuando se ponga verde: ¡toca muy rápido! Llena el TURBO 🔥</div>`;
    const cv = $('#cv'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, TOP = 86, LH = (H - TOP) / 4, lamps = $$('#sem i'), parts = mkParts(), eng = engine();
    let state = 'ready', raf, last = 0, scroll = 0, order = [], dead = false, shake = 0, turbo = 0, boost = 0, time = 0;
    const st0 = lanes.map(l => stats(l.c)), impulse = 6.5 + st0[0].sp * 1.5;
    const clouds = Array.from({ length: 5 }, (_, i) => ({ x: i * 190 + Math.random() * 80, y: 10 + Math.random() * 28, s: .7 + Math.random() * .6 }));
    const carX = l => 16 + (W - 16 - 116 - 44) * (l.pos / 100);
    function scenery() {
      const g = ctx.createLinearGradient(0, 0, 0, TOP); g.addColorStop(0, '#59b7ff'); g.addColorStop(1, '#d9f1ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, TOP);
      ctx.fillStyle = '#fff'; clouds.forEach(c => { const x = ((c.x - scroll * .04) % (W + 160) + W + 160) % (W + 160) - 80; ctx.globalAlpha = .9; ctx.beginPath(); ctx.ellipse(x, c.y, 34 * c.s, 12 * c.s, 0, 0, 6.283); ctx.ellipse(x + 22 * c.s, c.y - 8 * c.s, 22 * c.s, 12 * c.s, 0, 0, 6.283); ctx.fill(); }); ctx.globalAlpha = 1;
      ctx.fillStyle = '#7cc47f'; for (let i = -1; i < 6; i++) { const x = i * 220 - (scroll * .12) % 220; ctx.beginPath(); ctx.moveTo(x, TOP); ctx.quadraticCurveTo(x + 110, TOP - 62, x + 220, TOP); ctx.fill(); }
      // tribuna con público
      for (let i = -1; i < 5; i++) { const x = i * 260 - (scroll * .3) % 260; ctx.fillStyle = '#c9d3e6'; ctx.fillRect(x + 20, TOP - 34, 150, 30); ctx.fillStyle = '#e5383b'; ctx.fillRect(x + 20, TOP - 40, 150, 7); for (let k = 0; k < 14; k++) { ctx.fillStyle = ['#ffd400', '#0a4bd6', '#ff6a00', '#12b76a', '#fff'][(k + i * 3 + 30) % 5]; ctx.beginPath(); ctx.arc(x + 30 + k * 10, TOP - 20 + ((k + i) % 2) * 8 - Math.abs(Math.sin(time * 6 + k)) * (state === 'go' ? 3 : 0), 4, 0, 6.283); ctx.fill(); } ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(x + 215, TOP - 22, 18, 0, 6.283); ctx.fill(); ctx.fillStyle = '#6d4c41'; ctx.fillRect(x + 212, TOP - 8, 6, 8); }
      for (let x = -(scroll % 40); x < W; x += 40) { ctx.fillStyle = '#e5383b'; ctx.fillRect(x, TOP - 4, 20, 8); ctx.fillStyle = '#fff'; ctx.fillRect(x + 20, TOP - 4, 20, 8); }
    }
    function draw(dt) {
      ctx.save(); if (shake > 0) ctx.translate(rnd(-shake, shake), rnd(-shake, shake));
      scenery();
      const ag = ctx.createLinearGradient(0, TOP, 0, H); ag.addColorStop(0, '#3a4152'); ag.addColorStop(1, '#2a303d'); ctx.fillStyle = ag; ctx.fillRect(0, TOP + 4, W, H - TOP);
      lanes.forEach((l, i) => { const y = TOP + i * LH; ctx.fillStyle = 'rgba(255,255,255,.75)'; if (i) for (let x = -(scroll % 70); x < W; x += 70) ctx.fillRect(x, y + 2, 34, 3); });
      const fx = W - 44, wave = Math.sin(time * 5) * 2; for (let r = 0; r < 20; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : '#111'; ctx.fillRect(fx + c * 9 + (state === 'done' ? wave : 0), TOP + 4 + r * ((H - TOP) / 20), 9, (H - TOP) / 20); }
      // líneas de velocidad
      const k0 = clamp((lanes[0].v + 6) / 40, 0, 1); if (k0 > .35) { ctx.strokeStyle = `rgba(255,255,255,${(k0 - .3) * .5})`; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = TOP + 10 + ((i * 97 + scroll * 3) % (H - TOP - 20)), x = (i * 173 + time * 900) % W; ctx.beginPath(); ctx.moveTo(W - x, y); ctx.lineTo(W - x - 50 - k0 * 60, y); ctx.stroke(); } }
      lanes.forEach((l, i) => {
        const y = TOP + i * LH, xx = carX(l), sp = sprite(l.c), mv = state === 'go' && !l.fin, bob = mv ? Math.sin(time * 30 + l.bob) * 1.2 : 0, h = 116 * 184 / 424 + 6;
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(xx + 58, y + LH - 12, 52, 6, 0, 0, 6.283); ctx.fill();
        if (mv && Math.random() < .5) parts.add({ x: xx + 6, y: y + LH - 18, vx: -60 - l.v * 4, vy: rnd(-14, 4), life: .5, t: .5, col: '#cfd6e4', size: 5, grow: 1, a: .5 });
        if (i === 0 && boost > 0) for (let q = 0; q < 3; q++) parts.add({ x: xx + 4, y: y + LH - 26 + rnd(-5, 5), vx: -220 - Math.random() * 160, vy: rnd(-30, 30), life: .32, t: .32, col: FLAME[Math.floor(Math.random() * 5)], size: 8 });
        if (sp.complete && sp.naturalWidth) { ctx.save(); ctx.translate(xx + 58, y + LH - 14 - h / 2 + bob); if (i === 0 && boost > 0) ctx.rotate(-.05); ctx.drawImage(sp, -58, -h / 2, 116, h); ctx.restore(); }
        ctx.font = '800 14px Nunito,sans-serif'; ctx.textAlign = 'left'; const nm = (i === 0 ? '👉 ' : '') + l.c.nombre.slice(0, 20), tw = ctx.measureText(nm).width; ctx.fillStyle = i === 0 ? '#ffd400' : 'rgba(20,33,61,.7)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(6, y + 8, tw + 14, 20, 10) : ctx.rect(6, y + 8, tw + 14, 20); ctx.fill(); ctx.fillStyle = i === 0 ? '#14213d' : '#fff'; ctx.fillText(nm, 13, y + 23);
      });
      parts.step(ctx, dt);
      if (state === 'go' || state === 'done') { const place = 1 + lanes.filter(l => l !== lanes[0] && l.pos > lanes[0].pos).length; ctx.font = '700 34px Fredoka,sans-serif'; ctx.textAlign = 'right'; ctx.lineWidth = 6; ctx.strokeStyle = '#14213d'; ctx.strokeText(place + 'º', W - 56, 44); ctx.fillStyle = place === 1 ? '#ffd400' : '#fff'; ctx.fillText(place + 'º', W - 56, 44); const kmh = Math.round((lanes[0].v + 6) * 7); ctx.font = '800 16px Nunito,sans-serif'; ctx.strokeText(kmh + ' km/h', W - 56, 66); ctx.fillStyle = '#fff'; ctx.fillText(kmh + ' km/h', W - 56, 66); }
      ctx.restore();
    }
    function tap() {
      if (state !== 'go') return; lanes[0].v += impulse; sfx.tap(); turbo = Math.min(1, turbo + .09); const l = lanes[0]; parts.burst(carX(l) + 4, TOP + LH - 22, 4, FLAME, 120, .3, 5);
      if (turbo >= 1 && boost <= 0) { boost = 1.6; turbo = 0; shake = 5; beep(180, .5, 'sawtooth', .08, 700); say('¡Turbo!'); }
      $('#tbar').style.width = (turbo * 100) + '%';
    }
    function loop(ts) {
      if (dead) return; const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; time += dt; shake = Math.max(0, shake - dt * 10);
      if (state === 'go') {
        if (boost > 0) { boost -= dt; lanes[0].v += 30 * dt; shake = Math.max(shake, 1.5); }
        lanes.forEach((l, i) => {
          if (l.fin) return;
          if (i === 0) { l.v *= (1 - 1.8 * dt); l.pos += (l.v + 6) * dt; }
          else { l.t -= dt; if (l.t <= 0) { l.t = rnd(.4, 1); l.tgt = (8.5 + st0[i].sp * 1.5 + rnd(-3, 3.5)) * DK(); } l.v += (l.tgt - l.v) * Math.min(1, dt * 3); l.pos += l.v * dt; }
          if (l.pos >= 100) { l.pos = 100; l.fin = order.push(l); parts.burst(W - 40, TOP + i * LH + LH / 2, 26, ['#ffd400', '#fff', '#ff6a00', '#12b76a'], 220, .9, 5); }
        });
        scroll += (lanes[0].v + 6) * 16 * dt; eng.set(clamp((lanes[0].v + 6) / 45, 0, 1));
        if (lanes[0].fin || order.length >= 3) finish();
      } else if (state === 'count') eng.set(.08 + Math.abs(Math.sin(time * 5)) * .12);
      draw(dt); raf = requestAnimationFrame(loop);
    }
    function finish() {
      if (state === 'done') return; state = 'done'; $('#goBtn').disabled = true; eng.stop();
      let place = lanes[0].fin || (1 + lanes.filter(l => l !== lanes[0] && (l.fin || l.pos > lanes[0].pos)).length); place = clamp(place, 1, 4); S.st.races++; if (place === 1) S.st.wins++;
      const coins = [0, 12, 7, 4, 2][place], med = ['', '🥇', '🥈', '🥉', '🏁'][place], txt = ['', '¡Ganaste! ¡Eres el más rápido!', '¡Segundo lugar! ¡Casi!', '¡Tercer lugar! ¡Muy bien!', '¡Terminaste! ¡Otra vez, tú puedes!'][place];
      if (place === 1) { sfx.win(); confetti(140); say('¡Ganaste! ¡Felicitaciones campeón!'); } else { sfx.ok(); say(txt); }
      award(coins, coins + 2); setTimeout(() => resultCard(body, { medal: med, title: place === 1 ? '¡Primer lugar!' : `Lugar ${place}`, text: txt, coins, again: raceGame }), 900);
    }
    $('#goBtn').addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
    const key = e => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); tap(); } }; window.addEventListener('keydown', key);
    state = 'count'; say('¡Listos! ¡Preparados!'); let n = 0;
    const seq = setInterval(() => { if (n < 3) { lamps[n].className = 'r'; sfx.count(); n++; } else { clearInterval(seq); lamps.forEach(l => l.className = 'g'); sfx.go(); say('¡Ya!'); state = 'go'; $('#goBtn').disabled = false; $('#hint').textContent = '¡Rápido, rápido! Llena el TURBO 🔥'; } }, 800);
    raf = requestAnimationFrame(loop);
    return () => { dead = true; eng.stop(); cancelAnimationFrame(raf); clearInterval(seq); window.removeEventListener('keydown', key); };
  });
};

/* ---------------- ⭐ ESQUIVA Y RECOGE v2 ---------------- */
runGame = function () {
  const me = selCar();
  openStage('⭐ Esquiva y recoge', body => {
    body.innerHTML = `<div class="row" style="justify-content:center"><span class="pill" id="rScore">⭐ 0</span><span class="pill" id="rHearts">❤️❤️❤️</span><span class="pill" id="rTime">⏱ 40</span></div><canvas class="cv" id="cv" width="420" height="560" style="max-width:380px"></canvas><div class="row" style="width:100%;max-width:380px"><button class="bigbtn grow" id="bL" style="font-size:36px;padding:14px">◀</button><button class="bigbtn grow" id="bR" style="font-size:36px;padding:14px">▶</button></div><div class="hint">Agarra ⭐ y ⚡ (turbo con escudo). ¡Esquiva 🚧 y 🛢️!</div>`;
    const cv = $('#cv'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, RL = 46, RW = W - 92, LX = [RL + RW / 6, RL + RW / 2, RL + RW * 5 / 6], parts = mkParts(), eng = engine(), sp = sprite(me), PY = H - 112;
    let lane = 1, px = LX[1], items = [], score = 0, hearts = 3, time = 40, spawn = 0, scroll = 0, last = 0, raf, dead = false, over = false, flash = 0, shake = 0, shield = 0, tilt = 0, tt = 0, combo = 0, pops = [];
    const trees = Array.from({ length: 8 }, (_, i) => ({ y: i * 80, side: i % 2, k: Math.random() }));
    const mv = d => { const n = clamp(lane + d, 0, 2); if (n !== lane) { lane = n; tilt = d * .28; sfx.tap(); } };
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); mv((e.clientX - r.left) < r.width / 2 ? -1 : 1); });
    $('#bL').addEventListener('pointerdown', e => { e.preventDefault(); mv(-1); }); $('#bR').addEventListener('pointerdown', e => { e.preventDefault(); mv(1); });
    const key = e => { if (e.key === 'ArrowLeft' || e.key === 'a') mv(-1); if (e.key === 'ArrowRight' || e.key === 'd') mv(1); }; window.addEventListener('keydown', key);
    function ui() { $('#rScore').textContent = '⭐ ' + score; $('#rHearts').textContent = '❤️'.repeat(hearts) + '🖤'.repeat(3 - hearts); $('#rTime').textContent = '⏱ ' + Math.ceil(time); }
    function end() {
      if (over) return; over = true; eng.stop(); S.st.runBest = Math.max(S.st.runBest, score); const coins = score + (hearts > 0 ? 3 : 0);
      sfx.win(); if (score >= 10) confetti(100); say(score >= 10 ? `¡Increíble! ¡Juntaste ${score} estrellas!` : `¡Juntaste ${score} estrellas!`); award(coins, coins + 2);
      setTimeout(() => resultCard(body, { medal: score >= 20 ? '🏆' : score >= 10 ? '🌟' : '⭐', title: `${score} estrellas`, text: hearts > 0 ? '¡Terminaste con corazones! Bonus +3' : '¡Sigue practicando!', coins, again: runGame }), 500);
    }
    function loop(ts) {
      if (dead) return; const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; tt += dt;
      const spd = (230 + (40 - time) * 5) * DK() * (shield > 0 ? 1.45 : 1);
      if (!over) {
        time -= dt; spawn -= dt; scroll += spd * dt; shield = Math.max(0, shield - dt); eng.set(clamp(spd / 560, 0, 1));
        if (spawn <= 0) { spawn = rnd(.42, .8) / (shield > 0 ? 1.4 : 1); const r = Math.random(), hz = diff() === 'facil' ? .1 : diff() === 'rapido' ? -.08 : 0, kind = r < .58 + hz ? 'star' : r < .66 + hz ? 'bolt' : r < .85 + hz / 2 ? 'cone' : 'oil'; items.push({ lane: Math.floor(Math.random() * 3), y: -40, kind, rot: Math.random() * 6 }); }
        px += (LX[lane] - px) * Math.min(1, dt * 14); tilt *= (1 - Math.min(1, dt * 7));
        items.forEach(it => {
          it.y += spd * dt;
          if (!it.done && Math.abs(it.y - PY) < 46 && it.lane === lane) {
            it.done = true; const x = LX[it.lane];
            if (it.kind === 'star') { combo++; const pts = combo >= 5 ? 2 : 1; score += pts; sfx.star(); parts.burst(x, PY - 20, 14, ['#ffd400', '#fff3a0', '#fff'], 200, .5, 5); pops.push({ x, y: PY - 40, t: .7, s: '+' + pts + (combo >= 5 ? ' ¡combo!' : '') }); }
            else if (it.kind === 'bolt') { shield = 4; sfx.go(); say('¡Turbo!'); parts.burst(x, PY, 24, FLAME, 260, .6, 6); }
            else if (shield > 0) { parts.burst(x, PY - 10, 16, ['#ff9a00', '#fff', '#cfd6e4'], 240, .5, 5); sfx.star(); score++; pops.push({ x, y: PY - 40, t: .7, s: '¡Pum! +1' }); }
            else { hearts--; combo = 0; flash = .3; shake = 9; sfx.hit(); parts.burst(x, PY - 10, 22, ['#555', '#888', '#ff6a00'], 200, .7, 7); if (hearts <= 0) end(); }
            ui();
          }
        });
        items = items.filter(i => i.y < H + 50 && !i.done); if (time <= 0) { time = 0; end(); } ui();
      }
      flash = Math.max(0, flash - dt); shake = Math.max(0, shake - dt * 22);
      ctx.save(); if (shake > 0) ctx.translate(rnd(-shake, shake), rnd(-shake, shake));
      ctx.fillStyle = '#59b25c'; ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.fillStyle = '#4ea352'; for (let y = -(scroll % 120); y < H; y += 120) { ctx.fillRect(0, y, RL, 60); ctx.fillRect(W - RL, y + 60, RL, 60); }
      const ag = ctx.createLinearGradient(RL, 0, W - RL, 0); ag.addColorStop(0, '#2b313d'); ag.addColorStop(.5, '#3a4152'); ag.addColorStop(1, '#2b313d'); ctx.fillStyle = ag; ctx.fillRect(RL, 0, RW, H);
      for (let y = -(scroll % 48); y < H; y += 48) { ctx.fillStyle = '#e5383b'; ctx.fillRect(RL - 8, y, 8, 24); ctx.fillRect(W - RL, y, 8, 24); ctx.fillStyle = '#fff'; ctx.fillRect(RL - 8, y + 24, 8, 24); ctx.fillRect(W - RL, y + 24, 8, 24); }
      ctx.fillStyle = '#fff'; [RL + RW / 3, RL + 2 * RW / 3].forEach(x => { for (let y = -(scroll % 80); y < H; y += 80) ctx.fillRect(x - 3, y, 6, 38); });
      trees.forEach(t => { const y = ((t.y + scroll) % (H + 80)) - 40, x = t.side ? W - 20 : 20; ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 4, y + 6, 17, 8, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = t.k > .5 ? '#2e7d32' : '#388e3c'; ctx.beginPath(); ctx.arc(x, y, 17, 0, 6.283); ctx.fill(); ctx.fillStyle = '#66bb6a'; ctx.beginPath(); ctx.arc(x - 4, y - 5, 8, 0, 6.283); ctx.fill(); });
      if (spd > 330) { ctx.strokeStyle = `rgba(255,255,255,${Math.min(.5, (spd - 300) / 500)})`; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const x = RL + 10 + (i * 53) % (RW - 20), y = (i * 131 + scroll * 2.2) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 40 + spd * .08); ctx.stroke(); } }
      ctx.textAlign = 'center';
      items.forEach(it => { const x = LX[it.lane]; ctx.save(); ctx.translate(x, it.y); if (it.kind === 'star') { ctx.shadowColor = '#ffd400'; ctx.shadowBlur = 18; ctx.rotate(Math.sin(tt * 4 + it.rot) * .3); ctx.scale(1 + Math.sin(tt * 8 + it.rot) * .08, 1 + Math.sin(tt * 8 + it.rot) * .08); } if (it.kind === 'bolt') { ctx.shadowColor = '#5ac8fa'; ctx.shadowBlur = 22; ctx.scale(1.15, 1.15); } ctx.font = '40px serif'; ctx.fillText({ star: '⭐', bolt: '⚡', cone: '🚧', oil: '🛢️' }[it.kind], 0, 14); ctx.restore(); });
      if (!over) { parts.add({ x: px + rnd(-10, 10), y: PY + 58, vx: rnd(-20, 20), vy: 120 + spd * .3, life: .35, t: .35, col: shield > 0 ? FLAME[Math.floor(Math.random() * 5)] : '#cfd6e4', size: shield > 0 ? 9 : 5, grow: shield > 0 ? 0 : 1, a: shield > 0 ? 1 : .45 }); }
      parts.step(ctx, dt);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(px + 5, PY + 6, 30, 58, 0, 0, 6.283); ctx.fill();
      ctx.save(); ctx.translate(px, PY); ctx.rotate(-Math.PI / 2 + tilt); if (sp.complete && sp.naturalWidth) ctx.drawImage(sp, -60, -26, 120, 53); ctx.restore();
      if (shield > 0) { ctx.strokeStyle = `rgba(90,200,250,${.5 + Math.sin(tt * 14) * .3})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(px, PY, 44, 72, 0, 0, 6.283); ctx.stroke(); }
      pops = pops.filter(p => (p.t -= dt) > 0); pops.forEach(p => { p.y -= 60 * dt; ctx.globalAlpha = Math.min(1, p.t * 2); ctx.font = '700 22px Fredoka,sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = '#14213d'; ctx.strokeText(p.s, p.x, p.y); ctx.fillStyle = '#ffd400'; ctx.fillText(p.s, p.x, p.y); }); ctx.globalAlpha = 1;
      if (flash > 0) { ctx.fillStyle = `rgba(255,0,0,${flash})`; ctx.fillRect(-10, -10, W + 20, H + 20); }
      ctx.restore(); raf = requestAnimationFrame(loop);
    }
    ui(); say('¡Agarra las estrellas!'); raf = requestAnimationFrame(loop);
    return () => { dead = true; eng.stop(); cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  });
};

/* ---------------- 🔥 Mi nombre en llamas (logo propio estilo carreras) ---------------- */
const LG = { text: '', style: 'fuego' };
const LG_STYLES = { fuego: { a: '#fff36b', b: '#ffb300', edge: '#d81e1e', back: '#e5383b', bg: ['#0a2a8a', '#0a4bd6'] }, hielo: { a: '#ffffff', b: '#7fd6ff', edge: '#0a3aa8', back: '#0a4bd6', bg: ['#071a3d', '#12357a'] }, neon: { a: '#eaffb0', b: '#8be21f', edge: '#14213d', back: '#7c3aed', bg: ['#1a0b3d', '#3a1a7a'] } };
function logoRender() {
  const cv = $('#lgc'); if (!cv) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height, st = LG_STYLES[LG.style] || LG_STYLES.fuego, txt = (LG.text || S.pilot || 'Campeón').toUpperCase().slice(0, 14);
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, st.bg[0]); bg.addColorStop(1, st.bg[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = .12; g.fillStyle = '#fff'; for (let i = -H; i < W; i += 60) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + 26, H); g.lineTo(i + 26 + H * .5, 0); g.lineTo(i + H * .5, 0); g.fill(); } g.restore();
  let fs = 210; g.font = `italic 400 ${fs}px "Racing Sans One","Fredoka",sans-serif`; while (g.measureText(txt).width > W * .74 && fs > 60) { fs -= 6; g.font = `italic 400 ${fs}px "Racing Sans One","Fredoka",sans-serif`; }
  const tw = g.measureText(txt).width, cx = W / 2 + 30, cy = H / 2 + 10, hw = tw / 2 + fs * .28, hh = fs * .62;
  // llama original detrás del texto: cuerpo inclinado con lenguas hacia la izquierda
  g.save(); g.translate(cx, cy); g.transform(1, 0, -.22, 1, 0, 0);
  const flame = (sc, col) => { g.beginPath(); g.moveTo(hw * sc, -hh * .55 * sc); g.quadraticCurveTo(hw * 1.12 * sc, 0, hw * sc, hh * .6 * sc); g.lineTo(-hw * .55 * sc, hh * .72 * sc); const n = 5; for (let i = 0; i < n; i++) { const y0 = hh * .72 * sc - (i + .5) * (hh * 1.3 * sc / n), y1 = hh * .72 * sc - (i + 1) * (hh * 1.3 * sc / n), len = hw * (1.25 + ((i * 7) % 3) * .16 + (i === 2 ? .2 : 0)) * sc; g.quadraticCurveTo(-len * .9, y0 + hh * .12, -len, y0 - hh * .02); g.quadraticCurveTo(-len * .8, y0 - hh * .05, -hw * .62 * sc, y1); } g.closePath(); g.fillStyle = col; g.fill(); };
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 10; flame(1.06, '#14213d'); g.shadowColor = 'transparent'; flame(1, st.back); flame(.9, st.edge === '#d81e1e' ? '#ff7a1a' : st.b); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = fs * .2; g.strokeStyle = '#14213d'; g.strokeText(txt, cx, cy + fs * .03); g.lineWidth = fs * .12; g.strokeStyle = st.edge; g.strokeText(txt, cx, cy);
  const tg = g.createLinearGradient(0, cy - fs * .45, 0, cy + fs * .45); tg.addColorStop(0, '#fff'); tg.addColorStop(.35, st.a); tg.addColorStop(1, st.b); g.fillStyle = tg; g.fillText(txt, cx, cy);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.restore();
  g.font = `italic 400 ${Math.round(fs * .2)}px "Racing Sans One","Fredoka",sans-serif`; g.fillStyle = '#fff'; g.lineWidth = 8; g.strokeStyle = '#14213d'; const sub = '★ GARAJE DE CARRERAS ★'; g.strokeText(sub, cx, cy + hh + fs * .12); g.fillText(sub, cx, cy + hh + fs * .12);
  for (let i = 0; i < W / 30; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#111'; g.fillRect(i * 30, H - 60 + j * 30, 30, 30); }
}
const _viewPoster = viewPoster;
viewPoster = function () {
  if (!LG.text) LG.text = S.pilot || '';
  return `<div class="card" style="padding:14px;margin-bottom:14px"><h2 class="fun" style="font-size:24px">🔥 Mi nombre en llamas</h2><p class="muted">Escribe un nombre y sale como un logo de carreras, listo para descargar, imprimir o pegar en el cuarto.</p>
  <div class="row" style="align-items:flex-start"><div class="grow" style="min-width:220px"><label class="field"><span>Nombre</span><input id="lgText" value="${esc(LG.text)}" maxlength="14"></label><label class="field"><span>Estilo</span><select id="lgStyle"><option value="fuego">🔥 Fuego</option><option value="hielo" ${LG.style === 'hielo' ? 'selected' : ''}>❄️ Hielo</option><option value="neon" ${LG.style === 'neon' ? 'selected' : ''}>⚡ Neón</option></select></label><button class="btn orange big" data-act="lgDl">⬇️ Descargar logo</button><p class="sub" style="margin-top:8px">Diseño propio de la app (llamas y letras de carreras); no usa logos ni tipografías registradas de ninguna marca.</p></div><div style="flex:1.4;min-width:260px"><canvas id="lgc" width="1400" height="800" style="width:100%;border:3px solid var(--ink);border-radius:18px;box-shadow:0 5px 0 var(--ink)"></canvas></div></div></div>` + _viewPoster();
};
const _render = render;
render = function () { _render(); if (TAB === 'poster') { logoRender(); if (document.fonts && document.fonts.load) document.fonts.load('italic 100px "Racing Sans One"').then(logoRender).catch(() => { }); } };
document.addEventListener('input', e => { if (e.target.id === 'lgText') { LG.text = e.target.value; logoRender(); } });
document.addEventListener('change', e => { if (e.target.id === 'lgStyle') { LG.style = e.target.value; logoRender(); } });
ACTS.lgDl = () => { const cv = $('#lgc'); if (!cv) return; logoRender(); cv.toBlob(async b => { if (!b) return; const name = 'logo-' + (LG.text || 'garaje').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png'; if (CAP.dl) { try { await CAP.dl.save({ filename: name, data: b }); toast('✅ Logo guardado'); return; } catch (e) { } } openSheet('Tu logo', `<p class="muted">Mantén presionada la imagen (o clic derecho) para guardarla.</p><img src="${cv.toDataURL('image/png')}" alt="Logo" style="width:100%;border:3px solid #14213d;border-radius:12px">`); }, 'image/png'); };
