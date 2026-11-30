# Carta QR para Dionisio

Carta web estática y liviana para servir por QR en cada mesa. No usa backend, frameworks ni recursos remotos. El service worker guarda la última versión en caché, así que la carta abre sin red.

El modelo es híbrido: el restaurante recibe `src/menu.json`, los QR y este README. El servicio de alojamiento y mantenimiento queda a cargo nuestro.

## Requisitos

Necesitas Node.js 20 o superior y npm:

- Node.js 20 o superior
- npm

## Puesta en marcha

Genera y prueba el sitio con tres comandos:

```sh
npm install
npm run build
npm test
```

El build escribe el sitio listo para publicar en `public/`:

```text
public/index.html   carta completa, 26,4 KB
public/sw.js        service worker con fallback offline
public/menu.json    copia generada; no editar
public/_headers     cabeceras de caché
public/qr/          QR de las 20 mesas
```

Publica el contenido de `public/` en Vercel, Netlify o cualquier host estático. Configura el dominio definitivo antes de imprimir los QR.

## Despliegue en Vercel

El proyecto incluye `vercel.json` con el build y las cabeceras necesarias:

```sh
vercel --prod
```

Vercel ejecuta `npm run build` y publica `public/`. Después de asignar el dominio definitivo, regenera los QR con ese dominio e imprime los SVG.

## Actualizar la carta

Sigue estos pasos para publicar un cambio:

1. Edita solo `src/menu.json` y conserva los acentos y los dos precios de las pizzas
2. Ejecuta `npm test && npm run build`
3. Publica `public/` o haz commit y push en Vercel

No edites `public/menu.json`: es generado. `npm run build` falla si detecta ese archivo sin un cambio en `src/menu.json`, con un mensaje que indica qué fuente editar. Los demás archivos de `public/` también son generados, pero se pueden commitear solos.

No hace falta regenerar los QR cuando cambia el contenido. El service worker cambia de versión con cada build y reemplaza la caché antigua.

## Formato de la carta

Cada grupo se genera con `<ul class="items">`. Esa clase activa los estilos que quitan las viñetas, separan nombre y precio en columnas opuestas y colocan la descripción debajo. Las pizzas reservan toda la fila para los dos precios, en dos columnas alineadas.

La navegación se construye desde las secciones y se limpia antes de agregar botones, así que la carta mantiene exactamente nueve botones aunque la plantilla ya contenga botones anteriores.

Decisión de contenido: “Alfajor de chocolate” tiene un solo precio, `3.800`. Se quitó la fila duplicada con `2.900`.

## Generar QR

Define el dominio y la cantidad de mesas antes de imprimir:

```sh
MENU_BASE_URL=https://carta.ejemplo.com/ MESAS=20 npm run qr
```

El comando crea un SVG por mesa, de `mesa-01.svg` a `mesa-20.svg` con esos valores. Cada QR apunta a `/?mesa=N`, y la página muestra `Mesa N` en la cabecera.

## Archivos del proyecto

El proyecto separa la fuente editable, el build y las pruebas:

```text
Carta Dionisio.html     bundle original, solo lectura
scripts/extract-menu.mjs  extractor del bundle original
scripts/generate-qr.mjs   generador de SVG
src/menu.json           fuente editable de la carta
src/template.html       plantilla con cuatro placeholders
src/styles.css          estilos sin dependencias remotas
src/app.mjs             mesa y navegación progresiva
src/sw-core.cjs         lógica de red y caché
src/sw-shell.js         eventos del service worker
src/build.mjs           genera public/
tests/                  pruebas de cada etapa
```

Para recuperar el contenido desde el bundle original, ejecuta `npm run extract`. Este comando sobrescribe `src/menu.json`, así que úsalo solo cuando el HTML original cambie.

## Funcionamiento sin red

La navegación usa red primero con un tiempo de espera de 1 s. Si la red falla o tarda, el service worker sirve la respuesta cacheada. Los archivos estáticos usan caché primero. El service worker elimina las cachés de versiones anteriores al activarse.

## Verificación

Comprueba el resultado antes de publicar:

- `npm test` comprueba extracción, plantilla, mesa, navegación, caché, build, peso y QR
- El build falla si el HTML supera 40 KB, si el gzip supera 15 KB o si aparece una URL remota
- La navegación funciona sin JavaScript: el HTML incluye las nueve secciones y los 218 ítems
- Verificado a 375 y 1280 px: 28 listas con `items`, sin viñetas, 9 botones únicos, 9 secciones activables, sin desbordamiento horizontal y precios de pizza alineados en dos columnas

## Problemas frecuentes

Revisa estos casos antes de pedir soporte:

- La carta no muestra la mesa: revisa que la URL incluya `?mesa=4` con un número entre 1 y 999
- Un QR abre una carta vieja: cierra la pestaña, vuelve a abrirla y espera a que el service worker termine de actualizarse
- El build falla por peso: revisa que `build.mjs` no incruste `menu.json` dentro de `index.html`
