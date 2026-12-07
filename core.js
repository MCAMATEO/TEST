'use strict';
/* ===== Núcleo: estado, utilidades, arte vectorial, audio, capacidades ===== */
const G = window.GARAGE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pad = n => String(n).padStart(3, '0');
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const COLORS = { 'Rojo': '#e53935', 'Azul': '#1e63e9', 'Verde': '#22a447', 'Negro': '#232733', 'Blanco': '#f4f6fa', 'Amarillo': '#ffcc00', 'Naranja': '#ff7a1a', 'Morado': '#8b3fd9', 'Gris / Plateado': '#9aa3b2', 'Dorado / Beige': '#d1a24a', 'Rosado / Vinotinto': '#d6246e' };
const COLOR_SHORT = { 'Gris / Plateado': 'Plateado', 'Dorado / Beige': 'Dorado', 'Rosado / Vinotinto': 'Rosado' };
const colorName = c => COLOR_SHORT[c] || c;
const TYPES = {
  sport: ['🏎️', 'Deportivo'], muscle: ['💪', 'Muscle'], hotrod: ['🔥', 'Hot Rod'], f1: ['🏁', 'Carreras'], truck: ['🛻', 'Camioneta'], suv: ['🚙', 'Todoterreno'],
  service: ['🚜', 'Trabajo'], fantasy: ['🦄', 'Fantasía'], cartoon: ['⚡', 'Personaje'], jet: ['✈️', 'Jet'], boat: ['🚤', 'Lancha'], classic: ['🚗', 'Clásico']
};
const BRANDS = ['Hot Wheels', 'Disney Pixar Cars (Mattel)', 'Matchbox', 'Die-Cast / Otros', 'Juguete Plástico'];
const CONF = { alta: ['✅ Confirmado', 'hi'], media: ['🔎 Probable', 'mid'], baja: ['❓ Por verificar', 'low'] };

/* ---------- Estado persistente (solo este navegador) ---------- */
const KEY = 'mini_garaje_v3';
const DEF = { pilot: 'Campeón', sound: true, voice: true, coins: 0, xp: 0, totalCoins: 0, favs: [], wish: [], bought: [], edits: {}, custom: [], seen: [], sel: 5, st: { races: 0, wins: 0, runBest: 0, memWins: 0, findStreak: 0, findBest: 0, scans: 0, posters: 0 }, badges: {} };
function loadS() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return { ...DEF, ...o, st: { ...DEF.st, ...(o.st || {}) } }; } catch (e) { return JSON.parse(JSON.stringify(DEF)); } }
let S = loadS();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function offGet(id) { try { return localStorage.getItem('mg_off_' + id) || ''; } catch (e) { return ''; } }
function offSet(id, v) { try { if (v) localStorage.setItem('mg_off_' + id, v); else localStorage.removeItem('mg_off_' + id); } catch (e) { toast('No hay espacio para guardar la foto'); } }

function cars() {
  const base = G.cars.map(c => ({ ...c, ...(S.edits[c.id] || {}) }));
  return base.concat(S.custom);
}
const byId = id => cars().find(c => c.id === id);
const photo = c => c.thumb || `img/cars/${pad(c.id)}.jpg`;

/* ---------- Estadísticas de juego (derivadas del tipo + dato real) ---------- */
const BASE_ST = { f1: [5, 4, 5], sport: [4, 4, 4], muscle: [3, 5, 3], hotrod: [3, 5, 2], truck: [2, 5, 3], suv: [2, 3, 4], service: [1, 3, 3], fantasy: [4, 3, 3], cartoon: [3, 3, 4], jet: [5, 4, 2], boat: [3, 3, 2], classic: [2, 3, 3] };
function hash(n) { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return x >>> 0; }
function stats(c) {
  const b = BASE_ST[c.tipo] || [3, 3, 3]; const h = hash(typeof c.id === 'number' ? c.id : 7);
  let [sp, po, gr] = b;
  sp = clamp(sp + ((h & 3) - 1), 1, 5); po = clamp(po + (((h >> 2) & 3) - 1), 1, 5); gr = clamp(gr + (((h >> 4) & 3) - 1), 1, 5);
  if (c.real && c.real.vmax_kmh) sp = clamp(Math.round(c.real.vmax_kmh / 70), 1, 5);
  return { sp, po, gr };
}

