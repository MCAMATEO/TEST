'use strict';
/* ===== Vistas: garaje, ficha, jugar (hub), papá ===== */
const ACTS = {};
const F = { color: '', tipo: '', q: '', fav: false };
let TAB = 'garaje', PTAB = 'tienda', PQ = '';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const selCar = () => byId(S.sel) || cars()[0];

function filtered() {
  const q = norm(F.q).trim();
  return cars().filter(c => {
    if (F.color && c.color !== F.color) return false; if (F.tipo && c.tipo !== F.tipo) return false; if (F.fav && !S.favs.includes(c.id)) return false;
    if (q) { const hay = norm([c.nombre, c.nombreOriginal, c.casting, c.codigo, c.serie, c.color, colorName(c.color), c.ref, c.detalles, c.marca, (TYPES[c.tipo] || [])[1], c.id].join(' ')); return q.split(/\s+/).every(w => hay.includes(w)); }
    return true;
  });
}
function tileHTML(c) {
  const cf = CONF[c.conf] || CONF.baja;
  return `<button class="tile" data-act="open" data-id="${c.id}" aria-label="${esc(c.nombre)}"><div class="ph"><img loading="lazy" src="${esc(photo(c))}" alt=""><span class="cdot" style="background:${COLORS[c.color] || '#999'}"></span>${S.favs.includes(c.id) ? '<span class="fv">⭐</span>' : ''}${c.dup ? '<span class="rp">x2+</span>' : ''}</div><div class="nm">${esc(c.nombre)}</div></button>`;
}
function gridHTML() {
  const l = filtered();
  if (!l.length) return `<div class="card empty"><div style="font-size:60px">🟢</div><h3 class="fun" style="font-size:24px">¡Luz verde!</h3><p class="muted">No hay ningún carro así en el garaje. ¡Si es de tienda, aún NO lo tienen!</p><div class="row" style="justify-content:center"><button class="btn green" data-act="addNew">➕ Agregarlo</button><button class="btn white" data-act="clearF">Ver todos</button></div></div>`;
  return `<p class="sub" style="margin:2px 4px 10px">Mostrando <b>${l.length}</b> de ${cars().length} carros</p><div class="grid">${l.map(tileHTML).join('')}</div>`;
}
function carOfDay() { const a = cars(); const d = Math.floor(Date.now() / 864e5); return a[hash(d) % a.length]; }

function viewGaraje() {
  const day = carOfDay(), a = cars();
  const dots = `<button class="dot ${F.color === '' ? 'on' : ''}" data-act="fcolor" data-v="" style="background:conic-gradient(#e53935,#ffcc00,#22a447,#1e63e9,#8b3fd9,#e53935)" aria-label="Todos los colores"></button>` + Object.keys(COLORS).filter(k => a.some(c => c.color === k)).map(k => `<button class="dot ${F.color === k ? 'on' : ''}" data-act="fcolor" data-v="${esc(k)}" style="background:${COLORS[k]}" aria-label="${esc(colorName(k))}"></button>`).join('');
  const tchips = `<button class="tchip ${F.tipo === '' && !F.fav ? 'on' : ''}" data-act="ftipo" data-v="">🚗 Todos</button><button class="tchip ${F.fav ? 'on' : ''}" data-act="ffav">⭐ Favoritos</button>` + Object.keys(TYPES).filter(k => a.some(c => c.tipo === k)).map(k => `<button class="tchip ${F.tipo === k ? 'on' : ''}" data-act="ftipo" data-v="${k}">${TYPES[k][0]} ${TYPES[k][1]}</button>`).join('');
  return `<div class="hero"><div class="card me"><span class="stripe">🏁</span><div class="sub" style="color:#cfe0ff">¡Bienvenido al garaje de</div><h2 class="fun">${esc(S.pilot)}! 🏎️</h2><div class="row" style="margin-top:8px"><span class="chip">🏅 ${LEVELS[lvl()]}</span><span class="chip">🪙 ${S.coins}</span><span class="chip">🚗 ${a.length} carros</span></div><div class="xpbar"><i style="width:${lvlProgress()}%"></i></div><div class="row" style="margin-top:12px"><button class="btn big" data-act="tab" data-v="jugar">🎮 ¡A jugar!</button><button class="btn white" data-act="tab" data-v="escaner">📷 Escanear</button></div></div>
  <div class="card day"><img src="${esc(photo(day))}" alt=""><div><div class="sub">⭐ Carro del día</div><h3 class="fun" style="font-size:20px">${esc(day.nombre)}</h3><button class="btn sm orange" style="margin-top:8px" data-act="open" data-id="${day.id}">Conócelo</button></div></div></div>
  <h2 class="sec fun">Mis carros</h2>
  <input class="search" id="q" placeholder="Busca: nombre, color, código, serie…" value="${esc(F.q)}" autocomplete="off" style="margin-bottom:10px">
  <div class="dots">${dots}</div><div class="tchips">${tchips}</div><div id="gridBox">${gridHTML()}</div>`;
}
ACTS.fcolor = t => { F.color = t.dataset.v; sfx.tap(); render(); };
ACTS.ftipo = t => { F.tipo = t.dataset.v; F.fav = false; sfx.tap(); render(); };
ACTS.ffav = () => { F.fav = !F.fav; if (F.fav) F.tipo = ''; sfx.tap(); render(); };
ACTS.clearF = () => { F.color = F.tipo = F.q = ''; F.fav = false; render(); };
ACTS.tab = t => go(t.dataset.v);

