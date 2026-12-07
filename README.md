# Mini Garaje

Colección interactiva de carritos de juguete para niños: garaje con fotos y dibujos, juegos de carreras, escáner con IA, póster y logo con el nombre.

Es un sitio estático (HTML + JS sin compilación) más una función serverless opcional para la IA.

## Publicar en Vercel

Un clic: [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMCAMATEO%2Ftest%2Ftree%2Fmini-garaje&project-name=mini-garaje&env=ANTHROPIC_API_KEY&envDescription=Clave%20de%20la%20API%20de%20Claude%20para%20el%20esc%C3%A1ner)

O a mano:

1. En vercel.com: **Add New → Project → Import** este repositorio. No requiere configuración de build (Framework: *Other*).
2. Para activar el escáner con IA, en **Settings → Environment Variables** agrega:
   - `ANTHROPIC_API_KEY`: tu clave de la API de Claude (console.anthropic.com).
   - `APP_PIN` (opcional pero recomendado): un PIN; la app lo pedirá antes de usar la IA, para que nadie más gaste tu clave.
3. **Deploy**. Sin la clave, todo funciona menos el escáner.

## Qué funciona dónde

| Función | Web propia (Vercel) | Artefacto en Claude |
|---|---|---|
| Garaje, fichas, juegos, póster, logo | Sí | Sí |
| Escáner con IA | Sí, con `ANTHROPIC_API_KEY` | Sí |
| Fotos del carro real (Wikimedia Commons, con crédito) | Sí | No (red externa cerrada) |
| Voz | Voz del navegador | Voz de Claude |

## Estructura

- `index.html`, `style.css`: página y estilos.
- `data/garage.js`: inventario (103 carros) y colecciones.
- `core.js`, `views.js`, `ux.js`: estado, vistas e interfaz.
- `art.js`: dibujos 2D de los carros.
- `games.js`, `fx.js`: juegos y efectos; generador de logo.
- `scan.js`: escáner por zonas, "¿Ya lo tengo?" y póster.
- `race3d.js`: Gran Premio 3D y lectura de la base del carro con IA.
- `photos.js`, `img/real`: fotos de carros reales (Wikimedia Commons) con su crédito.
- `web.js`: modo web propia (IA por `/api/vision`, descargas, fotos de Commons).
- `api/vision.js`: función serverless que llama a Claude.
- `img/cars`, `img/cut`: recortes de cada carro y stickers sin fondo.

## Nota sobre marcas

Los datos de ejemplo mencionan marcas y personajes de terceros solo para identificar los juguetes de una colección personal. La app no usa logos ni tipografías registradas. Para una publicación comercial conviene reemplazar esos datos de ejemplo.

## Créditos

- La carretera pseudo-3D del Gran Premio adapta código de [javascript-racer](https://github.com/jakesgordon/javascript-racer) de Jake Gordon (licencia MIT, ver `licenses/javascript-racer-LICENSE.txt`). No se usan sus imágenes ni su música.
- Fotos de carros reales: Wikimedia Commons, licencias CC BY-SA / CC0; autor y enlace junto a cada foto y en `photos.js`.
