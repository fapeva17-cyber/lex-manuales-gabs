"""Genera conocimiento_lex.json a partir de la carpeta publicada GABS_2026_PUBLICADOS.

Uso:
  python3 build_conocimiento.py <carpeta_con_PDF> <Listado_maestro_GABS_publicado.xlsx> conocimiento_lex.json

La carpeta debe tener los PDF de 01_Manuales y 02_Procedimientos, con nombres que empiecen por su código
(M-GABS-01..., PR-GABS-03...). Se extrae el texto con pdftotext (poppler-utils).
El listado maestro publicado aporta el catálogo: manuales, procedimientos (PDF y flujograma) y formatos
(enlace al editable y al PDF).
"""
import collections, json, os, re, subprocess, sys, unicodedata
import openpyxl

FIX = {'secop': 'SECOP', 'mae': 'MAE', 'paa': 'PAA', 'inirida': 'Inírida', 'mipyme': 'Mipyme', 'cps': 'CPS',
       'esal': 'ESAL', 'cdp': 'CDP', 'smmlv': 'SMMLV', 'ojc': 'OJC'}


def texto_pdf(ruta):
    return subprocess.run(['pdftotext', '-q', ruta, '-'], capture_output=True, text=True).stdout


def oracion(t):
    t = re.sub(r'\s+', ' ', t).strip(' .')
    letras = [c for c in t if c.isalpha()]
    if letras and sum(c.isupper() for c in letras) / len(letras) > 0.8:
        t = t.lower().capitalize()
        t = re.sub(r'\b(\w+)\b', lambda m: FIX.get(m.group(1), m.group(1)), t)
    return t


def lineas_limpias(txt):
    lineas = [l.rstrip() for l in txt.replace('\f', '\n').split('\n')]
    cuenta = collections.Counter(l.strip() for l in lineas if l.strip())
    fuera = {l for l, n in cuenta.items() if n >= 5 and len(l) < 90 and not re.match(r'^\d+(\.\d+)*\.?\s', l)}
    out = []
    for l in lineas:
        s = l.strip()
        if s in fuera or re.match(r'^(P[áa]gina\s+)?\d+\s+de\s+\d+$', s) or re.match(r'^Versi[óo]n:?\s*\d+$', s):
            continue
        out.append(s)
    return out


def unir(lineas):
    """Une las líneas cortadas del PDF en párrafos."""
    pars, buf = [], ''
    for s in lineas:
        if not s:
            if buf: pars.append(buf); buf = ''
            continue
        if buf and (re.match(r'^[•\-–*]\s|^[a-zñ]\)\s|^\d+\)\s', s)):
            pars.append(buf); buf = s
        else:
            buf = (buf + ' ' + s).strip() if buf else s
            if buf.endswith('-') and not buf.endswith(' -'):
                buf = buf[:-1]
    if buf: pars.append(buf)
    return [re.sub(r'\s+([,.;:)])', r'\1', p) for p in pars]


def partir(texto, maximo=3500):
    partes, buf = [], ''
    for p in texto.split('\n\n'):
        while len(p) > maximo:                # párrafos gigantes (tablas aplanadas)
            corte = p.rfind('. ', 0, maximo)
            corte = corte + 1 if corte > maximo // 2 else maximo
            if buf: partes.append(buf); buf = ''
            partes.append(p[:corte]); p = p[corte:].strip()
        if len(buf) + len(p) > maximo and buf:
            partes.append(buf); buf = ''
        buf += p + '\n\n'
    if buf.strip(): partes.append(buf)
    return [x.strip() for x in partes if len(x.strip()) > 40]


def secciones_manual(lineas):
    # el texto empieza después de la tabla de contenido: última aparición de "1. Presentación"
    ini = max(i for i, l in enumerate(lineas) if re.match(r'^1\.?\s+Presentaci[óo]n', l, re.I))
    secs, actual = [], None
    for l in lineas[ini:]:
        m = re.match(r'^(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s+([A-ZÁÉÍÓÚÑ(“"].{2,150})$', l)
        if m and int(m.group(1).split('.')[0]) <= 20 and not re.search(r'[.;:,]$', l):
            actual = {'num': m.group(1), 'titulo': oracion(m.group(2)), 'l': []}
            secs.append(actual)
        elif actual is not None:
            actual['l'].append(l)
    return secs


def secciones_procedimiento(lineas):
    secs, actual = [], {'num': '0', 'titulo': 'Ficha del procedimiento', 'l': []}
    secs.append(actual)
    for l in lineas:
        m = re.match(r'^(\d{1,2})\.\s+([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ ,Y/]{4,80})$', l)
        if m:
            actual = {'num': m.group(1), 'titulo': oracion(m.group(2)), 'l': []}
            secs.append(actual)
        else:
            actual['l'].append(l)
    return secs


