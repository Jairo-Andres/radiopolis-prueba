// Datos de ejemplo. OP90001 v2 y OP90002 vienen de las OP ficticias de la prueba;
// el resto (OP90001 v1, OP90003, OP90010, OP90020, cotizaciones y órdenes del cliente)
// son inventados y sus PDF se generan con scripts/generar_pdfs.py.

export const HOY = '2027-03-11' // fecha simulada del prototipo

export const AREAS = ['Comercial', 'Pauta', 'BTL', 'Técnica', 'Radio', 'Digital']
export const AREAS_CON_VALORES = ['Comercial', 'Pauta', 'BTL']
export const QUE_HACE = {
  Comercial: 'Vende el evento', Pauta: 'Hace la OP y programa emisiones', BTL: 'Produce el evento',
  Técnica: 'Monta los equipos', Radio: 'Emite al aire', Digital: 'Redes y contenidos',
}

// Permisos por acción (en producción: RLS + roles en la base de datos)
// Plantillas de tareas por tipo de evento (supuesto: validar con cada área).
// Se suman a las tareas que salen de las líneas de la OP, solo para las áreas que participan.
export const PLANTILLAS_INICIALES = {
  concierto: { nombre: 'Concierto', tareas: [
    { id: 'c1', area: 'Técnica', desc: 'Prueba de sonido según el rider técnico del artista' },
    { id: 'c2', area: 'BTL', desc: 'Acreditaciones y manillas de acceso' },
    { id: 'c3', area: 'Radio', desc: 'Enlace en vivo de la emisora desde la tarima' },
    { id: 'c4', area: 'Digital', desc: 'Cubrimiento en redes durante el concierto' },
    { id: 'c5', area: 'Comercial', desc: 'Confirmar con el cliente las menciones en tarima' },
  ] },
  feria: { nombre: 'Feria o festival', tareas: [
    { id: 'f1', area: 'BTL', desc: 'Plano de stands y logística de montaje' },
    { id: 'f2', area: 'Técnica', desc: 'Puntos de energía e internet por stand' },
    { id: 'f3', area: 'Radio', desc: 'Invitación al aire la semana del evento' },
    { id: 'f4', area: 'Digital', desc: 'Agenda del evento publicada en redes' },
    { id: 'f5', area: 'Comercial', desc: 'Ubicación de la marca de cada patrocinador' },
  ] },
  carrera: { nombre: 'Carrera', tareas: [
    { id: 'r1', area: 'BTL', desc: 'Hidratación y señalización de la ruta' },
    { id: 'r2', area: 'Técnica', desc: 'Sonido en salida y meta, y cronometraje' },
    { id: 'r3', area: 'Radio', desc: 'Transmisión de la salida' },
    { id: 'r4', area: 'Digital', desc: 'Resultados y fotos publicados el mismo día' },
    { id: 'r5', area: 'Comercial', desc: 'Entrega de kits con marcas de los patrocinadores' },
  ] },
}
// Las plantillas viven en el estado (el administrador las edita); aquí se guarda la copia activa
let plantillasActivas = PLANTILLAS_INICIALES
export const configurarPlantillas = p => { plantillasActivas = p }
export const plantillaDe = tipo => plantillasActivas[tipo]
export const tiposEvento = () => [...Object.entries(plantillasActivas).map(([k, p]) => [k, p.nombre]), ['otro', 'Otro (sin plantilla)']]

// Catálogo de productos: qué implica vender cada formato y qué prueba deja (supuesto: validar con Pauta y cada área).
// Se compara con el formato de la línea de la OP; gana el primero que coincide.
export const CATALOGO_INICIAL = [
  { id: 'p1', contiene: 'EN VIVO', nombre: 'Transmisión en vivo', entrega: 'Transmisión desde el sitio con la marca del cliente en pantalla y mención al inicio y al cierre.', prueba: 'Link de la transmisión grabada y captura de espectadores' },
  { id: 'p2', contiene: 'BTL', nombre: 'Activación BTL', entrega: 'Montaje del espacio de la marca según el plano aprobado, personal de activación y desmontaje.', prueba: 'Fotos del montaje armado y del público en el espacio' },
  { id: 'p3', contiene: 'PROMO', nombre: 'Promo', entrega: 'Pieza de la emisora que anuncia el evento con la marca, emitida según la pauta.', prueba: 'Certificado de emisión con fechas y horas' },
  { id: 'p4', contiene: 'CUÑA', nombre: 'Cuña', entrega: 'Comercial grabado del cliente, emitido según la pauta y su duración.', prueba: 'Certificado de emisión con fechas y horas' },
  { id: 'p5', contiene: 'MENCION', nombre: 'Mención', entrega: 'El locutor lee al aire el texto aprobado por el cliente, dentro del programa vendido.', prueba: 'Certificado de emisión y audio de muestra' },
  { id: 'p6', contiene: 'REEL', nombre: 'Reel', entrega: 'Video vertical publicado en las redes de la emisora, con la marca y el copy aprobados.', prueba: 'Link de la publicación y captura de métricas a 48 h' },
  { id: 'p7', contiene: 'VIDEO', nombre: 'Video en redes', entrega: 'Video publicado en la red vendida con la marca y el copy aprobados.', prueba: 'Link de la publicación y captura de métricas a 48 h' },
  { id: 'p8', contiene: 'WHATSAPP', nombre: 'Masivo de WhatsApp', entrega: 'Mensaje aprobado enviado a la comunidad en la fecha acordada.', prueba: 'Reporte de envío con número de entregados' },
]
let catalogoActivo = CATALOGO_INICIAL
export const configurarCatalogo = c => { catalogoActivo = c || CATALOGO_INICIAL }
export const productoDe = l => catalogoActivo.find(p => p.contiene && l.formato.toUpperCase().includes(p.contiene.toUpperCase()))
// Quién escribe el detalle del cliente en la ficha de cada línea
export const PUEDEN_FICHA = ['Comercial', 'Pauta']

