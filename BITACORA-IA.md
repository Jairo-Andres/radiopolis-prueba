# Bitácora de uso de IA

## Herramientas

| Herramienta | Uso |
|---|---|
| Claude Code (modelo Claude Opus) | Lectura de los PDF de la prueba y de las OP, borrador del documento, diagramas Mermaid y código del prototipo |
| Google Gemini (`gemini-3.5-flash-lite`) | Dentro del flujo de n8n: lee el texto de la OP y devuelve JSON con esquema fijo. No se usó para escribir código ni documentos. |

Las decisiones de alcance las tomé yo: prototipo en React + Vite y la propuesta rápida construida en n8n (cinco flujos probados con Drive, Sheets, Gmail y Gemini reales y datos ficticios).

## Correcciones y rechazos

1. **Diagrama ER inválido.** La IA escribió los atributos del `erDiagram` de Mermaid separados por `;` en una sola línea, una sintaxis que Mermaid no acepta. Se corrigió a un atributo por línea.
2. **Fecha simulada incoherente.** El prototipo usaba como "hoy" el 10 de marzo de 2027, pero OP90002 se emite el 11: la app mostraba una OP que aún no existía. Se cambió la fecha simulada al 11 de marzo, lo que además muestra el caso "llega un día antes del evento".
3. **Lectura de la carga de OP incoherente.** La pantalla "Cargar OP" mostraba el PDF de OP90002 al lado de una lectura de una OP distinta (OP90003). Se generó un PDF propio para OP90003 y la lectura, el PDF y el evento sugerido ahora coinciden.
4. **PDF tratados como texto en git.** Al hacer commit, git avisó que convertiría finales de línea en los PDF, lo que puede dañarlos. Se añadió `.gitattributes` con `*.pdf binary`.
5. **La IA del flujo tomó el total equivocado.** En la prueba real en n8n, Gemini leyó bien las 6 líneas de OP90001 pero devolvió como total los $49.075.600 con impuestos en vez del subtotal neto de $37.026.000. La validación de sumas lo detectó, dejó la OP *Por revisar* y avisó a Pauta; se precisó en el esquema que el total es el SUB-TOTAL de VALOR NETO y la siguiente lectura cuadró.
6. **PDF repetido creaba una versión falsa.** Al reprocesar el mismo PDF, el flujo generaba una "v2" sin cambios y reenviaba los correos a los jefes. Se añadió la comparación con la última versión: si es idéntica, se ignora.
7. **Permisos de los miembros de área demasiado amplios.** Al probar el prototipo vi que la auxiliar de Técnica podía cambiar quién hacía una tarea y marcar tareas asignadas a su jefe. Pedí que solo el jefe asigne responsables y fechas, y que cada miembro marque únicamente lo que le asignaron.
8. **Cualquiera podía confirmar el recibido.** Todos los usuarios de un área confirmaban la OP. Decidí que solo el jefe confirma, en nombre del área (supuesto S9), y que el jefe se configura desde Administración.
9. **La OP no dice qué hay que hacer.** Señalé que "promo", "reel" o "BTL" no explican qué se entrega ni qué evidencia queda. De ahí salieron el catálogo de productos y la ficha de ejecución por línea (qué entregar, qué prueba dejar, detalle del cliente), y en las tareas el botón de evidencia y las notas por tipo (lo que se hizo, cambio solicitado, aclaración), porque una aclaración larga no se mostraba completa.
10. **Desmarcar una tarea sin dejar rastro.** Pedí que al desmarcar una tarea completada se pida confirmación y quede en la auditoría, para distinguir un error de un cambio real.
11. **Vistas que no correspondían al rol.** En Comercial, "Lo que te toca" llevaba a una lista de tareas vacía y las casillas parecían marcables. Pedí que el panel cambie según quién entra y que solo cada área pueda marcar lo suyo.
12. **Claridad de la interfaz.** Pedí ver los documentos en el portal (no solo botones), descripciones de eventos y OP, PDF ficticios con el mismo formato de los de ejemplo, conversaciones en la barra lateral (general y por evento), un diseño más claro para los cambios entre versiones y versión para celular.
13. **Hoja de la propuesta rápida poco clara.** La hoja de Google Sheets se veía plana; pedí colores por tipo de pestaña, estados con color y una guía en el Tablero para que las áreas la entiendan sin capacitación.

### Errores técnicos encontrados al probar con servicios reales

