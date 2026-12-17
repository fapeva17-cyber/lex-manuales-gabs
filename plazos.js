/* Lex · Calcular plazos (Alcaldía de Inírida · GABS)
 * Motor de fechas tomado de SISPSEC Plazos: festivos de Colombia por regla (Ley 51 de 1983 y Semana Santa),
 * plazo en días calendario o hábiles, prórrogas y suspensiones. Todo se calcula en el celular: no usa internet
 * (salvo para leer la lista de días no hábiles de la Alcaldía) ni guarda nada fuera del equipo.
 * Días no hábiles de la Alcaldía (día cívico, cierre del despacho): se agregan en no_habiles.json.
 */
(function () {
  'use strict';
  const DAY = 864e5, g = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);
  const P = n => { const t = new Date(n * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
  const fromISO = s => { const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!r) return null; const y = +r[1]; if (y < 1900 || y > 2200) return null; const n = D(y, +r[2], +r[3]); return P(n).m === +r[2] ? n : null; };
  const toISO = n => { const p = P(n); return p.y + '-' + pad(p.m) + '-' + pad(p.d); };
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = n => { const p = P(n); return pad(p.d) + '/' + pad(p.m) + '/' + p.y; };
  const lng = n => { const p = P(n); return DIA[p.w] + ' ' + p.d + ' de ' + MES[p.m - 1] + ' de ' + p.y; };
  const today = () => { const t = new Date(); return D(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
  const num = v => { const s = String(v == null ? '' : v).trim(); if (s === '') return 0; if (!/^\d+$/.test(s)) return NaN; return +s; };

  /* ---------- festivos de Colombia (Ley 51 de 1983) ---------- */
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), gg = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - gg + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return D(y, mo, da); };
  const monday = n => n + ((8 - P(n).w) % 7);
  const HC = new Map();
  const hol = y => {
    if (HC.has(y)) return HC.get(y);
    const M = new Map(), add = (n, t) => M.set(n, M.has(n) ? M.get(n) + ' / ' + t : t);
    [[1, 1, 'Año Nuevo'], [5, 1, 'Día del Trabajo'], [7, 20, 'Día de la Independencia'], [8, 7, 'Batalla de Boyacá'], [12, 8, 'Inmaculada Concepción'], [12, 25, 'Navidad']].forEach(([m, d, t]) => add(D(y, m, d), t));
    [[1, 6, 'Reyes Magos'], [3, 19, 'San José'], [6, 29, 'San Pedro y San Pablo'], [8, 15, 'Asunción de la Virgen'], [10, 12, 'Día de la Raza'], [11, 1, 'Todos los Santos'], [11, 11, 'Independencia de Cartagena']].forEach(([m, d, t]) => add(monday(D(y, m, d)), t));
    const E = easter(y);
    [[-3, 'Jueves Santo'], [-2, 'Viernes Santo']].forEach(([o, t]) => add(E + o, t));
    [[43, 'Ascensión del Señor'], [64, 'Corpus Christi'], [71, 'Sagrado Corazón']].forEach(([o, t]) => add(E + o, t));
    HC.set(y, M); return M;
  };
  const fest = n => hol(P(n).y).get(n) || '';

  /* ---------- días no hábiles adicionales: de la Alcaldía (no_habiles.json) y propios (en el celular) ---------- */
  const KEY = 'lex-plazos';
  let S = { ini: '', ref: '', a: '', m: '', d: '', t: 'c', r: false, c: false, liq: false, ev: [], mios: [], tab: 'p', eA: '', eB: '' };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') S = Object.assign(S, s); } catch (e) {}
  if (!Array.isArray(S.ev)) S.ev = []; if (!Array.isArray(S.mios)) S.mios = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  let ALC = [];
  try { ALC = JSON.parse(localStorage.getItem(KEY + '-alc') || '[]') || []; } catch (e) {}
  let XS = new Map();
  const reX = () => {
    XS = new Map();
    ALC.forEach(x => { const n = fromISO(x.fecha); if (n !== null) XS.set(n, (x.motivo || 'Día no hábil') + ' (Alcaldía)'); });
    S.mios.forEach(x => { const n = fromISO(x.d); if (n !== null && !XS.has(n)) XS.set(n, x.t || 'Día no hábil'); });
  };
  reX();
  const leerAlcaldia = () => fetch('no_habiles.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
    if (j && Array.isArray(j.dias)) { ALC = j.dias; try { localStorage.setItem(KEY + '-alc', JSON.stringify(ALC)); } catch (e) {} reX(); todo(); }
  }).catch(() => {});
  const why = n => { const f = fest(n); if (f) return 'Festivo: ' + f; if (XS.has(n)) return 'No hábil: ' + XS.get(n); const w = P(n).w; if (w === 0) return 'Domingo'; if (w === 6) return 'Sábado'; return ''; };
  const hab = n => !why(n);

  /* ---------- motor de cálculo (igual al de SISPSEC Plazos) ---------- */
  const addM = (n, k) => { const p = P(n), t = p.y * 12 + (p.m - 1) + k, y = Math.floor(t / 12), m = t - y * 12 + 1, last = P(D(y, m + 1, 1) - 1).d; return D(y, m, Math.min(p.d, last)); };
  const calc = (start, q, o) => {
    const dir = o.dir || 1;
    if ([q.a, q.m, q.d].some(x => isNaN(x) || x < 0)) return { err: 'Use solo números enteros, sin puntos ni comas.' };
    if (q.t === 'h') {
      if (q.d < 1) return { err: 'Escriba al menos 1 día hábil.' }; if (q.d > 20000) return { err: 'Plazo demasiado largo.' };
      let cur = o.r ? start : start + dir, c = 0, gd = 0;
      for (;;) { if (hab(cur)) { c++; if (c === q.d) break; } cur += dir; if (++gd > 60000) return { err: 'No se pudo calcular.' }; }
      return { end: cur };
    }
    const M = q.a * 12 + q.m; if (M + q.d < 1) return { err: 'Escriba un plazo mayor que cero.' }; if (M > 2400 || q.d > 200000) return { err: 'Plazo demasiado largo.' };
    let end = addM(start, dir * M) + dir * q.d - dir * (o.r ? 1 : 0), moved = null;
    if (o.c && !hab(end)) { moved = end; let gd = 0; while (!hab(end) && gd++ < 400) end += dir; }
    const y = P(end).y; if (y < 1900 || y > 2200) return { err: 'La fecha resultante está fuera del rango 1900–2200.' };
    return { end, moved };
  };
  const qtxt = q => q.t === 'h' ? pl(q.d, 'día hábil', 'días hábiles') : [q.a ? pl(q.a, 'año', 'años') : '', q.m ? pl(q.m, 'mes', 'meses') : '', q.d ? pl(q.d, 'día', 'días') : ''].filter(Boolean).join(' y ');
  const countHab = (a, b) => { let c = 0; for (let n = a; n <= b; n++) if (hab(n)) c++; return c; };

  /* Hitos del contrato: plazo inicial, prórrogas (corren desde el día siguiente a la terminación vigente)
     y suspensiones (corren la terminación tantos días como dure la pausa). */
  const hitos = () => {
    const ini = fromISO(S.ini), h = S.t === 'h';
    if (!S.ini) return { blank: 'Escribe la fecha del acta de inicio 📅' };
    if (ini === null) return { err: 'La fecha de inicio no es válida.' };
    if (![S.a, S.m, S.d].some(v => String(v || '').trim())) return { blank: 'Ahora escribe el plazo: años, meses o días ⏱️' };
    const q0 = h ? { a: 0, m: 0, d: num(S.d), t: 'h' } : { a: num(S.a), m: num(S.m), d: num(S.d), t: 'c' };
    const R0 = calc(ini, q0, { r: S.r === true, c: !h && S.c === true, dir: 1 }); if (R0.err) return { err: R0.err };
    let end = R0.end;
    const rows = [{ t: 'Inicio', d: 'Acta de inicio', n: ini }, { t: 'Plazo inicial', d: qtxt(q0) + (S.r ? ' (el día del acta cuenta como día 1)' : ''), n: R0.end, mv: R0.moved }];
    const msgs = [];
    S.ev.forEach((e, i) => {
      if (e.k === 'p') {
        const q = { a: num(e.a), m: num(e.m), d: num(e.d), t: 'c' }, R = calc(end + 1, q, { r: true, dir: 1 });
        if (R.err) { msgs[i] = '⚠️ ' + R.err + ' No se aplicó.'; return; }
        rows.push({ t: 'Prórroga ' + (i + 1), d: qtxt(q) + ' desde el ' + fmt(end + 1), n: R.end }); end = R.end;
        msgs[i] = 'Nueva terminación: <b>' + fmt(end) + '</b>';
      } else {
        const s = fromISO(e.s), dd = num(e.d);
        if (s === null) { msgs[i] = '⚠️ Escribe la fecha de la suspensión.'; return; }
        if (s < ini) { msgs[i] = '⚠️ La suspensión no puede ser antes del inicio (' + fmt(ini) + '). No se aplicó.'; return; }
        if (s > end) { msgs[i] = '⚠️ La suspensión (' + fmt(s) + ') es después de la terminación (' + fmt(end) + '): el contrato ya había vencido. No se aplicó.'; return; }
        if (isNaN(dd) || dd < 1) { msgs[i] = '⚠️ Escribe cuántos días dura la suspensión.'; return; }
        const r = s + dd;
        rows.push({ t: 'Suspensión ' + (i + 1), d: 'Desde el ' + fmt(s) + ' por ' + pl(dd, 'día', 'días') + ' · reinicia el ' + fmt(r), n: end + dd, susp: true }); end += dd;
        msgs[i] = 'Reinicia el <b>' + fmt(r) + '</b>. Nueva terminación: <b>' + fmt(end) + '</b>';
      }
    });
    rows.push({ t: 'Terminación', d: 'Último día del plazo', n: end, fin: true });
    let liq = null;
    if (S.liq) { liq = addM(end, 4); rows.push({ t: 'Liquidación de mutuo acuerdo', d: 'Hasta 4 meses después de terminado, si el contrato no fija otro plazo (art. 11 Ley 1150 de 2007)', n: liq, liq: true }); }
    return { ini, end, rows, msgs, liq, q0 };
  };

  /* ---------- pintar ---------- */
  const month = (y, m, mk) => {
    const f = D(y, m, 1), last = P(D(y, m + 1, 1) - 1).d, off = (P(f).w + 6) % 7, T = today();
    let h = '<div class="pcal"><h4>' + MES[m - 1] + ' ' + y + '</h4><div class="pg">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => '<i>' + x + '</i>').join('') + '<span></span>'.repeat(off);
    for (let d = 1; d <= last; d++) {
      const n = f + d - 1, w = why(n), c = [];
      if (w) c.push('nh'); if (fest(n) || XS.has(n)) c.push('fe');
      if (mk.lo !== undefined && n > mk.lo && n < mk.hi) c.push('in'); if (n === mk.a || n === mk.b) c.push('ab'); if (n === T) c.push('hoy');
      h += '<span class="' + c.join(' ') + '" title="' + esc(fmt(n) + (w ? ' · ' + w : '')) + '">' + d + '</span>';
    }
    return h + '</div></div>';
  };
  const semaforo = n => { const d = n - today(); return d < 0 ? ['r', 'Venció hace ' + pl(-d, 'día', 'días')] : d === 0 ? ['a', '¡Vence hoy!'] : d <= 30 ? ['a', 'Faltan ' + pl(d, 'día', 'días')] : ['v', 'Faltan ' + pl(d, 'día', 'días')]; };

  const pintarForm = () => {
    g('pIni').value = S.ini || ''; g('pRef').value = S.ref || ''; g('pA').value = S.a || ''; g('pM').value = S.m || ''; g('pD').value = S.d || '';
    g('pR').checked = !!S.r; g('pC').checked = !!S.c; g('pLiq').checked = !!S.liq;
    document.querySelectorAll('#pTipo button').forEach(b => b.classList.toggle('on', b.dataset.v === S.t));
    g('pAM').style.display = S.t === 'h' ? 'none' : ''; g('pCw').style.display = S.t === 'h' ? 'none' : '';
    g('pDl').textContent = S.t === 'h' ? 'Días hábiles' : 'Días';
    g('pEvs').innerHTML = S.ev.map((e, i) => '<div class="pev"><div class="pevh"><b>' + (e.k === 'p' ? '➕ Prórroga ' : '⏸️ Suspensión ') + (i + 1) + '</b><button type="button" class="px" onclick="PLZ.quitar(' + i + ')" aria-label="Quitar">✕</button></div>' +
      (e.k === 'p'
        ? '<div class="prow"><label>Meses<input inputmode="numeric" data-i="' + i + '" data-f="m" value="' + esc(e.m || '') + '"></label><label>Días<input inputmode="numeric" data-i="' + i + '" data-f="d" value="' + esc(e.d || '') + '"></label></div>'
        : '<div class="prow"><label>Desde<input type="date" data-i="' + i + '" data-f="s" value="' + esc(e.s || '') + '"></label><label>Días que dura<input inputmode="numeric" data-i="' + i + '" data-f="d" value="' + esc(e.d || '') + '"></label></div>') +
      '<div class="pmsg" id="pm' + i + '"></div></div>').join('');
    g('pEvs').querySelectorAll('input').forEach(inp => inp.oninput = () => { S.ev[+inp.dataset.i][inp.dataset.f] = inp.value; correr(); });
  };
  let ULT = null;
  const correr = () => {
    save(); const C = hitos(), out = g('pOut'); ULT = C.end !== undefined ? C : null;
    g('pAcc').style.display = ULT ? '' : 'none';
    if (C.blank || C.err) { out.innerHTML = '<div class="pbox ' + (C.err ? 'perr' : '') + '">' + esc(C.blank || C.err) + '</div>'; return; }
    (C.msgs || []).forEach((m, i) => { const el = g('pm' + i); if (el) el.innerHTML = m || ''; });
    const s = semaforo(C.end), fin = C.rows.find(r => r.fin), mv = C.rows[1].mv;
    out.innerHTML = '<div class="pbox pres"><small>Tu contrato termina el</small><div class="pbig">' + (t => t[0].toUpperCase() + t.slice(1))(lng(C.end)) + '</div><span class="psem ' + s[0] + '">' + s[1] + '</span>' +
      (mv ? '<p class="pnota">El plazo caía el ' + fmt(mv) + ' (' + esc(why(mv)) + '); se corrió al siguiente día hábil.</p>' : '') +
      (!mv && !hab(C.end) ? '<p class="pnota">⚠️ Ese día es ' + esc(why(C.end).toLowerCase()) + '. Si la norma o el contrato lo permiten, marca «correr al siguiente hábil».</p>' : '') + '</div>' +
      '<div class="pbox"><h4>📌 Hitos del contrato</h4><ul class="phit">' + C.rows.map(r => '<li class="' + (r.fin ? 'fin' : r.susp ? 'sus' : r.liq ? 'liq' : '') + '"><b>' + esc(r.t) + '</b><span>' + fmt(r.n) + '</span><small>' + esc(r.d) + '</small></li>').join('') + '</ul>' +
      (S.liq ? '<p class="pnota">En prestación de servicios profesionales y de apoyo a la gestión la liquidación no es obligatoria (art. 217 Decreto Ley 019 de 2012).</p>' : '') + '</div>' +
      '<div class="pbox"><h4>🗓️ Así se ve en el calendario</h4>' + meses(C.ini, C.end).map(([y, m]) => month(y, m, { lo: C.ini, hi: C.end, a: C.ini, b: C.end })).join('') +
      '<div class="pley"><span><i class="ab"></i>Inicio y fin</span><span><i class="in"></i>Días del plazo</span><span><i class="fe"></i>Festivo o no hábil</span></div>' +
      '<p class="pnota">Plazo total: ' + pl(C.end - C.ini + 1, 'día calendario', 'días calendario') + ' · ' + pl(countHab(C.ini, C.end), 'día hábil', 'días hábiles') + '.</p></div>';
  };
  const meses = (a, b) => { const A = P(a), B = P(b), n = (B.y - A.y) * 12 + B.m - A.m, L = []; if (n <= 1) { for (let i = 0; i <= n; i++) { const t = A.y * 12 + A.m - 1 + i; L.push([Math.floor(t / 12), t % 12 + 1]); } } else L.push([A.y, A.m], [B.y, B.m]); return L; };

  /* Días entre dos fechas */
  const entre = () => {
    save(); const a = fromISO(S.eA), b = fromISO(S.eB), out = g('eOut');
    if (a === null || b === null) { out.innerHTML = '<div class="pbox">Escribe las dos fechas 📅</div>'; return; }
    const lo = Math.min(a, b), hi = Math.max(a, b), F = [];
    for (let n = lo; n <= hi; n++) { const w = why(n); if (w && !/^(Sábado|Domingo)$/.test(w)) F.push([n, w]); }
    out.innerHTML = '<div class="pbox pres"><small>Del ' + fmt(lo) + ' al ' + fmt(hi) + ' (contando los dos)</small><div class="pbig">' + pl(hi - lo + 1, 'día calendario', 'días calendario') + '</div><div class="pbig2">' + pl(countHab(lo, hi), 'día hábil', 'días hábiles') + '</div></div>' +
      (F.length ? '<div class="pbox"><h4>Festivos y días no hábiles en medio</h4><ul class="phit">' + F.map(([n, w]) => '<li><b>' + fmt(n) + '</b><small>' + esc(w) + '</small></li>').join('') + '</ul></div>' : '');
  };

  /* Festivos del año y días no hábiles */
  let AN = P(today()).y;
  const festivos = () => {
    g('fAn').textContent = AN;
    const L = [...hol(AN).entries()].sort((x, y) => x[0] - y[0]);
    const X = [...XS.entries()].filter(([n]) => P(n).y === AN && !fest(n)).sort((x, y) => x[0] - y[0]);
    g('fOut').innerHTML = '<div class="pbox"><h4>🎉 ' + L.length + ' festivos en ' + AN + '</h4><ul class="phit">' + L.map(([n, t]) => '<li class="' + (n < today() ? 'pas' : '') + '"><b>' + esc(t) + '</b><span>' + fmt(n) + '</span><small>' + DIA[P(n).w] + '</small></li>').join('') + '</ul></div>' +
      '<div class="pbox"><h4>🏛️ Días no hábiles adicionales</h4>' + (X.length ? '<ul class="phit">' + X.map(([n, t]) => '<li><b>' + esc(t) + '</b><span>' + fmt(n) + '</span></li>').join('') + '</ul>' : '<p class="pnota">No hay días no hábiles adicionales en ' + AN + '.</p>') +
      '<p class="pnota">Los de la Alcaldía (día cívico, cierre del despacho) los publica la Oficina Jurídica y se descuentan solos. Si en tu caso hay otro, agrégalo aquí: solo queda en tu celular.</p>' +
      '<div class="prow"><label>Fecha<input type="date" id="fxD"></label><label>Motivo<input id="fxT" maxlength="60" placeholder="Ej.: día cívico"></label></div>' +
      '<button type="button" class="btn g" style="width:100%;margin-top:8px" onclick="PLZ.agregarDia()">➕ Agregar día no hábil</button>' +
      (S.mios.length ? '<ul class="phit" style="margin-top:10px">' + S.mios.map((x, i) => '<li><b>' + esc(x.t || 'Día no hábil') + '</b><span>' + esc(fromISO(x.d) !== null ? fmt(fromISO(x.d)) : x.d) + '</span><button type="button" class="px" onclick="PLZ.quitarDia(' + i + ')" aria-label="Quitar">✕</button></li>').join('') + '</ul>' : '') + '</div>';
  };

  const todo = () => { if (!g('v-plazos')) return; correr(); entre(); festivos(); };

  /* ---------- PDF (la librería se carga solo al pulsar el botón) ---------- */
  let JSPDF = null;
  const cargarPdf = () => JSPDF ? Promise.resolve(JSPDF) : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'lib/jspdf.umd.min.js';
    s.onload = () => { JSPDF = window.jspdf && window.jspdf.jsPDF; JSPDF ? ok(JSPDF) : no(Error('pdf')); }; s.onerror = () => no(Error('pdf')); document.head.appendChild(s);
  });
  const cl = s => String(s).replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[^\x00-\xFF]/g, '');
  const pdf = () => {
    const C = hitos(); if (C.end === undefined) return aviso('Primero completa la fecha de inicio y el plazo');
    aviso('Preparando el PDF…');
    cargarPdf().then(J => {
      const doc = new J({ unit: 'mm', format: 'letter' }), W = 215.9, M = 18, TW = W - 2 * M; let y = 20;
      doc.setFillColor(15, 71, 97); doc.rect(0, 0, W, 14, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
      doc.text(cl('Alcaldía de Inírida · Oficina Jurídica y de Contratación'), M, 9);
      doc.setTextColor(15, 71, 97); doc.setFontSize(17); y = 26; doc.text(cl('Cálculo del plazo del contrato'), M, y);
      doc.setTextColor(40); doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); y += 8;
      const linea = (k, v) => { doc.setFont('helvetica', 'bold'); doc.text(cl(k), M, y); doc.setFont('helvetica', 'normal'); const t = doc.splitTextToSize(cl(v), TW - 45); doc.text(t, M + 45, y); y += 5.5 * t.length; };
      if (S.ref) linea('Contrato:', S.ref);
      linea('Acta de inicio:', lng(C.ini)); linea('Plazo inicial:', qtxt(C.q0) + (S.r ? ' (el día del acta cuenta como día 1)' : '')); linea('Tipo de días:', S.t === 'h' ? 'Hábiles' : 'Calendario');
      y += 3; doc.setFillColor(230, 246, 244); doc.roundedRect(M, y, TW, 18, 3, 3, 'F'); doc.setFontSize(10); doc.text('Terminación', M + 5, y + 6);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(cl(lng(C.end)), M + 5, y + 13.5); y += 26;
      doc.setFontSize(12); doc.setTextColor(15, 71, 97); doc.text('Hitos', M, y); y += 3; doc.setTextColor(40); doc.setFontSize(9.5);
      C.rows.forEach((r, i) => {
        const t = doc.splitTextToSize(cl(r.d), TW - 80), hh = Math.max(7, 4.6 * t.length + 3);
        if (y + hh > 260) { doc.addPage(); y = 20; }
        if (i % 2 === 0) { doc.setFillColor(244, 247, 250); doc.rect(M, y, TW, hh, 'F'); }
        doc.setFont('helvetica', 'bold'); doc.text(cl(r.t), M + 2, y + 4.8); doc.text(fmt(r.n), M + 58, y + 4.8); doc.setFont('helvetica', 'normal'); doc.text(t, M + 82, y + 4.8); y += hh;
      });
      y += 6; doc.setFontSize(8.5); doc.setTextColor(90);
      const notas = ['Días hábiles: se excluyen sábados, domingos, festivos de Colombia (Ley 51 de 1983) y los días no hábiles adicionales registrados (' + (XS.size ? [...XS.entries()].sort((a, b) => a[0] - b[0]).filter(([n]) => n >= C.ini && n <= C.end).map(([n, t]) => fmt(n) + ' ' + t).join('; ') || 'ninguno en el periodo' : 'ninguno') + ').',
        'Prórroga: corre desde el día siguiente a la terminación vigente. Suspensión: corre la terminación tantos días como dure la pausa.',
        S.liq ? 'Liquidación: en prestación de servicios profesionales y de apoyo a la gestión no es obligatoria (art. 217 Decreto Ley 019 de 2012).' : '',
        'Cálculo de apoyo hecho con Lex el ' + fmt(today()) + '. Verifique siempre contra el contrato y sus modificaciones.'].filter(Boolean);
      notas.forEach(n => { const t = doc.splitTextToSize(cl(n), TW); if (y + 4 * t.length > 270) { doc.addPage(); y = 20; } doc.text(t, M, y); y += 4 * t.length + 1.5; });
      doc.save('Plazo_' + (cl(S.ref).replace(/[^\w-]+/g, '_').slice(0, 40) || 'contrato') + '.pdf'); aviso('📄 PDF descargado');
    }).catch(() => aviso('No pude preparar el PDF. Revisa tu internet e intenta otra vez'));
  };

  /* ---------- Calendario (.ics): abre Google Calendar, Outlook o el calendario del celular ---------- */
  const ics = () => {
    const C = hitos(); if (C.end === undefined) return aviso('Primero completa la fecha de inicio y el plazo');
    const d8 = n => { const p = P(n); return p.y + pad(p.m) + pad(p.d); }, st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const tx = s => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const ref = S.ref ? ' · ' + S.ref : '';
    const ev = (n, t, d, alarmas) => ['BEGIN:VEVENT', 'UID:lex-' + d8(n) + '-' + Math.random().toString(36).slice(2) + '@inirida', 'DTSTAMP:' + st, 'DTSTART;VALUE=DATE:' + d8(n), 'DTEND;VALUE=DATE:' + d8(n + 1), 'SUMMARY:' + tx(t + ref), 'DESCRIPTION:' + tx(d + '\nCalculado con Lex · Alcaldía de Inírida'), 'TRANSP:TRANSPARENT']
      .concat(alarmas.map(a => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + tx(t + ref), 'TRIGGER:-P' + a + 'D', 'END:VALARM']).flat()).concat(['END:VEVENT']);
    let L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Alcaldia de Inirida//Lex Plazos//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    C.rows.forEach(r => { if (!r.fin && r.n === C.end) return;
      L = L.concat(ev(r.n, r.fin ? '⏰ Termina el contrato' : r.liq ? 'Último día para liquidar de mutuo acuerdo' : r.t, r.d, r.fin ? [15, 5, 1] : r.liq ? [15] : [])); });
    L.push('END:VCALENDAR');
    const blob = new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'Plazo_' + (S.ref.replace(/[^\w-]+/g, '_').slice(0, 40) || 'contrato') + '.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    aviso('📅 Abre el archivo para guardarlo en tu calendario');
  };

  const aviso = t => { if (typeof window.toast === 'function') window.toast(t); };

  /* ---------- eventos ---------- */
  const tab = t => { S.tab = t; save(); ['p', 'e', 'f'].forEach(k => { g('pt-' + k).classList.toggle('on', k === t); g('pp-' + k).style.display = k === t ? '' : 'none'; }); };
  const iniciar = () => {
    if (!g('v-plazos') || iniciar.ok) return; iniciar.ok = true;
    const enlazar = (id, k, chk) => { const el = g(id); el.addEventListener(chk ? 'change' : 'input', () => { S[k] = chk ? el.checked : el.value; correr(); }); };
    enlazar('pIni', 'ini'); enlazar('pRef', 'ref'); enlazar('pA', 'a'); enlazar('pM', 'm'); enlazar('pD', 'd'); enlazar('pR', 'r', 1); enlazar('pC', 'c', 1); enlazar('pLiq', 'liq', 1);
    document.querySelectorAll('#pTipo button').forEach(b => b.onclick = () => { S.t = b.dataset.v; pintarForm(); correr(); });
    g('eA').value = S.eA || ''; g('eB').value = S.eB || '';
    g('eA').oninput = () => { S.eA = g('eA').value; entre(); }; g('eB').oninput = () => { S.eB = g('eB').value; entre(); };
    pintarForm(); tab(S.tab || 'p'); todo(); leerAlcaldia();
  };
  window.PLZ = {
    abrir: () => { iniciar(); todo(); },
    tab,
    hoy: () => { S.ini = toISO(today()); pintarForm(); correr(); },
    hoyE: k => { S[k] = toISO(today()); g(k).value = S[k]; entre(); },
    agregar: k => { S.ev.push(k === 'p' ? { k: 'p', m: '', d: '' } : { k: 's', s: '', d: '' }); g('pMas').open = true; pintarForm(); correr(); },
    quitar: i => { S.ev.splice(i, 1); pintarForm(); correr(); },
    limpiar: () => { if (!confirm('¿Borrar los datos de este cálculo?')) return; Object.assign(S, { ini: '', ref: '', a: '', m: '', d: '', t: 'c', r: false, c: false, liq: false, ev: [] }); pintarForm(); correr(); },
    anio: k => { AN += k; festivos(); },
    agregarDia: () => { const d = g('fxD').value, t = g('fxT').value.trim(); if (fromISO(d) === null) return aviso('Escribe la fecha'); S.mios.push({ d, t: t || 'Día no hábil' }); save(); reX(); todo(); aviso('✅ Día agregado'); },
    quitarDia: i => { S.mios.splice(i, 1); save(); reX(); todo(); },
    pdf, ics,
    /* para pruebas */ _: { calc, hol, hitos, hab, fromISO, fmt, S: () => S }
  };
})();
