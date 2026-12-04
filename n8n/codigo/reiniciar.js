// usa: _correo.js
// Reinicio de la demo. El enlace del Tablero (GET) solo muestra una página de confirmación;
// el botón de esa página (POST) borra los datos y vuelve a dejar los PDF de muestra en "OP entrantes".
// El enlace va firmado con el secreto: sin la firma correcta no se borra nada.
const crypto = require('crypto');
const cfg = $('Configuración').first().json.cfg;
const entrada = $('Configuración').first().json;
const t = (entrada.query || {}).t || '';
const firma = crypto.createHmac('sha256', cfg.secreto).update('reiniciar').digest('hex').slice(0, 32);
const pagina = (o) => correoHtml({ etiqueta: 'Demo', aviso: 'Página del prototipo de Radiopolis. Solo afecta los datos de ejemplo.', ...o });

if (t !== firma) {
  return [{ json: { accion: 'error', codigo: 403, html: pagina({ color: 'rojo', titulo: 'Enlace no válido',
    subtitulo: 'Usa el botón “Reiniciar demo” del Tablero.' }) } }];
}
const tablero = pestaña(cfg, 'Tablero');
if (!entrada.body || entrada.body.confirmar !== 'si') {
  const form = `<form method="POST" action="?t=${t}" style="margin:0"><input type="hidden" name="confirmar" value="si">` +
    `<button type="submit" style="background:#b91c1c;color:#fff;border:0;border-radius:8px;padding:12px 22px;font-size:15px;font-weight:700;cursor:pointer">Sí, reiniciar la demo</button></form>`;
  return [{ json: { accion: 'confirmar', codigo: 200, html: pagina({ color: 'ambar', titulo: '¿Reiniciar la demo?',
    subtitulo: 'Se borran los datos de ejemplo y se vuelven a procesar las OP de muestra desde cero.',
    secciones: [
      seccion('Qué se borra', pasos(['Las pestañas OP, Lineas, Tareas, Confirmaciones, Borradores y Notas (quedan los encabezados).',
        'No se tocan Usuarios, Reglas ni Catalogo, ni las evidencias ya subidas a Drive.'])),
      seccion('Qué pasa después', pasos(['Las OP de muestra entran a “OP entrantes” una cada minuto y medio, en orden: primero las de versión 1, después OP90001 v2 (cambio de versión) y OP90030 (no cuadra: queda Por revisar).',
        'En unos 8 minutos llegan otra vez los correos a cada jefe y el Tablero se llena solo.',
        'Unos 3 minutos después se agrega avance de ejemplo: confirmaciones, responsables, tareas hechas con evidencia, una vencida, otras por vencer y notas.'])),
      seccion('Confirmar', form),
    ], pie: tablero ? enlace('Volver al Tablero', tablero) : '' }) } }];
}
return [{ json: { accion: 'reiniciar', codigo: 200, html: pagina({ color: 'verde', titulo: 'Demo reiniciada',
  subtitulo: 'Los datos se borraron. Las OP de muestra se están cargando una cada minuto y medio. En unos 11 minutos queda todo, con avance de ejemplo.',
  secciones: [seccion('Para seguirla', pasos(['Abre el Tablero: se va llenando a medida que entra cada OP.',
    'Revisa tu correo: llega un aviso por área y OP, con los botones de confirmar recibido y reportar avance.',
    'OP90030 queda Por revisar en la pestaña OP y sus líneas en Borradores.']))],
  pie: tablero ? enlace('Ir al Tablero', tablero) : '' }) } }];