La IA generó los flujos de n8n, pero varios fallaron al conectarlos con Google y Gemini. Cada uno se diagnosticó con el dato de la ejecución, no adivinando:

| Síntoma | Causa | Corrección |
|---|---|---|
| El botón de recibido daba 404 | Al importar, n8n reemplazó la ruta del webhook por un ID aleatorio | Ruta fija (`radiopolis-recibido`) y `webhookId` definido en el generador |
| Gemini respondía 403 | La credencial enviaba la clave en `X-API-Key`; Gemini espera `x-goog-api-key` | Credencial *Header Auth* con el nombre correcto |
| Gemini respondía 404 | El modelo propuesto (`gemini-2.5-flash`) ya no está disponible para cuentas nuevas | Modelo configurable en un solo nodo; se usa `gemini-3.5-flash-lite` |
| Fórmulas del Tablero en `#ERROR!` | La hoja está en configuración regional española: separador `;`, no `,` | Fórmulas reescritas con `;` y `CHOOSECOLS` en vez de matrices `{a,b}` |
| La OP aprobada sumaba 0 | La hoja devuelve "$ 2.340.000" con formato de moneda y el código esperaba un número | Parser que limpia símbolos y separadores de miles antes de sumar |
| Error de sintaxis en un nodo | Al generar el JSON desde Python, un `
` del código JavaScript se escribió como salto de línea real | Escape corregido en el generador y prueba del nodo por separado |
| La pestaña `OP` quedaba vacía aunque todo funcionaba | Faltaba el paso que registra la OP publicada | Nodo que agrega la fila con estado *Publicada* |

## Decisiones técnicas y por qué

La IA aceleró la escritura de código y documentos; el criterio de diseño, las prioridades y la validación fueron míos. Cada decisión se tomó comparando alternativas y aceptando un costo explícito.

### Uso de la IA dentro de la solución

| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| Gemini con `responseSchema` (JSON tipado) y lista de dudas con confianza 0–1 | Pedir texto libre y parsearlo; parser por posiciones del PDF | El JSON tipado se valida en código y no se rompe si el modelo cambia la redacción. Un parser por posiciones falla con cualquier cambio de formato del CRM. |
| La IA propone, una regla de negocio decide | Publicar lo que devuelva el modelo | Se publica solo si la suma de líneas = subtotal neto, hay evento y ninguna duda baja de 0,8. La prueba real lo justificó: el modelo devolvió un JSON válido con el total con impuestos (punto 5) y la validación lo frenó. |
| Humano en el circuito para lo dudoso (*Por revisar* → `Borradores` → *Aprobada*) | Reintentar con el modelo hasta que cuadre | Reintentar esconde el error; Pauta conoce la OP y corrige en minutos. Cada corrección queda registrada y sirve para medir y mejorar el prompt. |
| Modelo configurable en un solo nodo | Modelo fijo en cada flujo | El modelo propuesto se retiró durante el proyecto (punto de la tabla anterior); cambiarlo debe ser un dato, no un despliegue. |

### Arquitectura de largo plazo

| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| Supabase (PostgreSQL + Auth con Google + Storage + Realtime) | Construir login, permisos y archivos desde cero; base NoSQL | Todos tienen cuenta corporativa de Google; RLS aplica los permisos en la base; el modelo es relacional (evento → OP → versión → línea → tarea) y necesita integridad referencial. |
| Backend FastAPI separado solo para ingesta e IA | Toda la lógica en el frontend o en n8n | La extracción es la parte con lógica real (LLM, sumas, diff de versiones); en Python se prueba con pytest y se versiona como código. |
| Cola de trabajos asíncrona con reintentos (tabla `trabajos`) | Llamar al LLM en la misma petición del usuario | El LLM es lento y puede fallar; el usuario sube el PDF y ve el borrador cuando está listo, sin bloquear ni perder archivos. |
| n8n solo para avisos | Mantener las reglas de negocio en n8n | Las reglas escondidas en flujos no se prueban ni se revisan; los mensajes sí conviene cambiarlos sin desplegar. |
| SPA React + Vite en Vercel | Next.js con renderizado en servidor | Uso interno sin SEO; despliegue estático barato y simple. |
| Entrada desacoplada (PDF hoy, API del CRM mañana) | Acoplar el sistema al formato del PDF | Cuando exista API solo cambia la entrada; modelo y frontend quedan igual. |

### Decisiones de datos

