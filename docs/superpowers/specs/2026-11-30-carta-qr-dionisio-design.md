# Carta QR para Dionisio — diseño (híbrido)

## Intento y por qué

Convertir el HTML actual de `Carta Dionisio.html` (un visor de 9 páginas A4 dentro de un bundle comprimido de 1,9 MB) en un producto vendible: una carta accesible por link y por QR pegado en cada mesa, liviana incluso con wifi débil, alojada y mantenida por nosotros pero con fuente editable entregada al comprador.

El valor para el restaurante es que el cliente escanea, ve la carta al instante y no depende de que el local tenga buena conexión. El valor para nosotros es un servicio recurrente, no un archivo suelto que se rompe.

## Objetivos

- Un link base con parámetro de mesa (`?mesa=4`) y un QR por mesa imprimible.
- Contenido completo: las 9 secciones originales y sus 219 ítems, con precios y descripciones intactos; las 13 pizzas conservan sus dos columnas de precio.
- Página estática progresiva: HTML y CSS renderizan sin JS; JS solo para la etiqueta de mesa, pestañas y caché offline.
- Presupuesto de peso: < 40 KB transferidos en la primera carga y < 15 KB gzip; cero dependencias remotas.
- Caché offline con service worker: tras la primera visita, la carta abre sin red.
- Nosotros publicamos los cambios desde un único archivo de contenido; el comprador recibe ese archivo, el build y un README.
- Mantener la identidad visual de Dionisio (crema, burdeos, serif elegante + sans legible), adaptada a pantalla vertical.

## No objetivos

- Pedidos, carrito, pagos, reservas ni login.
- Panel de administración con acceso del restaurante.
- Backend, base de datos ni llamadas a APIs en tiempo de visita.
- Conversión a PDF/imprimir como entregable principal (el QR es el entregable).

## Antiobjetivos

- Repetir el bundle actual: React, iframes por página y fuentes descargadas en runtime.
- Depender de Google Fonts en cada carga.
- Que el personal del local edite HTML directamente y rompa el diseño.
- Que carta y QR dejen de funcionar si el wifi falla.

## Restricciones

- El contenido debe extraerse tal cual de los 9 templates anidados del archivo original; no reescribir platos ni precios.
- Texto en español con acentos; montos con formato chileno (`9.800`).
- Datos del pie: `12 de Abril y Belgrano · Colón` y `Servicio de panera $1.000`.
- Dominio definitivo aún no definido; usar placeholder documentado hasta decidirlo.
- Cantidad de mesas aún no definida; generar QR desde 1 hasta N según el local.

## Enfoques considerados

1. **Todo editable por el comprador.** Entregar HTML + JSON + script de build y que ellos lo suban a su hosting. Pago único y propiedad total, pero exige conocimientos técnicos y puede degradarse con el tiempo.
2. **Nosotros mantenemos todo.** Control total e ingreso mensual, pero el restaurante depende de nosotros para cualquier cambio.
3. **Híbrido (elegido).** Nosotros alojamos y publicamos; el comprador pide cambios y recibe igualmente el fuente y el archivo de contenido. Recurrencia sin exponer el diseño a ediciones accidentales, con salida airosa si algún día quieren migrar.

## Decisiones de cómo se hará

- **Entregable:** sitio estático de una sola página con navegación por secciones, más carpeta de QR (`SVG` y `PNG`) y `README.md`.
- **Fuente de contenido:** `menu.json` con secciones, ítems, precios y descripciones. Un build pequeño genera `index.html` con los datos ya incrustados, sin fetch adicional.
- **Hospedaje:** cuenta nuestra en host estático (Cloudflare Pages por defecto), HTTPS. `index.html` con `no-cache` (revalida), assets con `immutable`, y service worker versionado en cada publicación.
- **Rutas:** `/?mesa=N`; la etiqueta de mesa se muestra solo cuando el parámetro existe.
- **Tipografía:** el presupuesto de peso manda: en v1 usamos solo stack del sistema (`Georgia`/`serif` para títulos, `system-ui` para cuerpo). Cero webfonts. Se podrá añadir un único subconjunto latin después solo si cabe sin pasar el límite.
- **Actualización:** nosotros editamos `menu.json`, corregimos build y publicamos; el service worker usa `network-first` con timeout de 1 s para navegación y fallback a caché, así una corrección llega en la siguiente apertura online pero el wifi débil sigue abriendo al instante. El pack incluye el zip con fuente, JSON y README para entrega al comprador.
- **Venta:** mensual por hosting + mantenimiento; los QR y el setup se entregan al alta.

## Pendiente para el constructor

- Diseño visual final: jerarquía, espaciado, comportamiento de pestañas y adaptación a 375–1280 px.
- Dominio real, cantidad de mesas y estilo/formato de impresión de los QR.
- Herramienta concreta de build (script simple en Node o PowerShell) y estructura exacta del repositorio.
- Redacción del README y del flujo de pedido de cambios para el restaurante.
