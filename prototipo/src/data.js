// Datos de ejemplo. OP90001 y OP90002 vienen de las OP ficticias de la prueba;
// la versión 1 de OP90001 y los otros eventos son inventados para mostrar el flujo.

export const HOY = '2027-03-11' // fecha simulada del prototipo

export const AREAS = ['Comercial', 'Pauta', 'BTL', 'Técnica', 'Radio', 'Digital']
export const AREAS_CON_VALORES = ['Comercial', 'Pauta', 'BTL']

// Regla línea → áreas (en producción vive en la tabla reglas_area)
export function areasDeLinea(l) {
  if (l.formato.includes('BTL')) return ['BTL', 'Técnica']
  if (l.formato.includes('EN VIVO')) return ['Digital', 'Técnica']
  if (l.medio.startsWith('EMISORA')) return ['Pauta', 'Radio']
  return ['Digital']
}

const lineasOP90001v2 = [
  { medio: 'EMISORA A FM', programa: 'MUSICAL', formato: 'PROMO', dur: null, cant: 60, tarifa: 400000, neto: 2160000 },
  { medio: 'EMISORA B FM', programa: 'MUSICAL', formato: 'PROMO', dur: null, cant: 60, tarifa: 380000, neto: 2052000 },
  { medio: 'EMISORA A FM', programa: 'PROGRAMA DE LA MAÑANA', formato: 'MENCION', dur: 20, cant: 20, tarifa: 900000, neto: 1944000 },
  { medio: 'EMISORA B FM', programa: 'MUSICAL', formato: 'CUÑA', dur: 30, cant: 40, tarifa: 650000, neto: 2340000 },
  { medio: 'MARCA DIGITAL', programa: 'REDES SOCIALES', formato: 'REEL', dur: null, cant: 2, tarifa: 3000000, neto: 3060000 },
  { medio: 'MARCA DIGITAL', programa: 'TRANSMISIONES', formato: 'EN VIVO EN EXTERIORES', dur: null, cant: 1, tarifa: 7000000, neto: 3570000 },
  { medio: 'MARCA DIGITAL', programa: 'BTL', formato: 'EVENTO BTL', dur: null, cant: 1, tarifa: 30000000, neto: 27000000 },
]

// v1 inventada: antes del "08 MAR ajuste de productos" (menos reels, sin transmisión en vivo)
const lineasOP90001v1 = [
  ...lineasOP90001v2.slice(0, 4),
  { ...lineasOP90001v2[4], cant: 1, neto: 1530000 },
  lineasOP90001v2[6],
]

const lineasOP90002 = [
  { medio: 'EMISORA A FM', programa: 'MUSICAL', formato: 'PROMO', dur: null, cant: 30, tarifa: 400000, neto: 1080000 },
  { medio: 'EMISORA B FM', programa: 'PROGRAMA DE LA TARDE', formato: 'MENCION', dur: 20, cant: 15, tarifa: 850000, neto: 1377000 },
  { medio: 'MARCA DIGITAL', programa: 'TIKTOK', formato: 'VIDEO', dur: null, cant: 1, tarifa: 3600000, neto: 1836000 },
  { medio: 'MARCA DIGITAL', programa: 'COMUNIDADES', formato: 'MASIVOS WHATSAPP', dur: null, cant: 5000, tarifa: 430, neto: 1096500 },
  { medio: 'MARCA DIGITAL', programa: 'BTL', formato: 'EVENTO BTL', dur: null, cant: 1, tarifa: 18000000, neto: 16200000 },
]