- **Normalización con el evento al centro:** `eventos`, `evento_clientes`, `ops`, `op_versiones`, `op_lineas`. Responde la pregunta del negocio ("¿está listo el evento?") con una consulta, no leyendo PDF.
- **Separar lo comercial de lo operativo:** valores en pesos solo en `op_lineas` y `op_versiones`, expuestos por vistas con RLS; las áreas leen una vista sin esas columnas.
- **Guardar la extracción original (`jsonb`) junto al dato corregido:** permite medir cuánto corrige Pauta y no repetir llamadas al LLM.
- **Trazabilidad como requisito, no como extra:** `confirmaciones` de recibido por versión, `auditoria` con triggers, `notificaciones` (a quién se avisó de qué) y `tarea_notas` (historial). Con eso se puede demostrar quién supo qué y cuándo, que era el problema del enunciado.
- **Métricas como vistas SQL, no tablas nuevas:** tiempo de confirmación por área, OP que llegan tarde, tareas vencidas.

### Seguridad y control de acceso

- **Enlaces firmados con HMAC-SHA256** (`op|versión|área|correo` y `tarea|id`) en vez de pedir cuentas a las áreas. Permite usar el correo que ya tienen sin crear usuarios; un enlace alterado responde 403 y, si cambia el jefe en `Usuarios`, el enlace del anterior deja de valer. Riesgo aceptado y documentado: un enlace reenviado lo usa otra persona; se cierra en el largo plazo con Google SSO.
- **Validación del lado del servidor.** La regla "sin evidencia no se marca hecha" la aplica n8n (400), no el formulario: alguien que arme la petición a mano tampoco la salta.
- **Mínimo privilegio con los valores en pesos.** Los correos no llevan valores ni el PDF original. En el largo plazo los oculta la base de datos con Row Level Security según el rol, porque ocultarlos solo en la interfaz no protege la API. El administrador tampoco ve valores: administra la plataforma, no el negocio.
- **Responsabilidad clara por área.** Solo el jefe confirma el recibido y asigna tareas; un miembro marca solo lo que le asignaron. Así el registro "quién recibió qué versión" tiene un responsable, que era el problema de fondo del enunciado.
- **Secretos fuera del repositorio.** IDs, secreto de firma y credenciales viven en `n8n/local/` (ignorado por git) y en el gestor de credenciales de n8n.

### Modelo de datos

- **Versiones inmutables.** Un ajuste de OP crea una versión nueva y la confirmación de recibido apunta a la versión, no a la OP: se puede demostrar si Técnica vio el ajuste del 8 de marzo o solo la original.
- **El evento como entidad propia.** En las OP el evento solo aparece como texto; modelarlo como tabla (evento 1–N clientes, cliente 1–N OP) es lo que permite "un lugar único por evento".
- **Reglas y catálogo como datos.** El mapeo línea → área y el catálogo (qué se entrega, qué prueba queda) son tablas editables por el administrador, no código: agregar un formato o un área no requiere desplegar.
- **Idempotencia.** Una huella del contenido de las líneas evita que reprocesar el mismo PDF cree versiones y correos falsos (punto 6).

### Operación y mantenibilidad

- **Código de los nodos versionado y generado.** n8n guarda el código dentro de un JSON difícil de revisar. Lo separé en archivos `.js` (`n8n/codigo/`) con un generador en Python que arma los cinco flujos y una plantilla de correo común: los cambios se revisan en git como cualquier código y una corrección se aplica en un solo lugar.
- **Diagnóstico con datos de la ejecución.** Cada fallo de integración (404, 403, `#ERROR!`) se resolvió leyendo la respuesta real del servicio y no probando cambios al azar (ver la tabla de errores).
- **Herramientas que la empresa ya tiene para la propuesta rápida.** n8n y Google Workspace permiten tener algo útil en dos semanas sin servidores nuevos; sus límites (Sheets no es base relacional, permisos por archivo) están escritos y son la razón de la arquitectura de largo plazo.
- **Camino de migración pensado desde el inicio.** Las hojas `Reglas` y `Catalogo` se migran tal cual a tablas, y la lógica de extracción y validación pasa a FastAPI con pruebas; n8n queda solo para avisos.

### Cómo mediría el éxito

- Tiempo entre la publicación de una OP y el recibido de cada área (meta: el mismo día).
- Porcentaje de OP que quedan *Por revisar* y campos más corregidos (calidad de la IA).
- Tareas vencidas por evento y eventos que llegan con todas las áreas en "Lista".
- Cero valores en pesos en correos o vistas de áreas operativas.