def trocea(ruta, codigo, nombre, es_manual):
    lineas = lineas_limpias(texto_pdf(ruta))
    secs = secciones_manual(lineas) if es_manual else secciones_procedimiento(lineas)
    trozos, vistos = [], collections.Counter()
    for s in secs:
        texto = '\n\n'.join(unir(s['l']))
        for k, p in enumerate(partir(texto)):
            base = f'{codigo}-{s["num"]}'
            vistos[base] += 1
            tid = base if vistos[base] == 1 else f'{base}-{vistos[base]}'
            trozos.append({'id': tid, 'doc': codigo, 'manual': f'{codigo} {nombre}', 'num': s['num'],
                           'titulo': s['titulo'] + (f' (parte {k + 1})' if k else ''), 'texto': p})
    return trozos


def catalogo(xlsx):
    ws = openpyxl.load_workbook(xlsx).active
    cab = None
    out = {'manuales': [], 'procedimientos': [], 'formatos': [], 'corte': ''}
    for fila in ws.iter_rows():
        v = [c.value for c in fila]
        if v and isinstance(v[0], str) and 'corte' in v[0]:
            m = re.search(r'corte (\d{1,2}/\d{1,2}/\d{4})', v[0]); out['corte'] = m.group(1) if m else ''
        if v[:2] == ['Tipo', 'Código']:
            cab = v; continue
        if not cab or not v[1]:
            continue
        d = dict(zip(cab, fila))
        enlace = lambda k: (d[k].hyperlink.target if d.get(k) is not None and d[k].hyperlink else '')
        item = {'codigo': str(d['Código'].value).strip(), 'nombre': str(d['Nombre del documento'].value).strip(),
                'version': d['Versión'].value, 'fecha': d['Fecha'].value, 'estado': d['Estado'].value,
                'carpeta': d['Carpeta'].value}
        tipo = d['Tipo'].value
        if tipo == 'M':
            item['pdf'] = enlace('PDF'); out['manuales'].append(item)
        elif tipo == 'PR':
            item['pdf'] = enlace('PDF'); item['flujo'] = enlace('Flujograma'); out['procedimientos'].append(item)
        elif tipo in ('F', 'G'):
            ed = enlace('Editable (Word/Excel – solo formatos)')
            item['url'] = ed or enlace('PDF')
            item['pdf'] = enlace('PDF')
            item['tipo'] = 'x' if re.search(r'matriz|excel|xlsx|hoja de c[áa]lculo|cuadro|control de ejecuci|factor|acta de costos|ficha', item['nombre'], re.I) else 'w'
            cat = (item['carpeta'] or '').split('/')[-1]
            item['categoria'] = re.sub(r'^\d+_', '', cat).replace('_', ' ')
            out['formatos'].append(item)
    return out


# Acto de adopción: texto en decreto_210_2026.txt (junto a este script) y PDF firmado en 05_Acto_de_adopcion
DECRETO = {'numero': '210', 'fecha': '24/12/2026', 'doc': 'Decreto 210 de 2026',
           'titulo': 'Decreto 210 del 24 de diciembre de 2026: adopción de los manuales, procedimientos y formatos del proceso GABS y delegación de funciones en el Jefe de la Oficina Jurídica y de Contratación',
           'pdf': 'https://drive.google.com/file/d/15gIMSULpx_nXeEO-XGkmLmarfFzt61gp/view',
           'carpeta': '05_Acto_de_adopcion', 'texto': 'decreto_210_2026.txt'}


def decreto_adopcion(cat):
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), DECRETO['texto'])
    if not os.path.exists(ruta):
        return []
    cat['acto_adopcion'] = {k: v for k, v in DECRETO.items() if k != 'texto'}
    pars = [p.strip() for p in open(ruta, encoding='utf-8').read().split('\n\n') if p.strip()]
    secs, actual = [], {'num': '0', 'titulo': 'Encabezado y considerandos', 'l': []}
    secs.append(actual)
    for p in pars:
        m = re.match(r'^ART[ÍI]CULO\s+([A-ZÁÉÍÓÚ ]+?)\.\s+(.+?)\.\s', p)
        if m:
            actual = {'num': 'Art. ' + m.group(1).strip().lower(), 'titulo': m.group(2).strip(), 'l': []}
            secs.append(actual)
        if p.startswith('CAPÍTULO'):
            continue
        actual['l'].append(p)
    trozos = []
    for s in secs:
        for k, t in enumerate(partir('\n\n'.join(s['l']))):
            tid = 'DEC210-' + re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s['num'].replace('Art. ', '')).encode('ascii', 'ignore').decode()) + (f'-{k + 1}' if k else '')
            trozos.append({'id': tid, 'doc': DECRETO['doc'], 'manual': DECRETO['titulo'], 'num': s['num'],
                           'titulo': s['titulo'] + (f' (parte {k + 1})' if k else ''), 'texto': t})
    return trozos


