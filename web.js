'use strict';
/* ===== Modo web propia (Vercel u otro hosting): IA por /api/vision, descargas normales y fotos de Wikimedia Commons ===== */
const WEB = { on: false, pin: false };
function blobB64(b) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(b); }); }
async function webSample(prompt, opts) {
  const img = opts && opts.images && opts.images[0]; if (!img) throw new Error('sin imagen');
  const r = await fetch('api/vision', { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-pin': localStorage.getItem('mg_pin') || '' }, body: JSON.stringify({ prompt, image: await blobB64(img), media_type: img.type || 'image/jpeg' }) });
  if (r.status === 401) { const e = new Error('pin'); e.code = 'pin'; throw e; }
  if (r.status === 429) { const e = new Error('rate'); e.code = 'rate_limited'; throw e; }
  if (!r.ok) throw new Error('api ' + r.status);
  return await r.json();
}
webSample.json = async (prompt, opts) => { const r = await webSample(prompt, opts), m = String(r.text || '').match(/[\[{][\s\S]*[\]}]/); if (!m) throw new Error('sin json'); return JSON.parse(m[0]); };
function webSave({ filename, data }) {
  const u = URL.createObjectURL(data), a = document.createElement('a'); a.href = u; a.download = filename; a.style.display = 'none';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(u); document.body.removeChild(a); }, 4000);
  return Promise.resolve();
}
setTimeout(async () => {
  if (window.claude) return; // dentro de Claude se usan sus capacidades
  WEB.on = /^https?:$/.test(location.protocol);
  if (!CAP.dl) CAP.dl = { save: webSave };
  try { const r = await fetch('api/vision'); if (r.ok) { const j = await r.json(); if (j && j.ok) { CAP.sample = webSample; CAP.images = true; WEB.pin = !!j.pin; onCaps(); } } } catch (e) { }
}, 1200);
const _aiError = aiError;
aiError = function (out, e) {
  if (e && e.code === 'pin') { out.innerHTML = `<div class="light y">🔑 Esta app pide un PIN para usar la IA.<div class="row" style="margin-top:8px;justify-content:center"><input id="pinIn" class="search" style="max-width:180px;padding-left:12px" placeholder="PIN" inputmode="numeric" autocomplete="off"><button class="btn sm green" data-act="savePin">Guardar</button></div></div>`; return; }
  _aiError(out, e);
};
ACTS.savePin = () => { const v = ($('#pinIn') || {}).value || ''; try { localStorage.setItem('mg_pin', v.trim()); } catch (e) { } toast('🔑 PIN guardado. Vuelve a escanear'); $('#scanOut').innerHTML = ''; };

/* Fotos libres de Wikimedia Commons (solo en la web propia; en el artefacto la red externa está cerrada) */
const WM = {};
async function commons(q) {
  if (!WEB.on || !q) return null; if (q in WM) return WM[q];
  try { const c = localStorage.getItem('mg_wm_' + q); if (c) return WM[q] = JSON.parse(c); } catch (e) { }
  try {
    const u = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=640&gsrsearch=' + encodeURIComponent(q);
    const j = await (await fetch(u)).json(), pages = Object.values((j.query || {}).pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
    for (const p of pages) {
      const ii = (p.imageinfo || [])[0]; if (!ii || !ii.thumburl) continue; const em = ii.extmetadata || {}, lic = (em.LicenseShortName || {}).value || '';
      if (!/^(cc|public domain|pd)/i.test(lic) || ii.width <= ii.height || !/\.jpe?g$/i.test(ii.url)) continue;
      const o = { src: ii.thumburl, lic, autor: String((em.Artist || {}).value || '').replace(/<[^>]+>/g, '').trim().slice(0, 60), pagina: ii.descriptionurl };
      try { localStorage.setItem('mg_wm_' + q, JSON.stringify(o)); } catch (e) { } return WM[q] = o;
    }
  } catch (e) { return null; }
  return WM[q] = null;
}
const credit = o => `<p class="sub" style="margin:6px 2px">📷 ${esc(o.autor || 'Wikimedia Commons')} · ${esc(o.lic)} · <a href="${esc(o.pagina)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a></p>`;
const toyQuery = c => (c.casting && c.conf !== 'baja' && !c.custom) ? `${/Cars/.test(c.marca) ? 'Mattel Cars' : c.marca} ${c.casting} toy` : '';
const _openCarW = openCar;
openCar = function (id) {
  _openCarW(id); const c = CUR; if (!c || !WEB.on) return;
  if (c.real) commons(`${c.real.marca} ${String(c.real.modelo).replace(/\(.*?\)/g, '')}`.trim()).then(o => {
    if (!o || CUR !== c) return; const h = [...$$('#shBody h2.sec')].find(x => /carro de verdad/.test(x.textContent));
    if (h && !$('#realPh')) h.insertAdjacentHTML('afterend', `<div id="realPh"><img src="${esc(o.src)}" alt="Foto del carro real" style="width:100%;border:3px solid var(--ink);border-radius:18px;margin-bottom:4px">${credit(o)}</div>`);
  });
  const tq = toyQuery(c); if (tq) commons(tq).then(o => { if (o && CUR === c && PMODE === 'oficial') $('#bigph').innerHTML = bigPhoto(c); });
};
const _bigPhotoW = bigPhoto;
bigPhoto = function (c) {
  if (PMODE === 'oficial' && WEB.on && !offGet(c.id)) { const o = WM[toyQuery(c)]; if (o) return `<img src="${esc(o.src)}" alt="Foto de referencia" style="object-fit:contain;background:#fff"><span style="position:absolute;left:6px;bottom:6px;right:6px;font-size:11px;background:rgba(255,255,255,.9);border-radius:8px;padding:2px 6px">Referencia: ${esc(o.autor || 'Wikimedia Commons')} · ${esc(o.lic)}</span>`; }
  return _bigPhotoW(c);
};