### Qué haría con más tiempo

- Pruebas automáticas de extracción con las OP de ejemplo como casos fijos (pytest) y de las reglas línea → área.
- Llevar la cotización BTL y la orden del cliente al mismo pipeline para vigilar documentos faltantes.
- Plantillas de tareas por tipo de evento en la propuesta rápida.
- Migrar de Sheets a la base relacional con un script reproducible, validando conteos antes y después.

## Qué verifiqué a mano

Probé cada regla de negocio con un caso que debía pasar y otro que debía fallar, con datos ficticios.

### Propuesta rápida (n8n con Drive, Sheets, Gmail y Gemini reales)

| Caso | Esperado | Resultado |
|---|---|---|
| Subir `OP90001-v1.pdf` a "OP entrantes" | Tareas por área con fecha límite, fila en `OP`, un correo por jefe | 11 tareas en 5 áreas, fecha límite 2027-03-11, correos enviados |
| Correos a las áreas | Sin valores en pesos ni PDF original | Correcto |
| Lectura con el total equivocado | OP *Por revisar*, borrador y aviso a Pauta | Correcto; luego se corrigió la instrucción |
| Subir el mismo PDF otra vez | Se ignora, sin versión ni correos nuevos | Correcto tras la corrección del punto 6 |
| Enlace de recibido válido / alterado | 200 y confirmación registrada a nombre del jefe / 403 | Correcto |
| Marcar tarea hecha sin evidencia / con foto | 400 / foto en Drive, `Tareas` y `Notas` actualizadas | Correcto |
| Pauta pasa una OP a *Aprobada* | Se publica en menos de 5 minutos | OP90002 publicada con 4 tareas |
| Revisión diaria | Correo por jefe con vencidas y OP sin confirmar, resumen a Pauta | 6 correos correctos |
| Tablero | Estado por área calculado con fórmulas | Correcto tras ajustar el separador regional |

### Prototipo

| Caso | Esperado |
|---|---|
| Cifras de las OP | Coinciden con los PDF de ejemplo |
| Ver como Técnica, Radio o Digital | No aparecen valores en pesos ni se abre el PDF original |
| Miembro de área (auxiliar) | Solo marca las tareas que le asignó su jefe; no reasigna ni confirma OP |
| Confirmar recibido | Solo el jefe; el área pasa a "Lista" cuando además termina sus tareas |
| Desmarcar una tarea hecha | Pide confirmación y queda en la auditoría |
| Lectura de IA con baja confianza | No se puede publicar hasta corregir; la suma avisa si no cuadra |
| Celular, tablet y PC | Menú, tablas y visor de documentos usables en pantallas pequeñas |
| Diagramas Mermaid del documento | Se dibujan sin errores en GitHub |
| Asignar una tarea a un auxiliar | Solo el jefe de esa área; otro jefe o un auxiliar no ven la opción |
| Cambiar la fecha límite de una tarea | Solo el jefe del área o Pauta; el cambio queda con autor y fecha |
| Ficha técnica del producto | Solo la editan las áreas autorizadas o el administrador; el resto la ve en lectura |
| Catálogo de productos (Admin) | Solo el administrador crea o borra productos; otros roles no ven la pantalla |
| Publicar una nueva versión de OP | Se crea la versión siguiente sin borrar la anterior y se avisa solo a las áreas que tocan sus líneas |
| Área que confirmó una versión vieja | Se ve en Confirmaciones y el recordatorio pide revisar el cambio, no solo confirmar |
| Subir evidencia | Solo quien tiene asignada la tarea o el jefe del área; avisa a Comercial y Pauta |
| Cerrar y reabrir el evento | Solo Pauta; cerrado, nadie edita lo ejecutado ni sube evidencias; reabrirlo lo devuelve a preliminar |
| Conversación por evento y canal General | Los mensajes no leídos se cuentan por persona y se limpian al abrir el hilo |
| Recargar la página | El estado se conserva (localStorage); "Reiniciar" vuelve a los datos de ejemplo |
| Tema claro / oscuro | Respeta la preferencia del sistema y se recuerda entre visitas |
| Corregir una lectura de la IA | La corrección queda en la auditoría con autor y detalle |
| Acción no permitida forzada desde el estado | El store la ignora: los permisos se validan en la lógica, no solo ocultando botones |
