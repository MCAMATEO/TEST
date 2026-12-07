'use strict';
/* Fotos del carro real incluidas en la app (Wikimedia Commons, licencias libres; crédito visible junto a cada foto) */
const REALPH = {
  96: { a: 'Alexander Migl', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Ford_GT40_(1966)_Solitude_Revival_2022_1X7A0005.jpg' },
  26: { a: 'Ank Kumar', l: 'CC BY-SA 4.0', u: "https://commons.wikimedia.org/wiki/File:%27ZH-220661%27_1967_Swiss_Air_Volkswagen_%27Samba%27_Bus_at_Zurich_Paradeplatz_(Ank_Kumar)_05.jpg" },
  73: { a: 'DeFacto', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Land_Rover_Defender_110_Station_Wagon_2016_-_rear.jpg' },
  24: { a: 'Ermell', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Ford_Mustang_Convertible_(2005-2009)_Kulmbach17RM0444.jpg' },
  103: { a: 'Alexander-93', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Ford_GT_(2nd_generation)_coupes_IMG_0224.jpg' },
  69: { a: 'Ermell', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Ford_Model_B_hot_rod_BJ.1932_4290447.jpg' },
  10: { a: 'Calreyn88', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Aston_Martin_DBR9_-10_Gigawave_Motorsport.jpg' },
  81: { a: 'Mustang Joe', l: 'CC0', u: 'https://commons.wikimedia.org/wiki/File:1949_Chevrolet_3100_Pickup_-_Mississauga,_Ontario.jpg' },
  80: { a: 'Oleg Yunakov', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:1956_Ford_F-100_-_02.jpg' },
  18: { a: 'Kenneth Britishracer', l: 'CC BY-SA 3.0', u: 'https://commons.wikimedia.org/wiki/File:Civic_R_EK9_1.JPG' },
  12: { a: 'Asurnipal', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Innsbruck-Mack_Truck_Super_Liner-Econodyne-11ASD.jpg' }
};
const REAL_OK = new Set([24, 26, 69, 73, 80, 81, 96, 103]); // se actualiza según los archivos presentes en img/real
const _openCarP = openCar;
openCar = function (id) {
  _openCarP(id); const c = CUR; if (!c || c.custom || !REAL_OK.has(c.id)) return; const o = REALPH[c.id];
  const h = [...$$('#shBody h2.sec')].find(x => /carro de verdad/.test(x.textContent)); if (!h || $('#realPh')) return;
  h.insertAdjacentHTML('afterend', `<div id="realPh"><img src="img/real/${pad(c.id)}.jpg" alt="Foto del carro real" loading="lazy" style="width:100%;border:3px solid var(--ink);border-radius:18px;margin-bottom:4px"><p class="sub" style="margin:4px 2px 8px">📷 ${esc(o.a)} · ${esc(o.l)} · <a href="${esc(o.u)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>. Foto de un carro real parecido; el color puede ser distinto al del juguete.</p></div>`);
};