// Jefe de área: asigna responsables y ajusta fechas límite de su área. Los demás solo marcan sus tareas.
export const esJefe = u => !!u && u.jefe !== false
// Marca una tarea quien la tiene asignada o el jefe de su área
export const puedeMarcar = (ev, t, yo, usuarios) => yo.area === t.area && (esJefe(yo) || responsableDe(ev, t, usuarios)?.id === yo.id)

export const PERMISOS = {
  cargarOP: ['Pauta'],
  crearEvento: ['Pauta', 'Comercial'],
  adjuntar: ['Pauta', 'Comercial', 'BTL'],
}

export const USUARIOS_INICIALES = [
  { id: 1, nombre: 'Administrador de la plataforma', email: 'admin@radiopolis.example', area: null, rol: 'admin', activo: true },
  { id: 2, nombre: 'Ejecutivo Comercial 1', email: 'comercial1@radiopolis.example', area: 'Comercial', rol: 'usuario', activo: true },
  { id: 3, nombre: 'Analista de Pauta', email: 'pauta@radiopolis.example', area: 'Pauta', rol: 'usuario', activo: true },
  { id: 4, nombre: 'Productor BTL', email: 'btl@radiopolis.example', area: 'BTL', rol: 'usuario', activo: true },
  { id: 5, nombre: 'Jefe de Técnica', email: 'tecnica@radiopolis.example', area: 'Técnica', rol: 'usuario', activo: true },
  { id: 6, nombre: 'Programador de Radio', email: 'radio@radiopolis.example', area: 'Radio', rol: 'usuario', activo: true },
  { id: 7, nombre: 'Coordinador Digital', email: 'digital@radiopolis.example', area: 'Digital', rol: 'usuario', activo: true },
  { id: 9, nombre: 'Auxiliar de Técnica', email: 'auxtecnica@radiopolis.example', area: 'Técnica', rol: 'usuario', activo: true, jefe: false },
  { id: 10, nombre: 'Community Manager', email: 'community@radiopolis.example', area: 'Digital', rol: 'usuario', activo: true, jefe: false },
  { id: 8, nombre: 'Ejecutivo Comercial 2', email: 'comercial2@radiopolis.example', area: 'Comercial', rol: 'usuario', activo: false, jefe: false },
]

// Reglas línea de OP → áreas. Se evalúan en orden; gana la primera que coincide.
export const REGLAS_INICIALES = [
  { id: 1, campo: 'formato', contiene: 'BTL', areas: ['BTL', 'Técnica'], nota: 'Activación en sitio' },
  { id: 2, campo: 'formato', contiene: 'EN VIVO', areas: ['Digital', 'Técnica'], nota: 'Transmisión necesita conectividad y equipos' },
  { id: 3, campo: 'medio', contiene: 'EMISORA', areas: ['Pauta', 'Radio'], nota: 'Pauta programa, Radio emite' },
  { id: 4, campo: 'medio', contiene: 'MARCA DIGITAL', areas: ['Digital'], nota: 'Contenido en redes y comunidades' },
]

// Las reglas activas las fija App en cada render (en producción vendrían de la tabla reglas_area)
let reglasActivas = REGLAS_INICIALES
export const configurarReglas = r => { reglasActivas = r }
export function areasDeLinea(l, reglas = reglasActivas) {
  const r = reglas.find(r => (l[r.campo] || '').toUpperCase().includes(r.contiene.toUpperCase()))
  return r ? r.areas : []
}

const L = (medio, programa, formato, dur, cant, tarifa, dcto, vol) => {
  const bruto = tarifa * cant * (1 - dcto)
  return { medio, programa, formato, dur, cant, tarifa, neto: Math.round(bruto * (1 - vol)) }
}

const lineasOP90001v2 = [
  L('EMISORA A FM', 'MUSICAL', 'PROMO', null, 60, 400000, .9, .1),
  L('EMISORA B FM', 'MUSICAL', 'PROMO', null, 60, 380000, .9, .1),
  L('EMISORA A FM', 'PROGRAMA DE LA MAÑANA', 'MENCION', 20, 20, 900000, .88, .1),
  L('EMISORA B FM', 'MUSICAL', 'CUÑA', 30, 40, 650000, .9, .1),
  L('MARCA DIGITAL', 'REDES SOCIALES', 'REEL', null, 2, 3000000, .4, .15),
  L('MARCA DIGITAL', 'TRANSMISIONES', 'EN VIVO EN EXTERIORES', null, 1, 7000000, .4, .15),
  L('MARCA DIGITAL', 'BTL', 'EVENTO BTL', null, 1, 30000000, 0, .1),
]
const lineasOP90001v1 = [...lineasOP90001v2.slice(0, 4), L('MARCA DIGITAL', 'REDES SOCIALES', 'REEL', null, 1, 3000000, .4, .15), lineasOP90001v2[6]]
const lineasOP90002 = [
  L('EMISORA A FM', 'MUSICAL', 'PROMO', null, 30, 400000, .9, .1),
  L('EMISORA B FM', 'PROGRAMA DE LA TARDE', 'MENCION', 20, 15, 850000, .88, .1),
  L('MARCA DIGITAL', 'TIKTOK', 'VIDEO', null, 1, 3600000, .4, .15),
  L('MARCA DIGITAL', 'COMUNIDADES', 'MASIVOS WHATSAPP', null, 5000, 430, .4, .15),
  L('MARCA DIGITAL', 'BTL', 'EVENTO BTL', null, 1, 18000000, 0, .1),
]

