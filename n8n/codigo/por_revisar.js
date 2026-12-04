// Deja la OP como "Por revisar" y arma el aviso a Pauta con los motivos.
// usa: _correo.js
const cfg = $('Configuración').first().json.cfg;
const op = $('Validar extracción').first().json;
const nombre = op.numero || '(sin número)';
const borradores = pestaña(cfg, 'Borradores'), hojaOp = pestaña(cfg, 'OP');
return [{ json: {
  numero: op.numero, version: '', cliente: op.cliente, evento: op.evento || '', archivo: op.archivo,
  estado: 'Por revisar', motivos: op.problemas.join(' | '), fecha: new Date().toISOString(),
  mensaje: correoHtml({
    etiqueta: 'Revisión necesaria', color: 'rojo',
    titulo: `La OP ${esc(nombre)} no se publicó`,
    subtitulo: `La IA leyó el archivo <b>${esc(op.archivo)}</b>, pero algo no cuadra. Nada se envió a las áreas hasta que lo revises.` +
      (op.evento ? `<br>Evento: <b>${esc(op.evento)}</b>${op.cliente ? ` &middot; Cliente: ${esc(op.cliente)}` : ''}` : ''),
    accion: borradores ? boton('Corregir en Borradores', borradores, 'rojo') : '',
    secciones: [
      seccion(`Por qué quedó por revisar (${op.problemas.length})`, op.problemas.map(p => tarjeta(esc(p), '', 'rojo')).join(''), 'rojo'),
      seccion('Qué hacer', pasos([
        `En la pestaña <b>Borradores</b>, compara las filas del archivo ${esc(op.archivo)} con el PDF y corrige número de OP, evento, fecha del evento y líneas.`,
        `En la pestaña <b>OP</b>, cambia el estado de esa fila de <i>Por revisar</i> a <b>Aprobada</b> (lista desplegable).`,
        'En menos de 5 minutos se publica: se crean las tareas y se avisa a los jefes de área.',
      ]) + (hojaOp ? `<div style="margin-top:10px">${enlace('Abrir pestaña OP', hojaOp)}</div>` : ''), 'azul'),
    ],
    pie: 'La IA nunca publica sola: si las líneas no suman el subtotal neto, falta el evento o un dato salió con poca confianza, la OP espera tu revisión.',
  }),
} }];
