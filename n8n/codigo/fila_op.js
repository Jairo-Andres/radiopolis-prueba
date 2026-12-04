// Deja la OP publicada en la hoja OP (una fila por versión), para que el tablero sepa qué está vigente.
const op = $('Validar extracción').first().json;
const v = $('Versionar y asignar').first().json;
return [{ json: {
  numero: op.numero, version: v.version, cliente: op.cliente, evento: op.evento || '', archivo: op.archivo,
  estado: 'Publicada', motivos: '', fecha: new Date().toISOString(),
} }];
