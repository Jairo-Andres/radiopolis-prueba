# Radiopolis · Prueba técnica Desarrollador IA

De la OP (orden de pauta en PDF) al evento listo: un lugar único por evento, tareas por área, confirmación de recibido por versión y alertas de cambios.

| Entregable | Dónde |
|---|---|
| Planificación, propuesta rápida y de largo plazo, diagramas (ER y arquitectura) | [docs/DOCUMENTO.md](docs/DOCUMENTO.md) |
| Prototipo de frontend | [prototipo/](prototipo/) · **en línea: https://radiopolis-prototipo.vercel.app** |
| Propuesta rápida en n8n (flujos para importar) | [n8n/](n8n/) |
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

Al abrir la demo aparece el **ingreso simulado con Google**: eliges una de las cuentas ficticias. También puedes probar "Usar otra cuenta": rechaza cuentas que no sean @radiopolis.example, cuentas corporativas sin acceso y usuarios desactivados. Ya adentro, se cambia de usuario rápido con **"Viendo como"** en la barra lateral; **Cerrar sesión** vuelve al ingreso.

| Usuario | Área | Qué puede hacer |
|---|---|---|
| Administrador de la plataforma | — | Administración: usuarios, permisos, reglas de asignación y auditoría. No ve valores. |
| Analista de Pauta | Pauta | Cargar OP, crear eventos, adjuntar documentos, ajustar plazos, cerrar eventos, ver valores y métricas |
| Ejecutivo Comercial 1 | Comercial | Crear eventos, adjuntar documentos, generar el informe para el cliente, ver valores y métricas |
| Productor BTL | BTL | Adjuntar cotizaciones. Puede ver valores, pero los tiene **ocultos por defecto** porque no los necesita para producir; los activa con "Mostrar valores en pesos" |
| Jefe de Técnica, Programador de Radio, Coordinador Digital | Técnica, Radio, Digital (jefes) | Confirmar recibido, marcar tareas, **asignar responsables y cambiar fechas límite** de su área, subir evidencias. No ven valores ni abren PDF con valores |
| Auxiliar de Técnica, Community Manager | Técnica, Digital (miembros) | Marcar **solo las tareas que su jefe les asignó**, subir su evidencia y dejar notas. **No** confirman el recibido de las OP, ni asignan responsables ni cambian fechas: eso lo hace el jefe |

Quién es jefe de cada área se configura en **Administración → Usuarios** (Rol: "Jefe de área" o "Miembro del área"); la pestaña Áreas y permisos muestra el jefe de cada área. Pauta (jefe) también puede mover fechas de otras áreas, pero no asignar personas. Cada área tiene un solo jefe: nombrar uno nuevo pasa al anterior a miembro. Si una tarea no tiene a nadie asignado, queda a cargo del jefe.

## El panel cambia según quién entra

| Perfil | Indicadores | Columna lateral |
|---|---|---|
| BTL, Técnica, Radio, Digital | OP por confirmar, tareas pendientes, eventos donde participa, días para su próximo evento | "Lo que te toca hacer", con botones directos. La lista muestra por defecto solo los eventos donde participa el área |
| Pauta (coordina) | Eventos en riesgo, áreas por confirmar, documentos faltantes, eventos listos | "Recordatorio por áreas", con botón **Recordar** que le llega al área como notificación |
| Comercial | Valor neto vendido, clientes, eventos en riesgo, eventos sin orden del cliente | Riesgos de ejecución y patrocinios vendidos |
| Administrador | Usuarios activos, acciones del día, líneas de OP sin regla, documentos faltantes | Calidad de la información y actividad reciente |

La **campana** de arriba muestra las notificaciones del área (OP nueva, OP que cambió, recordatorios, menciones y comentarios). En producción saldrían también por Google Chat vía n8n.

### Plazos, calendario, ejecución y métricas

- **Fechas límite y responsable por tarea:** cada tarea nace con el plazo de su área (Pauta 3 días antes del evento, Radio y Digital 1 día antes, BTL y Técnica el día del montaje). El jefe del área o el de Pauta pueden cambiar la fecha; solo el jefe del área asigna la tarea a otra persona de su equipo. Las vencidas se ven en rojo, la campana avisa de lo que vence hoy o mañana y el panel las cuenta en "Lo que te toca hacer".
- **Calendario:** mes con montajes, eventos y desmontajes, más los días en que vencen tareas. Marca **choques de agenda** cuando BTL o Técnica tienen dos eventos el mismo día. En celular se ve como agenda.
- **Ejecución y cierre (pestaña del evento):** cada área registra cuánto ejecutó de su línea y sube evidencias (certificado de emisión, captura, foto). Comercial, Pauta o el administrador generan el **informe para el cliente** (vendido contra ejecutado, sin valores, imprimible como PDF) y Pauta cierra el evento.
- **Métricas (Pauta, Comercial y administrador):** tiempo medio de confirmación por área, OP que llegaron con menos de 3 días, tareas vencidas, cumplimiento a tiempo y porcentaje ejecutado por evento.

### Otras funciones

