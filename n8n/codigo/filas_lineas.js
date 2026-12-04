// Filas para la hoja Lineas (una por línea de la OP, con su versión). Los valores en pesos
// van aquí porque esta hoja solo la ven Comercial, Pauta y BTL (archivo aparte en producción).
const op = $('Validar extracción').first().json;
// La versión se calcula con las líneas ya guardadas de esta OP (se leen antes de escribir)
const previas = $('Leer líneas anteriores').all().map(i => i.json).filter(r => r.op === op.numero);
const v = previas.length ? Math.max(...previas.map(r => Number(r.version))) + 1 : 1;
// Si el PDF es idéntico a la última versión (mismo archivo subido dos veces), no se crea versión ni se avisa.
const firma = ls => ls.map(l => [l.medio, l.programa, l.formato, l.duracion ?? '', Number(l.cantidad), Number(l.valor_neto)].join('|')).sort().join('\n');
const ultima = previas.filter(r => Number(r.version) === v - 1);
if (ultima.length && firma(ultima) === firma(op.lineas)) return [];
const ahora = new Date().toISOString();
return op.lineas.map((l, i) => ({ json: {
  op: op.numero, version: v, linea: i, evento: op.evento, cliente: op.cliente,
  medio: l.medio, programa: l.programa, formato: l.formato, duracion: l.duracion ?? '',
  cantidad: l.cantidad, tarifa: l.tarifa ?? '', valor_neto: l.valor_neto,
  detalle_cliente: '', registrada: ahora,
} }));
