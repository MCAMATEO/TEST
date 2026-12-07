'use strict';
/* ===== Mejoras de UI/UX: vistas mosaico/dibujos/lista, indicadores, stickers, anterior/siguiente, ficha descargable ===== */
const VIEWS = [['foto', '📷 Fotos'], ['dibujo', '🎨 Dibujos'], ['lista', '📋 Lista']];
const tint = c => { const k = COLORS[c.color] || '#9aa3b2'; return `linear-gradient(160deg,${shade(k, .72)},${shade(k, .38)})`; };
tileHTML = function (c) {
  const v = S.view || 'foto', badges = `<span class="num">#${c.id > 0 ? c.id : '★'}</span>${S.favs.includes(c.id) ? '<span class="fv">⭐</span>' : ''}${c.dup ? '<span class="rp">🔁 repetido</span>' : ''}`;
  const ph = v === 'dibujo' ? `<div class="ph art" style="background:${tint(c)}">${artSVG(c)}${badges}</div>` : `<div class="ph"><img loading="lazy" src="${esc(photo(c))}" alt="">${badges}</div>`;
  return `<button class="tile" data-act="open" data-id="${c.id}" aria-label="${esc(c.nombre)}">${ph}<div class="nm"><i class="cd" style="background:${COLORS[c.color] || '#999'}"></i><span>${esc(c.nombre)}</span></div></button>`;
};
function rowHTML(c) {
  const cf = CONF[c.conf] || CONF.baja;
  return `<button class="lrow" data-act="open" data-id="${c.id}"><img loading="lazy" src="${esc(photo(c))}" alt=""><span class="li"><b>${esc(c.nombre)}</b><small>#${c.id} · ${esc(c.marca)}${c.casting ? ' · ' + esc(c.casting) : ''}${c.serie ? ' · ' + esc(c.serie) : ''}</small></span><span class="chip ${cf[1]}">${cf[0]}</span></button>`;
}
gridHTML = function () {
  const l = filtered(), v = S.view || 'foto';
  const bar = `<div class="vbar"><p class="sub">Mostrando <b>${l.length}</b> de ${cars().length}</p><div class="vseg" role="group" aria-label="Tipo de vista">${VIEWS.map(x => `<button class="${v === x[0] ? 'on' : ''}" data-act="setView" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>`;
  if (!l.length) return bar + `<div class="card empty"><div style="font-size:60px">🟢</div><h3 class="fun" style="font-size:24px">¡Luz verde!</h3><p class="muted">No hay ningún carro así en el garaje. ¡Si es de tienda, aún NO lo tienen!</p><div class="row" style="justify-content:center"><button class="btn green" data-act="addNew">➕ Agregarlo</button><button class="btn white" data-act="clearF">Ver todos</button></div></div>`;
  return bar + (v === 'lista' ? `<div class="list">${l.map(rowHTML).join('')}</div>` : `<div class="grid">${l.map(tileHTML).join('')}</div>`);
};
ACTS.setView = t => { S.view = t.dataset.v; save(); sfx.tap(); const g = $('#gridBox'); if (g) g.innerHTML = gridHTML(); else render(); };
const _viewGaraje = viewGaraje;
viewGaraje = function () {
  const a = cars(), rep = a.filter(c => c.dup).length, okc = a.filter(c => c.conf === 'alta' || c.verificado).length, brands = new Set(a.map(c => c.marca)).size;
  const k = (e, n, t, act) => `<button class="kpi" ${act || ''}><span class="e">${e}</span><b>${n}</b><small>${t}</small></button>`;
  const kp = `<div class="kpis">${k('🚗', a.length, 'carros')}${k('🏷️', brands, 'marcas')}${k('🔁', rep, 'repetidos', 'data-act="goDup"')}${k('✅', okc, 'confirmados')}${k('⭐', S.favs.length, 'favoritos', 'data-act="ffav"')}</div>`;
  return _viewGaraje().replace('<h2 class="sec fun">Mis carros</h2>', kp + '<h2 class="sec fun">Mis carros</h2>');
};
ACTS.goDup = () => { PTAB = 'tienda'; go('papa'); };

/* Ficha: modo sticker, anterior / siguiente, descargar */
const _bigPhoto = bigPhoto;
bigPhoto = function (c) {
  if (PMODE === 'sticker') { const u = cutout(c); return `<div class="stk" style="background:${tint(c)}"><img src="${esc(u || photo(c))}" alt="${esc(c.nombre)}"></div>`; }
  if (PMODE === 'dibujo') return `<div class="stk" style="background:${tint(c)}">${artSVG(c)}</div>`;
  return _bigPhoto(c);
};
const _openCar = openCar;
openCar = function (id) {
  _openCar(id); const c = CUR; if (!c || !$('#bigph')) return;
  if (cutout(c)) { const b = document.createElement('button'); b.dataset.act = 'pmode'; b.dataset.v = 'sticker'; b.textContent = '✂️ Sticker'; const seg = $('#pseg'); seg.insertBefore(b, seg.children[1]); }
  const l = filtered(), i = l.findIndex(x => x.id === c.id);
  if (i >= 0 && l.length > 1) { const p = l[(i - 1 + l.length) % l.length], n = l[(i + 1) % l.length]; $('#bigph').insertAdjacentHTML('afterend', `<div class="pn"><button class="btn sm white" data-act="open" data-id="${p.id}" aria-label="Carro anterior">◀ Anterior</button><span class="sub">${i + 1} de ${l.length}</span><button class="btn sm white" data-act="open" data-id="${n.id}" aria-label="Carro siguiente">Siguiente ▶</button></div>`); }
  const body = $('#shBody'); if (body) body.insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:10px"><button class="btn sm blue" data-act="dlCard">📥 Descargar ficha</button></div>`);
};
ACTS.dlCard = async () => {
  const c = CUR; if (!c) return; const W = 900, H = 1200, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), col = COLORS[c.color] || '#9aa3b2';
  g.fillStyle = '#fff7e8'; g.fillRect(0, 0, W, H); g.fillStyle = '#0a4bd6'; g.fillRect(0, 0, W, 150); for (let i = 0; i < 45; i++) { g.fillStyle = i % 2 ? '#14213d' : '#fff'; g.fillRect(i * 20, 150, 20, 14); }
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 54px Fredoka, Nunito, sans-serif'; let t = c.nombre; while (g.measureText(t).width > W - 190 && t.length > 8) t = t.slice(0, -2); g.fillText(t + (t !== c.nombre ? '…' : ''), 40, 78);
  g.font = '800 26px Nunito, sans-serif'; g.fillStyle = '#cfe0ff'; g.fillText(`Garaje de ${S.pilot} · carro #${c.id}`, 40, 122);
  try { const im = await loadImg(photo(c)); const w = 820, h = 512; g.save(); rr(g, 40, 200, w, h, 28); g.clip(); const sc = Math.max(w / im.naturalWidth, h / im.naturalHeight); g.drawImage(im, 40 + (w - im.naturalWidth * sc) / 2, 200 + (h - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc); g.restore(); g.lineWidth = 6; g.strokeStyle = '#14213d'; rr(g, 40, 200, w, h, 28); g.stroke(); } catch (e) { }
  try { const im = await getImg(c, 'dibujo'); g.fillStyle = shade(col, .7); rr(g, 590, 730, 270, 150, 20); g.fill(); g.lineWidth = 4; g.stroke(); g.drawImage(im, 600, 748, 250, 250 * im.naturalHeight / im.naturalWidth); } catch (e) { }
  const s = stats(c), bars = [['🚀 Velocidad', s.sp, '#ff6a00'], ['💪 Potencia', s.po, '#e5383b'], ['🛞 Agarre', s.gr, '#0a4bd6']];
  bars.forEach((b, i) => { const y = 760 + i * 46; g.fillStyle = '#14213d'; g.font = '800 26px Nunito, sans-serif'; g.fillText(b[0], 40, y); for (let k = 0; k < 5; k++) { g.fillStyle = k < b[1] ? b[2] : '#e6dcc6'; rr(g, 260 + k * 60, y - 24, 52, 28, 8); g.fill(); } });
  const rows = [['Color', colorName(c.color)], ['Tipo', (TYPES[c.tipo] || ['', 'Carro'])[1]], ['Marca', c.marca], ['Modelo', c.casting || 'Por confirmar (mirar la base)'], ['Referencia', c.codigo || c.ref || '—'], ['Serie', c.serie || '—'], ['Carro real', c.real ? `${c.real.marca} ${c.real.modelo}` : '—'], ['Identificación', (CONF[c.conf] || CONF.baja)[0]]];
  rows.forEach((r, i) => { const y = 930 + i * 31; g.font = '700 22px Nunito, sans-serif'; g.fillStyle = '#6b7488'; g.fillText(r[0], 40, y); g.fillStyle = '#14213d'; g.font = '800 22px Nunito, sans-serif'; let v = String(r[1]); while (g.measureText(v).width > 620 && v.length > 8) v = v.slice(0, -2); g.fillText(v, 240, y); });
  cv.toBlob(async b => { if (!b) return; const name = `ficha-${pad(c.id)}.png`; if (CAP.dl) { try { await CAP.dl.save({ filename: name, data: b }); toast('✅ Ficha guardada'); return; } catch (e) { } } const img = `<p class="muted">Mantén presionada la imagen (o clic derecho) para guardarla.</p><img src="${cv.toDataURL('image/png')}" alt="Ficha" style="width:100%;border:3px solid #14213d;border-radius:12px">`; openSheet('Ficha de ' + c.nombre, img); }, 'image/png');
};
/* Póster con stickers (recortes sin fondo) */
const _getImg = getImg;
getImg = async function (c, mode) { if (mode === 'sticker') { const u = cutout(c); if (!u) return _getImg(c, 'foto'); const k = 'st' + c.id; return IMGC[k] || (IMGC[k] = await loadImg(u)); } return _getImg(c, mode); };
