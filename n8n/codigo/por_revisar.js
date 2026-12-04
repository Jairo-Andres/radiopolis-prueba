// Deja la OP como "Por revisar" y arma el aviso a Pauta con los motivos.
const op = $('Validar extracción').first().json;
const motivos = op.problemas.map(p => `- ${p}`).join('\n');
return [{ json: {
  numero: op.numero, version: '', cliente: op.cliente, evento: op.evento || '', archivo: op.archivo,
  estado: 'Por revisar', motivos: op.problemas.join(' | '), fecha: new Date().toISOString(),
  mensaje: `La OP ${op.numero || '(sin número)'} (archivo ${op.archivo}) no se publicó porque:\n${motivos}\n\n` +
    `Qué hacer:\n1) Abre la pestaña Borradores y corrige las filas del archivo ${op.archivo} comparándolas con el PDF (número de OP, evento, fecha del evento y líneas).\n` +
    `2) En la pestaña OP cambia el estado de esa fila de "Por revisar" a "Aprobada".\n` +
    `En menos de 5 minutos se publica: se crean las tareas y se avisa a los jefes de área.`,
} }];