/* ---------- Arte vectorial (dibujo infantil de cada carro por tipo y color) ---------- */
function shade(hex, p) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = p < 0 ? 0 : 255, t = Math.abs(p); r = Math.round((f - r) * t + r); g = Math.round((f - g) * t + g); b = Math.round((f - b) * t + b); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
function wheel(x, y, r) { return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#1b1f2a"/><circle cx="${x}" cy="${y}" r="${r * .55}" fill="#cfd6e4"/><circle cx="${x}" cy="${y}" r="${r * .2}" fill="#6b7488"/></g>`; }
var artSVG = function (c, w) {
  const col = COLORS[c.color] || '#e53935', dk = shade(col, -.35), lt = shade(col, .45), t = c.tipo || 'sport';
  const win = '#bfe6ff', st = `stroke="${dk}" stroke-width="2.4" stroke-linejoin="round"`;
  let b = '', wh = wheel(50, 80, 14) + wheel(152, 80, 14);
  const hi = (d) => `<path d="${d}" fill="#fff" opacity=".35"/>`;
  if (t === 'f1') {
    wh = wheel(38, 76, 15) + wheel(164, 76, 17);
    b = `<path d="M6 72 L60 68 L92 58 Q112 52 128 56 L170 62 L196 66 L196 76 L6 76Z" fill="${col}" ${st}/><rect x="2" y="64" width="26" height="8" rx="2" fill="${dk}"/><path d="M158 42 h34 v8 h-34z" fill="${dk}"/><rect x="172" y="48" width="4" height="16" fill="${dk}"/><ellipse cx="108" cy="54" rx="13" ry="8" fill="${win}" ${st}/><circle cx="110" cy="50" r="6" fill="#ffd9b0" stroke="${dk}" stroke-width="2"/>`;
  } else if (t === 'truck') {
    b = `<path d="M8 80 L8 60 L22 56 L62 52 L76 34 L116 34 L120 52 L194 52 L194 80Z" fill="${col}" ${st}/><path d="M80 38 L112 38 L114 51 L70 51Z" fill="${win}" ${st}/><path d="M122 54 H192" stroke="${dk}" stroke-width="3"/>${hi('M12 60 L62 55 L72 40')}`;
  } else if (t === 'suv' || t === 'service') {
    b = `<path d="M8 80 L8 56 L30 52 L48 32 L152 32 L172 50 L194 56 L194 80Z" fill="${col}" ${st}/><path d="M54 36 L96 36 L96 52 L40 52Z M102 36 L148 36 L162 52 L102 52Z" fill="${win}" ${st}/>${t === 'service' ? `<rect x="2" y="60" width="22" height="18" rx="3" fill="#ff9a00" stroke="${dk}" stroke-width="2"/>` : ''}`;
  } else if (t === 'muscle' || t === 'hotrod' || t === 'classic') {
    b = `<path d="M6 80 L10 60 L52 54 L70 36 L128 36 L146 54 L190 60 L194 80Z" fill="${col}" ${st}/><path d="M74 40 L124 40 L138 53 L60 53Z" fill="${win}" ${st}/>${t === 'hotrod' ? `<rect x="22" y="46" width="22" height="12" rx="3" fill="#cfd6e4" stroke="#333" stroke-width="2"/><rect x="26" y="40" width="14" height="8" fill="#9aa3b2" stroke="#333" stroke-width="2"/>` : ''}<path d="M148 60 L190 64" stroke="#fff" stroke-width="3" opacity=".5"/>${hi('M14 60 L52 56 L72 40')}`;
    if (t === 'hotrod') wh = wheel(48, 78, 13) + wheel(152, 76, 18);
  } else if (t === 'cartoon') {
    b = `<path d="M8 80 Q6 56 36 50 Q52 24 108 24 Q152 24 166 50 Q194 54 194 80Z" fill="${col}" ${st}/><path d="M58 50 Q64 32 106 32 Q144 32 150 50Z" fill="${win}" ${st}/><circle cx="86" cy="42" r="12" fill="#fff" stroke="${dk}" stroke-width="2.4"/><circle cx="120" cy="42" r="12" fill="#fff" stroke="${dk}" stroke-width="2.4"/><circle cx="89" cy="43" r="5" fill="#2b6cff"/><circle cx="123" cy="43" r="5" fill="#2b6cff"/><circle cx="90.5" cy="41" r="1.8" fill="#fff"/><circle cx="124.5" cy="41" r="1.8" fill="#fff"/><path d="M92 66 Q120 78 150 66" fill="none" stroke="${dk}" stroke-width="3" stroke-linecap="round"/>`;
  } else if (t === 'jet' || t === 'boat') {
    b = `<path d="M4 76 L60 62 L110 54 L150 52 L198 64 L198 78 L4 78Z" fill="${col}" ${st}/><path d="M100 54 L130 28 L150 28 L142 54Z" fill="${dk}"/><path d="M90 56 Q110 40 138 52Z" fill="${win}" ${st}/><path d="M168 56 L186 36 L196 36 L192 58Z" fill="${dk}"/>`;
  } else if (t === 'fantasy') {
    b = `<path d="M6 80 Q10 58 40 54 L76 38 Q108 28 138 40 L170 54 Q194 58 194 80Z" fill="${col}" ${st}/><path d="M80 42 Q106 33 132 44 L140 54 L70 54Z" fill="${win}" ${st}/><path d="M140 42 L168 20 L172 44Z" fill="${dk}"/><path d="M6 66 L-4 60 L6 56Z" fill="#ffb300"/><path d="M100 66 l10 -6 l10 6 l10 -6 l10 6" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`;
  } else { // sport
    b = `<path d="M6 80 Q8 62 38 58 L72 42 Q102 30 132 42 L164 56 Q194 60 194 80Z" fill="${col}" ${st}/><path d="M76 46 Q102 36 128 46 L144 56 L62 56Z" fill="${win}" ${st}/><path d="M160 46 h28 v5 h-28z" fill="${dk}"/>${hi('M12 62 L40 58 L74 44')}<path d="M92 56 L96 78" stroke="#fff" stroke-width="3" opacity=".4"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 6 212 92"${w ? ` width="${w}"` : ''} role="img" aria-label="${esc(c.nombre)}"><ellipse cx="100" cy="95" rx="86" ry="5" fill="#000" opacity=".18"/>${b}${wh}</svg>`;
}
const spriteCache = {};
function sprite(c) {
  const k = c.color + '|' + c.tipo; if (spriteCache[k]) return spriteCache[k];
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artSVG(c, 424).replace('viewBox="-6 6 212 92"', 'viewBox="-6 6 212 92" height="184"'));
  spriteCache[k] = im; return im;
}

/* ---------- Audio (efectos sintetizados) ---------- */
let AC = null;
function beep(freq = 660, dur = .12, type = 'sine', vol = .08, slide = 0) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  } catch (e) { }
}
const sfx = {
  tap: () => beep(520, .07, 'triangle', .07, 380), ok: () => { beep(660, .1, 'triangle'); setTimeout(() => beep(880, .14, 'triangle'), 90); },
  no: () => beep(200, .22, 'sawtooth', .05, -80), star: () => beep(990, .09, 'square', .04, 500), hit: () => beep(140, .25, 'sawtooth', .08, -60),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .16, 'triangle', .09), i * 110)), count: () => beep(440, .18, 'square', .06), go: () => beep(880, .35, 'square', .07)
};
function confetti(n = 90) { try { if (typeof window.confetti === 'function') window.confetti({ particleCount: n, spread: 75, origin: { y: .65 }, colors: ['#ff6a00', '#ffd400', '#0a4bd6', '#e5383b', '#12b76a'] }); } catch (e) { } }

