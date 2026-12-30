/**
 * Lex · Puente "¿Dónde va mi cuenta?" (Google Apps Script)
 * Lee las hojas privadas de SISPSEC con la cuenta de quien lo publica y responde SOLO
 * en qué paso va la elaboración del contrato de una cédula. Nunca las fechas, el valor, el objeto ni el nombre.
 * Solo atiende al Worker de Lex, que manda el TOKEN.
 *
 * Propiedades del script:
 *   TOKEN  (obligatoria)  la misma clave que se pone en el Worker como PUENTE_TOKEN
 */
var BASE_ID = '11lVhzUMbbjvkw6rPqDFY53mY0i64V9FLzwhQ6CbG2uQ';      // SISPSEC - Base de contratos
var CPS_IDS = ['1JGcXQhOI3ZRU3q9slDET6170iQ2_nStDs_KN_L9zJXM',      // SISPSEC Integral - CONTRATOS CPS 2027 (desde el 1/1/2027)
               '1Va0F54wwVjKa6T3WIXHczghOs4348R0IH5YOL3263kI'];     // SISPSEC Integral - CONTRATOS CPS 2026
var REGISTRO_ID = '1XO2WI2xhaGIcAUJNTHF5P1wmRjEyl-A_xQV0LQIa4D8';  // SISPSEC - Registro OJC (comunicaciones y cuentas)
var USUARIOS_ID = '1hMaeroGhtGjyjF_AkjyRifBNi7qiybfFf0GllyOjRWE'; // Lex · Usuarios registrados (solo la ve el dueño)
var MAX_POR_CEDULA_HORA = 10;
var MAX_POR_MINUTO = 60;

var ESTADOS = {
  RADICADA: 'Radicada en la Oficina Jurídica',
  ASIGNADA: 'En revisión jurídica',
  EN_REVISION: 'En revisión jurídica',
  REVISADA: 'Revisada por la Oficina Jurídica',
  DEVUELTA: 'Devuelta para corregir',
  TRASLADADA: 'Enviada a Contabilidad',
  EN_CONTABILIDAD: 'En Contabilidad (Secretaría Administrativa y Financiera)',
  EN_TESORERIA: 'En Tesorería',
  PAGADA: 'Pagada'
};

function doGet(e) {
  var p = (e && e.parameter) || {};
  var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token || p.token !== token) return json_({ ok: false, error: 'acceso' });
  var cedula = String(p.cedula || '').replace(/\D/g, '');
  if (cedula.length < 5 || cedula.length > 12) return json_({ ok: false, error: 'cedula' });
  if (!dentroDelLimite_(cedula)) return json_({ ok: false, error: 'limite' });
  try {
    return json_({ ok: true, expedientes: consultarContratos_(cedula) });   // solo la ruta del contrato: sin cuentas ni pagos
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'hoja' });
  }
}

/* Registro de usuarios de Lex. Lo llama SOLO el Worker (con el TOKEN), por POST.
   accion 'registro': agrega una fila a la hoja de usuarios.
   accion 'bloqueados': devuelve los ID marcados BLOQUEADO (ids) y los demás (activos), según la columna ESTADO.
   accion 'lista': fecha, nombre, correo, celular, tipo, dependencia y estado, para el panel de uso (el Worker exige la clave CLAVE_ADMIN).
   accion 'resumen': solo números (por tipo, dependencia, día y estado), sin nombres ni correos. */
