'use strict';
/* ===== Juegos: Carrera, Esquiva y recoge, Encuéntralo, Memoria ===== */
let STAGE = null, STAGE_CLEAN = null;
function openStage(title, build) {
  closeStage(); closeSheet();
  STAGE = document.createElement('div'); STAGE.className = 'stage';
  STAGE.innerHTML = `<div class="bar"><h3 class="fun">${esc(title)}</h3><span class="pill">🪙 <b id="gCoins">${S.coins}</b></span><button class="x" data-act="stageClose" aria-label="Salir">✕</button></div><div class="body" id="gBody"></div>`;
  document.body.appendChild(STAGE); document.body.style.overflow = 'hidden';
  STAGE_CLEAN = build($('#gBody', STAGE)) || null;
}
function closeStage() { if (STAGE_CLEAN) { try { STAGE_CLEAN(); } catch (e) { } STAGE_CLEAN = null; } if (STAGE) { STAGE.remove(); STAGE = null; } document.body.style.overflow = ''; stopSay(); refreshTop(); if (TAB === 'jugar') render(); }
ACTS.stageClose = () => closeStage();
ACTS.game = t => { sfx.tap(); ({ race: raceGame, run: runGame, find: findGame, mem: memGame })[t.dataset.v](); };
function resultCard(body, o) {
  const d = document.createElement('div'); d.className = 'result';
  d.innerHTML = `<div class="medal">${o.medal}</div><h2 class="fun">${esc(o.title)}</h2><p class="muted" style="margin:6px 0 10px">${esc(o.text || '')}</p><div class="row" style="justify-content:center;margin-bottom:12px"><span class="chip" style="font-size:18px">🪙 +${o.coins}</span></div><div class="row" style="justify-content:center"><button class="btn green big" id="rAgain">🔁 Otra vez</button><button class="btn white big" data-act="stageClose">🏠 Salir</button></div>`;
  body.appendChild(d); $('#rAgain', d).onclick = o.again; const g = $('#gCoins'); if (g) g.textContent = S.coins;
}

