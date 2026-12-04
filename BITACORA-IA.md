# Bitácora de uso de IA

## Herramientas

| Herramienta | Uso |
|---|---|
| Claude Code (modelo Claude Opus) | Lectura de los PDF de la prueba y de las OP, borrador del documento, diagramas Mermaid y código del prototipo |
| _[completar: otras herramientas que uses]_ | |

Las decisiones de alcance las tomé yo: prototipo en React + Vite y la propuesta rápida construida en n8n (cinco flujos probados con Drive, Sheets, Gmail y Gemini reales y datos ficticios).

## Correcciones y rechazos

1. **Diagrama ER inválido.** La IA escribió los atributos del `erDiagram` de Mermaid separados por `;` en una sola línea, una sintaxis que Mermaid no acepta. Se corrigió a un atributo por línea.
2. **Fecha simulada incoherente.** El prototipo usaba como "hoy" el 10 de marzo de 2027, pero OP90002 se emite el 11: la app mostraba una OP que aún no existía. Se cambió la fecha simulada al 11 de marzo, lo que además muestra el caso "llega un día antes del evento".
3. **Lectura de la carga de OP incoherente.** La pantalla "Cargar OP" mostraba el PDF de OP90002 al lado de una lectura de una OP distinta (OP90003). Se generó un PDF propio para OP90003 y la lectura, el PDF y el evento sugerido ahora coinciden.
4. **PDF tratados como texto en git.** Al hacer commit, git avisó que convertiría finales de línea en los PDF, lo que puede dañarlos. Se añadió `.gitattributes` con `*.pdf binary`.
5. **La IA del flujo tomó el total equivocado.** En la prueba real en n8n, Gemini leyó bien las 6 líneas de OP90001 pero devolvió como total los $49.075.600 con impuestos en vez del subtotal neto de $37.026.000. La validación de sumas lo detectó, dejó la OP *Por revisar* y avisó a Pauta; se precisó en el esquema que el total es el SUB-TOTAL de VALOR NETO y la siguiente lectura cuadró.
6. **PDF repetido creaba una versión falsa.** Al reprocesar el mismo PDF, el flujo generaba una "v2" sin cambios y reenviaba los correos a los jefes. Se añadió la comparación con la última versión: si es idéntica, se ignora.
7. _[completar: un caso propio en que rechazaste o cambiaste algo de lo que propuso la IA]_

## Qué verifiqué a mano

- Cifras de las OP del prototipo contra los PDF de ejemplo.
- Que al ver como Técnica, Radio o Digital no aparezcan valores en pesos.
- Que confirmar el recibido cambie el estado del área en el tablero.
- En n8n: el ciclo completo con una OP subida a Drive (tareas, correos sin pesos, tablero), enlace de recibido válido y alterado, y que una tarea no se pueda marcar hecha sin evidencia.