function doPost(e) {
  var d = {};
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return json_({ ok: false, error: 'vacia' }); }
  var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token || d.token !== token) return json_({ ok: false, error: 'acceso' });
  var hoja = SpreadsheetApp.openById(USUARIOS_ID).getSheetByName('USUARIOS');
  if (d.accion === 'bloqueados') {
    var v = hoja.getDataRange().getValues(), h = v[0], iId = h.indexOf('ID'), iEs = h.indexOf('ESTADO');
    var filas = v.slice(1).filter(function (r) { return r[iId]; }), bl = function (r) { return String(r[iEs]).toUpperCase() === 'BLOQUEADO'; };
    return json_({ ok: true, ids: filas.filter(bl).map(function (r) { return String(r[iId]); }),
      activos: filas.filter(function (r) { return !bl(r); }).map(function (r) { return String(r[iId]); }) });
  }
  if (d.accion === 'lista') {
    var L = hoja.getDataRange().getValues(), e0 = L[0], j = function (n) { return e0.indexOf(n); };
    return json_({ ok: true, filas: L.slice(1).filter(function (r) { return r[j('FECHA')]; }).map(function (r) {
      var f = r[j('FECHA')];
      var t = function (n) { return String(r[j(n)] == null ? '' : r[j(n)]).replace(/^'/, ''); };
      return [f && f.getTime ? Utilities.formatDate(f, 'America/Bogota', 'yyyy-MM-dd HH:mm') : String(f), t('NOMBRE'), t('CORREO'), t('CELULAR'),
        t('TIPO'), t('DEPENDENCIA'), t('ESTADO') || 'ACTIVO'];
    }).reverse() });
  }
  if (d.accion === 'resumen') {
    var w = hoja.getDataRange().getValues(), c = w[0], iF = c.indexOf('FECHA'), iT = c.indexOf('TIPO'), iD = c.indexOf('DEPENDENCIA'), iE = c.indexOf('ESTADO');
    var o = { ok: true, total: 0, activos: 0, bloqueados: 0, tipos: {}, deps: {}, dias: {} };
    w.slice(1).forEach(function (r) {
      if (!r[iF]) return;
      o.total++;
      if (String(r[iE]).toUpperCase() === 'BLOQUEADO') o.bloqueados++; else o.activos++;
      var t = String(r[iT] || 'Sin dato'), dp = String(r[iD] || ''), f = r[iF] && r[iF].getTime ? Utilities.formatDate(r[iF], 'America/Bogota', 'yyyy-MM-dd') : '';
      o.tipos[t] = (o.tipos[t] || 0) + 1;
      if (dp) o.deps[dp] = (o.deps[dp] || 0) + 1;
      if (f) o.dias[f] = (o.dias[f] || 0) + 1;
    });
    return json_(o);
  }
  if (d.accion !== 'registro') return json_({ ok: false, error: 'accion' });
  var u = d.usuario || {};
  if (!/^[a-f0-9-]{36}$/.test(String(u.id || '')) || !u.nombre || !u.correo || u.acepta !== true) return json_({ ok: false, error: 'datos' });
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    hoja.appendRow([new Date(), u.id, txt_(u.nombre, 80), txt_(u.correo, 100), txt_(u.celular, 20), txt_(u.tipo, 40), txt_(u.dependencia, 80),
      'SÍ', txt_(u.aviso, 20), txt_(u.aparato, 20), 'ACTIVO']);
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}
/* Texto seguro para la hoja: recorta y evita que algo se tome como fórmula. */
function txt_(s, max) { s = String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max); return /^[=+\-@']/.test(s) || /^\d{7,}$/.test(s) ? "'" + s : s; }

function consultar_(cedula) {
  // 1. Contratos de esa cédula o NIT (sin dígito de verificación).
  var base = filas_(SpreadsheetApp.openById(BASE_ID).getSheetByName('CONTRATOS'));
  var contratos = base.filter(function (c) { return soloDoc_(c.NIT_CONTRATISTA) === cedula; })
    .map(function (c) { return clave_(c.NUMERO, c.VIGENCIA); });
  if (!contratos.length) return { ok: true, cuentas: [], contratos: 0 };

  // 2. Cuentas de esos contratos.
  var reg = SpreadsheetApp.openById(REGISTRO_ID);
  var cuentas = filas_(reg.getSheetByName('CUENTAS')).filter(function (c) {
    var k = clave_(c.CONTRATO, '', anio_(c.FECHA_RADICADO));
    return contratos.some(function (x) { return x.num === k.num && (!k.anio || x.anio === k.anio || x.anio === k.anio - 1); });
  });

  // 3. Historial de cada cuenta.
  var ids = {}; cuentas.forEach(function (c) { ids[c.ID] = []; });
  filas_(reg.getSheetByName('EVENTOS')).forEach(function (ev) {
    if (!ids[ev.CUENTA_ID]) return;
    var h = { fecha: fecha_(ev.FECHA), evento: String(ev.EVENTO || ''), vuelta: +ev.VUELTA || 1 };
    if (/devuel/i.test(h.evento) && ev.DETALLE) h.detalle = String(ev.DETALLE).slice(0, 300);
    ids[ev.CUENTA_ID].push(h);
  });

  return {
    ok: true,
    contratos: contratos.length,
    cuentas: cuentas.map(function (c) {
      var est = String(c.ESTADO || '').toUpperCase();
      return {
        id: c.ID,
        contrato: String(c.CONTRATO),
        tipo: String(c.TIPO_PAGO || ''),
        estado: ESTADOS[est] || humano_(est),
        pagada: est === 'PAGADA',
        devuelta: est === 'DEVUELTA',
        radicada: fecha_(c.FECHA_RADICADO),
        traslado: fecha_(c.FECHA_TRASLADO),
        pago: fecha_(c.FECHA_PAGO),
        vuelta: +c.VUELTA || 1,
        devolucion: c.ULTIMA_DEVOLUCION ? String(c.ULTIMA_DEVOLUCION).slice(0, 300) : '',
        hitos: ids[c.ID]
      };
    }).sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); })
  };
}