/* ---------------- 🏁 CARRERA ---------------- */
function raceGame() {
  const me = selCar(), rivals = shuffle(cars().filter(c => c.id !== me.id && c.tipo !== 'boat')).slice(0, 3), racers = [me, ...rivals];
  const lanes = racers.map((c, i) => ({ c, i, pos: 0, v: 0, fin: 0, ai: i > 0, tgt: 0, t: 0 }));
  openStage('🏁 ¡Carrera!', body => {
    body.innerHTML = `<div class="semaforo" id="sem"><i></i><i></i><i></i></div><canvas class="cv" id="cv" width="760" height="360"></canvas><button class="bigbtn" id="goBtn" disabled>¡ACELERA!</button><div class="hint" id="hint">Cuando se ponga verde: ¡toca el botón muy rápido!</div>`;
    const cv = $('#cv'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, LH = H / 4, lamps = $$('#sem i'); let state = 'ready', raf, last = 0, scroll = 0, order = [], t0 = 0, dead = false;
    const stats0 = lanes.map(l => stats(l.c));
    const impulse = 6.5 + stats0[0].sp * 1.5;
    function draw() {
      ctx.fillStyle = '#4caf50'; ctx.fillRect(0, 0, W, H);
      lanes.forEach((l, i) => {
        const y = i * LH; ctx.fillStyle = '#3b4252'; ctx.fillRect(0, y + 4, W, LH - 8);
        ctx.fillStyle = '#fff'; for (let x = -((scroll) % 60); x < W; x += 60) ctx.fillRect(x, y + LH - 10, 30, 3);
        const xx = 14 + (W - 14 - 110 - 40) * (l.pos / 100), sp = sprite(l.c);
        if (sp.complete && sp.naturalWidth) ctx.drawImage(sp, xx, y + 8, 110, 110 * 184 / 424 * 1.0 + 6);
        ctx.fillStyle = i === 0 ? '#ffd400' : 'rgba(255,255,255,.85)'; ctx.font = '700 15px Nunito,sans-serif'; ctx.fillText((i === 0 ? '👉 ' : '') + l.c.nombre.slice(0, 18), 10, y + 20);
      });
      const fx = W - 40; for (let r = 0; r < 24; r++) { ctx.fillStyle = r % 2 ? '#fff' : '#111'; ctx.fillRect(fx, r * (H / 24), 10, H / 24); ctx.fillStyle = r % 2 ? '#111' : '#fff'; ctx.fillRect(fx + 10, r * (H / 24), 10, H / 24); }
    }
    function tap() { if (state !== 'go') return; lanes[0].v += impulse; sfx.tap(); }
    function loop(ts) {
      if (dead) return; const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
      if (state === 'go') {
        lanes.forEach((l, i) => {
          if (l.fin) return;
          if (i === 0) { l.v *= (1 - 1.8 * dt); l.pos += (l.v + 6) * dt; }
          else { l.t -= dt; if (l.t <= 0) { l.t = rnd(.4, 1); l.tgt = 8.5 + stats0[i].sp * 1.5 + rnd(-3, 3.5); } l.v += (l.tgt - l.v) * Math.min(1, dt * 3); l.pos += l.v * dt; }
          if (l.pos >= 100) { l.pos = 100; l.fin = order.push(l) ; }
        });
        scroll += (lanes[0].v + 6) * 14 * dt;
        if (lanes[0].fin || order.length >= 3) { finish(); }
      }
      draw(); raf = requestAnimationFrame(loop);
    }
    function finish() {
      if (state === 'done') return; state = 'done'; $('#goBtn').disabled = true;
      let place = lanes[0].fin || (1 + lanes.filter(l => l !== lanes[0] && (l.fin || l.pos > lanes[0].pos)).length);
      place = clamp(place, 1, 4); S.st.races++; if (place === 1) S.st.wins++;
      const coins = [0, 12, 7, 4, 2][place], med = ['', '🥇', '🥈', '🥉', '🏁'][place], txt = ['', '¡Ganaste! ¡Eres el más rápido!', '¡Segundo lugar! ¡Casi!', '¡Tercer lugar! ¡Muy bien!', '¡Terminaste! ¡Otra vez, tú puedes!'][place];
      if (place === 1) { sfx.win(); confetti(140); say('¡Ganaste! ¡Felicitaciones campeón!'); } else { sfx.ok(); say(txt); }
      award(coins, coins + 2); setTimeout(() => resultCard(body, { medal: med, title: place === 1 ? '¡Primer lugar!' : `Lugar ${place}`, text: txt, coins, again: raceGame }), 500);
    }
    $('#goBtn').addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
    const key = e => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); tap(); } }; window.addEventListener('keydown', key);
    state = 'count'; say('¡Listos! ¡Preparados!'); let n = 0;
    const seq = setInterval(() => { if (n < 3) { lamps[n].className = 'r'; sfx.count(); n++; } else { clearInterval(seq); lamps.forEach(l => l.className = 'g'); sfx.go(); say('¡Ya!'); state = 'go'; $('#goBtn').disabled = false; $('#hint').textContent = '¡Rápido, rápido, rápido!'; } }, 800);
    raf = requestAnimationFrame(loop);
    return () => { dead = true; cancelAnimationFrame(raf); clearInterval(seq); window.removeEventListener('keydown', key); };
  });
}

