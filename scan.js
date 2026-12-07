'use strict';
/* ===== Escáner IA (foto → carros), "¿Ya lo tengo?" y Póster ===== */
let SCAN = [];
const JSON_HINT = 'Responde SOLO con JSON válido, sin texto extra ni markdown.';
function aiReady() { return !!(CAP.sample && CAP.images); }
function viewEscaner() {
  const ok = aiReady();
  return `<div class="card" style="padding:16px;background:linear-gradient(135deg,#fff,#dff0ff)"><h2 class="fun" style="font-size:26px">📷 Escáner mágico</h2><p class="muted">Toma una foto de los carritos (en fila, en la alfombra, en la caja…). La app parte la foto en zonas, la IA encuentra cada carro, lo recorta de cerca y lo reconoce. Sirve hasta para 100+ carros en una sola foto.</p>
  ${ok ? '' : `<div class="light y" style="font-size:14px;margin:10px 0">🔌 La IA se activa cuando la app está abierta dentro de Claude. ${CAP.sample ? 'Esta vista no permite imágenes.' : 'Aquí la puedes ver, pero no analizar fotos.'}</div>`}
  <div class="row" style="margin-top:10px"><label class="btn orange big ${ok ? '' : ''}">📷 Escanear mi colección<input type="file" accept="image/*" id="scanFile" class="sr"></label><label class="btn blue big">🛒 ¿Ya lo tengo?<input type="file" accept="image/*" id="shopFile" class="sr"></label></div>
  <p class="sub" style="margin-top:10px">💡 <b>Escanear mi colección</b>: detecta todos los carros de la foto. <b>¿Ya lo tengo?</b>: foto de UN carro en la tienda y te dice si ya está en el garaje.</p></div><div id="scanOut" style="margin-top:14px"></div>
  <h2 class="sec fun">¿Cómo se ve para otras familias?</h2><div class="card" style="padding:14px"><p class="muted" style="margin:0">Esta misma app funciona con <b>cualquier colección</b>: cada papá escanea su foto, la IA arma el catálogo, el niño juega con sus propios carros y se imprime un póster. Aquí ya está cargada la colección de ${esc(S.pilot)} como ejemplo.</p></div>`;
}
ACTS.scanShop = () => { go('escaner'); setTimeout(() => { const f = $('#shopFile'); if (f) f.click(); }, 50); };
document.addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (!f) return; if (e.target.id === 'scanFile') { runScan(f); e.target.value = ''; } if (e.target.id === 'shopFile') { runShop(f); e.target.value = ''; } });
const busy = (m) => `<div class="card" style="padding:16px;text-align:center"><span class="spin"></span> <b>${esc(m)}</b><p class="sub">Puede tardar unos segundos…</p></div>`;
async function aiJson(prompt, blob) {
  const opts = { images: [blob], cache: false, modelTier: 'default' };
  try { const v = await CAP.sample.json(prompt, opts); if (v && typeof v === 'object') return v; } catch (e) { if (e && (e.code === 'not_granted' || e.code === 'rate_limited')) throw e; }
  const r = await CAP.sample(prompt, opts); const m = String(r.text || '').match(/[\[{][\s\S]*[\]}]/); if (!m) throw new Error('sin json'); return JSON.parse(m[0]);
}
function aiError(out, e) { out.innerHTML = `<div class="light r">😕 ${e && e.code === 'rate_limited' ? 'Muchas solicitudes seguidas. Espera un momento.' : e && e.code === 'not_granted' ? 'La IA está desactivada para esta app.' : 'No pude analizar la foto. Intenta con otra más cercana y con buena luz.'}</div>`; }

/* Detección en 3 pasos: (1) la foto se parte en zonas con solape y la IA marca la caja de cada carro,
   (2) se unen las cajas repetidas entre zonas, (3) cada carro se recorta a resolución completa y se
   identifica en hojas numeradas. Así los carros pequeños de una foto grande se ven de cerca. */
