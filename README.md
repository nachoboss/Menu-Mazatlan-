# Mazatlán Mexican Food — carta y stand feria

Carta pública de **Mazatlán Mexican Food** (Santa Cruz de la Sierra). Pedidos por WhatsApp al **756 67540**. Versión **1.2.0**: assets cacheables (ETag / immutable), un solo bundle de menú (sin fetches duplicados) y **modo feria / Expocruz** usable con el teléfono en el stand.

No hay inventario, SIAT ni caja extra. El PR de POS (`cursor/fexpocruz-nachos-pos`) queda aparte para no romper la venta en vivo.

## Superficies

| URL | Qué ve el cliente / el stand |
|---|---|
| `/` | Carta completa del restaurante (Urbarí y Los Cusis) |
| `/?modo=feria` o `/feria` | Stand: nachos y antojitos primero; oculta platos de ~40 min |
| Botón **Feria / Local** | El teléfono recuerda el modo |

El pedido se arma en el ticket, se puede corregir cantidad, y **Enviar** abre WhatsApp con el mismo número de siempre. En feria el mensaje dice “stand Feria / Expocruz”; en local pide dirección o retiro.

## Cómo desplegar (Netlify)

Sitio estático. No hace falta build de Node.

1. En [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project**.
2. Repo: `nachoboss/Menu-Mazatlan-`.
3. **Build command:** vacío (o `true`). **Publish directory:** `.`
4. Deploy. El `netlify.toml` ya pone:
   - HTML y `sw.js` con `max-age=0, must-revalidate` (ETag: el stand ve la carta nueva al refrescar).
   - `/assets/*` con cache de 1 año `immutable`.
   - `/feria` reescribe a la misma carta.

CLI (preview o prod), desde la raíz del repo:

```bash
npx netlify deploy --dir=.
npx netlify deploy --dir=. --prod
```

GitHub Pages también sirve: Settings → Pages → Deploy from branch `main` (o esta rama). En Pages no aplica `netlify.toml`; el service worker y `?v=1.2.0` siguen cacheando.

Tras un deploy de precios: bump `?v=` en `index.html` / `sw.js` si cambiaste CSS o JS. Las fotos en `/assets/img/` se cachean fuerte; si cambiás una foto, cambiá el nombre del archivo.

## Cómo probar en el stand

1. Abrí la URL en el celular.
2. **Feria** → nachos arriba, sin plancha ni kids.
3. Agregá 2 nachos + 1 jamaica → tocá el total para ver el ticket → **+ / −**.
4. **Enviar pedido** → WhatsApp con el texto armado.
5. En el menú del navegador: **Agregar a pantalla de inicio** (PWA). En el recinto, el menú sigue en caché si cae el Wi‑Fi.

## Medición local (antes / después)

No hay homepage de GitHub Pages ni Netlify ligado en este repo, así que la medición es del artefacto, no de un RUM en producción.

| | Antes (HTML monolítico) | Después v1.2.0 |
|---|---|---|
| Primer documento | **928 805 B** (todo inline) | **38 298 B** HTML (−95.9 %) |
| Pedidos de red (primera visita) | 1 archivo enorme | HTML + CSS + JS + logo; platos `lazy` |
| Segunda visita | Vuelve a bajar 928 KB | HTML revalida por ETag; CSS/JS/fotos **immutable** / SW |
| Fuentes e imágenes | Embebidas (invalidan todo el menú) | Archivos sueltos, cache 1 año |
| Stand sin red | No | Service worker `mazatlan-1.2.0` |

Precios y WhatsApp (`59175667540`) no se tocaron. Carta agosto 2026.

## Marca

Crema, rojo, oro y verde del local. Tipografía Oswald + Barlow. PedidosYa / Yango / Turbo y sucursales siguen en la carta del restaurante.

## Fuera de alcance (a propósito)

- Inventario en tiempo real, roles admin/caja, Prisma, SIAT.
- Cambiar precios o el número de WhatsApp sin que lo pida el local.
