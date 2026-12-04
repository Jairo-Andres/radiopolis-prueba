// Valida lo que devolvió la IA: que las líneas sumen el total y que no haya campos dudosos.
// Si algo falla, la OP no se publica: queda "Por revisar" para Pauta.
const UMBRAL = 0.8; // confianza mínima para publicar sin revisión
const resp = $input.first().json;
const archivo = $('Armar pedido a la IA').first().json.archivo;
let op;
try { op = JSON.parse(resp.candidates[0].content.parts[0].text) } catch (e) { op = null }
if (!op) return [{ json: { ok: false, archivo, numero: '', problemas: ['La IA no devolvió datos estructurados'] } }];

const problemas = [];
const pesos = n => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-CO');
const suma = (op.lineas || []).reduce((s, l) => s + (Number(l.valor_neto) || 0), 0);
if (!op.lineas?.length) problemas.push('No se encontraron líneas');
if (Math.abs(suma - Number(op.total_neto)) > 1) problemas.push(`Las líneas suman ${pesos(suma)}, pero el subtotal neto del PDF dice ${pesos(op.total_neto)}`);
for (const d of op.dudas || []) {
  if (d.confianza < UMBRAL) problemas.push(`${d.campo}: se leyó "${d.leido}" con confianza ${Math.round(d.confianza * 100)} %. ${d.motivo}`);
}
if (!op.evento) problemas.push('No se identificó el evento en PRODUCTO ni en OBSERVACIONES');
return [{ json: { ...op, archivo, ok: problemas.length === 0, problemas } }];