- **Lectura de la IA con baja confianza:** en Cargar OP, la IA marca un campo dudoso (la cantidad de promos, 48 o 40) con su confianza. No se puede publicar hasta que Pauta lo revise contra el PDF; la validación de la suma avisa si no cuadra y la corrección queda en la auditoría.
- **Ficha de ejecución por línea:** la OP dice qué se vendió, no qué hay que hacer. Un **catálogo de productos** (Administración → Catálogo) define para cada formato qué se entrega y qué prueba se deja al cierre (promo → certificado de emisión; reel → link y métricas; BTL → fotos del montaje). En cada línea, Comercial o Pauta completan el detalle de ese cliente (copy, horarios, medidas), tomado de la cotización BTL y la orden del cliente. Debajo de cada tarea, una línea resume qué entregar, cuántas evidencias hay y las aclaraciones; al desplegarla se ve la ficha, se sube la evidencia (quien tiene la tarea o el jefe) y se dejan notas largas por tipo (lo que se hizo, cambio solicitado, aclaración) con autor y fecha, que avisan al área si las escribe otra. El catálogo inicial es un supuesto para validar con las áreas.
- **Plantillas por tipo de evento:** concierto, feria o carrera suman tareas propias (por ejemplo, prueba de sonido o hidratación de la ruta) a las que salen de la OP. Se elige el tipo al crear el evento. En **Administración → Plantillas** el administrador edita las tareas de cada tipo, crea tipos nuevos (por ejemplo, "Activación en centro comercial") o los elimina; todo queda en la auditoría. Las tareas iniciales son un supuesto para validar con las áreas.
- **Búsqueda global (Ctrl K o la lupa):** por número de OP, cliente, agencia, orden del cliente o evento. Cada área solo encuentra lo suyo.
- **Exportar a CSV:** la auditoría (con filtro por evento) y las confirmaciones (quién recibió qué versión y cuándo) se descargan para Excel o Google Sheets, como evidencia.
- **Modo oscuro:** botón en la barra lateral; arranca según el tema del sistema.

### Conversaciones

En la barra lateral, **Conversaciones** reúne en una bandeja:

- **General:** avisos que no son de un evento (cambios de proceso, reglas, proveedores). Publican Pauta y el administrador; las demás áreas lo leen.
- **Un hilo por evento**, ordenados por último mensaje y con contador de no leídos. Las áreas operativas ven por defecto solo los eventos donde participan.
- **Menciones `@Área`:** notifican solo a esa área (resaltadas en ámbar para quien las recibe).
- **Adjuntar referencia:** el mensaje puede enlazar una OP o un documento del evento, que se abre en el visor.
- **Acuerdos:** Pauta o el administrador marcan un mensaje como acuerdo; queda en el panel lateral y en el resumen del evento.

El mismo hilo aparece en la pestaña **Conversación** del evento.

## Recorrido sugerido (5 minutos)

1. **Ingresa con Google** como Analista de Pauta. En "Recordatorio por áreas" pulsa **Recordar** en Técnica. Luego, en el panel, filtra por "Eventos en riesgo" (queda el Festival); quita el filtro y busca "telefonía" (aparece el Concierto Parque Norte). Abre el Festival: lee "Sobre el evento", abre documentos (OP, cotización, orden del cliente) en el visor y compara la v1 y la v2 de OP90001.
2. **Cargar OP → "Usar la OP de ejemplo OP90003":** la IA no está segura de la cantidad de promos (lee 48). Corrígela a 40 mirando el PDF: la suma pasa a verde y se habilita **Confirmar y publicar**. La Feria Universitaria ahora tiene un segundo patrocinador y nuevas áreas en "Falta confirmar".
3. **Como Coordinador Digital → Mis tareas:** confirma el recibido de OP90003 y marca tareas. Abre la OP: el PDF original está bloqueado porque trae valores.
4. **Conversaciones:** como Jefe de Técnica, en el hilo del Festival escribe con **@Pauta** y adjunta la cotización. Cambia a Analista de Pauta: la campana muestra la mención y al pulsarla abre el hilo; marca el mensaje como **acuerdo**. En el evento → **Tareas** solo puedes marcar las de tu área.
5. **Como Jefe de Técnica:** OP90001 aparece con "Cambios sin ver" y la lista de lo que cambió desde la v1.
6. **Como Administrador → Administración:** crea un usuario, crea una regla (por ejemplo, formato contiene "VIDEO" → Digital y Radio) y mira la vista previa; en **Auditoría** aparece todo lo que hiciste.
7. **Nuevo evento** (Pauta, Comercial o Administrador) y **Adjuntar** un PDF propio: se abre en el visor.
8. **Plazos y calendario:** como Jefe de Técnica, en **Mis tareas** confirma la v2 y asigna una tarea al Auxiliar de Técnica; en **Calendario** mira el montaje del 11 y las tareas que vencen.
9. **Ejecución:** como Programador de Radio, en el Festival → **Ejecución** sube una foto o PDF como evidencia de las menciones. Como Analista de Pauta abre el **Informe para el cliente** y cierra el evento.
10. **Métricas:** como Analista de Pauta o Administrador, revisa quién tarda en confirmar y qué OP llegaron tarde.
11. **Búsqueda y evidencia:** pulsa Ctrl K y busca "OP90002". Como Administrador, en **Auditoría** filtra por el Festival y exporta la auditoría y las confirmaciones a CSV.

## Regenerar los PDF ficticios

```bash
python -m venv .venv
.venv/Scripts/pip install reportlab
.venv/Scripts/python scripts/generar_pdfs.py
```

Las imágenes de evidencia ficticias (SVG) se generan con `python scripts/generar_evidencias.py` (sin dependencias).
