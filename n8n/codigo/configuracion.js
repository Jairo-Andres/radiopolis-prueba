// Configuración del flujo (n8n Cloud no permite variables de entorno en los nodos).
// Pasa el ítem del disparador tal cual y le agrega "cfg". Quien edite el workflow ve estos valores.
const cfg = {
  secreto: 'REEMPLAZAR_SECRETO',            // firma de los enlaces de recibido y de tareas: texto largo aleatorio
  urlRecibido: 'REEMPLAZAR_URL_WEBHOOK',     // URL de producción del flujo 2
  urlTarea: 'REEMPLAZAR_URL_TAREA',          // URL de producción del flujo 3
  correoPauta: 'REEMPLAZAR_CORREO_PAUTA',    // avisos de OP por revisar y áreas sin jefe
  modelo: 'gemini-3.5-flash-lite',                // modelo de Gemini
};
return $input.all().map(i => ({ json: { ...i.json, cfg }, binary: i.binary }));