// OP que se usa en la pantalla "Cargar OP" (aún no existe en el sistema)
export const OP_NUEVA = {
  numero: 'OP90003', cliente: 'ALIMENTOS INVENTADOS SAS', agencia: 'AGENCIA EJEMPLO DE MEDIOS SAS',
  ordenCliente: '3305-1', ejecutivo: 'Ejecutivo Comercial 2', periodo: '20 mar al 3 abr',
  descripcion: 'Segundo patrocinador de la feria: 40 promos en Emisora B, un video en TikTok y un stand BTL en el campus.',
  version: { v: 1, fecha: '2027-03-11', pdf: 'docs/OP90003-v1.pdf',
    nota: 'Evento: Feria Universitaria de Ejemplo, 2 y 3 de abril de 2027, Campus de Ejemplo. Segundo patrocinador del evento. 11 MAR legalización de la propuesta PW90003.',
    lineas: [L('EMISORA B FM', 'MUSICAL', 'PROMO', null, 40, 380000, .9, .1), L('MARCA DIGITAL', 'TIKTOK', 'VIDEO', null, 1, 3600000, .4, .15), L('MARCA DIGITAL', 'BTL', 'EVENTO BTL', null, 1, 15000000, 0, .1)] },
  // La IA no está segura de un campo: Pauta debe revisarlo contra el PDF antes de publicar
  dudoso: { linea: 0, campo: 'cant', leido: 48, confianza: 0.58, motivo: 'El número está borroso en el escaneo y podría ser 40 o 48. Con 48 la suma de líneas no cuadra con el subtotal del PDF.' },
  sugerencia: { eventoId: 3, confianza: 0.91, motivo: 'el producto "Feria Universitaria de Ejemplo" y las fechas de las observaciones coinciden con el evento' },
}

const C = (desc, areas, cant, unidad, vu) => ({ desc, areas, cant, unidad, vu })
const H = (por, en) => ({ por, en }) // tarea hecha: quién y cuándo
const E = (id, nombre, url, autor, area, fecha, nota) => ({ id, nombre, url, autor, area, fecha, nota, tipo: 'imagen' })

