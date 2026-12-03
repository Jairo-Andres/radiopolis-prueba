# Radiopolis · Prueba técnica Desarrollador IA

Del OP (orden de pauta en PDF) al evento listo: un lugar único por evento, tareas por área, acuse de recibo por versión y alertas de cambios.

| Entregable | Dónde |
|---|---|
| Planificación, propuesta rápida y de largo plazo, diagramas (ER y arquitectura) | [docs/DOCUMENTO.md](docs/DOCUMENTO.md) |
| Prototipo de frontend | [prototipo/](prototipo/) |
| Bitácora de uso de IA | [BITACORA-IA.md](BITACORA-IA.md) |

Todos los datos son ficticios: OP90001 y OP90002 de los ejemplos de la prueba, más eventos inventados.

## Ejecutar el prototipo

Requiere Node.js 18 o superior.

```bash
cd prototipo
npm install
npm run dev
```

Abrir http://localhost:5173.

## Qué probar

1. **Panel de eventos:** indicadores (eventos en riesgo, confirmaciones pendientes, cambios sin ver), lista de eventos con avance por área, qué requiere atención y actividad reciente.
2. **Clic en "Festival Gastronómico de Ejemplo":** OP del evento, cambios entre la v1 y la v2 de OP90001, documentos adjuntos y registro de acuses.
3. **"Viendo como" (abajo en la barra lateral) → Técnica, Radio o Digital:** los valores en pesos desaparecen (solo Comercial, Pauta y BTL los ven).
4. **"Mis tareas":** tareas del área por OP; el botón "Confirmar que lo recibí" registra el acuse de la última versión.
5. **Botones "Ver OP" y la lista de Documentos:** abren el visor con los datos leídos por el sistema o el PDF original del CRM (bloqueado para áreas que no ven pesos), y la cotización BTL u orden del cliente.
6. **"Cargar OP"** (como Pauta o Comercial): simula la extracción con IA → borrador con evento sugerido y validaciones → confirmación humana.

La fecha actual está simulada (11 de marzo de 2027) para que el festival quede a un día. El estado vive en memoria: al recargar se reinicia.