/* =====================================================================
 * "¿Dónde va mi contrato?" (prestación de servicios)
 * Pasos definidos por la Oficina Jurídica. Cada evento de HISTORIAL enciende un paso.
 * Para registrar un paso nuevo basta con escribir en HISTORIAL (FECHA, EP, QUIEN, EVENTO, DETALLE)
 * uno de los códigos de EVENTO de abajo.
 * ===================================================================== */
var PASOS_CPS = [
  { n: 1, t: 'Documentos cargados' },
  { n: 2, t: 'Radicado en la Oficina Jurídica' },
  { n: 3, t: 'Asignado al funcionario o contratista que lo revisa' },
  { n: 4, t: 'Revisión de documentos' },             // devuelto para correcciones | no presenta observaciones
  { n: 5, t: 'Ingresó nuevamente con las correcciones' },
  { n: 6, t: 'Aceptadas las correcciones' },
  { n: 7, t: 'Minuta generada' },
  { n: 8, t: 'Enviado para firma' },
  { n: 9, t: 'Firma del Despacho (Alcalde)' },
  { n: 10, t: 'Firma del contratista' },
  { n: 11, t: 'Enviado para registro presupuestal' },
  { n: 12, t: 'Retornó del área de Presupuesto' },
  { n: 13, t: 'Afiliación a la ARL' },
  { n: 14, t: 'Listo para suscribir el acta de inicio' }
];
var EVENTOS_CPS = {
  CARGA: 1, DOCUMENTOS_CARGADOS: 1,                    // APERTURA no cuenta: abrir el expediente no es cargar documentos
  ENVIO: 2, RECIBIDO_FISICO: 2, RADICADO: 2,
  ASIGNADO: 3,
  DEVUELTO: 'DEV', SIN_OBSERVACIONES: 'OK', NO_PRESENTA_OBSERVACIONES: 'OK',
  REINGRESO: 5, INGRESO_NUEVAMENTE: 5,
  CORRECCIONES_ACEPTADAS: 6,
  MINUTA: 7, MINUTA_GENERADA: 7,
  ENVIADO_FIRMA: 8, ENVIADO_PARA_FIRMA: 8,
  FIRMADO_DESPACHO: 9,
  PASAR_A_FIRMAR: 10, FIRMA_CONTRATISTA: 10,
  ENVIADO_RP: 11, ENVIADO_REGISTRO_PRESUPUESTAL: 11,
  RETORNO_PRESUPUESTO: 12, RP_EXPEDIDO: 12,
  ARL: 13, AFILIACION_ARL: 13,
  LISTO_ACTA_INICIO: 14, ACTA_INICIO: 14
};

function consultarContratos_(cedula) {
  var todos = [];
  CPS_IDS.forEach(function (id) { try { todos = todos.concat(contratosDeLibro_(SpreadsheetApp.openById(id), cedula)); } catch (e) { console.log('Libro ' + id + ': ' + e.message); } });
  return todos.sort(function (a, b) { return String(b.ep).localeCompare(String(a.ep)); });
}
function contratosDeLibro_(libro, cedula) {
  var exps = filas_(libro.getSheetByName('EXPEDIENTES')).filter(function (e) { return soloDoc_(e.CEDULA) === cedula; });
  if (!exps.length) return [];
  var porEp = {}; exps.forEach(function (e) { porEp[e.EP] = []; });
  filas_(libro.getSheetByName('HISTORIAL')).forEach(function (h) {
    if (porEp[h.EP]) porEp[h.EP].push({ d: aFecha_(h.FECHA), ev: String(h.EVENTO || '').trim().toUpperCase().replace(/\s+/g, '_'), det: h.DETALLE });
  });
  return exps.map(function (e) {
    var hist = porEp[e.EP].filter(function (h) { return h.d; }).sort(function (a, b) { return a.d - b.d; });
    return { ep: String(e.EP).replace(/-1900$/, ''), pasos: calcularPasos_(hist) };
  }).sort(function (a, b) { return String(b.ep).localeCompare(String(a.ep)); });
}