export const EVENTOS_INICIALES = [
  {
    id: 1, tipo: 'feria', nombre: 'Festival Gastronómico de Ejemplo', inicio: '2027-03-12', fin: '2027-03-14', montaje: '2027-03-11', desmontaje: '2027-03-15',
    lugar: 'Parque Central de Ejemplo, Bogotá', responsable: 'Analista de Pauta',
    descripcion: 'Festival de tres días con stands de comida, tarima de música en vivo y zona de marcas. Dos patrocinadores: Bebidas Ficticias del Valle (principal) y Electrodomésticos Imaginarios (segundo). La campaña en radio y redes arranca el 1 de marzo y la activación BTL se hace en el parque durante el festival.',
    horario: 'Montaje 11 mar desde las 14:00 · Abierto 12–14 mar, 11:00 a 21:00',
    ops: [
      { numero: 'OP90001', cliente: 'BEBIDAS FICTICIAS DEL VALLE SAS', agencia: 'AGENCIA EJEMPLO DE MEDIOS SAS', ordenCliente: '55001-1', ejecutivo: 'Ejecutivo Comercial 1', periodo: '1 al 14 de marzo',
        descripcion: 'Patrocinio principal: campaña de expectativa en Emisora A y B (promos, cuñas y menciones en el programa de la mañana), dos reels en redes, transmisión en vivo desde el festival y activación de marca BTL en el parque.',
        versiones: [
          { v: 1, fecha: '2027-03-05', publicada: '09:00', pdf: 'docs/OP90001-v1.pdf', nota: '05 MAR versión inicial de la propuesta PW90001.', lineas: lineasOP90001v1 },
          { v: 2, fecha: '2027-03-10', publicada: '15:03', pdf: 'docs/OP90001-v2.pdf', nota: '08 MAR ajuste de productos solicitado por la agencia. 10 MAR legalización de la propuesta PW90001 con aprobación del cliente para facturación.', lineas: lineasOP90001v2 },
        ] },
      { numero: 'OP90002', cliente: 'ELECTRODOMÉSTICOS IMAGINARIOS SAS', agencia: 'CENTRAL DE MEDIOS INVENTADA LTDA', ordenCliente: '7720-3', ejecutivo: 'Ejecutivo Comercial 2', periodo: '8 al 14 de marzo',
        descripcion: 'Segundo patrocinador: promos en Emisora A, menciones en el programa de la tarde de Emisora B, un video en TikTok, 5.000 mensajes a comunidades de WhatsApp y un stand BTL dentro del festival.',
        versiones: [{ v: 1, fecha: '2027-03-11', publicada: '08:02', pdf: 'docs/OP90002-v1.pdf', nota: 'Segundo patrocinador del evento. 11 MAR legalización de la propuesta PW90002 con aprobación del cliente para facturación.', lineas: lineasOP90002 }] },
    ],
    documentos: [
      { id: 'd1', tipo: 'Cotización BTL', nombre: 'COT-BTL-301', fecha: '2027-03-02', autor: 'Productor BTL', pdf: 'docs/COT-BTL-301.pdf', conValores: true,
        resumen: 'Lo que BTL va a montar en el parque y cuánto cuesta producirlo.',
        items: [C('Tarima 8×6 m con techo', ['Técnica', 'BTL'], 1, 'unidad', 6500000), C('Sonido e iluminación para tarima (según rider)', ['Técnica'], 3, 'día', 2800000),
          C('Stand de marca 3×3 m — Bebidas Ficticias', ['BTL'], 1, 'unidad', 3200000), C('Stand de marca 3×3 m — Electrodomésticos Imaginarios', ['BTL'], 1, 'unidad', 3200000),
          C('Punto de conexión a internet para transmisión en vivo', ['Técnica', 'Digital'], 1, 'servicio', 900000), C('Impulsadores (4) y coordinador (1)', ['BTL'], 3, 'día', 1500000),
          C('Entrega de muestras de bebida', ['BTL'], 3000, 'unidad', 450)] },
      { id: 'd2', tipo: 'Orden del cliente', nombre: 'OC-55001-1', fecha: '2027-03-04', autor: 'Agencia Ejemplo de Medios', pdf: 'docs/OC-55001-1.pdf', conValores: false,
        resumen: 'Lo que Bebidas Ficticias pidió explícitamente para su patrocinio.',
        items: [C('Logo en tarima y en piezas digitales del festival', ['BTL', 'Digital']), C('Mención del patrocinador en cada presentación en tarima', ['Radio', 'BTL']),
          C('Transmisión en vivo el sábado 13 a las 17:00', ['Digital', 'Técnica']), C('Informe con fotos y métricas al cierre', ['Digital', 'Comercial'])] },
      { id: 'd3', tipo: 'Orden del cliente', nombre: 'OC-7720-3', fecha: '2027-03-10', autor: 'Central de Medios Inventada', pdf: 'docs/OC-7720-3.pdf', conValores: false,
        resumen: 'Lo que Electrodomésticos Imaginarios pidió para su stand.',
        items: [C('Stand con exhibición de 6 productos y punto eléctrico', ['BTL', 'Técnica']), C('Video de TikTok grabado en el stand el viernes 12', ['Digital']),
          C('Mensaje masivo a comunidades de WhatsApp el jueves 11', ['Digital'])] },
    ],
    acuses: { Comercial: { OP90001: 2, OP90002: 1 }, Pauta: { OP90001: 2, OP90002: 1 }, BTL: { OP90001: 2 }, Técnica: { OP90001: 1 }, Radio: { OP90001: 2 }, Digital: {} },
    fichas: {
      'OP90001-4': { texto: 'Reel 1 antes del evento (invitación) y reel 2 el sábado con la marca en la zona de comidas. Copy lo aprueba la agencia 2 días antes.', por: 'Ejecutivo Comercial 1', en: '2027-03-08 11:00' },
      'OP90001-6': { texto: 'Stand de marca 3×3 m junto a la tarima, con entrega de muestras de bebida. Según la cotización BTL: 3.000 muestras, 4 impulsadores y 1 coordinador.', por: 'Ejecutivo Comercial 1', en: '2027-03-11 08:30' },
    },
    hechas: { 'OP90001-0-Pauta': H('Analista de Pauta', '2027-03-06 10:00'), 'OP90001-1-Pauta': H('Analista de Pauta', '2027-03-06 10:05'), 'OP90001-2-Pauta': H('Analista de Pauta', '2027-03-10 16:00'),
      'OP90001-0-Radio': H('Programador de Radio', '2027-03-07 09:30'), 'OP90001-1-Radio': H('Programador de Radio', '2027-03-07 09:40'), 'OP90001-6-BTL': H('Productor BTL', '2027-03-11 09:00') },
    acuseFechas: { Comercial: { OP90001: '2027-03-10 16:00', OP90002: '2027-03-11 07:55' }, Pauta: { OP90001: '2027-03-10 15:03', OP90002: '2027-03-11 08:02' },
      BTL: { OP90001: '2027-03-10 18:30' }, Técnica: { OP90001: '2027-03-06 11:41' }, Radio: { OP90001: '2027-03-10 17:20' } },
    // Casos de ejemplo: una tarea vencida (Radio), una que vence mañana (Digital) y tareas asignadas a auxiliares,
    // para ver “Mis tareas” de alguien que no es jefe. Las demás caen en el jefe y el plazo por defecto del área.
    limites: { 'OP90002-0-Radio': '2027-03-09', 'OP90001-5-Digital': '2027-03-12' },
    responsables: { 'OP90001-4-Digital': 10, 'OP90001-5-Técnica': 9, 'OP90002-4-Técnica': 9 },
    ejecutado: { 'OP90001-0': 40, 'OP90001-1': 36, 'OP90001-4': 1 },
    evidencias: {
      'OP90001-0': [E('x1', 'Certificado de emisión Emisora A, 1–10 mar', 'evidencias/cert-emision-a.svg', 'Programador de Radio', 'Radio', '2027-03-10 18:00', '40 de 60 promos emitidas; el resto sale del 11 al 14.')],
      'OP90001-1': [E('x2', 'Certificado de emisión Emisora B, 1–10 mar', 'evidencias/cert-emision-b.svg', 'Programador de Radio', 'Radio', '2027-03-10 18:05', '36 de 60 promos emitidas.')],
      'OP90001-4': [E('x3', 'Reel 1 publicado en Instagram', 'evidencias/reel-1.svg', 'Coordinador Digital', 'Digital', '2027-03-08 12:00', 'Publicado el 8 mar. Falta el reel 2 (lo agregó la v2).')],
    },
    comentarios: [
      { id: 'c1', autor: 'Jefe de Técnica', area: 'Técnica', fecha: '2027-03-10 09:12', texto: '¿Ya está el rider de la tarima? Lo necesitamos 48 h antes del montaje.' },
      { id: 'c2', autor: 'Productor BTL', area: 'BTL', fecha: '2027-03-10 10:40', texto: '@Técnica el rider está en la cotización COT-BTL-301, ítem 2: sonido e iluminación los 3 días. Hoy les envío el detalle de potencia.', acuerdo: true, ref: { tipo: 'doc', id: 'd1' } },
      { id: 'c3', autor: 'Analista de Pauta', area: 'Pauta', fecha: '2027-03-11 08:05', ref: { tipo: 'op', id: 'OP90002' }, texto: 'Llegó la OP90002 del segundo patrocinador. Por favor confirmen el recibido, el evento es mañana.' },
    ],
  },
  {
    id: 2, tipo: 'concierto', nombre: 'Concierto Parque Norte de Ejemplo', inicio: '2027-03-20', fin: '2027-03-20', montaje: '2027-03-20', desmontaje: '2027-03-21',
    lugar: 'Parque Norte de Ejemplo, Medellín', responsable: 'Analista de Pauta',
    descripcion: 'Concierto gratuito de una noche con tres artistas locales. Un solo patrocinador con campaña de cuñas en radio y activación de marca en la entrada.',
    horario: 'Montaje 20 mar desde las 08:00 · Concierto 18:00 a 23:00',
    ops: [{ numero: 'OP90010', cliente: 'TELEFONÍA INVENTADA SAS', agencia: 'AGENCIA EJEMPLO DE MEDIOS SAS', ordenCliente: '991-2', ejecutivo: 'Ejecutivo Comercial 3', periodo: '1 al 20 de marzo',
      descripcion: 'Patrocinio único: 80 cuñas de 30 s en Emisora A y activación BTL en la entrada del concierto.',
      versiones: [{ v: 1, fecha: '2027-03-01', publicada: '08:00', pdf: 'docs/OP90010-v1.pdf', nota: 'Patrocinador principal. 01 MAR legalización de la propuesta PW90010.', lineas: [
        L('EMISORA A FM', 'MUSICAL', 'CUÑA', 30, 80, 650000, .9, .1), L('MARCA DIGITAL', 'BTL', 'EVENTO BTL', null, 1, 25000000, 0, .1)] }] }],
    documentos: [{ id: 'd4', tipo: 'Cotización BTL', nombre: 'COT-BTL-310', fecha: '2027-02-25', autor: 'Productor BTL', pdf: 'docs/COT-BTL-310.pdf', conValores: true,
      resumen: 'Montaje de la activación en la entrada del concierto.',
      items: [C('Carpa 6×3 m con branding', ['BTL'], 1, 'unidad', 4200000), C('Pantalla LED 3×2 m', ['Técnica'], 1, 'día', 3800000), C('Impulsadores', ['BTL'], 6, 'persona', 250000)] }],
    acuses: { Comercial: { OP90010: 1 }, Pauta: { OP90010: 1 }, BTL: { OP90010: 1 }, Técnica: { OP90010: 1 }, Radio: { OP90010: 1 }, Digital: {} },
    hechas: { 'OP90010-0-Pauta': H('Analista de Pauta', '2027-03-02 09:00'), 'OP90010-0-Radio': H('Programador de Radio', '2027-03-03 11:00'),
      'OP90010-1-BTL': H('Productor BTL', '2027-03-09 16:30'), 'OP90010-1-Técnica': H('Jefe de Técnica', '2027-03-10 10:00') },
    acuseFechas: { Comercial: { OP90010: '2027-03-01 09:00' }, Pauta: { OP90010: '2027-03-01 08:00' }, BTL: { OP90010: '2027-03-02 10:00' },
      Técnica: { OP90010: '2027-03-03 15:30' }, Radio: { OP90010: '2027-03-01 11:00' } },
    limites: {}, responsables: {}, ejecutado: { 'OP90010-0': 30 },
    evidencias: { 'OP90010-0': [E('x4', 'Certificado de emisión Emisora A, 1–10 mar', 'evidencias/cert-emision-c.svg', 'Programador de Radio', 'Radio', '2027-03-10 18:10', '30 de 80 cuñas emitidas.')] },
    comentarios: [{ id: 'c4', autor: 'Productor BTL', area: 'BTL', fecha: '2027-03-09 16:30', texto: 'Carpa y pantalla confirmadas con el proveedor.' }],
  },
  {
    id: 3, tipo: 'feria', nombre: 'Feria Universitaria de Ejemplo', inicio: '2027-04-02', fin: '2027-04-03', montaje: '2027-04-01', desmontaje: '2027-04-04',
    lugar: 'Campus de Ejemplo, Cali', responsable: 'Analista de Pauta',
    descripcion: 'Feria de dos días para estudiantes con zona de marcas. Por ahora solo hay contenido digital vendido; Comercial está cerrando un segundo patrocinador con activación BTL.',
    horario: 'Por confirmar',
    ops: [{ numero: 'OP90020', cliente: 'BANCO IMAGINARIO SA', agencia: 'CENTRAL DE MEDIOS INVENTADA LTDA', ordenCliente: '4410-1', ejecutivo: 'Ejecutivo Comercial 1', periodo: '20 mar al 3 abr',
      descripcion: 'Tres reels en las redes de la marca digital promocionando la feria.',
      versiones: [{ v: 1, fecha: '2027-03-08', publicada: '10:00', pdf: 'docs/OP90020-v1.pdf', nota: '08 MAR legalización de la propuesta PW90020.', lineas: [L('MARCA DIGITAL', 'REDES SOCIALES', 'REEL', null, 3, 3000000, .4, .15)] }] }],
    documentos: [],
    acuses: { Comercial: {}, Pauta: { OP90020: 1 }, BTL: {}, Técnica: {}, Radio: {}, Digital: {} },
    fichas: {}, hechas: {}, acuseFechas: { Pauta: { OP90020: '2027-03-08 10:00' } }, limites: {}, responsables: {}, ejecutado: {}, evidencias: {},
    comentarios: [],
  },
]

