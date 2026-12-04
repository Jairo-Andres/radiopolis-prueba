// Configuración del flujo (n8n Cloud no permite variables de entorno en los nodos).
// Pasa el ítem del disparador tal cual y le agrega "cfg". Quien edite el workflow ve estos valores.
const cfg = {
  secreto: 'REEMPLAZAR_SECRETO',            // firma de los enlaces de recibido y de tareas: texto largo aleatorio
  urlRecibido: 'REEMPLAZAR_URL_WEBHOOK',     // URL de producción del flujo 2
  urlTarea: 'REEMPLAZAR_URL_TAREA',          // URL de producción del flujo 3
  correoPauta: 'REEMPLAZAR_CORREO_PAUTA',    // avisos de OP por revisar y áreas sin jefe
  evidenciaDemo: 'REEMPLAZAR_URL_EVIDENCIA_DEMO', // solo demo: enlace de evidencia que usa el avance de ejemplo (flujo 6)
  modelo: 'gemini-3.5-flash-lite',                // modelo de Gemini
  // Enlaces de los correos a la hoja. El gid de cada pestaña es el número que aparece en la URL al abrirla.
  hoja: 'https://docs.google.com/spreadsheets/d/REEMPLAZAR_ID_DE_LA_HOJA/edit',
  gid: { Tablero: 900, OP: 0, Tareas: 1396692329, Borradores: 901 },
};
return $input.all().map(i => ({ json: { ...i.json, cfg }, binary: i.binary }));