/* ---------------- ⭐ ESQUIVA Y RECOGE ---------------- */
function runGame() {
  const me = selCar();
  openStage('⭐ Esquiva y recoge', body => {
    body.innerHTML = `<div class="row" style="justify-content:center"><span class="pill" id="rScore">⭐ 0</span><span class="pill" id="rHearts">❤️❤️❤️</span><span class="pill" id="rTime">⏱ 40</span></div><canvas class="cv" id="cv" width="420" height="560" style="max-width:380px"></canvas><div class="row" style="width:100%;max-width:380px"><button class="bigbtn grow" id="bL" style="font-size:36px;padding:14px">◀</button><button class="bigbtn grow" id="bR" style="font-size:36px;padding:14px">▶</button></div><div class="hint">Toca los lados o usa ◀ ▶. ¡Agarra ⭐ y esquiva 🚧!</div>`;
    const cv = $('#cv'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, LX = [W / 6, W / 2, W * 5 / 6]; let lane = 1, px = LX[1], items = [], score = 0, hearts = 3, time = 40, spawn = 0, scroll = 0, last = 0, raf, dead = false, over = false, flash = 0;
    const sp = sprite(me);
    const mv = d => { lane = clamp(lane + d, 0, 2); sfx.tap(); };
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); mv((e.clientX - r.left) < r.width / 2 ? -1 : 1); });
    $('#bL').addEventListener('pointerdown', e => { e.preventDefault(); mv(-1); }); $('#bR').addEventListener('pointerdown', e => { e.preventDefault(); mv(1); });
    const key = e => { if (e.key === 'ArrowLeft' || e.key === 'a') mv(-1); if (e.key === 'ArrowRight' || e.key === 'd') mv(1); }; window.addEventListener('keydown', key);
    function ui() { $('#rScore').textContent = '⭐ ' + score; $('#rHearts').textContent = '❤️'.repeat(hearts) + '🖤'.repeat(3 - hearts); $('#rTime').textContent = '⏱ ' + Math.ceil(time); }
    function end() {
      if (over) return; over = true; S.st.runBest = Math.max(S.st.runBest, score); const coins = score + (hearts > 0 ? 3 : 0);
      sfx.win(); if (score >= 10) confetti(100); say(score >= 10 ? `¡Increíble! ¡Juntaste ${score} estrellas!` : `¡Juntaste ${score} estrellas!`); award(coins, coins + 2);
      setTimeout(() => resultCard(body, { medal: score >= 20 ? '🏆' : score >= 10 ? '🌟' : '⭐', title: `${score} estrellas`, text: hearts > 0 ? '¡Terminaste con corazones! Bonus +3' : '¡Sigue practicando!', coins, again: runGame }), 400);
    }
    function loop(ts) {
      if (dead) return; const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
      if (!over) {
        time -= dt; spawn -= dt; const spd = 230 + (40 - time) * 5; scroll += spd * dt;
        if (spawn <= 0) { spawn = rnd(.45, .85); const star = Math.random() < .62; items.push({ lane: Math.floor(Math.random() * 3), y: -40, star }); }
        px += (LX[lane] - px) * Math.min(1, dt * 14);
        items.forEach(it => { it.y += spd * dt; if (!it.done && Math.abs(it.y - (H - 110)) < 46 && it.lane === lane) { it.done = true; if (it.star) { score++; sfx.star(); } else { hearts--; flash = .3; sfx.hit(); if (hearts <= 0) end(); } ui(); } });
        items = items.filter(i => i.y < H + 50 && !i.done); if (time <= 0) { time = 0; end(); } ui();
      }
      flash = Math.max(0, flash - dt);
      ctx.fillStyle = '#2f3542'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#4caf50'; ctx.fillRect(0, 0, 14, H); ctx.fillRect(W - 14, 0, 14, H);
      ctx.fillStyle = '#fff'; [W / 3, 2 * W / 3].forEach(x => { for (let y = -((scroll) % 80); y < H; y += 80) ctx.fillRect(x - 3, y, 6, 38); });
      ctx.font = '40px serif'; ctx.textAlign = 'center'; items.forEach(it => ctx.fillText(it.star ? '⭐' : '🚧', LX[it.lane], it.y));
      ctx.save(); ctx.translate(px, H - 110); ctx.rotate(-Math.PI / 2); if (sp.complete && sp.naturalWidth) ctx.drawImage(sp, -60, -26, 120, 53); ctx.restore();
      if (flash > 0) { ctx.fillStyle = `rgba(255,0,0,${flash})`; ctx.fillRect(0, 0, W, H); }
      raf = requestAnimationFrame(loop);
    }
    ui(); say('¡Agarra las estrellas!'); raf = requestAnimationFrame(loop);
    return () => { dead = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  });
}