export const AUDITORIA_INICIAL = [
  { fecha: '2027-03-11 08:02', usuario: 'Analista de Pauta', accion: 'Publicó OP', detalle: 'OP90002 v1 → Festival Gastronómico de Ejemplo' },
  { fecha: '2027-03-11 07:55', usuario: 'Ejecutivo Comercial 1', accion: 'Confirmó recibido', detalle: 'OP90002 v1 · Festival Gastronómico de Ejemplo' },
  { fecha: '2027-03-10 17:20', usuario: 'Programador de Radio', accion: 'Confirmó recibido', detalle: 'OP90001 v2 · Festival Gastronómico de Ejemplo' },
  { fecha: '2027-03-10 15:03', usuario: 'Analista de Pauta', accion: 'Publicó versión', detalle: 'OP90001 v2 (se agregó transmisión en vivo; reels de 1 a 2)' },
  { fecha: '2027-03-06 11:41', usuario: 'Jefe de Técnica', accion: 'Confirmó recibido', detalle: 'OP90001 v1 · Festival Gastronómico de Ejemplo' },
  { fecha: '2027-03-04 10:15', usuario: 'Ejecutivo Comercial 1', accion: 'Adjuntó documento', detalle: 'OC-55001-1 · Festival Gastronómico de Ejemplo' },
  { fecha: '2027-03-02 09:30', usuario: 'Productor BTL', accion: 'Adjuntó documento', detalle: 'COT-BTL-301 · Festival Gastronómico de Ejemplo' },
  { fecha: '2027-03-01 08:00', usuario: 'Administrador de la plataforma', accion: 'Editó regla', detalle: 'Transmisión en vivo → Digital y Técnica' },
]

