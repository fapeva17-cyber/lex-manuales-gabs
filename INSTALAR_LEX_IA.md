# Instalar Lex con IA (Claude) · paso a paso

Tiempo: unos 15 minutos. Hazlo con la cuenta de Google institucional que va a ser dueña de la app.

## 1. Sube la base de conocimiento
1. `conocimiento_lex.json` ya está en la carpeta App_Manuales_Lex de Drive. Se armó con lo publicado en el repositorio GABS: el M-GABS-01 v8, el M-GABS-02, los 10 procedimientos y el Listado maestro (227 formatos y guías, corte 16/12/2026).
2. Ábrelo en Drive y copia su **id**. Es la parte del enlace entre `/d/` y `/view`.
3. Comparte la carpeta del repositorio publicado como **Lector** con quienes usarán la app (o "Cualquier persona de inirida-guainia.gov.co con el enlace"). Si no, los botones de abrir formatos, PDF y flujogramas les pedirán permiso.

## 2. Crea el proyecto de Apps Script
1. Entra a script.google.com y haz clic en **Nuevo proyecto**. Llámalo "Lex · Manuales GABS".
2. En `Código.gs`, borra todo y pega el contenido de **Code.gs**.
3. Haz clic en **+ > HTML** y crea un archivo llamado exactamente **Index**. Pega el contenido de **Index.html**.
4. Guarda con Ctrl + S.

## 3. Pon tu llave y la configuración
Entra a ⚙️ **Configuración del proyecto > Propiedades del script > Agregar propiedad**:

| Propiedad | Valor |
|---|---|
| `ANTHROPIC_API_KEY` | tu llave de la API de Claude (empieza por `sk-ant-`) |
| `KB_ARCHIVO_ID` | (opcional) ya viene puesto el de `conocimiento_lex.json`. Solo cámbialo si subes un json nuevo |
| `LIMITE_DIA` | `300` (puedes cambiarlo) |
| `REGISTRO_ID` | (opcional) el id de una hoja de cálculo nueva, para ver preguntas y consumo |
| `MODELO` | (opcional) vacío = `claude-opus-5-5`. Alternativas más económicas: `claude-sonnet-5-5`, `claude-haiku-5-5` |
| `MENOR_CUANTIA` | valor en pesos de la menor cuantía del año, solo números (por ejemplo `1234567890`). Sale del decreto de cuantías de la vigencia |
| `CUANTIA_ACTO` | el acto que la fija, por ejemplo `Decreto 00X de 2026` |

La llave solo vive ahí. No la pegues en el código, en un chat ni en un correo.

## 4. Prueba
1. En el editor, elige la función **probarLex** y haz clic en **Ejecutar**.
2. La primera vez Google pide permisos (Drive, conexión externa y hoja de cálculo). Acéptalos.
3. En el registro de ejecución debe aparecer una respuesta sobre el plazo para radicar la cuenta, con la fuente M-GABS-02 · 7.5.

Para probar el asesor "¿Qué voy a contratar?", ejecuta **probarAsesor**.

## 5. Publica la app
1. Haz clic en **Implementar > Nueva implementación > Aplicación web**.
2. En **Ejecutar como**, elige **Yo**.
3. En **Quién tiene acceso**, elige:
   - **Cualquier usuario** si los contratistas externos la van a usar;
   - **Solo usuarios de inirida-guainia.gov.co** si es solo interna.
4. Copia la URL: esa es la app. Ábrela en el celular y "Agrégala a la pantalla de inicio".

## 6. En la Consola de Anthropic (platform.claude.com)
- **Settings > Limits**: pon un tope de gasto mensual (por ejemplo US$20).
- **Usage**: ahí ves cuánto se ha gastado.

## Cuando cambie algo en el repositorio publicado
La app lee lo que dice el **Listado maestro publicado**: nombre, versión, estado y enlaces de cada manual, procedimiento, flujograma y formato. Lo que no esté en el listado no aparece.
1. Publica el cambio en el repositorio y actualiza el Listado maestro.
2. Se regenera el json: `python3 build_conocimiento.py <carpeta con los PDF> Listado_maestro_GABS_publicado.xlsx conocimiento_lex.json`.
3. Reemplaza el json en Drive (si es un archivo nuevo, actualiza `KB_ARCHIVO_ID`).
4. En el editor ejecuta **refrescarConocimiento**. Si no lo haces, se actualiza solo en 6 horas.

Los documentos "En revisión" se muestran con ese aviso en la app.

## Cada año
En enero, cuando salga el decreto de cuantías, cambia `MENOR_CUANTIA` y `CUANTIA_ACTO`. La mínima cuantía (10 %) se calcula sola.

Solo tú publicas cambios: el proyecto y el json son tuyos, y nadie más tiene permiso de edición.

## El asesor "¿Qué voy a contratar?"
El usuario describe qué necesita, el valor aproximado y con quién se contrataría. Lex le responde con:
- la tipología y la modalidad de selección (o la causal de contratación directa), con el numeral del M-GABS-01;
- el paso a paso, el procedimiento PR-GABS y los formatos del Listado maestro, con enlace para abrirlos, y el PDF y el flujograma del procedimiento;
- las alertas del caso (fraccionamiento, Plan Anual de Adquisiciones, CDP, Acuerdo Marco…).

Si le falta un dato, Lex lo pide. La comparación del valor con la cuantía la hace el código, no la IA. Cuesta unos US$0,08 por consulta con Opus 5.5.

Si en el chat alguien escribe "voy a contratar…" o "¿qué modalidad…?", Lex lo lleva al asesor.

## Qué protege el sistema
- Claude solo recibe la pregunta y los apartes de los manuales publicados. No recibe la matriz de riesgos, ni borradores, ni datos de SISPSEC.
- Las cédulas, teléfonos y correos que alguien escriba se tachan antes de enviarse (Ley 1581).
- Cada respuesta cita el numeral y advierte que se verifique y que la decisión es de quien firma (M-GABS-02, 12.4).
- Si los manuales no lo dicen, Lex lo reconoce y ofrece "Escríbenos".
- Hay un tope de preguntas diarias y un tope de gasto en la consola.

---

## Artículo propuesto para el decreto de adopción

> **Artículo __. Herramienta institucional de consulta con inteligencia artificial.** Autorízase el uso del asistente virtual "Lex" de la aplicación de consulta de los manuales del proceso de Gestión de Adquisición de Bienes y Servicios como herramienta de inteligencia artificial autorizada en los términos del numeral 12.4 del Manual de Supervisión e Interventoría M-GABS-02. El asistente solo podrá consultar los manuales, procedimientos y formatos vigentes y publicados; no procesará datos personales, información reservada ni documentos no publicados. Sus respuestas tienen carácter orientador, deberán verificarse contra la fuente citada y no constituyen por sí solas fundamento para certificar pagos, recibir o rechazar bienes, obras o servicios, declarar incumplimientos ni proponer sanciones. La administración, actualización de contenidos y control de la herramienta corresponden a la Oficina Jurídica y de Contratación.
