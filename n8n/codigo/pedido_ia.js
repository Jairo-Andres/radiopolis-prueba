// Arma el pedido a la IA: el texto del PDF y un esquema fijo de salida.
// La IA debe devolver la confianza de cada campo que no lee con claridad.
const texto = $input.first().json.text || '';
const archivo = $('PDF nuevo en OP entrantes').first().json.name || '';

const esquema = {
  type: 'object',
  required: ['numero', 'cliente', 'lineas', 'total_neto', 'dudas'],
  properties: {
    numero: { type: 'string', description: 'Número de la OP, p. ej. OP90001' },
    cliente: { type: 'string' },
    agencia: { type: 'string' },
    orden_cliente: { type: 'string' },
    ejecutivo: { type: 'string' },
    evento: { type: 'string', description: 'Nombre del evento según PRODUCTO u OBSERVACIONES; vacío si no aparece' },
    fecha_evento: { type: 'string', description: 'Fecha de inicio del evento en formato AAAA-MM-DD según OBSERVACIONES; vacío si no aparece' },
    observaciones: { type: 'string' },
    total_neto: { type: 'number', description: 'SUB-TOTAL de la columna VALOR NETO (antes de impuestos). No uses el TOTAL final, que incluye impuestos.' },
    lineas: {
      type: 'array',
      items: {
        type: 'object',
        required: ['medio', 'programa', 'formato', 'cantidad', 'valor_neto'],
        properties: {
          medio: { type: 'string' }, programa: { type: 'string' }, formato: { type: 'string' },
          duracion: { type: 'number', nullable: true }, cantidad: { type: 'number' },
          tarifa: { type: 'number' }, valor_neto: { type: 'number' },
        },
      },
    },
    dudas: {
      type: 'array',
      description: 'Campos que no se leen con claridad. Vacío si todo es legible.',
      items: {
        type: 'object', required: ['campo', 'leido', 'confianza', 'motivo'],
        properties: { campo: { type: 'string' }, leido: { type: 'string' }, confianza: { type: 'number' }, motivo: { type: 'string' } },
      },
    },
  },
};

const cfg = $('Configuración').first().json.cfg;
const prompt = `Extrae los datos de esta orden de pauta (OP) de Radiopolis. Copia los valores tal como aparecen; no calcules ni inventes. ` +
  `Si un número o texto no se lee con claridad, inclúyelo en "dudas" con tu confianza (0 a 1).

Archivo: ${archivo}

${texto}`;
// Gemini con salida JSON obligada por esquema
const body = {
  contents: [{ role: 'user', parts: [{ text: prompt }] }],
  generationConfig: { responseMimeType: 'application/json', responseSchema: esquema, temperature: 0 },
};
return [{ json: { body, archivo, url: `https://generativelanguage.googleapis.com/v1beta/models/${cfg.modelo}:generateContent` } }];