const N = (id, area, eventoId, fecha, texto, tipo, leida = false) => ({ id, area, eventoId, fecha, texto, tipo, leida })
export const NOTIFICACIONES_INICIALES = [
  N('n1', 'Digital', 1, '2027-03-11 08:02', 'Nueva OP90002 (Electrodomésticos Imaginarios) en Festival Gastronómico de Ejemplo. Confirma el recibido y revisa tus tareas.', 'nueva'),
  N('n2', 'BTL', 1, '2027-03-11 08:02', 'Nueva OP90002 (Electrodomésticos Imaginarios) en Festival Gastronómico de Ejemplo. Confirma el recibido y revisa tus tareas.', 'nueva'),
  N('n3', 'Técnica', 1, '2027-03-11 08:02', 'Nueva OP90002 (Electrodomésticos Imaginarios) en Festival Gastronómico de Ejemplo. Confirma el recibido y revisa tus tareas.', 'nueva'),
  N('n4', 'Radio', 1, '2027-03-11 08:02', 'Nueva OP90002 (Electrodomésticos Imaginarios) en Festival Gastronómico de Ejemplo. Confirma el recibido y revisa tus tareas.', 'nueva'),
  N('n5', 'Técnica', 1, '2027-03-10 15:03', 'OP90001 cambió a la versión 2 en Festival Gastronómico de Ejemplo: se agregó transmisión en vivo. Revisa qué cambió y confirma.', 'cambio'),
  N('n6', 'Digital', 1, '2027-03-10 15:03', 'OP90001 cambió a la versión 2 en Festival Gastronómico de Ejemplo: se agregó transmisión en vivo. Revisa qué cambió y confirma.', 'cambio'),
  N('n7', 'Digital', 3, '2027-03-08 10:00', 'Nueva OP90020 (Banco Imaginario) en Feria Universitaria de Ejemplo. Confirma el recibido y revisa tus tareas.', 'nueva'),
  N('n8', 'Pauta', 1, '2027-03-10 10:40', 'Productor BTL comentó en Festival Gastronómico de Ejemplo: “Está en la cotización COT-BTL-301, ítem 2…”', 'info', true),
]

