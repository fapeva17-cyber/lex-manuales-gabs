# Lex · Manuales GABS · Alcaldía de Inírida

App web para consultar el Manual de Contratación M-GABS-01, el Manual de Supervisión e Interventoría M-GABS-02, los procedimientos PR-GABS-01 a 10 y los formatos publicados del proceso de Gestión de Adquisición de Bienes y Servicios. Incluye el asistente Lex con IA (Claude) y el asesor "¿Qué voy a contratar?".

| Archivo | Qué es |
|---|---|
| `index.html` | La app (pantallas, búho Lex, flujos, formatos, Escríbenos). Se publica con GitHub Pages |
| `worker/worker.js` | La IA: Worker de Cloudflare que llama a Claude. Guía en `worker/LEEME.md` |
| `Code.gs` | Alternativa: el mismo servidor en Google Apps Script |
| `conocimiento_lex.json` | Manuales, procedimientos y catálogo publicados (corte 16/12/2026) |
| `build_conocimiento.py` | Regenera el json desde los PDF y el Listado maestro publicado |
| `INSTALAR_LEX_IA.md` | Instalación con Apps Script (alternativa) |

**Cómo funciona:** la app se publica en GitHub Pages (https://fapeva17-cyber.github.io/lex-manuales-gabs/). Sin el Worker funciona todo menos la IA; con el Worker se enciende Lex con IA y el asesor.

La llave de la API de Claude **no** va en este repositorio: se guarda solo como secreto del Worker en Cloudflare.

Administra: Oficina Jurídica y de Contratación.
