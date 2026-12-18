# Worker de Lex (la IA) · Cloudflare

Hace lo mismo que hacía Code.gs en Apps Script: recibe la pregunta, busca en los manuales y llama a Claude con tu llave. La llave queda guardada como secreto en Cloudflare: no está en GitHub ni en la app.

## Montarlo (una sola vez, unos 5 minutos)
1. Entra a dash.cloudflare.com (la misma cuenta del Worker de SISPSEC).
2. **Workers & Pages > Create > Create Worker**. Nombre: `lex-gabs`. Haz clic en **Deploy**.
3. **Edit code**: borra todo, pega el contenido de `worker/worker.js` y haz clic en **Deploy**.
4. **Settings > Variables and Secrets > Add**:
   - `ANTHROPIC_API_KEY`, tipo **Secret**: tu llave de Claude.
   - `ORIGEN`, tipo Text: `https://fapeva17-cyber.github.io` (solo la app podrá usar el Worker).
   - `MENOR_CUANTIA` y `CUANTIA_ACTO`, cuando tengas el decreto de cuantías de 2026.
5. Abre la dirección del Worker (`https://lex-gabs.<tu-cuenta>.workers.dev`). Debe decir `"lex":"en línea","llave":true`.
6. La dirección del Worker (`https://lex-gabs.fapeva17.workers.dev`) ya está puesta en `LEX_API` de `index.html`.

## Contador anónimo de uso
Crea un KV (**Storage & Databases > Workers KV**, nombre `lex-contador`) y enlázalo al Worker en **Settings > Bindings** con el nombre `LEX_KV`. La app envía cuántas veces se abre, se instala y se usa cada sección (sin datos personales) y la página `estadisticas.html` muestra los números.

## Opcional: límite diario
Con el KV `LEX_KV` enlazado, pon la variable `LIMITE_DIA` (por ejemplo 300). Sin KV no hay límite diario: controla el gasto con el tope mensual de platform.claude.com.