const cvBlob = (cv, q) => new Promise(r => cv.toBlob(r, 'image/jpeg', q || .85));
function subCanvas(src, x, y, w, h, max) { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return c; }
function iou(a, b) { const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h), i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1); return i / (a.w * a.h + b.w * b.h - i || 1); }
function mergeBoxes(B) { const out = []; B.sort((a, b) => b.w * b.h - a.w * a.h); for (const b of B) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2; if (out.some(o => iou(o, b) > .4 || (cx > o.x + o.w * .2 && cx < o.x + o.w * .8 && cy > o.y + o.h * .2 && cy < o.y + o.h * .8 && b.w * b.h < o.w * o.h * 1.1 && b.w * b.h > o.w * o.h * .35))) continue; out.push(b); } return out.sort((a, b) => (Math.round(a.y / 80) - Math.round(b.y / 80)) || a.x - b.x); }
const CAR_FMT = '"nombre":"nombre corto en español","marca":"Hot Wheels|Matchbox|Disney Pixar Cars (Mattel)|Die-Cast / Otros|Juguete Plástico","casting":"nombre oficial del modelo SOLO si lo reconoces, si no null","color":"Rojo|Azul|Verde|Negro|Blanco|Amarillo|Naranja|Morado|Gris / Plateado|Dorado / Beige|Rosado / Vinotinto","tipo":"sport|muscle|hotrod|f1|truck|suv|service|fantasy|cartoon|jet|boat|classic","serie":"serie si la sabes o null","confianza":"alta|media|baja","real":"auto real en que se basa o null","dato":"dato curioso corto y veraz para un niño de 4 años"';
async function runScan(file) {
  const out = $('#scanOut'); if (!aiReady()) { out.innerHTML = '<div class="light y">🔌 La IA no está disponible en esta vista. Ábrela desde Claude para escanear.</div>'; return; }
  const step = (n, m, p) => out.innerHTML = `<div class="card" style="padding:16px"><div class="steps"><span class="${n >= 1 ? 'on' : ''}">1 · Buscar</span><span class="${n >= 2 ? 'on' : ''}">2 · Recortar</span><span class="${n >= 3 ? 'on' : ''}">3 · Reconocer</span></div><p style="margin:10px 0 6px"><span class="spin"></span> <b>${esc(m)}</b></p><div class="prog"><i style="width:${Math.round(p * 100)}%"></i></div></div>`;
  step(1, 'Mirando tu foto…', .05);
  try {
    const im = await fileToImage(file), full = subCanvas(im, 0, 0, im.naturalWidth || im.width, im.naturalHeight || im.height, 3200), W = full.width, H = full.height;
    // 1) zonas
    const big = Math.max(W, H) > 1500, nx = big ? 2 : 1, ny = big ? (H > W * 1.15 ? 3 : 2) : 1, ov = .14, zones = [];
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) { const zw = W / nx * (1 + (nx > 1 ? ov : 0)), zh = H / ny * (1 + (ny > 1 ? ov : 0)); zones.push({ x: clamp(c * W / nx - (zw - W / nx) / 2, 0, W - zw), y: clamp(r * H / ny - (zh - H / ny) / 2, 0, H - zh), w: zw, h: zh }); }
    let boxes = [], fails = 0, lastErr = null;
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i]; step(1, zones.length > 1 ? `Buscando carritos: zona ${i + 1} de ${zones.length}…` : 'Buscando carritos…', .08 + .5 * i / zones.length);
      try {
        const v = await aiJson(`Detecta CADA carrito de juguete visible en esta imagen (die-cast tipo Hot Wheels, Matchbox, Cars), aunque estén pegados, en fila o parcialmente tapados o cortados por el borde. ${JSON_HINT}
Formato: {"carros":[{"caja":[x,y,ancho,alto],"pista":"2-4 palabras: color y tipo"}]}
"caja" son fracciones entre 0 y 1 de ESTA imagen (esquina superior izquierda, ancho y alto) y debe encerrar SOLO un carro, ajustada. Una entrada por carro; no agrupes varios en una caja. Máximo 45.`, await cvBlob(subCanvas(full, z.x, z.y, z.w, z.h, 1500)));
        (v.carros || v.cars || (Array.isArray(v) ? v : [])).forEach(o => { const b = o && o.caja; if (Array.isArray(b) && b.length === 4 && b[2] > .01 && b[3] > .01 && b[2] < .9) boxes.push({ x: z.x + b[0] * z.w, y: z.y + b[1] * z.h, w: b[2] * z.w, h: b[3] * z.h, pista: o.pista || '' }); });
      } catch (e) { fails++; lastErr = e; if (e && e.code === 'not_granted') throw e; }
    }
    if (!boxes.length) { if (lastErr) throw lastErr; out.innerHTML = '<div class="light y">🤔 No vi carritos en esa foto. Prueba más cerca y con buena luz.</div>'; return; }
    // 2) unir y recortar a resolución completa
    boxes = mergeBoxes(boxes).slice(0, 120); step(2, `Recortando ${boxes.length} carritos…`, .62);
    boxes.forEach(b => { const m = .12, w = b.w * (1 + 2 * m), h = b.h * (1 + 2 * m), ar = 1.6; let cw = Math.max(w, h * ar), chh = cw / ar; if (chh < h) { chh = h; cw = h * ar; } cw = Math.min(cw, W); chh = Math.min(chh, H); const sx = clamp(b.x + b.w / 2 - cw / 2, 0, W - cw), sy = clamp(b.y + b.h / 2 - chh / 2, 0, H - chh); b.cv = subCanvas(full, sx, sy, cw, chh, 384); b.thumb = b.cv.toDataURL('image/jpeg', .8); });
    // 3) identificar en hojas numeradas de 12
    const info = {}, PER = 12;
    for (let k = 0; k < boxes.length; k += PER) {
      const sub = boxes.slice(k, k + PER); step(3, `Reconociendo carritos ${k + 1}–${k + sub.length} de ${boxes.length}…`, .66 + .32 * k / boxes.length);
      const sh = document.createElement('canvas'), cols = 4, cw = 300, chh = 188, lab = 26; sh.width = cols * cw; sh.height = Math.ceil(sub.length / cols) * (chh + lab);
      const g = sh.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, sh.width, sh.height); g.font = 'bold 20px sans-serif'; g.textBaseline = 'middle';
      sub.forEach((b, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * (chh + lab); g.fillStyle = '#111'; g.fillText('#' + (k + i + 1), x + 8, y + lab / 2); g.drawImage(b.cv, x + 3, y + lab, cw - 6, chh - 4); });
      try {
        const v = await aiJson(`Eres experto en carritos de juguete die-cast (Hot Wheels, Matchbox, Disney Pixar Cars de Mattel, Majorette…). La imagen es una hoja con ${sub.length} recortes numerados (#${k + 1} a #${k + sub.length}); en el centro de cada recorte hay UN carrito (ignora los vecinos que se asomen). Identifica cada uno. ${JSON_HINT}
Formato: {"carros":[{"n":número del recorte,${CAR_FMT}}]}
No inventes códigos ni años; si no reconoces el modelo exacto pon casting null y confianza baja. Si un recorte NO contiene un carrito pon "nombre":null.`, await cvBlob(sh, .88));
        (v.carros || v.cars || (Array.isArray(v) ? v : [])).forEach(o => { if (o && o.n) info[+o.n] = o; });
      } catch (e) { fails++; if (e && e.code === 'not_granted') throw e; }
    }
    SCAN = boxes.map((b, i) => { const x = info[i + 1] || { nombre: b.pista ? b.pista.charAt(0).toUpperCase() + b.pista.slice(1) : 'Carrito ' + (i + 1), confianza: 'baja' }; if (info[i + 1] && !x.nombre) return null; return { ...x, color: COLORS[x.color] ? x.color : 'Gris / Plateado', tipo: TYPES[x.tipo] ? x.tipo : 'sport', marca: BRANDS.includes(x.marca) ? x.marca : 'Die-Cast / Otros', thumb: b.thumb, added: false }; }).filter(Boolean);
    S.st.scans++; award(5); sfx.ok(); confetti(50); renderScan(out);
    if (fails) toast('⚠️ Algunas zonas no se pudieron analizar; puedes volver a escanear');
  } catch (e) { aiError(out, e); }
}
function renderScan(out) {
  const have = cars();
  out.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 class="fun" style="font-size:22px">Encontré ${SCAN.length} carros 🎉</h2><button class="btn green" data-act="addAll">➕ Agregar todos</button></div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${SCAN.map((x, i) => {
    const sim = have.filter(c => c.color === x.color && c.tipo === x.tipo).length, cf = CONF[x.confianza] || CONF.baja;
    return `<div class="card" style="padding:10px;overflow:hidden"><div class="big-ph" style="aspect-ratio:1.4">${x.thumb ? `<img src="${x.thumb}" alt="">` : artSVG({ ...x, id: i })}</div><h3 class="fun" style="font-size:17px;margin:8px 0 4px">${esc(x.nombre)}</h3><div class="row" style="gap:6px"><span class="chip">${esc(colorName(x.color))}</span><span class="chip ${cf[1]}">${cf[0]}</span></div><p class="sub" style="margin:6px 0">${esc(x.marca)}${x.casting ? ' · ' + esc(x.casting) : ''}</p>${sim ? `<p class="sub" style="color:#b45309">🟡 Ya tienes ${sim} parecido${sim > 1 ? 's' : ''} (mismo color y tipo)</p>` : '<p class="sub" style="color:#047857">🟢 Parece nuevo</p>'}<button class="btn sm ${x.added ? 'white' : 'green'}" data-act="addScan" data-i="${i}" ${x.added ? 'disabled' : ''}>${x.added ? '✅ Agregado' : '➕ Agregar'}</button></div>`;
  }).join('')}</div>`;
}
function addFromScan(i) { const x = SCAN[i]; if (!x || x.added) return; addCustom({ nombre: x.nombre, marca: x.marca, color: x.color, tipo: x.tipo, casting: x.casting, serie: x.serie, conf: x.confianza || 'baja', real: x.real, dato: x.dato, thumb: x.thumb, detalles: 'Detectado por IA desde foto' }); x.added = true; }
ACTS.addScan = t => { addFromScan(+t.dataset.i); sfx.ok(); renderScan($('#scanOut')); toast('🚗 Agregado al garaje'); };
ACTS.addAll = () => { SCAN.forEach((x, i) => addFromScan(i)); sfx.win(); confetti(80); renderScan($('#scanOut')); toast(`🚗 ${SCAN.length} carros agregados`); };

async function runShop(file) {
  const out = $('#scanOut'); if (!aiReady()) { out.innerHTML = '<div class="light y">🔌 La IA no está disponible en esta vista. Ábrela desde Claude, o usa el buscador en Papá → ¿Ya lo tiene?.</div>'; return; }
  out.innerHTML = busy('Comparando con el garaje…');
  try {
    const im = await fileToImage(file), { blob, canvas } = await imgToBlob(im, 1100);
    const inv = cars().map(c => `${c.id}|${c.nombre}|${c.color}|${c.tipo}|${c.casting || ''}|${c.detalles || ''}`).join('\n');
    const prompt = `Eres experto en carritos die-cast. En la foto hay (principalmente) UN carrito de juguete que un papá está viendo en una tienda. Compáralo con el inventario del niño y dime si ya lo tiene. ${JSON_HINT}
INVENTARIO (id|nombre|color|tipo|casting|detalles):\n${inv}\n
Formato: {"nombre":"nombre del carrito de la foto","color":"color principal","casting":"modelo oficial si lo reconoces o null","veredicto":"nuevo|parecido|repetido","coincidencias":[{"id":número de id del inventario,"parecido":"igual|muy parecido|parecido","razon":"por qué, corto"}],"consejo":"frase corta en español para el papá"}
Usa "repetido" solo si es prácticamente idéntico a uno del inventario (mismo modelo y color/decoración). "parecido" si es el mismo modelo en otro color o similar. "nuevo" si no hay nada parecido. Máximo 4 coincidencias.`;
    const v = await aiJson(prompt, blob), ver = ['nuevo', 'parecido', 'repetido'].includes(v.veredicto) ? v.veredicto : 'parecido';
    const matches = (v.coincidencias || []).map(m => ({ ...m, c: byId(+m.id) })).filter(m => m.c);
    const cls = { nuevo: ['g', '🟢 ¡Luz verde! Parece que NO lo tiene'], parecido: ['y', '🟡 Ojo: tiene uno parecido'], repetido: ['r', '🔴 ¡Alto! Ya lo tiene (repetido)'] }[ver];
    out.innerHTML = `<div class="card" style="padding:14px"><div class="row" style="flex-wrap:nowrap"><img src="${canvas.toDataURL('image/jpeg', .6)}" style="width:96px;height:96px;object-fit:cover;border-radius:14px;border:3px solid #14213d" alt="Foto"><div><h3 class="fun" style="font-size:20px">${esc(v.nombre || 'Carrito de la tienda')}</h3><div class="sub">${esc(v.color || '')}${v.casting ? ' · ' + esc(v.casting) : ''}</div></div></div><div class="light ${cls[0]}" style="margin-top:12px"><b>${cls[1]}</b><br><span style="font-size:15px">${esc(v.consejo || '')}</span></div>${matches.length ? `<h3 class="fun" style="margin:14px 0 8px">Se parece a:</h3><div class="grid">${matches.map(m => `<div>${tileHTML(m.c)}<p class="sub" style="margin:4px 2px">${esc(m.parecido || '')}: ${esc(m.razon || '')}</p></div>`).join('')}</div>` : ''}${ver === 'nuevo' ? `<button class="btn green" style="margin-top:12px" data-act="addNew">➕ Si lo compras, agrégalo</button>` : ''}</div>`;
    sfx.ok();
  } catch (e) { aiError(out, e); }
}

/* ---------------- 🖼️ PÓSTER ---------------- */
const PO = { title: '', src: 'todos', val: '', style: 'pista', mode: 'foto' };
function viewPoster() {
  if (!PO.title) PO.title = 'Garaje de ' + S.pilot;
  const a = cars();
  const valSel = PO.src === 'color' ? `<select id="poVal" class="search" style="padding-left:12px">${Object.keys(COLORS).filter(k => a.some(c => c.color === k)).map(k => `<option value="${esc(k)}" ${PO.val === k ? 'selected' : ''}>${esc(colorName(k))}</option>`).join('')}</select>` : PO.src === 'tipo' ? `<select id="poVal" class="search" style="padding-left:12px">${Object.keys(TYPES).filter(k => a.some(c => c.tipo === k)).map(k => `<option value="${k}" ${PO.val === k ? 'selected' : ''}>${TYPES[k][0]} ${TYPES[k][1]}</option>`).join('')}</select>` : '';
  return `<div class="card" style="padding:14px"><h2 class="fun" style="font-size:24px">🖼️ Haz tu póster</h2><p class="muted">Un póster con los carros del garaje, listo para imprimir o compartir.</p>
  <div class="row" style="align-items:flex-start"><div class="grow" style="min-width:240px"><label class="field"><span>Título</span><input id="poTitle" value="${esc(PO.title)}" maxlength="34"></label>
  <label class="field"><span>¿Cuáles carros?</span><select id="poSrc"><option value="todos" ${PO.src === 'todos' ? 'selected' : ''}>Todo el garaje</option><option value="fav" ${PO.src === 'fav' ? 'selected' : ''}>Mis favoritos ⭐</option><option value="color" ${PO.src === 'color' ? 'selected' : ''}>Por color</option><option value="tipo" ${PO.src === 'tipo' ? 'selected' : ''}>Por tipo</option></select></label>${valSel ? `<label class="field"><span>${PO.src === 'color' ? 'Color' : 'Tipo'}</span>${valSel}</label>` : ''}
  <label class="field"><span>Estilo</span><select id="poStyle"><option value="pista" ${PO.style === 'pista' ? 'selected' : ''}>🏁 Pista de carreras</option><option value="neon" ${PO.style === 'neon' ? 'selected' : ''}>🌃 Neón nocturno</option><option value="papel" ${PO.style === 'papel' ? 'selected' : ''}>📄 Papel clásico</option></select></label>
  <label class="field"><span>Imágenes</span><select id="poMode"><option value="foto" ${PO.mode === 'foto' ? 'selected' : ''}>📷 Fotos reales</option><option value="dibujo" ${PO.mode === 'dibujo' ? 'selected' : ''}>🎨 Dibujos</option><option value="sticker" ${PO.mode === 'sticker' ? 'selected' : ''}>✂️ Stickers</option></select></label>
  <button class="btn green big" data-act="poDl">⬇️ Descargar póster</button><p class="sub" id="poInfo" style="margin-top:8px"></p></div><div style="flex:1.2;min-width:260px"><canvas id="pc" class="poster" width="1200" height="1700"></canvas></div></div></div>`;
}
document.addEventListener('input', e => { if (e.target.id === 'poTitle') { PO.title = e.target.value; clearTimeout(window._pt); window._pt = setTimeout(posterRender, 250); } });
document.addEventListener('change', e => {
  const m = { poSrc: 'src', poStyle: 'style', poMode: 'mode', poVal: 'val' }[e.target.id]; if (!m) return; PO[m] = e.target.value;
  if (e.target.id === 'poSrc') { PO.val = ''; const a = cars(); if (PO.src === 'color') PO.val = Object.keys(COLORS).find(k => a.some(c => c.color === k)); if (PO.src === 'tipo') PO.val = Object.keys(TYPES).find(k => a.some(c => c.tipo === k)); render(); } else posterRender();
});
function posterList() {
  let a = cars(); if (PO.src === 'fav') a = a.filter(c => S.favs.includes(c.id)); if (PO.src === 'color') a = a.filter(c => c.color === PO.val); if (PO.src === 'tipo') a = a.filter(c => c.tipo === PO.val); return a;
}
const IMGC = {};
async function getImg(c, mode) {
  const k = mode + c.id + (c.thumb ? 'c' : ''); if (IMGC[k]) return IMGC[k];
  const src = mode === 'dibujo' ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artSVG(c, 424).replace('viewBox="-6 6 212 92"', 'viewBox="-6 6 212 92" height="184"')) : photo(c);
  return IMGC[k] = await loadImg(src);
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
let poSeq = 0;
async function posterRender() {
  const cv = $('#pc'); if (!cv) return; const my = ++poSeq, ctx = cv.getContext('2d'), W = 1200, H = 1700, list = posterList();
  try { await document.fonts.load('700 80px Fredoka'); await document.fonts.load('800 24px Nunito'); } catch (e) { }
  const th = { pista: { bg: ['#0a2a7a', '#0a4bd6', '#ff6a00'], ink: '#fff', accent: '#ffd400', cell: '#ffffff', border: '#14213d' }, neon: { bg: ['#07061a', '#1a0b3d', '#06243d'], ink: '#fff', accent: '#39ff14', cell: '#12122e', border: '#ff2bd6' }, papel: { bg: ['#fff7e8', '#fff1d0', '#ffe4b5'], ink: '#14213d', accent: '#ff6a00', cell: '#ffffff', border: '#14213d' } }[PO.style];
  const g = ctx.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, th.bg[0]); g.addColorStop(.55, th.bg[1]); g.addColorStop(1, th.bg[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const band = (y) => { for (let i = 0; i < W / 30; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#111'; ctx.fillRect(i * 30, y + j * 30, 30, 30); } }; if (PO.style !== 'papel') { band(0); band(H - 60); } else { ctx.fillStyle = th.accent; ctx.fillRect(0, 0, W, 18); ctx.fillRect(0, H - 18, W, 18); }
  ctx.textAlign = 'center'; ctx.fillStyle = th.accent; ctx.font = '700 96px Fredoka, Nunito, sans-serif'; ctx.shadowColor = PO.style === 'neon' ? th.accent : 'rgba(0,0,0,.35)'; ctx.shadowBlur = PO.style === 'neon' ? 28 : 0; ctx.shadowOffsetY = PO.style === 'neon' ? 0 : 6;
  let fs = 96; while (ctx.measureText(PO.title).width > W - 120 && fs > 40) { fs -= 4; ctx.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; } ctx.fillText(PO.title || 'Mi garaje', W / 2, 170); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = th.ink; ctx.font = '800 32px Nunito, sans-serif'; ctx.fillText(`🏎️ ${list.length} carros · Mini Garaje`.replace('🏎️ ', ''), W / 2, 225);
  const info = $('#poInfo'); if (!list.length) { ctx.fillStyle = th.ink; ctx.font = '700 44px Nunito'; ctx.fillText('Aún no hay carros para este póster', W / 2, 800); if (info) info.textContent = 'Marca algunos favoritos ⭐ o cambia el filtro.'; return; }
  const gx = 60, gy = 270, gw = W - 120, gh = H - 270 - 100; let best = { s: 0, cols: 1 };
  for (let cols = 1; cols <= 14; cols++) { const rows = Math.ceil(list.length / cols), s = Math.min(gw / cols, gh / rows); if (s > best.s) best = { s, cols, rows }; }
  const s = best.s, cols = best.cols, rows = Math.ceil(list.length / cols), gap = Math.max(6, s * .06), cell = s - gap, ox = gx + (gw - cols * s) / 2 + gap / 2, oy = gy + (gh - rows * s) / 2 + gap / 2, label = cell >= 150;
  const imgs = await Promise.all(list.map(c => getImg(c, PO.mode))); if (my !== poSeq) return;
  list.forEach((c, i) => {
    const x = ox + (i % cols) * s, y = oy + Math.floor(i / cols) * s, ih = label ? cell - cell * .2 : cell;
    ctx.save(); rr(ctx, x, y, cell, cell, cell * .1); ctx.fillStyle = th.cell; ctx.fill(); ctx.clip(); const im = imgs[i];
    if (im && PO.mode === 'sticker' && cutout(c)) { ctx.fillStyle = shade(COLORS[c.color] || '#9aa3b2', .62); ctx.fillRect(x, y, cell, ih); const sc = Math.min(cell * .92 / im.naturalWidth, ih * .86 / im.naturalHeight), w = im.naturalWidth * sc, h = im.naturalHeight * sc; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = cell * .04; ctx.shadowOffsetY = cell * .02; ctx.drawImage(im, x + (cell - w) / 2, y + (ih - h) / 2, w, h); ctx.shadowColor = 'transparent'; } else if (im) { if (PO.mode === 'dibujo') { ctx.fillStyle = '#e8f4ff'; ctx.fillRect(x, y, cell, ih); const w = cell * .92, h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, x + (cell - w) / 2, y + (ih - h) / 2, w, h); } else { const sc = Math.max(cell / im.naturalWidth, ih / im.naturalHeight), w = im.naturalWidth * sc, h = im.naturalHeight * sc; ctx.save(); ctx.beginPath(); ctx.rect(x, y, cell, ih); ctx.clip(); ctx.drawImage(im, x + (cell - w) / 2, y + (ih - h) / 2, w, h); ctx.restore(); } }
    if (label) { ctx.fillStyle = PO.style === 'neon' ? '#12122e' : '#fff'; ctx.fillRect(x, y + ih, cell, cell - ih); ctx.fillStyle = PO.style === 'neon' ? '#fff' : '#14213d'; ctx.textAlign = 'center'; let f = Math.max(12, cell * .075); ctx.font = `800 ${f}px Nunito, sans-serif`; let t = c.nombre; while (ctx.measureText(t).width > cell - 12 && t.length > 6) t = t.slice(0, -2); if (t !== c.nombre) t += '…'; ctx.fillText(t, x + cell / 2, y + ih + (cell - ih) / 2 + f * .35); }
    ctx.restore(); ctx.lineWidth = Math.max(2, cell * .02); ctx.strokeStyle = th.border; if (PO.style === 'neon') { ctx.shadowColor = th.border; ctx.shadowBlur = 10; } rr(ctx, x, y, cell, cell, cell * .1); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(x + cell * .09, y + cell * .09, Math.max(6, cell * .045), 0, 7); ctx.fillStyle = COLORS[c.color] || '#999'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
  });
  if (info) info.textContent = `${list.length} carros · formato ${W}×${H}px`;
}
ACTS.poDl = async () => {
  const cv = $('#pc'); if (!cv) return; await posterRender();
  cv.toBlob(async b => {
    if (!b) return; S.st.posters++; award(5); const name = 'poster-' + (PO.title || 'garaje').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
    if (CAP.dl) { try { await CAP.dl.save({ filename: name, data: b }); toast('✅ Póster guardado'); return; } catch (e) { } }
    const url = cv.toDataURL('image/png'); openSheet('Tu póster', `<p class="muted">Mantén presionada la imagen (o clic derecho) para guardarla.</p><img src="${url}" alt="Póster" style="width:100%;border:3px solid #14213d;border-radius:12px">`);
  }, 'image/png');
};
