# Propuesta rápida en n8n

Cinco flujos de n8n sobre Google Drive, Sheets, Gmail y Gemini que implementan la propuesta rápida del documento (sección 2). Las áreas no necesitan cuenta nueva: trabajan desde el correo, y Pauta desde la hoja.

| Archivo | Disparador | Qué hace |
|---|---|---|
| `01-ingesta-op.json` | PDF nuevo en "OP entrantes" | Texto → Gemini (JSON con esquema fijo y dudas) → validación de sumas, evento y confianza. Si cuadra: versión, cambios frente a la anterior, tareas por área (hojas Reglas y Catalogo), fila en `OP` y correo a cada jefe sin pesos, con un botón de recibido y un enlace por tarea. Si no cuadra: `OP` queda **Por revisar**, lo leído va a `Borradores` y se avisa a Pauta. Un PDF idéntico a la última versión se ignora. |
| `02-recibido.json` | Botón *Confirmar recibido* | Valida la firma del enlace y que quien lo pulsa siga siendo el jefe activo del área; guarda el acuse. |
| `03-tareas.json` | Enlace *Reportar avance* | Muestra la tarea (qué entregar, qué prueba dejar) y un formulario: nombre, nota tipificada, evidencia y "marcar hecha". Sin evidencia no deja marcarla hecha. Sube la evidencia a la carpeta `Evidencias`, actualiza `Tareas` y guarda el historial en `Notas`. |
| `04-revision-diaria.json` | Todos los días 7:00 | Solo versión vigente: a cada jefe, tareas vencidas o que vencen en 2 días y OP sin confirmar, con los enlaces. A Pauta, resumen por área, OP que esperan su revisión y áreas sin jefe. Si no hay nada, no envía. |
| `05-aprobar-op.json` | Cada 5 minutos | Toma la OP que Pauta pasó a **Aprobada**, la arma desde `Borradores` y la publica igual que el flujo 1. Si faltan datos, la devuelve a *Por revisar* y avisa. |
| `codigo/*.js` | | El código de cada nodo Code, legible y probado por separado. |

Los JSON se generan con `python scripts/generar_n8n.py n8n` a partir de `codigo/`. Con `python scripts/generar_n8n.py n8n n8n/local/config.json` se generan copias ya configuradas (IDs, secreto, credenciales) en `n8n/local/`, que no se sube a git.

> **Estado (probado en n8n Cloud con Drive, Sheets, Gmail y Gemini reales, datos ficticios):**
> - Ciclo automático: subir `OP90001-v1.pdf` a Drive creó 11 tareas en 5 áreas con fecha límite (día anterior al evento), la fila en `OP` y un correo por jefe sin pesos.
> - Gemini leyó bien las 6 líneas; en el primer intento tomó el TOTAL con impuestos y la validación lo dejó *Por revisar*. Se precisó la instrucción.
> - Recibido: enlace válido registrado (200), alterado rechazado (403).
> - Tarea: formulario mostrado; marcar hecha sin evidencia rechazado (400); con foto, subida a Drive y `Tareas` y `Notas` actualizadas.
> - PDF repetido ignorado. Tablero calculando el estado por área.

## Uso diario

- **Pauta** sube el PDF a "OP entrantes". Si le llega "Revisar OP…", corrige la pestaña `Borradores` comparando con el PDF y cambia el estado de la OP a `Aprobada` (lista desplegable); en menos de 5 minutos se publica.
- **Jefe de área** recibe el correo, pulsa *Confirmar recibido* y reenvía el enlace *Reportar avance* de cada tarea a quien la hace. Ajusta responsable y fecha límite (AAAA-MM-DD) en `Tareas`.
- **Quien hace la tarea** abre el enlace desde el celular, escribe qué hizo, sube la foto o PDF y la marca hecha.
- **Todos** ven la pestaña `Tablero`: Atención = vencidas u OP sin confirmar, En curso = tareas pendientes, Lista = todo hecho y confirmado.

## Instalación