/* ---------------- 🎯 ENCUÉNTRALO ---------------- */
function findGame() {
  openStage('🎯 ¡Encuéntralo!', body => {
    let round = 0, good = 0, locked = false; const ROUNDS = 6;
    function next() {
      if (!body.isConnected) return; locked = false; round++; if (round > ROUNDS) return endF();
      const pool = shuffle(cars()), opts = []; const used = new Set();
      for (const c of pool) { if (!used.has(c.color)) { used.add(c.color); opts.push(c); if (opts.length === 4) break; } }
      const tgt = pick(opts), byName = Math.random() < .25 && (tgt.tipo === 'cartoon' || tgt.casting);
      const q = byName ? `¿Dónde está ${tgt.casting || tgt.nombre}?` : `Toca el carro ${colorName(tgt.color).toLowerCase()}`;
      body.innerHTML = `<div class="pill">Pregunta ${round} de ${ROUNDS}</div><div class="q">${esc(q)} ${byName ? '' : `<span style="display:inline-block;width:30px;height:30px;border-radius:50%;background:${COLORS[tgt.color]};border:3px solid #fff;vertical-align:middle"></span>`}</div><button class="btn sm white" id="rep">🔊 Otra vez</button><div class="opts">${shuffle(opts).map(c => `<button class="opt" data-id="${c.id}"><img src="${esc(photo(c))}" alt=""></button>`).join('')}</div>`;
      say(q); $('#rep', body).onclick = () => say(q);
      $$('.opt', body).forEach(b => b.onclick = () => {
        if (locked) return; const ok = (b.dataset.id == tgt.id);
        if (ok) { locked = true; b.classList.add('ok'); sfx.ok(); say(pick(['¡Muy bien!', '¡Eso es!', '¡Excelente!', '¡Lo lograste!'])); good++; S.st.findStreak++; S.st.findBest = Math.max(S.st.findBest, S.st.findStreak); award(2); const g = $('#gCoins'); if (g) g.textContent = S.coins; setTimeout(next, 1300); }
        else { b.classList.add('no'); sfx.no(); say('¡Inténtalo otra vez!'); S.st.findStreak = 0; }
      });
    }
    function endF() { body.innerHTML = ''; const coins = 5; sfx.win(); confetti(100); say('¡Terminaste! ¡Eres un campeón!'); award(coins); resultCard(body, { medal: '🎯', title: '¡Terminaste!', text: `${good} aciertos de ${ROUNDS}`, coins, again: findGame }); }
    S.st.findStreak = 0; next();
  });
}

/* ---------------- 🧠 MEMORIA ---------------- */
function memGame() {
  openStage('🧠 Memoria', body => {
    const picks = shuffle(cars()).slice(0, 6), deck = shuffle([...picks, ...picks].map((c, i) => ({ c, k: i })));
    let first = null, lock = false, moves = 0, found = 0;
    body.innerHTML = `<div class="pill" id="mv">Intentos: 0</div><div class="hint">Busca los carros que son iguales 👀</div><div class="mem">${deck.map((d, i) => `<button class="mc" data-i="${i}"><div class="in"><div class="b">🚗</div><div class="f"><img src="${esc(photo(d.c))}" alt=""></div></div></button>`).join('')}</div>`;
    say('Busca los carros que son iguales');
    $$('.mc', body).forEach(el => el.onclick = () => {
      if (lock || el.classList.contains('up')) return; el.classList.add('up'); sfx.tap(); const i = +el.dataset.i;
      if (first === null) { first = i; return; }
      moves++; $('#mv').textContent = 'Intentos: ' + moves; const a = deck[first], b = deck[i], ea = $$('.mc', body)[first];
      if (a.c.id === b.c.id) { ea.classList.add('done'); el.classList.add('done'); sfx.ok(); first = null; found++; say(pick(['¡Pareja!', '¡Muy bien!', '¡Igualitos!'])); if (found === 6) { S.st.memWins++; const coins = Math.max(4, 12 - Math.max(0, moves - 6)); sfx.win(); confetti(120); say('¡Los encontraste todos!'); award(coins); setTimeout(() => { body.innerHTML = ''; resultCard(body, { medal: '🧠', title: '¡Memoria de elefante!', text: `Lo hiciste en ${moves} intentos`, coins, again: memGame }); }, 900); } }
      else { lock = true; sfx.no(); setTimeout(() => { ea.classList.remove('up'); el.classList.remove('up'); first = null; lock = false; }, 900); }
    });
  });
}
