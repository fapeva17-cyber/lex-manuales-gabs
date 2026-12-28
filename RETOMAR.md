# App Lex · Manuales GABS (para retomar)

Última sesión: 17/12/2026. Estado: **en producción**. La consulta de manuales, formatos y la IA están en línea. Faltan los módulos de SISPSEC.

## Dónde está todo
- **App (para usar e instalar):** https://fapeva17-cyber.github.io/lex-manuales-gabs/
  - Es una página instalable (PWA) en el celular y el computador. Tiene botón de compartir (QR, WhatsApp, copiar enlace).
- **Código:** GitHub `fapeva17-cyber/lex-manuales-gabs` (público). Cada push a `main` se publica solo con GitHub Pages.
  - `index.html` es la app. En la constante `LEX_API` va la dirección del Worker.
  - `worker/worker.js` es la IA. Guía en `worker/LEEME.md`.
  - `conocimiento_lex.json` tiene los manuales, procedimientos y catálogo. Se genera con `build_conocimiento.py`.
  - `manifest.webmanifest`, `sw.js` e `icons/` (incluye `qr.png`) sirven para instalar la app.
  - `Code.gs` + `INSTALAR_LEX_IA.md` son la alternativa en Apps Script. No se usa.
- **IA:** Worker de Cloudflare `lex-gabs` → https://lex-gabs.fapeva17.workers.dev
  - Secreto `ANTHROPIC_API_KEY`.
  - Variable `ORIGEN` = https://fapeva17-cyber.github.io. Solo la app puede usar el Worker.
  - Modelo por defecto: claude-opus-5-5. Un chat cuesta unos US$0,05 y una consulta del asesor unos US$0,08.
- **Fuente del contenido:** carpeta de Drive **GABS_2026_PUBLICADOS** (1yPwopSN4EGNSsgEr02hIqkWqofjvd292).
  - El M-GABS-01 v8, el M-GABS-02, los PR-GABS-01 a 10 y el Listado maestro (227 formatos, corte 16/12/2026).
  - Desde el 24/12/2026 todo está "Vigente" (Decreto 210 de 2026).
- **Presentación:** `presentacion/Diapositiva_Lex_QR.png` (diapositiva con el QR) y `presentacion/QR_Lex_app.png`.
- **Decreto de adopción:** Decreto 210 del 24/12/2026, firmado. PDF en `05_Acto_de_adopcion` de GABS_2026_PUBLICADOS (Drive 15gIMSULpx_nXeEO-XGkmLmarfFzt61gp).
  - En la app: tarjeta "Decreto de adopción" en Inicio, que abre la vista `v-decreto` (quién firma qué y enlace al PDF).
  - Lex responde con su texto: `decreto_210_2026.txt` lo carga `build_conocimiento.py` como "Decreto 210 de 2026" y agrega `catalogo.acto_adopcion`.
  - El Listado maestro pasó a "Vigente" con corte 24/12/2026.

## Qué hace la app hoy
- Inicio con tarjetas. "Quiero contratar algo" abre el asesor. Supervisor, Cambiar el contrato, No está cumpliendo y El contrato terminó le preguntan a Lex. "Aprobar un pago" abre el paso a paso.
- Lex con IA: responde solo con los manuales y procedimientos publicados, cita la fuente y borra cédulas y correos antes de enviar.
- Asesor "¿Qué voy a contratar?": da la modalidad, la causal, los pasos, el procedimiento (PDF y flujograma) y los formatos del Listado maestro.
  - El código, no la IA, compara el valor con la cuantía.
- Formatos: el catálogo publicado, con filtros y búsqueda, para abrir en Word, Excel o PDF.
- Flujos, glosario, listas de chequeo, Escríbenos (contratos@inirida-guainia.gov.co y WhatsApp 3207204975), letra grande A+.

## Cómo se actualiza
- **Cambios a la app:** se editan en el repositorio y se hace push. Se publica en 1 o 2 minutos.
- **Cambios en manuales o formatos publicados:**
  1. Actualizar el Listado maestro.
  2. `python3 build_conocimiento.py <carpeta PDF> Listado_maestro_GABS_publicado.xlsx conocimiento_lex.json`
  3. Hacer push. El Worker relee el json cada 6 horas.
- Al cambiar `sw.js`, subir la `VERSION` para que los equipos descarguen la versión nueva.

