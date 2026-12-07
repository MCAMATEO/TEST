'use strict';
/* ===== Juegos v3: niveles de dificultad, récords, Encuéntralo y Memoria renovados ===== */
const DIFFS = { facil: ['🐢', 'Fácil', .8], normal: ['🚗', 'Normal', 1], rapido: ['🚀', 'Rápido', 1.22] };
const diff = () => DIFFS[S.diff] ? S.diff : 'facil';
const DK = () => DIFFS[diff()][2];
ACTS.setDiff = t => { S.diff = t.dataset.v; save(); sfx.tap(); say(DIFFS[S.diff][1]); render(); };
const _viewJugar2 = viewJugar;
viewJugar = function () {
  const st = S.st, rec = { race3d: st.g3Best ? `🏆 Mejor lugar: ${st.g3Best}º` : '', race: st.wins ? `🏆 ${st.wins} victorias` : '', run: st.runBest ? `🏆 Récord: ${st.runBest} ⭐` : '', find: st.findBest ? `🏆 Mejor racha: ${st.findBest} 🔥` : '', mem: st.memBest ? `🏆 Récord: ${st.memBest} intentos` : '' };
  let h = _viewJugar2();
  Object.keys(rec).forEach(k => { if (rec[k]) h = h.replace(new RegExp(`(data-v="${k}"[^>]*>.*?)</small>`), `$1</small><small class="rec">${rec[k]}</small>`); });
  const sel = `<div class="diff" role="group" aria-label="Dificultad"><span class="sub" style="color:var(--ink)">Dificultad:</span>${Object.keys(DIFFS).map(k => `<button class="${diff() === k ? 'on' : ''}" data-act="setDiff" data-v="${k}">${DIFFS[k][0]} ${DIFFS[k][1]}</button>`).join('')}</div>`;
  return h.replace('<div class="games">', sel + '<div class="games">');
};
function fxStars(el, n) { try { const r = el.getBoundingClientRect(); if (typeof window.confetti === 'function') window.confetti({ particleCount: n || 28, spread: 70, startVelocity: 28, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }, colors: ['#ffd400', '#fff3a0', '#ff9a00', '#fff'], shapes: ['star'], scalar: 1.2 }); } catch (e) { } }
const tintOf = c => { const k = (HINTS[c.id] || {}).col || COLORS[c.color] || '#9aa3b2'; return `linear-gradient(160deg,${shade(k, .75)},${shade(k, .4)})`; };

