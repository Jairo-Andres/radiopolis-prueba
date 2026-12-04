// Busca una OP que Pauta pasó a "Aprobada" y arma sus datos desde la pestaña Borradores,
// con la misma forma que "Validar extracción" del flujo 1, para reutilizar la publicación.
const ops = $('Leer OP').all().map(i => i.json);
const fila = ops.find(r => String(r.estado).trim().toLowerCase() === 'aprobada');
if (!fila) return [];
const filas = $('Leer borradores').all().map(i => i.json).filter(r => r.archivo === fila.archivo && r.formato);
// Acepta números de la hoja o texto como "$ 2.340.000" (pesos sin decimales).
const num = v => typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^0-9-]/g, '')) || 0;
const p = filas[0] || {};
const op = {
  numero: p.op || fila.numero, cliente: p.cliente || fila.cliente, evento: p.evento || fila.evento,
  fecha_evento: p.fecha_evento || '', archivo: fila.archivo, row_number: fila.row_number,
  lineas: filas.sort((a, b) => num(a.linea) - num(b.linea)).map(r => ({
    medio: r.medio, programa: r.programa, formato: r.formato, duracion: r.duracion === '' ? null : num(r.duracion),
    cantidad: num(r.cantidad), tarifa: num(r.tarifa), valor_neto: num(r.valor_neto) })),
};
op.total_neto = op.lineas.reduce((s, l) => s + l.valor_neto, 0);
const problemas = [];
if (!op.numero) problemas.push('Falta el número de OP');
if (!op.evento) problemas.push('Falta el evento');
if (!op.lineas.length) problemas.push(`No hay líneas en Borradores para el archivo ${fila.archivo}`);
return [{ json: { ...op, ok: problemas.length === 0, problemas } }];