// Canal General: avisos que no son de un evento. Publican Pauta y el administrador.
export const PUEDEN_AVISAR = ['Pauta']
export const GENERAL_INICIAL = [
  { id: 'g1', autor: 'Analista de Pauta', area: 'Pauta', fecha: '2027-03-09 09:00', texto: 'Desde esta semana todas las OP se cargan en la plataforma y ya no se reenvían por correo. Cada área confirma el recibido aquí.' },
  { id: 'g2', autor: 'Administrador de la plataforma', area: 'Administración', fecha: '2027-03-10 08:30', texto: 'Nueva regla de asignación: las transmisiones en vivo generan tareas para @Digital y @Técnica.' },
]

export const menciones = texto => AREAS.filter(a => texto.includes('@' + a))

// ---------- Lógica derivada ----------
export function tareasDeEvento(ev) {
  const t = []
  for (const op of ev.ops) {
    op.versiones.at(-1).lineas.forEach((l, i) => {
      for (const area of areasDeLinea(l)) {
        t.push({ id: `${op.numero}-${i}-${area}`, area, op: op.numero, linea: `${op.numero}-${i}`, l,
          desc: `${l.formato} · ${l.medio} · ${l.programa} × ${l.cant.toLocaleString('es-CO')}${l.dur ? ` (${l.dur} s)` : ''}` })
      }
    })
  }
  // Tareas de la plantilla del tipo de evento, para las áreas que participan
  const pl = plantillasActivas[ev.tipo]
  if (pl && ev.ops.length) pl.tareas.forEach(x => {
    if (opsDeArea(ev, x.area).length) t.push({ id: `plantilla-${x.id}`, area: x.area, op: null, plantilla: pl.nombre, desc: x.desc })
  })
  return t
}

// Una tarea se puede marcar cuando el área confirmó la OP vigente (las de plantilla, todas sus OP)
export const tareaDesbloqueada = (ev, t) => t.op
  ? ev.acuses[t.area]?.[t.op] === ev.ops.find(o => o.numero === t.op).versiones.at(-1).v
  : opsDeArea(ev, t.area).every(o => ev.acuses[t.area]?.[o.numero] === o.versiones.at(-1).v)

export const opsDeArea = (ev, area) => ev.ops.filter(op =>
  area === 'Comercial' || op.versiones.at(-1).lineas.some(l => areasDeLinea(l).includes(area)))

