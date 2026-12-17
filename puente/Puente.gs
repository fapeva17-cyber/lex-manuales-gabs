/**
 * Lex · Puente "¿Dónde va mi cuenta?" (Google Apps Script)
 * Lee las hojas privadas de SISPSEC con la cuenta de quien lo publica y responde SOLO
 * el estado y las fechas de las cuentas de una cédula. Nunca el valor, el objeto ni el nombre.
 * Solo atiende al Worker de Lex, que manda el TOKEN.
 *
 * Propiedades del script:
 *   TOKEN  (obligatoria)  la misma clave que se pone en el Worker como PUENTE_TOKEN
 */
var BASE_ID = '11lVhzUMbbjvkw6rPqDFY53mY0i64V9FLzwhQ6CbG2uQ';      // SISPSEC - Base de contratos
var REGISTRO_ID = '1XO2WI2xhaGIcAUJNTHF5P1wmRjEyl-A_xQV0LQIa4D8';  // SISPSEC - Registro OJC (comunicaciones y cuentas)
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
    return json_(consultar_(cedula));
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'hoja' });
  }
}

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
}
