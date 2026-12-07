# Mini Garaje

Colección interactiva de carritos de juguete para niños: garaje con fotos y dibujos, juegos de carreras, escáner con IA, póster y logo con el nombre.

Es un sitio estático (HTML + JS sin compilación) más una función serverless opcional para la IA.

## Publicar en Vercel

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
- `web.js`: modo web propia (IA por `/api/vision`, descargas, fotos de Commons).
- `api/vision.js`: función serverless que llama a Claude.
- `img/cars`, `img/cut`: recortes de cada carro y stickers sin fondo.

## Nota sobre marcas

Los datos de ejemplo mencionan marcas y personajes de terceros solo para identificar los juguetes de una colección personal. La app no usa logos ni tipografías registradas. Para una publicación comercial conviene reemplazar esos datos de ejemplo.