1. **Hoja de Google Sheets** con estas pestañas y encabezados en la fila 1:

   | Pestaña | Columnas |
   |---|---|
   | `Tablero` | Fórmulas (ver la hoja de ejemplo); con configuración regional española el separador es `;`. |
   | `OP` | numero, version, cliente, evento, archivo, estado, motivos, fecha |
   | `Lineas` | op, version, linea, evento, cliente, medio, programa, formato, duracion, cantidad, tarifa, valor_neto, detalle_cliente, registrada |
   | `Tareas` | id, evento, op, version, linea, area, tarea, entrega, prueba, responsable, fecha_limite, estado, evidencia, nota, creada, actualizada |
   | `Acuses` | area, op, version, confirmo, correo, fecha |
   | `Notas` | tarea, op, version, area, por, tipo, nota, evidencia, marco_hecha, fecha |
   | `Borradores` | archivo, op, evento, cliente, fecha_evento, linea, medio, programa, formato, duracion, cantidad, tarifa, valor_neto |
   | `Usuarios` | nombre, correo, area, jefe (SI/NO), activo (SI/NO) |
   | `Reglas` | campo (medio/programa/formato), contiene, areas (p. ej. `BTL, Técnica`), en orden de prioridad |
   | `Catalogo` | contiene, nombre, entrega, prueba |

   La columna `fecha_limite` va con formato de texto para que la fecha no cambie de formato. Proteger `Acuses`, `Notas` y `Usuarios` para que solo el administrador las edite. En producción, `Lineas` (trae pesos) va en un archivo compartido solo con Comercial, Pauta y BTL.

2. **Carpetas de Drive:** "OP entrantes", donde Pauta deja los PDF, y "Evidencias".

3. **Credenciales en n8n:** Google Drive, Google Sheets y Gmail (OAuth), y una credencial *Header Auth* con nombre `x-goog-api-key` y valor = clave de Google AI Studio (aistudio.google.com/apikey).

4. **Nodo `Configuración`** (primer nodo Code de cada flujo). n8n Cloud no permite `$env`, así que los valores van ahí:

   | Campo | Para qué |
   |---|---|
   | `secreto` | Firma los enlaces de recibido y de tareas (texto largo aleatorio; el mismo en todos los flujos). |
   | `urlRecibido` | URL de producción del flujo 2 (`…/webhook/radiopolis-recibido`). |
   | `urlTarea` | URL de producción del flujo 3 (`…/webhook/radiopolis-tarea`). |
   | `correoPauta` | Avisos de OP por revisar, áreas sin jefe y resumen diario. |
   | `modelo` | Modelo de Gemini (`gemini-3.5-flash-lite`; `gemini-2.5-flash` ya no está disponible para cuentas nuevas). |

   En n8n propio también hay que permitir `crypto` en los nodos Code (`NODE_FUNCTION_ALLOW_BUILTIN=crypto`).

5. Importar los cinco JSON (*Workflows → Import from file*), reemplazar los `REEMPLAZAR_*` (o usar las copias de `n8n/local/`), asignar credenciales y **publicar** todos. Revisar que los webhooks conserven sus rutas (`radiopolis-recibido`, `radiopolis-tarea`): al importar, n8n puede cambiarlas por un ID aleatorio y los enlaces darían 404.

## Reglas que aplica (las mismas del prototipo)

- La IA **nunca publica sola**: si las líneas no suman el subtotal neto, falta el evento o un campo sale con confianza menor a 0,8, la OP queda *Por revisar* hasta que Pauta la apruebe.
- El aviso va **solo al jefe** de cada área, y el recibido solo vale a su nombre. Si el jefe cambia en `Usuarios`, los enlaces del anterior dejan de valer.
- Una tarea no se marca hecha sin la prueba que pide el catálogo.
- Los correos a las áreas **no llevan valores en pesos** ni el PDF original.
- Cada versión se guarda aparte; nada se sobrescribe. Las tareas de versiones anteriores avisan que la OP ya cambió.

## Límites conocidos

- Un enlace reenviado lo puede usar otra persona: el recibido queda a nombre del jefe y el avance con el nombre que se escriba. La aplicación de largo plazo lo resuelve con inicio de sesión de Google.
- La cotización BTL y la orden del cliente no entran al flujo, así que no se vigilan documentos faltantes.
- Las plantillas de tareas por tipo de evento (prototipo) no están en esta versión.
- El tablero son fórmulas sobre la hoja: si alguien borra o mueve columnas, se rompe.
