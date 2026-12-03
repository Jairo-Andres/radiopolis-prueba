# Radiopolis · Prueba técnica Desarrollador IA

Del OP (orden de pauta en PDF) al evento listo: un lugar único por evento, tareas por área, acuse de recibo por versión y alertas de cambios.

| Entregable | Dónde |
|---|---|
| Planificación, propuesta rápida y de largo plazo, diagramas (ER y arquitectura) | [docs/DOCUMENTO.md](docs/DOCUMENTO.md) |
| Prototipo de frontend | [prototipo/](prototipo/) |
| Bitácora de uso de IA | [BITACORA-IA.md](BITACORA-IA.md) |

Todos los datos son ficticios. OP90001 v2 y OP90002 son las OP de ejemplo de la prueba; los demás PDF (OP90001 v1, OP90003, OP90010, OP90020, cotizaciones BTL y órdenes del cliente) se generaron con el mismo formato usando [scripts/generar_pdfs.py](scripts/generar_pdfs.py).

## Ejecutar el prototipo

Requiere Node.js 18 o superior.

```bash
cd prototipo
npm install
npm run dev
```

Abrir http://localhost:5173. La fecha está simulada (11 de marzo de 2027).

- **Datos de la demo:** se guardan en el navegador (`localStorage`), así que recargar no borra lo hecho. Para volver al inicio, usa **Reiniciar datos de la demo** en la barra lateral. Los PDF que adjuntes solo se pueden abrir mientras la pestaña siga abierta.
- **Celular, tablet y PC:** en pantallas de hasta 1024 px la barra lateral pasa a un menú (☰). En celular aparece además una barra de navegación inferior, las tablas se desplazan de lado, los documentos se abren a pantalla completa (con un enlace "Abrir PDF aparte") y Conversaciones muestra la lista o el hilo, uno a la vez.

## Usuarios de la demo

Se cambia de usuario con **"Viendo como"**, abajo en la barra lateral (en producción sería el login con Google).

| Usuario | Área | Qué puede hacer |
|---|---|---|
| Administrador de la plataforma | — | Administración: usuarios, permisos, reglas de asignación y auditoría. No ve valores. |
| Analista de Pauta | Pauta | Cargar OP, crear eventos, adjuntar documentos, ver valores |
| Ejecutivo Comercial 1 | Comercial | Crear eventos, adjuntar documentos, ver valores |
| Productor BTL | BTL | Adjuntar cotizaciones, ver valores |
| Jefe de Técnica, Programador de Radio, Coordinador Digital | Técnica, Radio, Digital | Confirmar recibido y marcar tareas. No ven valores ni abren PDF con valores |

## El panel cambia según quién entra

| Perfil | Indicadores | Columna lateral |
|---|---|---|
| BTL, Técnica, Radio, Digital | OP por confirmar, tareas pendientes, eventos donde participa, días para su próximo evento | "Lo que te toca hacer", con botones directos. La lista muestra por defecto solo los eventos donde participa el área |
| Pauta (coordina) | Eventos en riesgo, áreas por confirmar, documentos faltantes, eventos listos | "Áreas por perseguir", con botón **Recordar** que le llega al área como notificación |
| Comercial | Valor neto vendido, clientes, eventos en riesgo, eventos sin orden del cliente | Riesgos de ejecución y patrocinios vendidos |
| Administrador | Usuarios activos, acciones del día, líneas de OP sin regla, documentos faltantes | Calidad de la información y actividad reciente |

La **campana** de arriba muestra las notificaciones del área (OP nueva, OP que cambió, recordatorios, menciones y comentarios). En producción saldrían también por Google Chat vía n8n.

### Conversaciones

En la barra lateral, **Conversaciones** reúne en una bandeja:

- **General:** avisos que no son de un evento (cambios de proceso, reglas, proveedores). Publican Pauta y el administrador; las demás áreas lo leen.
- **Un hilo por evento**, ordenados por último mensaje y con contador de no leídos. Las áreas operativas ven por defecto solo los eventos donde participan.
- **Menciones `@Área`:** notifican solo a esa área (resaltadas en ámbar para quien las recibe).
- **Adjuntar referencia:** el mensaje puede enlazar una OP o un documento del evento, que se abre en el visor.
- **Acuerdos:** Pauta o el administrador marcan un mensaje como acuerdo; queda en el panel lateral y en el resumen del evento.

El mismo hilo aparece en la pestaña **Conversación** del evento.

## Recorrido sugerido (5 minutos)

1. **Como Analista de Pauta:** en "Áreas por perseguir" pulsa **Recordar** en Técnica. Luego, en el panel, filtra por "Eventos en riesgo" y busca "telefonía". Abre el Festival: lee "Sobre el evento", abre documentos (OP, cotización, orden del cliente) en el visor y compara la v1 y la v2 de OP90001.
2. **Cargar OP → "Usar la OP de ejemplo OP90003":** compara el PDF con lo que leyó la IA, revisa el evento sugerido y las validaciones, y publica. La Feria Universitaria ahora tiene un segundo patrocinador y nuevas áreas en "Falta confirmar".
3. **Como Coordinador Digital → Mis tareas:** confirma el recibido de OP90003 y marca tareas. Abre la OP: el PDF original está bloqueado porque trae valores.
4. **Conversaciones:** como Jefe de Técnica, en el hilo del Festival escribe con **@Pauta** y adjunta la cotización. Cambia a Analista de Pauta: la campana muestra la mención y al pulsarla abre el hilo; marca el mensaje como **acuerdo**. En el evento → **Tareas** solo puedes marcar las de tu área.
5. **Como Jefe de Técnica:** OP90001 aparece con "Cambios sin ver" y la lista de lo que cambió desde la v1.
6. **Como Administrador → Administración:** crea un usuario, crea una regla (por ejemplo, formato contiene "VIDEO" → Digital y Radio) y mira la vista previa; en **Auditoría** aparece todo lo que hiciste.
7. **Nuevo evento** (Pauta, Comercial o Administrador) y **Adjuntar** un PDF propio: se abre en el visor.

## Regenerar los PDF ficticios

```bash
python -m venv .venv
.venv/Scripts/pip install reportlab
.venv/Scripts/python scripts/generar_pdfs.py
```