export const EVENTOS = [
  {
    id: 1,
    nombre: 'Festival Gastronómico de Ejemplo',
    inicio: '2027-03-12', fin: '2027-03-14',
    lugar: 'Parque Central de Ejemplo, Bogotá',
    responsable: 'Analista de Pauta',
    ops: [
      {
        numero: 'OP90001', cliente: 'BEBIDAS FICTICIAS DEL VALLE SAS', agencia: 'AGENCIA EJEMPLO DE MEDIOS SAS',
        ordenCliente: '55001-1', ejecutivo: 'Ejecutivo Comercial 1',
        versiones: [
          { v: 1, fecha: '2027-03-05', nota: 'Versión inicial (inventada para el prototipo)', lineas: lineasOP90001v1 },
          { v: 2, fecha: '2027-03-10', nota: '08 MAR ajuste de productos solicitado por la agencia. 10 MAR legalización PW90001.', lineas: lineasOP90001v2 },
        ],
      },
      {
        numero: 'OP90002', cliente: 'ELECTRODOMÉSTICOS IMAGINARIOS SAS', agencia: 'CENTRAL DE MEDIOS INVENTADA LTDA',
        ordenCliente: '7720-3', ejecutivo: 'Ejecutivo Comercial 2',
        versiones: [
          { v: 1, fecha: '2027-03-11', nota: 'Segundo patrocinador del evento. 11 MAR legalización PW90002.', lineas: lineasOP90002 },
        ],
      },
    ],
    documentos: [
      { tipo: 'Cotización BTL', nombre: 'COT-BTL-301.pdf', fecha: '2027-03-02' },
      { tipo: 'Orden del cliente', nombre: 'OC-55001-1.pdf', fecha: '2027-03-04' },
    ],
    // acuses: qué versión de cada OP confirmó cada área
    acuses: {
      Comercial: { OP90001: 2, OP90002: 1 },
      Pauta: { OP90001: 2, OP90002: 1 },
      BTL: { OP90001: 2 },
      Técnica: { OP90001: 1 },
      Radio: { OP90001: 2 },
      Digital: {},
    },
    tareasHechas: { Pauta: 3, Radio: 2, BTL: 1 },
  },
  {
    id: 2, nombre: 'Concierto Parque Norte (ficticio)', inicio: '2027-03-20', fin: '2027-03-20',
    lugar: 'Parque Norte de Ejemplo, Medellín', responsable: 'Analista de Pauta',
    ops: [{ numero: 'OP90010', cliente: 'TELEFONÍA INVENTADA SAS', agencia: 'AGENCIA EJEMPLO DE MEDIOS SAS', ordenCliente: '991-2', ejecutivo: 'Ejecutivo Comercial 3',
      versiones: [{ v: 1, fecha: '2027-03-01', nota: 'Patrocinador principal.', lineas: [
        { medio: 'EMISORA A FM', programa: 'MUSICAL', formato: 'CUÑA', dur: 30, cant: 80, tarifa: 650000, neto: 4680000 },
        { medio: 'MARCA DIGITAL', programa: 'BTL', formato: 'EVENTO BTL', dur: null, cant: 1, tarifa: 25000000, neto: 22500000 },
      ] }] }],
    documentos: [{ tipo: 'Cotización BTL', nombre: 'COT-BTL-310.pdf', fecha: '2027-02-25' }],
    acuses: { Comercial: { OP90010: 1 }, Pauta: { OP90010: 1 }, BTL: { OP90010: 1 }, Técnica: { OP90010: 1 }, Radio: { OP90010: 1 }, Digital: {} },
    tareasHechas: { Pauta: 1, Radio: 1, BTL: 2, Técnica: 2 },
  },
  {
    id: 3, nombre: 'Feria Universitaria (ficticia)', inicio: '2027-04-02', fin: '2027-04-03',
    lugar: 'Campus de Ejemplo, Cali', responsable: 'Analista de Pauta',
    ops: [{ numero: 'OP90020', cliente: 'BANCO IMAGINARIO SA', agencia: 'CENTRAL DE MEDIOS INVENTADA LTDA', ordenCliente: '4410-1', ejecutivo: 'Ejecutivo Comercial 1',
      versiones: [{ v: 1, fecha: '2027-03-08', nota: '', lineas: [
        { medio: 'MARCA DIGITAL', programa: 'REDES SOCIALES', formato: 'REEL', dur: null, cant: 3, tarifa: 3000000, neto: 4590000 },
      ] }] }],
    documentos: [],
    acuses: { Comercial: {}, Pauta: { OP90020: 1 }, BTL: {}, Técnica: {}, Radio: {}, Digital: {} },
    tareasHechas: {},
  },
]

// Tareas derivadas de la última versión de cada OP
export function tareasDeEvento(ev) {
  const t = []
  for (const op of ev.ops) {
    const ult = op.versiones[op.versiones.length - 1]
    ult.lineas.forEach((l, i) => {
      for (const area of areasDeLinea(l)) {
        t.push({ id: `${op.numero}-${i}-${area}`, area, op: op.numero,
          desc: `${l.formato} · ${l.medio} · ${l.programa} × ${l.cant}${l.dur ? ` (${l.dur}s)` : ''}` })
      }
    })
  }
  return t
}

// Estado de un área en un evento: lista / desactualizada / pendiente
export function estadoArea(ev, area) {
  const ops = ev.ops.filter(op =>
    area === 'Comercial' || op.versiones.at(-1).lineas.some(l => areasDeLinea(l).includes(area)))
  if (!ops.length) return { estado: 'na', texto: 'No aplica' }
  const ac = ev.acuses[area] || {}
  const sinAcuse = ops.filter(op => !ac[op.numero])
  const viejas = ops.filter(op => ac[op.numero] && ac[op.numero] < op.versiones.at(-1).v)
  if (viejas.length) return { estado: 'cambio', texto: `Confirmó una versión vieja de ${viejas.map(o => o.numero).join(', ')}` }
  if (sinAcuse.length) return { estado: 'pendiente', texto: `No ha confirmado ${sinAcuse.map(o => o.numero).join(', ')}` }
  const total = tareasDeEvento(ev).filter(t => t.area === area).length
  const hechas = ev.tareasHechas[area] || 0
  if (area !== 'Comercial' && hechas < total) return { estado: 'proceso', texto: `${hechas} de ${total} tareas hechas` }
  return { estado: 'lista', texto: 'Lista' }
}

export function diffLineas(antes, despues) {
  const key = l => `${l.medio}|${l.programa}|${l.formato}`
  const a = new Map(antes.map(l => [key(l), l]))
  const d = new Map(despues.map(l => [key(l), l]))
  const out = []
  for (const [k, l] of d) {
    if (!a.has(k)) out.push({ tipo: 'nueva', l })
    else if (a.get(k).cant !== l.cant) out.push({ tipo: 'cambio', l, antes: a.get(k).cant })
  }
  for (const [k, l] of a) if (!d.has(k)) out.push({ tipo: 'eliminada', l })
  return out
}

export const pesos = n => '$ ' + n.toLocaleString('es-CO')
export const diasHasta = f => Math.round((new Date(f) - new Date(HOY)) / 86400000)
