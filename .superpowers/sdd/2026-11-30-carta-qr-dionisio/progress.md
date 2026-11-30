# SDD ledger — plan: docs/superpowers/plans/2026-11-30-carta-qr-dionisio.md

Setup: no git repo and no Bash available; `using-git-worktrees`, `sdd-workspace`, `task-start` and `task-done` scripts cannot run. Implementation happens directly in the project folder; this manual ledger replaces the scripts.
Ruling: no worktree and no commits — the workspace is not a git repo and the plan forbids git commands unless explicitly requested — cost: no per-task commit history, so this ledger is the only progress record.
Ruling: plan bash helpers replaced by reading each task brief directly from the plan — cost: slightly more context use, no change to deliverables.
Pre-flight Task 1 → Task 5: `menu.json` produces `{brand.name, brand.subtitle, brand.footer, pages[].title, groups[].title, items[].name/price/description}`; Task 5 build consumes exactly those fields and asserts `DIONISIO`, `Avocado toast`, `9.800` — conflict: none.
Pre-flight Task 2 → Task 5: template placeholders `<!--VERSION-->`, `<!--STYLES-->`, `<!--APP-->`, `<!--MENU_DATA-->`; build replaces all four — conflict: none.
Pre-flight Task 2/3 → Task 3 app: template must expose `data-mesa`, `data-nav`, `data-section`, `data-pages`; app mutates only those — conflict: none, template task pins attributes.
Pre-flight Task 4 → Task 5: `sw-core.cjs` exports `DionisioSW`; `sw-shell.js` consumes it; build concatenates core then shell and injects version — conflict: none.
Pre-flight Task 5 test → Task 2/3/4: generated HTML must contain no `https://`; CSS, app and shell are pinned to zero remote URLs — conflict: none.
Task 1: Ruling: the plan's 206-item estimate counted only `p.i` rows — page 4 also has 13 `p.z` rows with two price columns, making 219 real items — test uses 219 and the JSON keeps `prices: [{label, price}]` for those rows — cost: if wrong, pizzas would lose both price columns.
Task 1: complete (commits n/a — no git repo, tests: `npm test` → 3/3 pass; 9 páginas, 219 ítems, 0 filas vacías)
Task 2: complete (commits n/a, tests: `npm test` → 5/5 pass; plantilla con 4 placeholders, CSS sin remotos y < 8 KB)
Task 3: complete (commits n/a, tests: `npm test` → 7/7 pass; `getMesaLabel` y `activateSection` cubiertos)
Task 4: complete (commits n/a, tests: `npm test` → 10/10 pass; network-first 1 s, fallback y nombres de caché cubiertos)
Task 5: complete (commits n/a, tests: `npm test` → 11/11 pass; build 25.621 B HTML / 7.215 B gzip, 9 secciones, 219 ítems, sin remotos)
Nota: `menu.json` se publica como archivo separado `public/menu.json`, no se duplica dentro del HTML, para cumplir el presupuesto de 40 KB.
Task 6: complete (commits n/a, tests: `npm test` → 12/12 pass; 20 SVG únicos generados en `public/qr`)
Task 7: partial (README creado y revisado; `npm test` → 13/13, build 25.621 B / 7.215 B gzip, 20 QR; repo publicado en GitHub `felipemartinez125407-hub/CartaDionisio`; deploy de producción listo en `https://carta-dionisio-dtehovs2q-felipe-projects5.vercel.app`, alias `https://carta-dionisio.vercel.app`; falta dominio propio, QR definitivos y prueba en celular)
Fix posterior: formato corregido con TDD; `renderGroup()` genera `<ul class="items">` y se agregan al final de `styles.css` las reglas de centrado, alineación y precios de pizza en dos columnas.
Fix posterior: `bootstrap()` limpia el nav con `replaceChildren()` antes de crear botones; el DOM verificado tenía 9 botones, no 18, pero el guard evita duplicados futuros.
Fix posterior: precio confirmado por el usuario: “Alfajor de chocolate” queda solo en `3.800`; se elimina la fila `2.900` y el conteo baja a 218 ítems.
Fix posterior: `npm test` → 16/16, build 26.392 B / 7.372 gzip; verificado a 375 y 1280 px sin viñetas, sin overflow horizontal, con 9 secciones activables y pizzas alineadas.
Fix posterior: commit `4039a58` pusheado a `main`; producción `https://carta-dionisio.vercel.app` sirve 28 `ul.items`, un alfajor a `3.800` y ninguno a `2.900`.
Fix posterior: causa repetida confirmada con “Café / cortado”: se editó `public/menu.json` en vez de `src/menu.json`; Vercel ejecuta `npm run build` y regenera `public/` desde la fuente.
Fix posterior: commit `414905a` pusheado; `src/menu.json` y `public/menu.json` quedaron en `5.500` y producción sirve `5.500`.
Guardia: `scripts/check-generated.mjs` falla en `npm run build` si `public/menu.json` cambia sin `src/menu.json`; HTML/SW generados pueden commitearse solos; `npm test` → 22/22 y build `be74e5282e3c`.
