# Lex · Manuales GABS · Alcaldía de Inírida

App web (Google Apps Script) para consultar el Manual de Contratación M-GABS-01, el Manual de Supervisión e Interventoría M-GABS-02, los procedimientos PR-GABS-01 a 10 y los formatos publicados del proceso de Gestión de Adquisición de Bienes y Servicios. Incluye el asistente Lex con IA (Claude) y el asesor "¿Qué voy a contratar?".

| Archivo | Qué es |
|---|---|
| `Code.gs` | Servidor de Apps Script: chat con Lex, asesor de contratación y catálogo |
| `Index.html` | La app (pantallas, búho Lex, flujos, formatos, Escríbenos) |
| `conocimiento_lex.json` | Manuales, procedimientos y catálogo publicados (corte 16/12/2026) |
| `build_conocimiento.py` | Regenera el json desde los PDF y el Listado maestro publicado |
| `INSTALAR_LEX_IA.md` | Instalación paso a paso |

La llave de la API de Claude **no** va en este repositorio: se guarda solo en las Propiedades del script de Apps Script.

Administra: Oficina Jurídica y de Contratación.
