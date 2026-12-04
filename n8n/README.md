# Propuesta rápida en n8n

Dos flujos listos para importar en n8n que implementan la propuesta rápida del documento (sección 2): la OP en PDF se lee con IA, se versiona, genera tareas por área y avisa al jefe de cada área, que confirma el recibido con un enlace personal.

| Archivo | Qué hace |
|---|---|
| `01-ingesta-op.json` | PDF nuevo en Drive → texto → IA (JSON con esquema fijo y dudas) → validación de sumas y confianza → si cuadra: versión, cambios frente a la anterior, tareas por área (hojas Reglas y Catalogo) y correo al jefe de cada área, sin valores en pesos. Si no cuadra: queda **Por revisar** y se avisa a Pauta. |
| `02-recibido.json` | Webhook del botón *Confirmar recibido*: valida la firma del enlace y que quien lo pulsa siga siendo el jefe activo del área, y guarda el acuse. |
| `codigo/*.js` | El código de cada nodo Code, legible y probado por separado. |

Los JSON se generan con `python scripts/generar_n8n.py n8n` a partir de `codigo/`; si cambias un `.js`, vuelve a generarlos.

> **Estado:** el código de los nodos se probó con Node simulando n8n y las OP de ejemplo (versión, cambios, tareas por área, correos sin pesos, firma válida, alterada y jefe reemplazado). **Los flujos completos no se han ejecutado en una instancia real de n8n**: al importarlos hay que conectar credenciales y revisar cada nodo.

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

3. **Credenciales en n8n:** Google Drive, Google Sheets y Gmail (OAuth con una cuenta de servicio o de Pauta), y una credencial *Header Auth* con `x-api-key` = la clave de la API de Anthropic (u otro proveedor si se adapta el nodo HTTP).

4. **Variables de entorno de n8n:**

   | Variable | Para qué |
   |---|---|
   | `RADIOPOLIS_SECRETO` | Firma los enlaces de recibido (texto largo aleatorio). |
   | `RADIOPOLIS_URL_RECIBIDO` | URL de producción del webhook del flujo 2. |
   | `RADIOPOLIS_CORREO_PAUTA` | A quién avisar cuando una OP queda por revisar o un área no tiene jefe. |
   | `RADIOPOLIS_MODELO` | Opcional; modelo de IA (por defecto `claude-sonnet-5-5`). |
   | `NODE_FUNCTION_ALLOW_BUILTIN=crypto` | Permite usar `crypto` en los nodos Code para la firma. |

5. Importar los dos JSON (*Workflows → Import from file*), reemplazar `REEMPLAZAR_ID_DE_LA_HOJA` y `REEMPLAZAR_ID_CARPETA_OP_ENTRANTES`, asignar credenciales y activar.

## Reglas que aplica (las mismas del prototipo)

- La IA **nunca publica sola**: si las líneas no suman el total, falta el evento o un campo sale con confianza menor a 0,8, la OP queda *Por revisar*.
- El aviso va **solo al jefe** de cada área, y el recibido solo vale a su nombre. Si el jefe cambia en `Usuarios`, los enlaces del anterior dejan de valer.
- Los correos a las áreas **no llevan valores en pesos** ni el PDF original.
- Cada versión se guarda aparte; nada se sobrescribe.

## Límites conocidos

- Un enlace reenviado lo puede pulsar otra persona: el registro queda a nombre del jefe que lo recibió. La aplicación de largo plazo lo resuelve con inicio de sesión de Google.
- Falta en esta versión: flujo de tareas y evidencias por formulario y revisión diaria de plazos y documentos (descritos en el documento, sección 2.2).
- El tablero es una hoja con fórmulas sobre `Tareas` y `Acuses`.