## Pendiente
1. **Menor cuantía 2026.** En Cloudflare, las variables `MENOR_CUANTIA` (solo números) y `CUANTIA_ACTO`. En Drive solo está el Decreto 002 de 2025.
2. **Probar el asesor** con una consulta real desde el celular.
3. **Tope de gasto** en platform.claude.com › Settings › Limits.
4. **Tutorial SISPSEC (cargue de CPS):** se esperan los pantallazos, en el orden en que los ve el usuario. Lleva pasos con círculos o flechas sobre la pantalla y la explicación de Lex.
5. **"¿Dónde va mi cuenta?" — HECHO (17/12/2026).** Consulta solo con la cédula (decisión del usuario).
   - Puente Apps Script "Lex · Puente cuentas", scriptId `10-zbzgJENlraBDsx4lIL4imprpEDpak-tJoq5-3cFBanRURtGq8tu62D`. Código en `puente/`. Se actualiza con clasp, con el permiso del usuario en cada sesión.
   - El Worker tiene `PUENTE_URL` (/exec de la implementación "Puente cuentas v1") y el secreto `PUENTE_TOKEN`, igual a la propiedad TOKEN del puente.
   - Muestra el estado, la línea de tiempo y el motivo de la devolución. Nunca el valor, el objeto ni el nombre. Tiene límite de intentos.
   - Pendiente: que Contabilidad y Tesorería registren sus pasos en EVENTOS. Hoy solo hay 1 cuenta (CU-2026-0001).
   Diseño original:
   - Sale del radicado de una hoja de SISPSEC. Confirmar cuál: ¿"SISPSEC - Registro OJC (comunicaciones y cuentas)"?
   - Línea de tiempo de hitos: radicada, OJC, Financiera, Despacho, Tesorería, pago. Fecha estimada según el Anexo 2 del PR-GABS-05. Motivo si fue devuelta.
   - Ley 1581: cédula + un segundo dato (número de contrato o código al correo). No mostrar el valor.
   - **No pasa por la IA.**
5b. **Cambiado a "¿Dónde va mi contrato?" (CPS) — HECHO (17/12/2026).** El puente (versión @3) lee
   EXPEDIENTES e HISTORIAL de "SISPSEC Integral – CONTRATOS CPS" por CEDULA y arma 14 pasos.
   Códigos de EVENTO que encienden cada paso (en HISTORIAL): CARGA/APERTURA (1), ENVIO/RECIBIDO_FISICO/RADICADO (2),
   ASIGNADO (3), DEVUELTO o SIN_OBSERVACIONES (4), REINGRESO (5), CORRECCIONES_ACEPTADAS (6), MINUTA (7),
   ENVIADO_FIRMA (8), FIRMADO_DESPACHO (9), PASAR_A_FIRMAR (10), ENVIADO_RP (11), RETORNO_PRESUPUESTO (12),
   AFILIACION_ARL (13), LISTO_ACTA_INICIO (14). SISPSEC hoy solo registra 1, 2, 3, 4 (devuelto) y 7.
   HECHO (17/12/2026): SISPSEC (despliegue @49) tiene en la pantalla del abogado la tarjeta «Seguimiento del contrato»
   con un botón por paso (función scpMarcarPaso, permiso cps:abogado|cps:ventanilla); REINGRESO se registra solo al
   reenviar tras una devolución. Libro nuevo «SISPSEC Integral – CONTRATOS CPS 2027» (1JGcXQhOI3ZRU3q9slDET6170iQ2_nStDs_KN_L9zJXM):
   SISPSEC lo usa desde el 1/1/2027 (SCP_LIBROS en SCP_Documentos); el de 2026 queda como archivo. El puente (@4) lee los dos.
6. **Módulo del ordenador del gasto** (solo el Alcalde y el usuario):
   - números grandes con semáforo: cuentas por firmar, atrasadas y al día, y procesos que vencen;
   - el avance de los procesos de selección según su cronograma. Definir si el cronograma está en Google Calendar, en la hoja de SISPSEC o en el pliego;
   - definir cómo se ingresa (segundo factor) y si hay un resumen diario.
7. SISPSEC (otra app, en el repositorio `fapeva17-cyber/sispsec`) es una PWA en GitHub Pages con el Worker `sispsec-activaciones` en Cloudflare. Los módulos 5 y 6 pueden leer de su hoja.

## Reglas
- Solo el usuario publica cambios de contenido.
- La llave de la API nunca va en el código, en un chat ni en un correo.
- A la IA solo va contenido público ya publicado. La matriz de riesgos no va a la app.

## Cómo pedirlo al retomar
"Retomemos la app Lex: lee RETOMAR.md en el repositorio lex-manuales-gabs (o en la carpeta App_Manuales_Lex de Drive)".

## Calcular plazos (17/12/2026) — HECHO
Módulo «⏱️ Calcular plazos» en Lex (plazos.js), solo plazos, nada de supervisión. Motor tomado de SISPSEC Plazos
(sin tocar SISPSEC): plazo en días calendario o hábiles, prórrogas, suspensiones, plazo de liquidación opcional,
días entre fechas, festivos por año, PDF (lib/jspdf, se carga solo al pulsarlo) y archivo de calendario (.ics).
Festivos: se calculan por regla (Ley 51 de 1983 + Semana Santa), no hay que actualizarlos cada año.
Días no hábiles de la Alcaldía (día cívico, cierre): agregarlos en no_habiles.json → {"fecha":"AAAA-MM-DD","motivo":"..."}.
Cada persona puede agregar los suyos (quedan solo en su celular).

## Ruta del contrato sin fechas (27/12/2026) — HECHO
Decisión del usuario: «¿Dónde va mi contrato?» muestra solo en qué paso va, sin la fecha de cada movimiento, sin cuentas ni pagos.
Puente versión 8 (para devolverse: Gestionar implementaciones, versión 7). El RP (11 y 12) y la ARL (13) pueden llegar en cualquier orden.
Tras una devolución, el paso 5 se enciende con REINGRESO, ENVIO o RECIBIDO_FISICO, no con CARGA. APERTURA no enciende el paso 1.
PASAR_A_FIRMAR se registra cuando el contratista YA firmó.
