'use strict';
/* ===== Pulido de usabilidad y accesibilidad: bienvenida, candado de papás, foco, filtros ===== */
/* Quitar filtros siempre a la vista cuando hay alguno activo */
const _gridHTMLp = gridHTML;
gridHTML = function () {
  const on = F.color || F.tipo || F.q || F.fav, h = _gridHTMLp();
  return on ? h.replace('<div class="vseg"', '<button class="btn sm white" data-act="clearF">✖ Quitar filtros</button><div class="vseg"') : h;
};
const _clearF = ACTS.clearF; ACTS.clearF = t => { _clearF(t); const q = $('#q'); if (q) q.value = ''; };

/* Pestaña activa anunciada a lectores de pantalla */
const _renderP = render;
render = function () { _renderP(); $$('#nav button').forEach(b => { if (b.dataset.v === TAB) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); };

/* Al abrir una hoja, el foco entra al diálogo y vuelve al cerrarla */
let _lastFocus = null;
const _openSheetP = openSheet;
openSheet = function (title, html, cls) {
  if (!OV) _lastFocus = document.activeElement;
  const r = _openSheetP(title, html, cls); const x = OV && $('.x', OV); if (x) try { x.focus({ preventScroll: true }); } catch (e) { }
  return r;
};
const _closeSheetP = closeSheet;
closeSheet = function () { const had = !!OV; _closeSheetP(); if (had && _lastFocus && document.contains(_lastFocus)) { try { _lastFocus.focus({ preventScroll: true }); } catch (e) { } } _lastFocus = null; };
ACTS.close = () => closeSheet();

/* Candado sencillo para la zona de papás: una suma que un niño de 4 años no resuelve por accidente */
let _gateOk = false, _gateThen = null;
function parentGate(then) {
  if (_gateOk) { then(); return; }
  const a = 3 + Math.floor(Math.random() * 5), b = 4 + Math.floor(Math.random() * 5), ok = a + b, opts = shuffle([ok, ok + 2, ok - 3, ok + 5]);
  _gateThen = then;
  openSheet('🧰 Zona de papás', `<p class="muted" style="font-size:17px">Esta parte es para los grandes. Para entrar, responde:</p><h2 class="fun" style="font-size:40px;text-align:center;margin:10px 0">${a} + ${b} = ?</h2><div class="row" style="justify-content:center">${opts.map(o => `<button class="btn big ${o === ok ? '' : ''} white" data-act="${o === ok ? 'gateOk' : 'gateNo'}">${o}</button>`).join('')}</div>`);
}
window.parentGate = parentGate;
ACTS.gateOk = () => { _gateOk = true; closeSheet(); sfx.ok(); const f = _gateThen; _gateThen = null; if (f) f(); };
ACTS.gateNo = () => { sfx.no(); toast('Esa no es. Pídele ayuda a un grande 🙂'); };
const _goP = go;
go = function (tab) { if (tab === 'papa' && !_gateOk) { parentGate(() => _goP('papa')); return; } _goP(tab); };
ACTS.tab = t => go(t.dataset.v);

/* Bienvenida la primera vez: pide el nombre del piloto */
function welcome() {
  if (S.welcomed) return;
  openSheet('¡Bienvenido! 🏁', `<div id="welcome" style="text-align:center"><div style="font-size:64px">🏎️</div><h2 class="fun" style="font-size:26px">¿Cómo se llama el piloto?</h2><p class="muted">Así sale el nombre en el garaje, el póster y el logo.</p><input id="wName" class="search" style="background-image:none;padding-left:14px;text-align:center;font-size:20px;margin:10px 0" maxlength="14" placeholder="Nombre" autocomplete="off"><div class="row" style="justify-content:center"><button class="btn big" data-act="wOk">¡A correr! 🚀</button></div></div>`);
}
function welcomeDone(name) { if (name) S.pilot = name; S.welcomed = true; save(); }
ACTS.wOk = () => { const v = (($('#wName') || {}).value || '').trim().slice(0, 14); welcomeDone(v); closeSheet(); render(); if (v) say(`¡Hola ${v}! ¡Bienvenido a tu garaje!`); confetti(80); };
const _closeSheetW = closeSheet;
closeSheet = function () { if (OV && $('#welcome', OV) && !S.welcomed) welcomeDone(''); _closeSheetW(); };
ACTS.close = () => closeSheet();
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'wName') ACTS.wOk(); });
setTimeout(welcome, 400);