export function estadoArea(ev, area) {
  const ops = opsDeArea(ev, area)
  if (!ops.length) return { estado: 'na', texto: 'No participa' }
  const ac = ev.acuses[area] || {}
  const sin = ops.filter(op => !ac[op.numero])
  const viejas = ops.filter(op => ac[op.numero] && ac[op.numero] < op.versiones.at(-1).v)
  if (viejas.length) return { estado: 'cambio', texto: `Confirmó una versión vieja de ${viejas.map(o => o.numero).join(', ')}` }
  if (sin.length) return { estado: 'pendiente', texto: `No ha confirmado ${sin.map(o => o.numero).join(', ')}` }
  const tareas = tareasDeEvento(ev).filter(t => t.area === area)
  const hechas = tareas.filter(t => ev.hechas[t.id]).length
  const venc = tareas.filter(t => vencimiento(ev, t) === 'vencida').length
  if (hechas < tareas.length) return { estado: 'proceso', texto: `${hechas} de ${tareas.length} tareas hechas${venc ? ` · ${venc} ${venc === 1 ? 'vencida' : 'vencidas'}` : ''}` }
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

export const pesos = n => '$ ' + Math.round(n).toLocaleString('es-CO')
export const diasHasta = f => Math.round((new Date(f) - new Date(HOY)) / 86400000)
export const fecha = f => new Date(f.slice(0, 10) + 'T12:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
export const dias = n => `${n} ${n === 1 ? 'día' : 'días'}`
export const cuando = n => n < 0 ? 'ya pasó' : n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`

// Lo que le falta hacer a un área en un evento, en lenguaje de acción
export function pendientesDeArea(ev, area) {
  const out = []
  for (const op of opsDeArea(ev, area)) {
    const v = ev.acuses[area]?.[op.numero], ult = op.versiones.at(-1).v
    if (!v) out.push({ tipo: 'confirmar', op, texto: `Confirmar el recibido de ${op.numero}` })
    else if (v < ult) out.push({ tipo: 'cambio', op, texto: `Revisar el cambio de ${op.numero} (v${v} → v${ult})` })
  }
  const t = tareasDeEvento(ev).filter(t => t.area === area && !ev.hechas[t.id])
  const venc = t.filter(x => vencimiento(ev, x) === 'vencida').length
  if (t.length) out.push({ tipo: 'tareas', vencidas: venc, texto: `Completar ${t.length} ${t.length === 1 ? 'tarea' : 'tareas'}${venc ? ` (${venc} ${venc === 1 ? 'vencida' : 'vencidas'})` : ''}` })
  return out
}

// Lo que le toca a una persona: el jefe ve lo de su área (recibidos y tareas);
// un miembro solo las tareas que le asignaron (el recibido lo da su jefe).
export function pendientesDe(ev, yo, usuarios) {
  if (!yo.area) return []
  if (esJefe(yo)) return pendientesDeArea(ev, yo.area)
  const t = tareasDeEvento(ev).filter(x => x.area === yo.area && !ev.hechas[x.id] && responsableDe(ev, x, usuarios)?.id === yo.id)
  const venc = t.filter(x => vencimiento(ev, x) === 'vencida').length
  return t.length ? [{ tipo: 'tareas', vencidas: venc, texto: `Completar ${t.length} ${t.length === 1 ? 'tarea asignada' : 'tareas asignadas'} a ti${venc ? ` (${venc} ${venc === 1 ? 'vencida' : 'vencidas'})` : ''}` }] : []
}

// ---------- Plazos, responsables y ejecución ----------
export const sumarDias = (f, n) => { const d = new Date(f.slice(0, 10) + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
export const montajeDe = ev => ev.montaje || sumarDias(ev.inicio, -1)
export const desmontajeDe = ev => ev.desmontaje || sumarDias(ev.fin, 1)
// Plazo por defecto de cada área frente al evento (editable por tarea)
export const PLAZOS = {
  Pauta: { fn: ev => sumarDias(ev.inicio, -3), texto: '3 días antes del evento (programar emisiones)' },
  Radio: { fn: ev => sumarDias(ev.inicio, -1), texto: '1 día antes del evento' },
  Digital: { fn: ev => sumarDias(ev.inicio, -1), texto: '1 día antes del evento' },
  BTL: { fn: montajeDe, texto: 'el día del montaje' },
  Técnica: { fn: montajeDe, texto: 'el día del montaje' },
  Comercial: { fn: ev => ev.inicio, texto: 'el día del evento' },
}
export const limiteDe = (ev, t) => ev.limites?.[t.id] || PLAZOS[t.area].fn(ev)
export const responsableDe = (ev, t, usuarios) => usuarios.find(u => u.id === ev.responsables?.[t.id] && u.activo && u.area === t.area) || usuarios.find(u => u.area === t.area && u.activo && esJefe(u)) || usuarios.find(u => u.area === t.area && u.activo)
// 'vencida' | 'pronto' (vence hoy o mañana) | null
export function vencimiento(ev, t) {
  if (ev.hechas[t.id]) return null
  const d = diasHasta(limiteDe(ev, t))
  return d < 0 ? 'vencida' : d <= 1 ? 'pronto' : null
}
export const tareasVencidas = (ev, area) => tareasDeEvento(ev).filter(t => (!area || t.area === area) && vencimiento(ev, t) === 'vencida')
export const aTiempo = (ev, t) => { const h = ev.hechas[t.id]; return h?.en ? h.en.slice(0, 10) <= limiteDe(ev, t) : null }

// Ejecución: cada línea de la OP vigente frente a lo ejecutado y sus evidencias
export function lineasEjecucion(ev) {
  return ev.ops.flatMap(op => op.versiones.at(-1).lineas.map((l, i) => {
    const key = `${op.numero}-${i}`, hecho = ev.ejecutado?.[key] || 0, ev_ = ev.evidencias?.[key] || []
    const pct = Math.min(100, Math.round(hecho / l.cant * 100))
    return { key, op, l, areas: areasDeLinea(l), hecho, evidencias: ev_, pct,
      estado: hecho >= l.cant && ev_.length ? 'cumplido' : hecho > 0 || ev_.length ? 'parcial' : 'sin' }
  }))
}
export const cumplimiento = ev => { const ls = lineasEjecucion(ev); return ls.length ? Math.round(ls.reduce((s, x) => s + x.pct, 0) / ls.length) : 0 }

// Horas entre la publicación de una versión y su confirmación
export const horasEntre = (a, b) => Math.max(0, (new Date(b.replace(' ', 'T')) - new Date(a.replace(' ', 'T'))) / 3600000)
export const publicadaEn = v => `${v.fecha} ${v.publicada || '08:00'}`

// Quién adjunta cada documento del evento (supuesto: validar)
export const RESPONSABLE_DOC = { 'Cotización BTL': 'BTL', 'Orden del cliente': 'Comercial' }
// La cotización BTL solo hace falta si alguna línea de la OP le toca a BTL (un evento solo digital no la tiene)
export const docsFaltantes = ev => !ev.ops.length ? [] : ['Cotización BTL', 'Orden del cliente']
  .filter(t => t !== 'Cotización BTL' || opsDeArea(ev, 'BTL').length)
  .filter(t => !ev.documentos.some(d => d.tipo === t))
export const iniciales = a => (a || 'AD').slice(0, 2).toUpperCase()

// En el Festival (ya en montaje) casi todas las tareas de plantilla están hechas; falta la de Técnica
Object.assign(EVENTOS_INICIALES[0].hechas, {
  'plantilla-f1': H('Productor BTL', '2027-03-09 10:00'), 'plantilla-f3': H('Programador de Radio', '2027-03-08 11:00'),
  'plantilla-f4': H('Coordinador Digital', '2027-03-08 15:30'), 'plantilla-f5': H('Ejecutivo Comercial 1', '2027-03-07 09:15'),
})
