# Puente "¿Dónde va mi cuenta?" · Apps Script

Lee las hojas privadas de SISPSEC con tu cuenta y responde solo el estado y las fechas de las cuentas de una cédula. Las hojas siguen privadas y la consulta no pasa por la IA.

Hojas que lee:
- **SISPSEC - Base de contratos**, hoja CONTRATOS (columnas NUMERO, VIGENCIA y NIT_CONTRATISTA).
- **SISPSEC - Registro OJC (comunicaciones y cuentas)**, hojas CUENTAS y EVENTOS.

## Montarlo (una vez, unos 5 minutos)
1. Entra a script.google.com y haz clic en **Nuevo proyecto**. Llámalo "Lex · Puente cuentas".
2. Borra lo que hay en `Código.gs`, pega el contenido de `puente/Puente.gs` y guarda.
3. Ve a ⚙️ **Configuración del proyecto › Propiedades del script › Agregar propiedad**:
   - Nombre `TOKEN`. Valor: una clave larga que tú inventes, sin espacios (por ejemplo, 30 letras y números al azar). Guárdala: la vas a pegar también en Cloudflare.
4. Ve a **Implementar › Nueva implementación › Aplicación web**:
   - Ejecutar como: **Yo**.
   - Quién tiene acceso: **Cualquier usuario**. Sin la clave TOKEN el puente no responde nada.
   - Acepta los permisos (leer tus hojas de cálculo).
   - Copia la **URL de la aplicación web** (termina en `/exec`).
5. En Cloudflare › Worker `lex-gabs`:
   - Pega de nuevo el código de `worker/worker.js` (trae la ruta nueva `/cuenta`) y haz clic en **Deploy**.
   - En **Settings › Variables and Secrets** agrega:
     - `PUENTE_URL`, tipo **Text**: la URL `/exec` del paso 4.
     - `PUENTE_TOKEN`, tipo **Secret**: la misma clave del paso 3.

## Probar
En la app: Inicio › **¿Dónde va mi cuenta?** › escribe una cédula que tenga cuentas en el Registro OJC.

## Qué muestra y qué no
- Muestra: número de contrato, tipo de pago, estado, línea de tiempo (radicada, revisión, Contabilidad, Tesorería, pagada), fechas, motivo de la devolución y número de radicado.
- No muestra: valor, objeto, nombre, supervisor ni observaciones internas.
- Límite de intentos: 10 consultas por cédula cada hora, 60 por minuto en total y 15 cada 10 minutos desde un mismo equipo.

## Para que sirva de verdad
La consulta muestra lo que esté registrado en el Registro OJC. Cada cuenta debe radicarse en SISPSEC y cada paso debe quedar en EVENTOS, incluidos Contabilidad, Tesorería y el pago. Si Contabilidad y Tesorería no lo registran, la línea de tiempo se queda en "Enviada a Contabilidad".