/* ---------- Capacidades de la plataforma (voz, IA, descargas) ---------- */
const CAP = { tts: null, sample: null, dl: null, images: false };
(async () => {
  try { if (window.claude && claude.use) { CAP.tts = await claude.use('tts'); } } catch (e) { }
  try { if (window.claude && claude.use) { CAP.sample = await claude.use('sample'); if (CAP.sample && CAP.sample.limits) { const l = await CAP.sample.limits(); CAP.images = !!(l && l.images); } } } catch (e) { }
  try { if (window.claude && claude.use) { CAP.dl = await claude.use('downloads'); } } catch (e) { }
  if (typeof onCaps === 'function') onCaps();
})();
function say(text) {
  if (!S.voice || !text) return;
  try {
    if (CAP.tts) { CAP.tts.speak(text, { language: 'es', voice: 'rounded', rate: .95 }).catch(() => { }); return; }
    if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(text); u.lang = 'es-419'; u.rate = .95; u.pitch = 1.15; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  } catch (e) { }
}
function stopSay() { try { if (CAP.tts && CAP.tts.stop) CAP.tts.stop(); if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { } }

/* ---------- Progreso: monedas, XP, nivel, insignias ---------- */
const LEVELS = ['Aprendiz', 'Piloto', 'Turbo', 'Campeón', 'Súper Campeón', 'Leyenda'];
const lvl = () => Math.min(LEVELS.length - 1, Math.floor(S.xp / 60));
const lvlProgress = () => lvl() >= LEVELS.length - 1 ? 100 : ((S.xp % 60) / 60) * 100;
const BADGES = [
  ['first', '🏁', 'Primera carrera', s => s.st.races >= 1], ['win', '🥇', 'Primer lugar', s => s.st.wins >= 1], ['win5', '🏆', '5 victorias', s => s.st.wins >= 5],
  ['run', '⭐', '20 estrellas', s => s.st.runBest >= 20], ['mem', '🧠', 'Memoria de elefante', s => s.st.memWins >= 1], ['find', '🎯', '5 aciertos seguidos', s => s.st.findBest >= 5],
  ['exp', '🔍', 'Explorador', s => s.seen.length >= 20], ['exp2', '🗺️', 'Súper explorador', s => s.seen.length >= 60], ['scan', '📷', 'Escáner mágico', s => s.st.scans >= 1],
  ['poster', '🖼️', 'Artista del póster', s => s.st.posters >= 1], ['fav', '💛', 'Tres favoritos', s => s.favs.length >= 3], ['rich', '💰', '100 monedas', s => s.totalCoins >= 100]
];
function award(coins, xp) {
  const before = lvl(); S.coins += coins; S.totalCoins += coins; S.xp += xp != null ? xp : coins; const nb = [];
  BADGES.forEach(b => { if (!S.badges[b[0]] && b[3](S)) { S.badges[b[0]] = 1; nb.push(b); } });
  save(); refreshTop();
  if (lvl() > before) { setTimeout(() => { toast(`🎉 ¡Nivel nuevo: ${LEVELS[lvl()]}!`); sfx.win(); confetti(120); }, 600); }
  nb.forEach((b, i) => setTimeout(() => { toast(`${b[1]} ¡Nueva insignia: ${b[2]}!`); sfx.ok(); }, 1200 + i * 1600));
}
function seen(id) { if (!S.seen.includes(id)) { S.seen.push(id); award(0, 1); } }

let toastT;
function toast(msg) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 2600); }
function refreshTop() { const a = $('#pCoins'), b = $('#pLvl'); if (a) a.textContent = S.coins; if (b) b.textContent = LEVELS[lvl()]; const n = $('#pName'); if (n) n.textContent = S.pilot; }

/* ---------- Enlaces de búsqueda (foto oficial / videos) ---------- */
const gimg = q => 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q);
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const wiki = q => 'https://hotwheels.fandom.com/wiki/Special:Search?query=' + encodeURIComponent(q);

/* ---------- Utilidades de imagen ---------- */
function fileToImage(file) { return new Promise((res, rej) => { const u = URL.createObjectURL(file); const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; }); }
function imgToBlob(im, max = 1600, q = .85) { const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(b => r({ blob: b, canvas: c }), 'image/jpeg', q)); }
function loadImg(src) { return new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; }); }
