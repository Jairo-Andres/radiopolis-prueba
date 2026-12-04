// Actualiza la fila de la OP aprobada: publicada, o de vuelta a "Por revisar" si faltan datos.
// usa: _correo.js
const cfg = $('Configuración').first().json.cfg;
const op = $('Validar extracción').first().json;
const v = op.ok ? $('Versionar y asignar').first().json.version : '';
const borradores = pestaña(cfg, 'Borradores');
return [{ json: { row_number: op.row_number, numero: op.numero, version: v,
  estado: op.ok ? 'Publicada' : 'Por revisar', motivos: op.ok ? 'Aprobada por Pauta' : op.problemas.join(' | '),
  fecha: new Date().toISOString(),
  mensaje: op.ok ? '' : correoHtml({
    etiqueta: 'No se pudo publicar', color: 'rojo',
    titulo: `La OP aprobada (${esc(op.archivo)}) volvió a Por revisar`,
    subtitulo: 'Marcaste la OP como Aprobada, pero a la pestaña Borradores le faltan datos para publicarla.',
    accion: borradores ? boton('Corregir en Borradores', borradores, 'rojo') : '',
    secciones: [
      seccion('Qué falta', op.problemas.map(p => tarjeta(esc(p), '', 'rojo')).join(''), 'rojo'),
      seccion('Qué hacer', pasos(['Completa los datos en Borradores.', 'Vuelve a poner la OP en <b>Aprobada</b>; en menos de 5 minutos se publica.']), 'azul'),
    ],
  }) } }];