function calcularPasos_(hist) {
  var est = {}; PASOS_CPS.forEach(function (p) { est[p.n] = { n: p.n, t: p.t, estado: 'pendiente', fecha: '' }; });
  var devuelto = false, maxN = 0;
  hist.forEach(function (h) {
    var k = EVENTOS_CPS[h.ev];
    if (k === undefined) return;
    var f = fecha_(h.d);
    if (k === 'DEV') {
      devuelto = true;
      est[4] = { n: 4, t: 'Devuelto para correcciones', estado: 'devuelto', fecha: f, detalle: h.det ? String(h.det).slice(0, 300) : '' };
      est[5].estado = est[6].estado = 'pendiente'; est[5].fecha = est[6].fecha = '';
      maxN = 4; return;
    }
    if (k === 'OK') { est[4] = { n: 4, t: 'No presenta observaciones', estado: 'hecho', fecha: f }; maxN = Math.max(maxN, 4); return; }
    if (devuelto && k === 1) return;                     // cargar un documento no es reingresar: se espera el reenvío
    if (devuelto && k === 2) k = 5;                      // volvió a enviar o radicar después de la devolución
    if (k === 13) { est[13].estado = 'hecho'; return; }  // la ARL puede llegar antes o después del RP: no da por hecho el RP
    if (devuelto && k >= 5 && est[4].estado === 'devuelto') est[4].estado = 'hecho_dev';
    if (k <= maxN && est[k].estado === 'hecho' && k !== 5) { est[k].fecha = f; return; }
    est[k].estado = 'hecho'; est[k].fecha = f; maxN = Math.max(maxN, k);
  });
  // Si no hubo devolución y ya pasó de la revisión, los pasos 5 y 6 no aplican.
  if (!devuelto && maxN > 4) {
    if (est[4].estado === 'pendiente') { est[4].estado = 'hecho'; est[4].t = 'No presenta observaciones'; }
    est[5].estado = est[6].estado = 'no_aplica';
  }
  if (devuelto && maxN >= 7) { if (est[4].estado === 'devuelto') est[4].estado = 'hecho_dev'; [5, 6].forEach(function (n) { if (est[n].estado === 'pendiente') est[n].estado = 'hecho'; }); }
  // Pasos anteriores al último alcanzado se dan por cumplidos aunque no tengan registro.
  PASOS_CPS.forEach(function (p) { if (p.n < maxN && est[p.n].estado === 'pendiente') est[p.n].estado = 'hecho'; });
  var actual = PASOS_CPS.filter(function (p) { return est[p.n].estado === 'pendiente' || est[p.n].estado === 'devuelto'; })[0];
  if (actual) est[actual.n].actual = true;
  return PASOS_CPS.map(function (p) { est[p.n].fecha = ''; return est[p.n]; });   // la app no muestra la fecha de cada movimiento
}

/* ---------- utilidades ---------- */
function filas_(hoja) {
  var v = hoja.getDataRange().getValues(), cab = v.shift();
  return v.filter(function (r) { return r.join('') !== ''; }).map(function (r) {
    var o = {}; cab.forEach(function (h, i) { o[String(h).trim()] = r[i]; }); return o;
  });
}
function soloDoc_(s) { return String(s || '').split('-')[0].replace(/\D/g, ''); }
/* "469-2026" -> {num:'469', anio:2026}; "12" -> {num:'12', anio: año de radicado} */
function clave_(numero, vigencia, anioPorDefecto) {
  var s = String(numero || '').trim(), m = s.match(/(\d+)\D*(\d{4})?/) || [];
  var anio = +(m[2] || String(vigencia || '').slice(0, 4) || anioPorDefecto || 0);
  return { num: String(+(m[1] || 0)), anio: anio };
}
function anio_(v) { var d = aFecha_(v); return d ? d.getFullYear() : 0; }
function aFecha_(v) {
  if (v instanceof Date) return v;
  var m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) : null;
}
function fecha_(v) {
  var d = aFecha_(v);
  return d ? Utilities.formatDate(d, 'America/Bogota', 'dd/MM/yyyy') : '';
}
function humano_(s) { s = String(s || '').replace(/_/g, ' ').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Evita que alguien pruebe cédulas en masa. */
function dentroDelLimite_(cedula) {
  var c = CacheService.getScriptCache();
  var min = 'm_' + Math.floor(Date.now() / 60000), hora = 'c_' + cedula;
  var nm = +(c.get(min) || 0), nc = +(c.get(hora) || 0);
  if (nm >= MAX_POR_MINUTO || nc >= MAX_POR_CEDULA_HORA) return false;
  c.put(min, String(nm + 1), 120); c.put(hora, String(nc + 1), 3600);
  return true;
}

/* Prueba desde el editor: cambia la cédula por una real de la Base de contratos. */
function probarPuente() {
  console.log(JSON.stringify(consultar_('12345678'), null, 2));
  console.log(JSON.stringify(consultarContratos_('12345678'), null, 2));
}