/* ---------------- 🎯 ENCUÉNTRALO v2 ---------------- */
const TYPE_Q = { truck: 'la camioneta', f1: 'el carro de carreras', cartoon: 'el carro con ojos', suv: 'el todoterreno', hotrod: 'el hot rod', jet: 'el avión', boat: 'la lancha' };
findGame = function () {
  openStage('🎯 ¡Encuéntralo!', body => {
    const ROUNDS = 8, NOPT = { facil: 3, normal: 4, rapido: 6 }[diff()], all = cars(); let round = 0, good = 0, first = 0, streak = 0, locked = false, misses = 0;
    const distinct = (pool, key, n, must) => { const out = must ? [must] : [], used = new Set(must ? [key(must)] : []); for (const c of pool) { if (out.length >= n) break; if (!used.has(key(c))) { used.add(key(c)); out.push(c); } } return out; };
    function makeQ() {
      const pool = shuffle(all), r = Math.random();
      if (r < .2) { const nums = pool.filter(c => (HINTS[c.id] || {}).n != null); if (nums.length >= 2) { const t = nums[0], opts = distinct(pool.filter(c => (HINTS[c.id] || {}).n !== HINTS[t.id].n), c => c.id, NOPT, t); return { t, opts, q: `¿Cuál tiene el número ${HINTS[t.id].n}?`, art: true }; } }
      if (r < .45) { const ks = Object.keys(TYPE_Q).filter(k => pool.some(c => c.tipo === k)), k = pick(ks), t = pool.find(c => c.tipo === k), opts = distinct(pool.filter(c => c.tipo !== k && !TYPE_Q[c.tipo]), c => c.id, NOPT, t); return { t, opts, q: `¿Cuál es ${TYPE_Q[k]}?`, art: true }; }
      if (r < .62) { const base = pool[0], same = pool.filter(c => c.color === base.color && c.id !== base.id).slice(0, NOPT - 2), t = pool.find(c => c.color !== base.color); if (same.length === NOPT - 2 && t) return { t, opts: [t, base, ...same], q: '¿Cuál es de otro color?', art: true }; }
      if (r < .78) { const named = pool.filter(c => c.conf === 'alta' && c.casting); if (named.length) { const t = named[0], opts = distinct(pool, c => c.color, NOPT, t); return { t, opts, q: `¿Dónde está ${t.casting}?`, art: false }; } }
      const opts = distinct(pool, c => c.color, NOPT), t = pick(opts); return { t, opts, q: `Toca el carro ${colorName(t.color).toLowerCase()}`, art: Math.random() < .6, dot: COLORS[t.color] };
    }
    function next() {
      if (!body.isConnected) return; locked = false; misses = 0; round++; if (round > ROUNDS) return endF();
      const Q = makeQ(), cols = NOPT === 6 ? 3 : NOPT === 3 ? 3 : 2; body.dataset.t = Q.t.id;
      body.innerHTML = `<div class="row" style="justify-content:center;gap:8px"><div class="dots2">${Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < round - 1 ? 'd' : i === round - 1 ? 'c' : ''}"></i>`).join('')}</div>${streak >= 2 ? `<span class="pill streak">🔥 ${streak}</span>` : ''}</div><div class="q">${esc(Q.q)} ${Q.dot ? `<span style="display:inline-block;width:30px;height:30px;border-radius:50%;background:${Q.dot};border:3px solid #fff;vertical-align:middle"></span>` : ''}</div><button class="btn sm white" id="rep">🔊 Otra vez</button><div class="opts" style="grid-template-columns:repeat(${cols},1fr)">${shuffle(Q.opts).map(c => `<button class="opt ${Q.art ? 'art' : ''}" data-id="${c.id}" aria-label="${esc(c.nombre)}" ${Q.art ? `style="background:${tintOf(c)}"` : ''}>${Q.art ? artSVG(c) : `<img src="${esc(photo(c))}" alt="">`}</button>`).join('')}</div>`;
      say(Q.q); $('#rep', body).onclick = () => say(Q.q);
      $$('.opt', body).forEach(b => b.onclick = () => {
        if (locked || b.classList.contains('no')) return;
        if (b.dataset.id == Q.t.id) {
          locked = true; b.classList.add('ok'); sfx.ok(); fxStars(b); good++; streak++; if (!misses) first++; S.st.findStreak = streak; S.st.findBest = Math.max(S.st.findBest, streak);
          say(streak >= 3 && streak % 3 === 0 ? `¡${streak} seguidas! ¡Increíble!` : pick(['¡Muy bien!', '¡Eso es!', '¡Excelente!', '¡Lo lograste!'])); award(misses ? 1 : 2); const g = $('#gCoins'); if (g) g.textContent = S.coins; setTimeout(next, 1400);
        } else {
          b.classList.add('no'); sfx.no(); misses++; streak = 0; S.st.findStreak = 0; say(misses >= 2 ? 'Mira bien, te doy una pista' : '¡Inténtalo otra vez!');
          if (misses >= 2) { const ok = $$('.opt', body).find(x => x.dataset.id == Q.t.id); if (ok) ok.classList.add('hintp'); }
        }
      });
    }
    function endF() { body.innerHTML = ''; const coins = 4 + (first >= ROUNDS - 1 ? 4 : 0); sfx.win(); confetti(first >= ROUNDS - 1 ? 160 : 90); say(first === ROUNDS ? '¡Perfecto! ¡Todas a la primera!' : '¡Terminaste! ¡Eres un campeón!'); award(coins); resultCard(body, { medal: first === ROUNDS ? '🏆' : first >= ROUNDS - 2 ? '🌟' : '🎯', title: first === ROUNDS ? '¡Perfecto!' : '¡Terminaste!', text: `${first} de ${ROUNDS} a la primera`, coins, again: findGame }); }
    S.st.findStreak = 0; next();
  });
};

/* ---------------- 🧠 MEMORIA v2 ---------------- */
memGame = function () {
  openStage('🧠 Memoria', body => {
    const PAIRS = { facil: 4, normal: 6, rapido: 8 }[diff()], mix = diff() === 'rapido';
    const picks = distinct2(shuffle(cars()), PAIRS), deck = shuffle(picks.flatMap(c => [{ c, art: false }, { c, art: mix }]));
    let first = null, lock = true, moves = 0, found = 0, t0 = 0;
    const face = d => d.art ? `<div class="f art" style="background:${tintOf(d.c)}">${artSVG(d.c)}</div>` : `<div class="f"><img src="${esc(photo(d.c))}" alt=""></div>`;
    body.innerHTML = `<div class="row" style="justify-content:center"><span class="pill" id="mv">Intentos: 0</span><span class="pill" id="mp">Parejas: 0/${PAIRS}</span></div><div class="hint" id="mh">¡Mira bien dónde está cada carro! 👀</div><div class="mem" style="grid-template-columns:repeat(4,1fr)">${deck.map((d, i) => `<button class="mc up" data-i="${i}" aria-label="Carta ${i + 1}"><div class="in"><div class="b">🏁</div>${face(d)}</div></button>`).join('')}</div>`;
    say('Mira bien dónde está cada carro'); const cards = $$('.mc', body);
    const peek = setTimeout(() => { if (!body.isConnected) return; cards.forEach(c => c.classList.remove('up')); lock = false; t0 = Date.now(); $('#mh').textContent = mix ? 'Une cada foto con su dibujo 🎨' : 'Busca los carros que son iguales 👀'; say(mix ? 'Une cada foto con su dibujo' : 'Ahora busca las parejas'); }, 1800 + PAIRS * 250);
    cards.forEach(el => el.onclick = () => {
      if (lock || el.classList.contains('up')) return; el.classList.add('up'); sfx.tap(); const i = +el.dataset.i;
      if (first === null) { first = i; return; }
      moves++; $('#mv').textContent = 'Intentos: ' + moves; const a = deck[first], b = deck[i], ea = cards[first];
      if (a.c.id === b.c.id) {
        ea.classList.add('done'); el.classList.add('done'); sfx.ok(); fxStars(el, 18); first = null; found++; $('#mp').textContent = `Parejas: ${found}/${PAIRS}`;
        if (found < PAIRS) say(pick(['¡Pareja!', '¡Muy bien!', '¡Igualitos!', `¡El ${colorName(a.c.color).toLowerCase()}!`]));
        else { S.st.memWins++; const stars = moves <= PAIRS + 2 ? 3 : moves <= PAIRS * 2 ? 2 : 1, coins = 4 + stars * 3, secs = Math.round((Date.now() - t0) / 1000); if (!S.st.memBest || moves < S.st.memBest) S.st.memBest = moves; sfx.win(); confetti(140); say(stars === 3 ? '¡Memoria de elefante!' : '¡Los encontraste todos!'); award(coins); setTimeout(() => { body.innerHTML = ''; resultCard(body, { medal: '⭐'.repeat(stars), title: stars === 3 ? '¡Memoria de elefante!' : '¡Muy bien!', text: `${moves} intentos en ${secs} segundos`, coins, again: memGame }); }, 900); }
      } else { lock = true; sfx.no(); ea.classList.add('miss'); el.classList.add('miss'); setTimeout(() => { ea.classList.remove('up', 'miss'); el.classList.remove('up', 'miss'); first = null; lock = false; }, 950); }
    });
    return () => clearTimeout(peek);
  });
};
function distinct2(pool, n) { const out = [], used = new Set(); for (const c of pool) { const k = c.color + c.tipo; if (!used.has(k)) { used.add(k); out.push(c); if (out.length === n) break; } } return out.length === n ? out : pool.slice(0, n); }