# Notas de contenido de formatos publicados: hacen visible en Lex (buscador e IA) lo que trae un formato y no dice su nombre.
NOTAS = {
    'F-GABS-016': {
        'nota': 'Incluye al final la lista de chequeo del contrato de transferencia de subsidios de servicios públicos (acueducto, alcantarillado y aseo).',
        'titulo': 'Lista de chequeo del contrato de transferencia de subsidios de servicios públicos',
        'texto': ('La lista de chequeo del contrato de transferencia de subsidios de servicios públicos domiciliarios de acueducto, '
                  'alcantarillado y aseo no es un formato aparte: está al final del formato F-GABS-016, Estudio de conveniencia y '
                  'oportunidad, análisis del sector transferencia de subsidios, en la carpeta 04_Formatos/02_Estudios_previos de Lex. '
                  'Se diligencia para armar y revisar el expediente, marcando SI, NO o NA y el folio de cada documento. '
                  'Etapa precontractual: decreto de estratificación y constancia de entrega al prestador; acuerdo del Concejo que fija '
                  'los porcentajes de subsidio y contribución; reporte del prestador de usuarios por estrato, necesidad de subsidios y '
                  'recaudo de contribuciones, con la verificación de la alcaldía; balance de subsidios y contribuciones por servicio; '
                  'acta de balance final o conciliación del contrato de la vigencia anterior; certificado de inclusión en el Plan Anual '
                  'de Adquisiciones y el Banco de Proyectos; estudio previo F-GABS-016; matriz de riesgos; autorización de giro directo '
                  'del SGP de agua potable, si aplica; solicitud de CDP y CDP por servicio, rubro y fuente. '
                  'Documentos de la empresa de servicios públicos: certificado de existencia y representación legal o acto de creación; '
                  'inscripción en el Registro Único de Prestadores (RUPS) de la Superintendencia de Servicios Públicos Domiciliarios; '
                  'acto de adopción de tarifas conforme a la metodología de la CRA; documento de identidad del representante legal; RUT; '
                  'autorización del órgano competente si los estatutos lo exigen; certificación de aportes a seguridad social y '
                  'parafiscales; antecedentes disciplinarios, fiscales, judiciales y de medidas correctivas; listas restrictivas; '
                  'certificado de cuenta bancaria. Perfeccionamiento: oficio remisorio, acto de justificación si es del caso, contrato '
                  'F-GABS-065 y designación de supervisión. Legalización: registro presupuestal, garantías si se exigen, publicación en '
                  'SECOP I y reporte en el SUI, acta de inicio. Etapa contractual: control de cada giro con la factura de subsidios y sus '
                  'soportes y el visto bueno del supervisor. Etapa poscontractual: novedades contractuales, conciliación de subsidios '
                  'facturados, glosados y girados y de contribuciones, traslado del superávit al Fondo de Solidaridad y Redistribución '
                  'de Ingresos, informe final de supervisión, acta de balance final o acta de liquidación si el contrato la pactó '
                  '(dentro de los 4 meses siguientes a la terminación) y constancia de cierre del expediente.'),
    },
}


def notas_formatos(cat):
    trozos = []
    for f in cat['formatos']:
        n = NOTAS.get(f['codigo'])
        if not n:
            continue
        f['nota'] = n['nota']
        trozos.append({'id': f['codigo'] + '-NOTA', 'doc': f['codigo'], 'manual': f"{f['codigo']} {f['nombre']}", 'num': '0',
                       'titulo': n['titulo'], 'texto': n['texto']})
    return trozos


if __name__ == '__main__':
    carpeta, xlsx, salida = sys.argv[1:4]
    cat = catalogo(xlsx)
    nombres = {d['codigo']: d['nombre'] for d in cat['manuales'] + cat['procedimientos']}
    trozos = []
    for f in sorted(os.listdir(carpeta)):
        m = re.match(r'^((?:M|PR)-GABS-\d{2})', f)
        if not m or not f.lower().endswith('.pdf'):
            continue
        cod = m.group(1)
        trozos += trocea(os.path.join(carpeta, f), cod, nombres.get(cod, ''), cod.startswith('M-'))
    trozos += decreto_adopcion(cat)
    trozos += notas_formatos(cat)
    json.dump({'version': 'Publicado ' + cat['corte'], 'trozos': trozos, 'catalogo': cat},
              open(salida, 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(trozos), 'apartes,', sum(len(t['texto']) for t in trozos), 'caracteres;',
          len(cat['formatos']), 'formatos,', len(cat['procedimientos']), 'procedimientos')