/* ---------- Ficha del carro ---------- */
let OV = null;
function openSheet(title, html, cls = '') {
  closeSheet(); stopSay();
  OV = document.createElement('div'); OV.className = 'ov'; OV.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true"><div class="hd"><h3 class="fun" id="shTitle"></h3><button class="x" data-act="close" aria-label="Cerrar">✕</button></div><div class="bd" id="shBody">${html}</div></div>`;
  $('#shTitle', OV).textContent = title; document.body.appendChild(OV);
  OV.addEventListener('click', e => { if (e.target === OV) closeSheet(); }); return OV;
}
function closeSheet() { if (OV) { OV.remove(); OV = null; } stopSay(); }
ACTS.close = () => closeSheet();
let CUR = null, PMODE = 'foto';
ACTS.open = t => openCar(+t.dataset.id || t.dataset.id);
function bigPhoto(c) {
  if (PMODE === 'dibujo') return artSVG(c);
  if (PMODE === 'oficial') { const o = offGet(c.id); return o ? `<img src="${o}" alt="Foto oficial">` : `<div style="padding:16px;text-align:center;color:#fff;font-size:14px">Aún no hay foto oficial.<br>1) Toca <b>🔗 Buscar foto oficial</b><br>2) Guarda la imagen<br>3) Súbela aquí 👇<br><label class="btn sm" style="margin-top:10px">📤 Subir foto oficial<input type="file" accept="image/*" id="offFile" class="sr"></label></div>`; }
  return `<img src="${esc(photo(c))}" alt="Foto real de ${esc(c.nombre)}">`;
}
function statRows(c) {
  const s = stats(c), r = (e, n, v, col) => `<div class="stat"><span style="font-size:24px">${e}</span><span>${n}</span><div class="segs" style="--c:${col}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= v ? 'f' : ''}"></i>`).join('')}</div></div>`;
  return r('🚀', 'Velocidad', s.sp, '#ff6a00') + r('💪', 'Potencia', s.po, '#e5383b') + r('🛞', 'Agarre', s.gr, '#0a4bd6');
}
function realBlock(c) {
  if (c.real) {
    const r = c.real, rows = [['Marca', r.marca], ['Modelo', r.modelo], ['Año', r.anio], ['País', r.pais], ['Motor', r.motor], ['Potencia', r.cv ? r.cv + ' CV' : null], ['Velocidad máx.', r.vmax_kmh ? '≈ ' + r.vmax_kmh + ' km/h' : null], ['0–100 km/h', r.cero_cien_s ? '≈ ' + r.cero_cien_s + ' s' : null]].filter(x => x[1]);
    return `<h2 class="sec fun">🚘 El carro de verdad</h2><div class="card" style="padding:8px 12px"><table class="sp">${rows.map(x => `<tr><td>${x[0]}</td><td><b>${esc(x[1])}</b></td></tr>`).join('')}</table>${c.conf === 'baja' ? '<p class="sub" style="margin:8px 2px">⚠️ Referencia de estilo: el modelo exacto aún está por confirmar. Cifras aproximadas del auto real.</p>' : '<p class="sub" style="margin:8px 2px">Cifras aproximadas del auto real de producción.</p>'}</div>`;
  }
  if (c.inspirado) return `<h2 class="sec fun">✨ ¿En qué se inspira?</h2><div class="card" style="padding:12px 14px">${esc(c.inspirado)}</div>`;
  return '';
}
function openCar(id) {
  const c = byId(id); if (!c) return; CUR = c; PMODE = 'foto'; seen(c.id);
  const cf = CONF[c.conf] || CONF.baja, fav = S.favs.includes(c.id), q = c.busqueda || c.nombre;
  const html = `<div id="bigph" class="big-ph">${bigPhoto(c)}</div>
  <div class="seg" id="pseg"><button class="on" data-act="pmode" data-v="foto">📷 Mi foto</button><button data-act="pmode" data-v="dibujo">🎨 Dibujo</button><button data-act="pmode" data-v="oficial">🏷️ Oficial</button></div>
  <div class="row" style="margin-bottom:6px"><button class="btn orange" data-act="speak">🔊 ¡Escúchalo!</button><button class="btn white" data-act="fav">${fav ? '⭐ Es favorito' : '☆ Favorito'}</button><button class="btn blue" data-act="raceWith">🏁 Correr con él</button></div>
  <div class="row" style="margin:8px 0"><span class="chip"><i style="width:14px;height:14px;border-radius:50%;background:${COLORS[c.color] || '#999'};border:2px solid #14213d;display:inline-block"></i>${esc(colorName(c.color))}</span><span class="chip">${(TYPES[c.tipo] || ['🚗', ''])[0]} ${esc((TYPES[c.tipo] || ['', 'Carro'])[1])}</span><span class="chip ${cf[1]}">${cf[0]}</span>${c.dup ? '<span class="chip" style="background:#ffe08a">🔁 Repetido</span>' : ''}</div>
  ${statRows(c)}
  ${c.dato ? `<div class="bubble">${esc(c.dato)}</div>` : ''}
  ${realBlock(c)}
  <h2 class="sec fun">🧾 Ficha de coleccionista</h2>
  <div class="card" style="padding:8px 12px"><table class="sp">
   <tr><td>Marca</td><td><b>${esc(c.marca)}</b></td></tr>
   <tr><td>Modelo (casting)</td><td><b>${esc(c.casting || 'Por confirmar')}</b></td></tr>
   <tr><td>Código / referencia</td><td><b>${esc(c.codigo || c.ref || '—')}</b></td></tr>
   <tr><td>Serie</td><td><b>${esc(c.serie || '—')}${c.num && c.num !== '—' ? ' · ' + esc(c.num) : ''}</b></td></tr>
   <tr><td>Detalles</td><td>${esc(c.detalles || '—')}</td></tr>
   <tr><td>Ubicación en la foto</td><td>${esc(c.zona || '—')}</td></tr></table>
   ${c.conf !== 'alta' ? `<p class="sub" style="margin:8px 2px">🔧 <b>Para confirmarlo:</b> voltea el carro; en la base vienen grabados el <b>nombre del modelo</b> y el <b>año</b>. Anótalo con ✏️ Editar. ${c.correccion ? '<br>📝 Nota de revisión: ' + esc(c.correccion) : ''}</p>` : ''}</div>
  <h2 class="sec fun">🌐 Más en internet</h2>
  <div class="row"><a class="btn sm white" target="_blank" rel="noopener noreferrer" href="${gimg(q)}">🔗 Buscar foto oficial</a><a class="btn sm white" target="_blank" rel="noopener noreferrer" href="${yt(q + ' review')}">▶️ Ver videos</a><a class="btn sm white" target="_blank" rel="noopener noreferrer" href="${wiki(c.casting || c.nombre)}">📚 Wiki coleccionistas</a></div>
  <div class="row" style="margin-top:14px;justify-content:space-between"><button class="btn sm white" data-act="locate">📍 Ver en la alfombra</button><button class="btn sm white" data-act="edit">✏️ Editar ficha</button></div>`;
  openSheet(c.nombre, html); say(c.voz);
}
ACTS.pmode = t => {
  PMODE = t.dataset.v; $('#bigph').innerHTML = bigPhoto(CUR); $$('#pseg button').forEach(b => b.classList.toggle('on', b === t)); sfx.tap();
};
document.addEventListener('change', async e => {
  if (e.target.id === 'offFile' && e.target.files[0]) {
    try { const im = await fileToImage(e.target.files[0]); const { canvas } = await imgToBlob(im, 700); offSet(CUR.id, canvas.toDataURL('image/jpeg', .8)); $('#bigph').innerHTML = bigPhoto(CUR); toast('🏷️ Foto oficial guardada'); } catch (er) { toast('No pude leer esa imagen'); }
  }
});
ACTS.speak = () => { const c = CUR; say(`${c.voz} Es de color ${colorName(c.color)}. ${c.dato || ''}`); sfx.tap(); };
ACTS.fav = () => { const i = S.favs.indexOf(CUR.id); if (i >= 0) S.favs.splice(i, 1); else { S.favs.push(CUR.id); sfx.ok(); } save(); award(0, 0); openCar(CUR.id); render(); };
ACTS.raceWith = () => { S.sel = CUR.id; save(); closeSheet(); toast('🏁 ¡Listo! Ya es tu piloto'); go('jugar'); };
ACTS.locate = () => { const id = CUR.id; closeSheet(); PTAB = 'mapa'; window._hl = id; go('papa'); };
ACTS.edit = () => {
  const c = CUR, opt = (arr, v) => arr.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  $('#shBody').innerHTML = `<form id="editForm"><label class="field"><span>Nombre</span><input name="nombre" value="${esc(c.nombre)}" required></label>
  <div class="row"><label class="field grow"><span>Color</span><select name="color">${opt(Object.keys(COLORS), c.color)}</select></label><label class="field grow"><span>Marca</span><select name="marca">${opt(BRANDS, c.marca)}</select></label></div>
  <label class="field"><span>Tipo</span><select name="tipo">${Object.keys(TYPES).map(k => `<option value="${k}" ${k === c.tipo ? 'selected' : ''}>${TYPES[k][0]} ${TYPES[k][1]}</option>`).join('')}</select></label>
  <label class="field"><span>Modelo (casting) — grabado en la base</span><input name="casting" value="${esc(c.casting || '')}"></label>
  <div class="row"><label class="field grow"><span>Código / referencia</span><input name="codigo" value="${esc(c.codigo || '')}"></label><label class="field grow"><span>Serie</span><input name="serie" value="${esc(c.serie || '')}"></label></div>
  <label class="field"><span>Notas</span><textarea name="detalles" rows="2">${esc(c.detalles || '')}</textarea></label>
  <label class="row" style="margin:8px 0"><input type="checkbox" name="ok" ${c.conf === 'alta' ? 'checked' : ''} style="width:22px;height:22px"> <b>Ya lo confirmé con la base del carro / la caja</b></label>
  <div class="row" style="justify-content:space-between"><div>${c.custom ? '<button type="button" class="btn sm red" data-act="delCar">🗑 Quitar</button>' : ''}</div><div class="row"><button type="button" class="btn white" data-act="open" data-id="${c.id}">Cancelar</button><button class="btn green" type="submit">💾 Guardar</button></div></div></form>`;
  $('#editForm').onsubmit = ev => {
    ev.preventDefault(); const f = new FormData(ev.target), p = { nombre: f.get('nombre').trim(), color: f.get('color'), marca: f.get('marca'), tipo: f.get('tipo'), casting: f.get('casting').trim() || null, codigo: f.get('codigo').trim() || null, serie: f.get('serie').trim() || null, detalles: f.get('detalles').trim() };
    if (f.get('ok')) { p.conf = 'alta'; p.verificado = true; }
    if (c.custom) { const i = S.custom.findIndex(x => x.id === c.id); S.custom[i] = { ...S.custom[i], ...p }; } else S.edits[c.id] = { ...(S.edits[c.id] || {}), ...p };
    save(); toast('💾 Ficha guardada'); openCar(c.id); render();
  };
};
ACTS.delCar = () => { if (!CUR.custom) return; S.custom = S.custom.filter(x => x.id !== CUR.id); save(); closeSheet(); toast('Carro quitado'); render(); };

/* ---------- Agregar carro manual ---------- */
ACTS.addNew = () => addCarSheet({});
function addCarSheet(pre) {
  const opt = (arr, v) => arr.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  openSheet('➕ Agregar carro', `<form id="addForm"><label class="field"><span>Nombre *</span><input name="nombre" required value="${esc(pre.nombre || '')}" placeholder="Ej: Mate, Donut Drifter…"></label>
  <div class="row"><label class="field grow"><span>Color</span><select name="color">${opt(Object.keys(COLORS), pre.color || 'Rojo')}</select></label><label class="field grow"><span>Marca</span><select name="marca">${opt(BRANDS, pre.marca || 'Hot Wheels')}</select></label></div>
  <label class="field"><span>Tipo</span><select name="tipo">${Object.keys(TYPES).map(k => `<option value="${k}" ${k === (pre.tipo || 'sport') ? 'selected' : ''}>${TYPES[k][0]} ${TYPES[k][1]}</option>`).join('')}</select></label>
  <label class="field"><span>Modelo / código / serie</span><input name="serie" value="${esc(pre.serie || '')}"></label>
  <div class="row" style="justify-content:flex-end"><button type="button" class="btn white" data-act="close">Cancelar</button><button class="btn green">💾 Guardar en el garaje</button></div></form>`);
  $('#addForm').onsubmit = ev => { ev.preventDefault(); const f = new FormData(ev.target); addCustom({ nombre: f.get('nombre').trim(), color: f.get('color'), marca: f.get('marca'), tipo: f.get('tipo'), serie: f.get('serie').trim() }); closeSheet(); toast('🚗 ¡Carro agregado!'); render(); };
}
function addCustom(p) {
  const id = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 99);
  const c = { id, custom: true, nombre: p.nombre || 'Carro nuevo', nombreOriginal: p.nombre, voz: `¡Es ${p.nombre || 'un carro nuevo'}!`, tipo: p.tipo || 'sport', color: p.color || 'Rojo', marca: p.marca || 'Hot Wheels', casting: p.casting || null, codigo: null, serie: p.serie || null, conf: p.conf || 'baja', real: null, inspirado: p.real ? 'Parecido a: ' + p.real : null, dato: p.dato || '', busqueda: `${p.marca || ''} ${p.nombre || ''}`.trim(), detalles: p.detalles || 'Agregado a mano', zona: 'Agregado por escáner/mano', dup: '', ref: 'Por confirmar', verificado: false, thumb: p.thumb || null };
  S.custom.push(c); save(); return c;
}

/* ---------- Selector de carro del jugador ---------- */
ACTS.pickCar = () => {
  openSheet('¿Con qué carro juegas?', `<div class="grid">${cars().map(c => `<button class="tile" data-act="selCar" data-id="${c.id}" style="${S.sel === c.id ? 'outline:5px solid #ffd400' : ''}"><div class="ph"><img loading="lazy" src="${esc(photo(c))}" alt=""></div><div class="nm">${esc(c.nombre)}</div></button>`).join('')}</div>`);
};
ACTS.selCar = t => { S.sel = +t.dataset.id || t.dataset.id; save(); closeSheet(); sfx.ok(); say(selCar().voz); render(); };

/* ---------- Hub de juegos ---------- */
function viewJugar() {
  const c = selCar();
  return `<div class="card" style="padding:14px;display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#fff,#ffe9c7)"><div style="width:42%;max-width:240px">${artSVG(c)}</div><div class="grow"><div class="sub">Tu piloto</div><h2 class="fun" style="font-size:24px">${esc(c.nombre)}</h2><div style="max-width:260px">${statRows(c)}</div><button class="btn sm orange" data-act="pickCar">🔄 Cambiar carro</button></div></div>
  <h2 class="sec fun">🎮 Elige un juego</h2>
  <div class="games">
   <button class="gcard" data-act="game" data-v="race" style="background:linear-gradient(160deg,#e5383b,#ff6a00)"><span class="e">🏁</span><h3>Carrera</h3><small>¡Toca rápido para ganar!</small></button>
   <button class="gcard" data-act="game" data-v="run" style="background:linear-gradient(160deg,#0a4bd6,#3b82f6)"><span class="e">⭐</span><h3>Esquiva y recoge</h3><small>Agarra estrellas</small></button>
   <button class="gcard" data-act="game" data-v="find" style="background:linear-gradient(160deg,#12b76a,#4ade80)"><span class="e">🎯</span><h3>¡Encuéntralo!</h3><small>Colores y nombres</small></button>
   <button class="gcard" data-act="game" data-v="mem" style="background:linear-gradient(160deg,#7c3aed,#c084fc)"><span class="e">🧠</span><h3>Memoria</h3><small>Busca las parejas</small></button>
  </div>
  <h2 class="sec fun">🏅 Mis insignias <span class="sub">(${BADGES.filter(b => S.badges[b[0]]).length}/${BADGES.length})</span></h2>
  <div class="badges">${BADGES.map(b => `<div class="badge ${S.badges[b[0]] ? '' : 'off'}"><span class="e">${b[1]}</span>${b[2]}</div>`).join('')}</div>`;
}

/* ---------- Papá ---------- */
function viewPapa() {
  const subs = [['tienda', '🛒 ¿Ya lo tiene?'], ['album', '🏆 Colecciones'], ['stats', '📊 Gráficas'], ['mapa', '🗺️ Mapa'], ['ajustes', '⚙️ Ajustes']];
  let body = '';
  if (PTAB === 'tienda') body = papaTienda(); else if (PTAB === 'album') body = papaAlbum(); else if (PTAB === 'stats') body = papaStats(); else if (PTAB === 'mapa') body = papaMapa(); else body = papaAjustes();
  return `<div class="subtabs">${subs.map(s => `<button class="${PTAB === s[0] ? 'on' : ''}" data-act="ptab" data-v="${s[0]}">${s[1]}</button>`).join('')}</div>${body}`;
}
ACTS.ptab = t => { PTAB = t.dataset.v; render(); };
function dupGroups() { const m = {}; cars().forEach(c => { if (c.dup) (m[c.dup] = m[c.dup] || []).push(c); }); return Object.entries(m); }
function papaTienda() {
  const q = norm(PQ).trim(); const res = q ? cars().filter(c => q.split(/\s+/).every(w => norm([c.nombre, c.nombreOriginal, c.casting, c.codigo, c.serie, c.color, colorName(c.color), c.ref, c.detalles, c.marca].join(' ')).includes(w))) : [];
  const dg = dupGroups();
  return `<div class="card" style="padding:14px"><h3 class="fun" style="font-size:22px">¿Ya lo tiene? 🛒</h3><p class="sub">Estás en la juguetería: escribe el nombre, color o código, o usa una foto.</p>
  <input class="search" id="pq" value="${esc(PQ)}" placeholder="Ej: taco, McQueen, GRX26, azul…" autocomplete="off"><div class="row" style="margin-top:10px"><button class="btn orange" data-act="scanShop">📷 Foto del carro de la tienda</button></div><div id="pres" style="margin-top:12px">${q ? (res.length ? `<div class="light y">🟡 Ya tiene <b>${res.length}</b> parecido${res.length > 1 ? 's' : ''}. ¡Mira antes de comprar!</div><div class="grid" style="margin-top:12px">${res.slice(0, 24).map(tileHTML).join('')}</div>` : `<div class="light g">🟢 ¡Luz verde! No está en el garaje. <br><button class="btn green sm" style="margin-top:8px" data-act="addNew">➕ Si lo compras, agrégalo</button></div>`) : ''}</div></div>
  <h2 class="sec fun">🚫 Ojo: ya tiene repetidos</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${dg.map(([k, l]) => `<div class="card" style="padding:10px"><b>${esc(k)}</b><div class="row" style="margin-top:8px;flex-wrap:nowrap;overflow:auto">${l.map(c => `<button data-act="open" data-id="${c.id}" style="flex:none"><img class="mini" src="${esc(photo(c))}" style="width:58px;height:58px" alt="${esc(c.nombre)}"></button>`).join('')}</div></div>`).join('')}</div>`;
}
document.addEventListener('input', e => {
  if (e.target.id === 'q') { F.q = e.target.value; $('#gridBox').innerHTML = gridHTML(); }
  if (e.target.id === 'pq') { PQ = e.target.value; clearTimeout(window._pqT); window._pqT = setTimeout(() => { const p = $('#pres'); if (p) { const keep = PQ; render(); const i = $('#pq'); if (i) { i.focus(); i.setSelectionRange(keep.length, keep.length); } } }, 250); }
});
function ring(p, col) { const r = 26, c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#eadfca" stroke-width="9"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" font-size="15" font-weight="900" fill="#14213d" font-family="Fredoka">${Math.round(p * 100)}%</text></svg>`; }
function papaAlbum() {
  const wishN = S.wish.length;
  return `<div class="card" style="padding:12px 14px;background:linear-gradient(120deg,#0a4bd6,#ff6a00);color:#fff"><h3 class="fun" style="font-size:22px">Álbum de colecciones</h3><p class="sub" style="color:#fff">Lo que ya tiene y lo que falta de cada serie. ⭐ guarda en Deseados (${wishN}).</p><button class="btn sm white" data-act="copyWish">📋 Copiar lista de deseados</button></div><div style="height:12px"></div>` +
    G.collections.map(col => {
      const miss = col.missing.filter(m => !S.bought.includes(col.id + '::' + m.name)), own = col.total - miss.length, owned = (col.ownedIds || []).map(byId).filter(Boolean);
      return `<div class="card col"><div class="row" style="flex-wrap:nowrap"><div>${ring(own / col.total, col.badgeColor || '#ff6a00')}</div><div class="grow"><h3 class="fun" style="font-size:20px">${esc(col.name)}</h3><div class="sub">${own} de ${col.total} · ${esc(col.brand)}</div></div></div><p class="sub" style="margin:8px 2px">${esc(col.desc)}</p>
      ${owned.length ? `<div class="row" style="margin-top:6px">${owned.map(c => `<button data-act="open" data-id="${c.id}"><img class="mini" src="${esc(photo(c))}" alt="${esc(c.nombre)}"></button>`).join('')}<span class="chip hi">✅ Ya tiene</span></div>` : ''}
      ${miss.map(m => { const k = col.id + '::' + m.name, w = S.wish.includes(k); return `<div class="miss"><div class="grow"><b>${esc(m.num)} · ${esc(m.name)}</b><div class="sub">${esc(m.ref)} · ${esc(m.color)}</div></div><a class="btn sm white" target="_blank" rel="noopener noreferrer" href="${gimg((m.brand || 'Hot Wheels') + ' ' + m.name + ' ' + m.ref)}">🔗</a><button class="btn sm ${w ? '' : 'white'}" data-act="wish" data-k="${esc(k)}">${w ? '⭐' : '☆'}</button><button class="btn sm green" data-act="bought" data-k="${esc(k)}" title="Ya lo conseguí">✔</button></div>`; }).join('')}</div>`;
    }).join('');
}
ACTS.wish = t => { const k = t.dataset.k, i = S.wish.indexOf(k); if (i >= 0) S.wish.splice(i, 1); else { S.wish.push(k); sfx.ok(); } save(); render(); };
ACTS.bought = t => { const k = t.dataset.k; if (!S.bought.includes(k)) { S.bought.push(k); S.wish = S.wish.filter(x => x !== k); sfx.win(); confetti(60); award(5); toast('🎉 ¡Nuevo en la colección!'); } save(); render(); };
ACTS.copyWish = () => { const t = S.wish.map(k => k.split('::')[1]).join('\n') || 'Sin deseados todavía'; copyText(t); };
function copyText(t) { try { navigator.clipboard.writeText(t).then(() => toast('📋 Copiado'), () => fallbackCopy(t)); } catch (e) { fallbackCopy(t); } }
function fallbackCopy(t) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('📋 Copiado'); } catch (e) { toast('No se pudo copiar'); } a.remove(); }
function barsHTML(title, rows, total) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="card bars" style="padding:12px 14px;margin-bottom:12px"><h3 class="fun" style="font-size:19px">${title}</h3>${rows.map(r => `<div class="br"><span>${r[0]}</span><div class="bar2"><i style="width:${(r[1] / max) * 100}%;background:${r[2]}"></i></div><b>${r[1]}</b></div>`).join('')}</div>`;
}
function papaStats() {
  const a = cars(), cnt = (f) => { const m = {}; a.forEach(c => { const k = f(c); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  const conf = cnt(c => c.conf || 'baja'), okN = a.filter(c => c.conf === 'alta' || c.conf === 'media').length;
  return `<div class="card" style="padding:14px;margin-bottom:12px;background:linear-gradient(120deg,#fff,#fff3d6)"><div class="row" style="flex-wrap:nowrap"><div>${ring(okN / a.length, '#12b76a')}</div><div><h3 class="fun" style="font-size:20px">Referencias verificadas</h3><p class="sub" style="margin:2px 0">${okN} de ${a.length} identificados con confianza media o alta. Para el resto, voltea el carro, lee el nombre del modelo en la base y edita la ficha ✏️.</p></div></div></div>`
    + barsHTML('🎨 Carros por color', cnt(c => c.color).map(([k, n]) => [colorName(k), n, COLORS[k] || '#999']))
    + barsHTML('🚗 Carros por tipo', cnt(c => c.tipo).map(([k, n]) => [(TYPES[k] || ['', k]).join(' '), n, '#ff6a00']))
    + barsHTML('🏷️ Carros por marca', cnt(c => c.marca).map(([k, n]) => [k.replace(' (Mattel)', ''), n, '#0a4bd6']))
    + barsHTML('🔎 Confianza de identificación', conf.map(([k, n]) => [(CONF[k] || CONF.baja)[0], n, k === 'alta' ? '#12b76a' : k === 'media' ? '#3b82f6' : '#f59e0b']));
}
function papaMapa() {
  const hl = window._hl;
  return `<div class="card" style="padding:12px"><h3 class="fun" style="font-size:20px">Mapa de la alfombra</h3><p class="sub">Toca un número para abrir su ficha. Naranja: general · rojo: personajes Cars.</p><div class="mapbox"><img src="img/map.jpg" alt="Foto de la colección sobre la alfombra">${cars().filter(c => c.x != null).map(c => `<button class="pin ${c.tipo === 'cartoon' ? 'cartoon' : ''} ${hl === c.id ? 'hl' : ''}" style="left:${c.x}%;top:${c.y}%" data-act="open" data-id="${c.id}" aria-label="${esc(c.nombre)}">${c.id}</button>`).join('')}</div></div>`;
}
function papaAjustes() {
  return `<div class="card" style="padding:14px"><label class="field"><span>Nombre del piloto</span><input id="pilotIn" value="${esc(S.pilot)}" maxlength="24"></label>
  <label class="row" style="margin:10px 0"><input type="checkbox" id="optSound" ${S.sound ? 'checked' : ''} style="width:22px;height:22px"><b>🔊 Efectos de sonido</b></label>
  <label class="row" style="margin:10px 0"><input type="checkbox" id="optVoice" ${S.voice ? 'checked' : ''} style="width:22px;height:22px"><b>🗣️ Voz que lee los carros</b></label>
  <div class="row"><button class="btn blue" data-act="copyAll">📋 Copiar inventario completo</button><button class="btn red" data-act="reset">♻️ Reiniciar progreso</button></div>
  <p class="sub" style="margin-top:14px">💾 Tu progreso, favoritos, ediciones y carros agregados se guardan solo en este navegador. IA ${CAP.sample ? '✅ disponible' : '— no disponible aquí'} · Voz ${CAP.tts ? '✅' : '(del navegador)'} · Descarga de póster ${CAP.dl ? '✅' : '— (usa captura/guardar imagen)'}</p></div>`;
}
document.addEventListener('change', e => {
  if (e.target.id === 'optSound') { S.sound = e.target.checked; save(); } if (e.target.id === 'optVoice') { S.voice = e.target.checked; save(); }
  if (e.target.id === 'pilotIn') { S.pilot = e.target.value.trim() || 'Campeón'; save(); refreshTop(); toast('✅ Nombre guardado'); }
});
ACTS.copyAll = () => copyText(cars().map(c => `#${c.id} ${c.nombre} · ${colorName(c.color)} · ${c.marca}${c.casting ? ' · ' + c.casting : ''}${c.codigo ? ' · ' + c.codigo : ''}`).join('\n'));
ACTS.reset = () => { if (!window._rs) { window._rs = 1; toast('Toca otra vez para borrar todo el progreso'); setTimeout(() => window._rs = 0, 3000); return; } try { localStorage.removeItem(KEY); } catch (e) { } S = loadS(); toast('Reiniciado'); render(); refreshTop(); };

/* ---------- Router ---------- */
const NAV = [['garaje', '🏠', 'Garaje'], ['jugar', '🎮', 'Jugar'], ['escaner', '📷', 'Escáner'], ['poster', '🖼️', 'Póster'], ['papa', '🧰', 'Papá']];
function go(tab) { TAB = tab; closeSheet(); try { if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab); } catch (e) { } render(); window.scrollTo(0, 0); }
function render() {
  const v = $('#view'); const fn = { garaje: viewGaraje, jugar: viewJugar, escaner: viewEscaner, poster: viewPoster, papa: viewPapa }[TAB] || viewGaraje;
  v.innerHTML = fn(); $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === TAB)); refreshTop();
  if (TAB === 'poster' && typeof posterRender === 'function') posterRender();
}
function onCaps() { if (TAB === 'escaner' || (TAB === 'papa' && PTAB === 'ajustes')) render(); }
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t) return; const f = ACTS[t.dataset.act]; if (f) { e.preventDefault(); f(t, e); } });
