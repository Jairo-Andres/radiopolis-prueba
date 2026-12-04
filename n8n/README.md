# Propuesta rápida en n8n

Dos flujos listos para importar en n8n que implementan la propuesta rápida del documento (sección 2): la OP en PDF se lee con IA, se versiona, genera tareas por área y avisa al jefe de cada área, que confirma el recibido con un enlace personal.

| Archivo | Qué hace |
|---|---|
| `01-ingesta-op.json` | PDF nuevo en Drive → texto → IA (JSON con esquema fijo y dudas) → validación de sumas y confianza → si cuadra: versión, cambios frente a la anterior, tareas por área (hojas Reglas y Catalogo) y correo al jefe de cada área, sin valores en pesos. Si no cuadra: queda **Por revisar** y se avisa a Pauta. |
| `02-recibido.json` | Webhook del botón *Confirmar recibido*: valida la firma del enlace y que quien lo pulsa siga siendo el jefe activo del área, y guarda el acuse. |
| `codigo/*.js` | El código de cada nodo Code, legible y probado por separado. |

Los JSON se generan con `python scripts/generar_n8n.py n8n` a partir de `codigo/`; si cambias un `.js`, vuelve a generarlos.

> **Estado (probado en n8n Cloud con Gemini real, datos ficticios):** Gemini leyó `OP90001-v1.pdf` (6 líneas, cliente, evento y subtotal neto correctos). En el primer intento tomó el TOTAL con impuestos; la validación de sumas lo detuvo como *Por revisar* y avisó a Pauta, y se precisó la instrucción. Con Sheets y Gmail reales: 11 tareas en 5 áreas, correos a los jefes sin pesos, fila en `OP`, acuse válido (200), enlace alterado rechazado (403) y PDF repetido ignorado.

## Instalación

1. **Hoja de Google Sheets** con estas pestañas y encabezados en la fila 1:

   | Pestaña | Columnas |
   |---|---|
   | `OP` | numero, version, cliente, evento, archivo, estado, motivos, fecha |
   | `Lineas` | op, version, linea, evento, cliente, medio, programa, formato, duracion, cantidad, tarifa, valor_neto, detalle_cliente, registrada |
   | `Tareas` | evento, op, version, linea, area, tarea, entrega, prueba, responsable, fecha_limite, estado, creada |
   | `Acuses` | area, op, version, confirmo, correo, fecha |
   | `Usuarios` | nombre, correo, area, jefe (SI/NO), activo (SI/NO) |
   | `Reglas` | campo (medio/programa/formato), contiene, areas (p. ej. `BTL, Técnica`) — en orden de prioridad |
   | `Catalogo` | contiene, nombre, entrega, prueba |

   Proteger `Acuses` y `Usuarios` para que solo el administrador las edite. En producción, `Lineas` (trae pesos) va en un archivo compartido solo con Comercial, Pauta y BTL.

2. **Carpeta de Drive** "OP entrantes" donde Pauta deja los PDF.

3. **Credenciales en n8n:** Google Drive, Google Sheets y Gmail (OAuth), y una credencial *Header Auth* con nombre `x-goog-api-key` y valor = clave de Google AI Studio (aistudio.google.com/apikey).

4. **Nodo `Configuración`** (primer nodo Code del flujo 1). n8n Cloud no permite `$env`, así que los valores van ahí:

   | Campo | Para qué |
   |---|---|
   | `secreto` | Firma los enlaces de recibido (texto largo aleatorio; el mismo en el flujo 2). |
   | `urlRecibido` | URL de producción del webhook del flujo 2 (`…/webhook/radiopolis-recibido`). |
   | `correoPauta` | A quién avisar cuando una OP queda por revisar o un área no tiene jefe. |
   | `modelo` | Modelo de Gemini (por defecto `gemini-3.5-flash-lite`). |

   En n8n propio también hay que permitir `crypto` en los nodos Code (`NODE_FUNCTION_ALLOW_BUILTIN=crypto`).

5. Importar los dos JSON (*Workflows → Import from file*), reemplazar `REEMPLAZAR_ID_DE_LA_HOJA` y `REEMPLAZAR_ID_CARPETA_OP_ENTRANTES`, asignar credenciales y **publicar** ambos. Revisar que el webhook del flujo 2 conserve la ruta `radiopolis-recibido` (al importar, n8n puede cambiarla por un ID aleatorio y los enlaces darían 404).

## Reglas que aplica (las mismas del prototipo)

- La IA **nunca publica sola**: si las líneas no suman el total, falta el evento o un campo sale con confianza menor a 0,8, la OP queda *Por revisar*.
- El aviso va **solo al jefe** de cada área, y el recibido solo vale a su nombre. Si el jefe cambia en `Usuarios`, los enlaces del anterior dejan de valer.
- Los correos a las áreas **no llevan valores en pesos** ni el PDF original.
- Cada versión se guarda aparte; nada se sobrescribe. Cada OP publicada deja una fila en `OP` con su versión.
- Si se sube otra vez un PDF idéntico a la última versión, se ignora: no crea versión ni reenvía correos (probado).

## Límites conocidos

- Un enlace reenviado lo puede pulsar otra persona: el registro queda a nombre del jefe que lo recibió. La aplicación de largo plazo lo resuelve con inicio de sesión de Google.
- Falta en esta versión: flujo de tareas y evidencias por formulario y revisión diaria de plazos y documentos (descritos en el documento, sección 2.2).
- El tablero es una hoja con fórmulas sobre `Tareas` y `Acuses`.
