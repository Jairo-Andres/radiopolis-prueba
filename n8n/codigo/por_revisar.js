// Deja la OP como "Por revisar" y arma el aviso a Pauta con los motivos.
const op = $('Validar extracción').first().json;
const motivos = op.problemas.map(p => `- ${p}`).join('\n');
return [{ json: {
  numero: op.numero, version: '', cliente: op.cliente, evento: op.evento || '', archivo: op.archivo,
  estado: 'Por revisar', motivos: op.problemas.join(' | '), fecha: new Date().toISOString(),
  mensaje: `La OP ${op.numero || '(sin número)'} (archivo ${op.archivo}) no se publicó porque:\n${motivos}\n\n` +
    `Revísala contra el PDF, corrige la hoja OP/Lineas y cambia el estado a "Aprobada".`,
} }];
