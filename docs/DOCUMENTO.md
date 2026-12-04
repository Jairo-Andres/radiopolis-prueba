# Radiopolis · De la OP al evento listo

Prueba técnica — Desarrollador IA · Jairo Andrés Sierra Combariza

Repositorio: https://github.com/Jairo-Andres/radiopolis-prueba · Prototipo: https://radiopolis-prototipo.vercel.app

Todos los datos son ficticios: las dos OP de ejemplo de la prueba (OP90001 y OP90002) y documentos inventados con el mismo formato.

**Dónde está cada punto pedido**

| Pedido | Dónde | Respuesta corta |
|---|---|---|
| **1. Planificación:** cómo entiendo el problema, preguntas, supuestos, prioridades | 1.1 problema · 1.2 OP de ejemplo · 1.3 preguntas · 1.4 supuestos · 1.5 prioridades · 1.6 riesgos | El evento no existe como entidad y nadie confirma qué recibió. Primero trazabilidad y lugar único; después IA. |
| **2. Propuesta rápida:** qué funciona pronto, herramientas, límites | 2 herramientas · 2.1 qué cubre · 2.2 flujos (construidos y probados) · 2.3 plan de 2 semanas y **límites** | n8n + Drive + Sheets + Gmail + Gemini, ya funcionando con datos ficticios. Límite: Sheets no es base de datos ni da permisos por fila. |
| **3. Largo plazo:** frontend, backend, base de datos con tablas, escalado, mantenimiento | 3.1 arquitectura por capa · 3.2 modelo de tablas · 3.2.1 roles · 3.3 escalado · 3.4 mantenimiento · 3.5 adopción | React + Supabase (PostgreSQL con RLS) + FastAPI para la IA; n8n solo para avisos. |

---

## 1. Planificación

### 1.1 Cómo entiendo el problema

La OP es un documento **comercial y contable**: dice qué se vendió y cuánto vale. Las áreas que ejecutan el evento necesitan un documento **operativo**: qué hay que hacer, quién, cuándo y qué cambió. Hoy no existe el puente entre los dos, así que cada área reconstruye el evento leyendo PDF sueltos, correos y cotizaciones.

El problema no es "leer un PDF". Son cuatro problemas encadenados:

| Síntoma (enunciado) | Causa de fondo | Qué necesita la solución |
|---|---|---|
| No hay un lugar único | El **evento** no existe como entidad: solo aparece como texto en "Producto" y "Observaciones" de cada OP | Crear el evento como entidad y colgar de él OP, cotización BTL y orden del cliente |
| No queda registro | La información se envía, pero no se confirma | Confirmación de recibido por área y por **versión** |
| Llega tarde y cambia | La OP se emite cerca del evento y se ajusta después | Versionado de OP + diferencias + alerta a las áreas afectadas |
| No hay seguimiento | No hay estado por área | Tareas por área con estado y un tablero de próximos eventos |

### 1.2 Lo que muestran las OP de ejemplo

- **Un evento, varios clientes.** OP90001 (Bebidas Ficticias del Valle, Agencia Ejemplo de Medios) y OP90002 (Electrodomésticos Imaginarios, Central de Medios Inventada) son del mismo *Festival Gastronómico de Ejemplo*. Relación: evento 1–N clientes, cliente 1–N OP.
- **El evento no tiene identificador.** Se reconoce por el texto de PRODUCTO y por la primera línea de OBSERVACIONES (nombre, fechas 12–14 mar 2027, lugar). Vincular una OP a un evento es una inferencia: la IA propone, una persona confirma.
- **Cada línea de la OP dispara trabajo en áreas distintas:**

| Línea de OP (emisora / formato) | Áreas que ejecutan |
|---|---|
| Emisora FM · promo, cuña | Pauta (programar), Radio (emitir) |
| Emisora FM · mención en programa | Pauta, Radio (libreto del locutor) |
| Marca digital · reel, TikTok | Digital |
| Marca digital · comunidades WhatsApp | Digital |
| Marca digital · transmisión en vivo en exteriores | Digital, Técnica (conectividad, equipos) |
| Marca digital · BTL / evento BTL | BTL, Técnica |

- **Hay historial dentro del PDF.** "08 MAR ajuste de productos solicitado por la agencia" → las OP cambian y hoy el cambio solo queda escrito en texto libre.
- **Llega tarde de verdad.** OP90002 es del 11 de marzo, un día antes del evento.
- **Datos sensibles mezclados.** Tarifas, descuentos y valores van en la misma tabla que la información operativa. Técnica, Radio y Digital necesitan las cantidades y formatos, no los pesos.
- **Las PW (propuestas) se mencionan** ("legalización de la propuesta PW90001"): son otro documento de origen a tener en cuenta.

### 1.3 Preguntas para William

Prioridad alta (cambian el diseño):
1. ¿La cotización de BTL y la orden del cliente llegan en PDF, Excel o correo? ¿Quién las tiene?
2. Cuando una OP se ajusta, ¿conserva el número (OP90001) o sale una nueva? ¿Se anula la anterior?
3. ¿Quién "crea" el evento hoy y quién debería ser su responsable (Comercial, Pauta o BTL)?
4. ¿Qué significa "listo" para cada área? ¿Hay checklist conocido (por ejemplo Técnica: rider, montaje, prueba de sonido)?

Prioridad media:
5. ¿Cuántos eventos y OP al mes? (dimensiona la solución).
6. ¿Por dónde llegan hoy las OP: correo, carpeta compartida, descarga manual del CRM?
7. ¿Las áreas usan Google Chat, correo o WhatsApp para coordinarse?
8. ¿Hay plazos mínimos por área (ej. Técnica necesita 72 h)? Sirven para alertas de riesgo.

Prioridad baja:
9. ¿El texto de las cuñas/menciones viene en algún documento o lo entrega la agencia aparte?
10. ¿Se necesita reporte posterior al evento (evidencias, cumplimiento de pauta)?

### 1.4 Supuestos

- S1. Cotización BTL y orden del cliente son PDF/Excel que una persona adjunta manualmente al evento.
- S2. Un ajuste mantiene el número de OP y genera una **nueva versión**; la versión anterior queda como historial, nunca se borra.
- S3. Pauta crea o confirma el evento al cargar la primera OP (es quien emite la OP y ya conoce el evento).
- S4. Volumen bajo–medio: decenas de eventos al mes, no miles. Esto pesa en la elección de herramientas.
- S5. "Lista" por área = confirmó el recibido de la última versión **y** completó sus tareas.
- S6. La IA nunca publica sola: lo que extrae queda en borrador hasta que una persona de Pauta lo confirma.
- S7. Los valores en pesos se ocultan por rol en el sistema, no solo en la interfaz.
- S8. La **cotización BTL la adjunta BTL** (la produce y ve valores) y la **orden del cliente la adjunta Comercial** (es quien la recibe del cliente o la agencia). La cotización solo se exige si alguna línea de la OP le toca a BTL. *Pregunta para William: ¿la orden del cliente llega a Comercial o a Pauta?*
- S9. El recibido de una OP lo confirma el **jefe de cada área**, en nombre del área; los miembros ven el estado pero no confirman.

### 1.5 Prioridades

1. **Un lugar único por evento** con OP, documentos y líneas operativas. Sin esto lo demás no tiene dónde vivir.
2. **Registro de quién recibió qué versión y cuándo.** Es lo que hoy no se puede demostrar y lo más barato de resolver.
3. **Detección y aviso de cambios** entre versiones de OP, porque es donde se pierde información en los últimos días.
4. **Tablero de estado por área** de los próximos eventos.
5. Después: extracción automática de cotización BTL, métricas, integración con el CRM.

Criterio: primero trazabilidad y un lugar único (problema organizacional), después automatización con IA (eficiencia). La IA se usa donde ahorra trabajo manual repetitivo —leer el PDF y proponer tareas—, no para decidir.

### 1.6 Riesgos

| Riesgo | Mitigación |
|---|---|
| La IA extrae mal un valor o una cantidad | Esquema JSON fijo, validación de sumas (subtotal = Σ líneas), revisión humana antes de publicar |
| Se vincula una OP al evento equivocado | La IA sugiere el evento con su nivel de confianza; Pauta confirma |
| Fuga de valores en pesos a áreas no autorizadas | Seguridad a nivel de fila/columna en la base de datos y notificaciones sin pesos |
| Datos comerciales reales enviados al LLM | La capa gratuita de Gemini permite a Google usar el contenido para mejorar sus productos y que lo revisen personas; con OP reales se usa la modalidad de pago (proyecto con facturación activa) |
| Las áreas no adoptan la herramienta | Avisar por los canales que ya usan (correo, Google Chat) y que la confirmación de recibido sea un clic |
| Formato del PDF del CRM cambia | La extracción usa un LLM con esquema, no posiciones fijas; casos de prueba con OP de ejemplo |

---

## 2. Propuesta rápida

**Objetivo:** en 2 semanas, con lo que la empresa ya tiene (n8n y Google Workspace), que cada OP nueva o ajustada llegue a las áreas correctas, que quede registro de quién la recibió y que cada área sepa qué entregar y qué prueba dejar. Aplica las mismas reglas del prototipo, pero sin construir una aplicación.

**Herramientas y por qué:**
- **n8n** (ya existe): orquesta todo sin desplegar un servidor nuevo.
- **Google Drive**: carpeta "OP entrantes" donde Pauta deja el PDF y carpeta `Evidencias` para las pruebas de las tareas.
- **LLM con salida estructurada** (Google Gemini `gemini-3.5-flash-lite`, por ser parte del ecosistema Google; la capa gratuita sirve para probar con datos ficticios y con OP reales se activa la facturación) desde un nodo HTTP de n8n: convierte el PDF en JSON con esquema fijo y devuelve la confianza por campo. Tolera cambios de formato mejor que un parser por posiciones.
- **Google Sheets**: los datos y la configuración, visibles y editables por personas no técnicas. Suficiente para decenas de eventos al mes (S4).
- **Gmail**: avisos a cada jefe de área y a Pauta (Google Chat se puede sumar con su nodo de n8n).
- **Formulario web servido por n8n** (enlace *Reportar avance* en cada tarea): nota y evidencia desde el celular, sin cuentas nuevas. Se eligió sobre Google Forms porque cada enlace va firmado para una sola tarea y muestra qué entregar y qué prueba dejar.

### 2.1 Qué se lleva del prototipo y cómo

| En el prototipo | En la propuesta rápida |
|---|---|
| Cargar OP con IA y revisión de Pauta | n8n extrae el PDF de la carpeta "OP entrantes"; si un campo sale con confianza baja o las sumas no cuadran, la OP queda en estado *Por revisar*: Pauta recibe un correo con los motivos y los pasos, la fila de `OP` se ve en rojo y aparece en "OP que esperan a Pauta" del `Tablero`. Pauta corrige `Borradores` y cambia el estado a *Aprobada*. Nada se publica solo (S6). |
| Versiones y "qué cambió" | Si el número de OP ya existe, se guarda como nueva versión y n8n compara línea por línea; el aviso dice qué cambió. |
| Reglas línea → área | Hoja `Reglas` (campo medio, programa o formato; texto que contiene; áreas), en orden de prioridad y editable por el administrador. |
| Plantillas por tipo de evento | Pendiente (semana 2): hoja `Plantillas` (tipo, área, tarea). |
| Catálogo de productos y ficha por línea | Hoja `Catalogo` (formato → qué se entrega, prueba al cierre) y columna *Detalle del cliente* en `Lineas`, que llenan Comercial o Pauta. |
| Confirmar recibido (solo el jefe) | El aviso a cada área trae un botón *Recibido* (webhook de n8n). n8n valida en la hoja `Usuarios` que quien confirma sea el jefe de esa área y guarda usuario, versión y fecha en `Confirmaciones`. |
| Marcar tareas, evidencias y notas | Enlace *Reportar avance* por tarea (firmado; el jefe lo reenvía a quien la hace): nota tipificada (lo que se hizo, cambio solicitado o aclaración), evidencia a la carpeta `Evidencias` y marcar hecha. Sin evidencia no se puede marcar hecha. Queda en `Tareas` y en el historial `Notas`. |
| Documentos faltantes | No incluido en esta versión: la cotización BTL y la orden del cliente no entran todavía al flujo (ver límites). |
| Recordatorios y plazos | Revisión diaria 7:00 a. m.: tareas vencidas o que vencen en 2 días y OP sin confirmar → correo al jefe de cada área con los enlaces para resolverlo, y resumen para Pauta. La fecha límite por defecto es el día anterior al evento (la IA lee la fecha del evento); el jefe la ajusta en la hoja. |
| Panel por área | Pestaña `Tablero`: por área, tareas, hechas, pendientes, vencidas y OP sin confirmar de la versión vigente, con semáforo (Atención / En curso / Lista), y las OP que esperan a Pauta. Solo fórmulas, sin pesos. |
| Valores en pesos ocultos | Los avisos a Técnica, Radio y Digital no incluyen pesos ni el PDF original. En la versión probada todas las pestañas están en una misma hoja: antes de compartirla con esas áreas, `Lineas` y `Borradores` pasan a un archivo aparte, solo para Comercial, Pauta y BTL (semana 1). |

### 2.2 Flujos de n8n

```mermaid
flowchart LR
  A[PDF en Drive<br/>'OP entrantes'] --> B[Extraer texto]
  B --> C[LLM → JSON + confianza]
  C --> D{Sumas ok y<br/>confianza alta?}
  D -- no --> R[Estado 'Por revisar'<br/>borrador + aviso a Pauta]
  R --> P[Pauta corrige 'Borradores'<br/>y marca 'Aprobada' · flujo 5]
  D -- sí --> E{¿OP ya existe?}
  P --> E
  E -- no --> F[Crear OP y líneas]
  E -- sí --> G[Nueva versión<br/>+ diff de líneas<br/>idéntica → se ignora]
  F --> H[Reglas + catálogo<br/>→ tareas por área]
  G --> H
  H --> I[Aviso al jefe de cada área<br/>qué cambió · qué entregar · sin $]
  I --> J[Botón 'Recibido'<br/>webhook valida jefe]
  J --> K[(Hoja Confirmaciones)]
```

| Flujo | Disparador | Hace |
|---|---|---|
| 1. Ingesta de OP | Archivo nuevo en "OP entrantes" | Extracción, validación, versión, tareas y avisos: cada jefe recibe sus tareas y Comercial el reparto por área, todos con botón de recibido (diagrama). |
| 2. Recibido | Webhook del botón | Valida el jefe del área, registra la confirmación de recibido (sin duplicar si se pulsa dos veces) y muestra una página con la OP, las tareas del área con su enlace *Reportar avance* y qué áreas ya confirmaron. |
| 3. Tareas y evidencias | Botón *Reportar avance* | Página con la tarea (plazo, responsable, qué entregar y qué prueba) y formulario; guarda nota y evidencia (obligatoria para marcar hecha) en Drive, `Tareas` y `Notas`, y confirma lo guardado y lo que le queda al área. |
| 4. Revisión diaria | 7:00 a. m. | A cada jefe: OP sin confirmar, vencidas, por vencer y demás pendientes, cada una con su botón. A Pauta y Comercial: indicadores, avance por evento y por área, vencidas, confirmaciones faltantes, OP por revisar y áreas sin jefe. |
| 5. Publicar OP aprobada | Cada 5 minutos | Toma la OP que Pauta pasó a *Aprobada*, la arma desde `Borradores` y la publica igual que el flujo 1. |
| 6. Reiniciar demo (solo prototipo) | Botón del Tablero | Pide confirmación, vacía los datos de ejemplo y vuelve a cargar las OP de muestra en orden para repetir la demo desde cero; al final deja avance de ejemplo (confirmaciones, responsables, tareas hechas con evidencia, una vencida, otras por vencer y notas). |

Los seis flujos están en `n8n/` listos para importar (ver `n8n/README.md`).

**Probado en n8n Cloud con Drive, Sheets, Gmail y Gemini reales (datos ficticios):** el ciclo completo funcionó sin intervención: subir el PDF a Drive generó las tareas con fecha límite, los correos y la fila en `OP`; el tablero mostró el estado por área; el enlace de una tarea mostró el formulario, rechazó marcarla hecha sin evidencia y, con la foto, la subió a Drive y actualizó `Tareas` y `Notas`. Detalle de la primera prueba: al subir `OP90001-v1.pdf` el flujo 1 descargó y extrajo el texto, generó 11 tareas en 5 áreas con su entrega y prueba del catálogo, y envió un correo a cada jefe sin valores en pesos. El enlace del correo registró la confirmación de recibido a nombre del jefe; un enlace alterado se rechazó. Con Gemini real, la IA leyó bien las líneas; en el primer intento tomó el total con impuestos y la validación de sumas dejó la OP *Por revisar* y avisó a Pauta, que es justo el seguro previsto. Se precisó la instrucción y la siguiente lectura cuadró.

**Hojas de Google Sheets (implementadas):** `Guía` (qué es cada pestaña y quién la edita), `Tablero` (con botón para reiniciar la demo), `OP` (una fila por versión, con estado), `Lineas` (con pesos y detalle del cliente), `Tareas` (id, área, responsable, fecha límite, estado, evidencia, última nota), `Confirmaciones`, `Notas` (historial), `Borradores` (lo leído por la IA cuando algo no cuadra), `Usuarios` (área, si es jefe y si está activo), `Reglas`, `Catalogo`. En producción, `Lineas` y `Borradores` van en un archivo aparte compartido solo con Comercial, Pauta y BTL. `Plantillas` por tipo de evento quedan para la semana 2.

**Correos claros:** plantilla HTML común con etiqueta de color por tipo de aviso, botón principal arriba, cada tarea como tarjeta (qué entregar, prueba, fecha límite y enlace) y enlace directo a la pestaña de la hoja que corresponde. El enlace a la hoja solo se comparte con jefes y Pauta; los miembros trabajan con el enlace firmado de su tarea.

**Hoja pensada para personas no técnicas:** cada pestaña tiene un color según quién la usa (azul OP; verde trabajo de las áreas: `Tareas`, `Confirmaciones`, `Notas`; naranja datos con pesos: `Lineas`, `Borradores`; gris configuración del administrador). Los estados se colorean solos (tarea Hecha / En curso / Pendiente, fecha límite vencida en rojo, OP Publicada / Aprobada / Por revisar) y el `Tablero` trae una leyenda. La pestaña `Guía` explica cada pestaña; los encabezados amarillos marcan lo que se edita a mano y cada encabezado tiene una nota con su significado. Responsable, estado, área, SI/NO, campo de regla y formato se eligen de listas desplegables (el responsable sale de `Usuarios`), y cantidades y valores tienen formato de número y de pesos.

### 2.3 Plan de 2 semanas

Los cinco flujos ya están construidos y probados con datos ficticios; las dos semanas son para ponerlos en marcha con la gente:

- **Semana 1:** separar en otro archivo las pestañas con pesos y quitar las cifras de la columna `motivos` de `OP`, activar la facturación de Gemini, cargar usuarios reales, revisar reglas y catálogo con cada área, flujos 1, 2 y 5 con OP reales. Prueba con Pauta y un área.
- **Semana 2:** flujos 3 y 4, plantillas por tipo de evento, tablero y ajustes con todas las áreas en un evento real. Se mide cuánto tardan las áreas en confirmar y cuántas OP necesitaron revisión.

**Qué resuelve:** registro de quién recibió qué versión y cuándo, aviso inmediato con lo que cambió, qué entregar y qué prueba dejar por línea, plazos vigilados y un tablero básico.

**Límites (y por qué no es la solución final):**
- Sheets no es una base relacional: sin integridad entre evento, OP y líneas, y fácil de romper editando a mano.
- Permisos por archivo, no por fila: ocultar pesos obliga a separar archivos. Hoy la hoja probada es una sola y el motivo de *Por revisar* puede incluir cifras.
- Sin interfaz propia: el tablero es una hoja filtrada y las acciones van por formularios y enlaces.
- Auditoría débil: quien tenga edición puede alterar el historial (se mitiga con el historial de versiones de Sheets y hojas protegidas).
- La lógica queda repartida en nodos de n8n: difícil de probar y versionar a medida que crece (aquí se mitiga con el código de los nodos en archivos `.js` y un generador).
- Un enlace de tarea reenviado lo puede usar otra persona: queda el nombre que escribe, no una identidad verificada.
- La cotización BTL y la orden del cliente no entran al flujo, así que no se vigilan documentos faltantes.

Sirve para **validar el proceso** (qué tareas genera cada línea, qué confirma cada área, qué pruebas se exigen) antes de invertir en la aplicación de la sección 3, que es lo que muestra el prototipo. Las hojas `Reglas` y `Catalogo` (y `Plantillas`, cuando exista) se migran tal cual a sus tablas.

---

## 3. Propuesta de largo plazo

### 3.1 Arquitectura

```mermaid
flowchart TB
  subgraph Usuarios
    U1[Comercial / Pauta / BTL<br/>ven valores en pesos]
    U2[Técnica / Radio / Digital<br/>jefes y miembros, sin pesos]
    U3[Administrador<br/>usuarios, reglas y catálogo]
  end
  subgraph Frontend
    FE[React + Vite<br/>Vercel]
  end
  subgraph Supabase
    AUTH[Auth<br/>Google Workspace SSO]
    DB[(PostgreSQL<br/>+ RLS por rol)]
    ST[Storage<br/>PDF de OP, documentos<br/>y evidencias]
    RT[Realtime<br/>cambios en vivo]
  end
  subgraph Backend
    API[FastAPI · Python<br/>ingesta, validación<br/>y comparación de versiones]
    Q[Cola de trabajos<br/>tabla trabajos]
    LLM[LLM con salida<br/>estructurada · Gemini]
  end
  subgraph Avisos
    N8N[n8n<br/>avisos y revisión diaria 7:00]
    CHAT[Gmail / Google Chat]
  end
  CRM[CRM<br/>API futura]
  CI[GitHub Actions<br/>pruebas y despliegue]

  U1 & U2 & U3 --> FE
  FE --> AUTH
  FE -->|supabase-js con RLS:<br/>consultas, confirmaciones, tareas| DB
  FE -->|confirmar borrador| API
  FE -->|subir PDF y evidencias| ST
  ST -->|archivo nuevo| API
  CRM -.->|reemplaza el PDF| API
  API --> Q --> LLM
  API -->|OP en borrador; al confirmar,<br/>versión, líneas y tareas| DB
  DB -->|webhook: nueva versión,<br/>OP por revisar| N8N
  N8N -->|consulta vencidas y<br/>OP sin confirmar| DB
  N8N --> CHAT
  CHAT -->|enlace a la ficha| FE
  DB --> RT --> FE
  CI -.-> FE & API
```

**Recorrido de una OP:** Pauta sube el PDF → FastAPI lo lee con el LLM, valida sumas y lo guarda como borrador → Pauta lo revisa y lo confirma en la interfaz → se crean la versión, las líneas y las tareas → n8n avisa a los jefes de las áreas con un enlace a la ficha del evento → cada jefe confirma el recibido y su equipo marca tareas con evidencia → el tablero se actualiza en vivo.

**Qué se aprendió de la propuesta rápida y entra al diseño:**
- La IA se equivoca de formas previsibles (tomó el total con impuestos en vez del subtotal neto): la validación de sumas y el estado *borrador* no son opcionales, y cada corrección de Pauta se guarda para medir y mejorar el prompt.
- Un PDF repetido no debe crear una versión: la versión se crea solo si cambia el contenido (huella de las líneas), no por subir el archivo.
- La fecha del evento sale de la OP y define la fecha límite por defecto de las tareas.
- Los enlaces firmados evitan pedir cuentas, pero no identifican a quien los usa: en la aplicación cada acción va con el usuario autenticado por Google.
- Las reglas línea → área y el catálogo funcionaron como datos editables: se migran tal cual a sus tablas.

**Resumen por capa:**

| Capa | Tecnología | Qué hace |
|---|---|---|
| Frontend | React + Vite en Vercel | Tablero, ficha del evento, vista por área, carga y revisión de OP. Es lo que muestra el prototipo. |
| Autenticación | Supabase Auth con Google | Cada persona entra con su cuenta corporativa; su área y rol definen qué ve. |
| Backend | FastAPI (Python) + cola de trabajos | Recibe el PDF, llama al LLM, valida sumas, compara versiones y deja la OP en borrador. |
| Base de datos | PostgreSQL (Supabase) con RLS | Eventos, OP versionadas, líneas, tareas, confirmaciones de recibido (`confirmaciones`) y auditoría. Oculta los pesos por rol desde la base. |
| Archivos | Supabase Storage | PDF de OP, cotizaciones, órdenes y evidencias. |
| Avisos | n8n + Gmail / Google Chat | Nueva versión, recordatorios y vencidos. Sin reglas de negocio. |

**Decisiones:**
- **React + Vite:** SPA sencilla para un uso interno, sin necesidad de SEO ni renderizado en servidor. Despliegue estático barato.
- **Supabase (PostgreSQL):** permitido por las reglas, da autenticación con Google (todos tienen cuenta corporativa), **Row Level Security** para que los pesos solo los vean Comercial, Pauta y BTL desde la propia base de datos, almacenamiento de PDF y Realtime para el tablero. Evita construir login, permisos y archivos desde cero.
- **FastAPI (Python):** la extracción con IA es la parte con lógica real (llamar al LLM, validar sumas, comparar versiones, sugerir evento). Python tiene el mejor ecosistema para PDF y LLM y se puede probar con pytest.
- **n8n se mantiene** para notificaciones y recordatorios: el equipo ya lo conoce y cambiar un mensaje no exige desplegar código.
- **El LLM solo propone.** Toda extracción entra como `borrador`; Pauta la confirma en la interfaz.

**Tecnologías evaluadas (elegidas y descartadas):**

| Necesidad | Elegida | Descartada | Por qué |
|---|---|---|---|
| Frontend | React + Vite | Next.js | Herramienta interna: no necesita SEO ni renderizado en servidor; un sitio estático es más simple y barato. |
| Base de datos | PostgreSQL (Supabase) | NoSQL (documentos) | Los datos son relacionales (evento → clientes → OP → versiones → líneas → tareas) y los permisos por rol se resuelven con RLS en la propia base. |
| Lógica de negocio | FastAPI con pruebas | Dejarla en nodos de n8n | En n8n la lógica no se versiona ni se prueba bien; n8n queda solo para avisos. |
| Lectura del PDF | LLM con esquema fijo + validación de sumas | Parser por posiciones | El formato del CRM puede cambiar y las observaciones son texto libre; el LLM tolera variaciones y la validación atrapa errores. |
| Salida del LLM | JSON con esquema fijo | Texto libre | Un esquema se valida automáticamente; el texto libre no. |
| Carga de OP (propuesta rápida) | Carpeta de Drive | Google Forms | Pauta ya trabaja con el PDF: basta soltarlo en la carpeta, sin llenar campos. |

### 3.2 Modelo de datos

```mermaid
erDiagram
  AREAS ||--o{ USUARIOS : pertenece
  AREAS ||--o{ TAREAS : responsable
  EVENTOS ||--o{ EVENTO_CLIENTES : tiene
  CLIENTES ||--o{ EVENTO_CLIENTES : participa
  AGENCIAS ||--o{ OPS : intermedia
  CLIENTES ||--o{ OPS : compra
  EVENTOS ||--o{ OPS : agrupa
  OPS ||--o{ OP_VERSIONES : versiona
  OP_VERSIONES ||--o{ OP_LINEAS : contiene
  OP_LINEAS ||--o{ TAREAS : genera
  EVENTOS ||--o{ TAREAS : requiere
  EVENTOS ||--o{ DOCUMENTOS : adjunta
  OP_VERSIONES ||--o{ ACUSES : recibe
  USUARIOS ||--o{ ACUSES : firma
  USUARIOS ||--o{ AUDITORIA : realiza
  EVENTOS |o--o{ COMENTARIOS : conversa
  USUARIOS ||--o{ COMENTARIOS : escribe
  USUARIOS ||--o{ LECTURAS : lee
  USUARIOS ||--o{ TAREAS : completa
  OP_LINEAS ||--o| EJECUCIONES : se_ejecuta
  EJECUCIONES ||--o{ EVIDENCIAS : respalda
  USUARIOS ||--o{ EVIDENCIAS : sube
  REGLAS_AREA }o--|| AREAS : asigna
  PLANTILLAS_TAREA }o--|| AREAS : asigna
  PLANTILLAS_TAREA ||--o{ TAREAS : genera
  PRODUCTOS ||--o{ OP_LINEAS : describe
  OP_LINEAS ||--o| FICHAS_EJECUCION : detalla
  TAREAS ||--o{ TAREA_NOTAS : historial
  USUARIOS ||--o{ TAREA_NOTAS : escribe
  TAREAS ||--o{ EVIDENCIAS : prueba
  OP_VERSIONES ||--o{ NOTIFICACIONES : avisa
  AREAS ||--o{ NOTIFICACIONES : recibe
  OP_VERSIONES |o--o| TRABAJOS : extrae
  USUARIOS ||--o{ DOCUMENTOS : sube

  AREAS {
    int id PK
    text nombre
    bool ve_valores
    uuid jefe_id FK "quien confirma el recibido"
  }
  USUARIOS {
    uuid id PK
    text nombre
    text email
    int area_id FK
    text rol
    bool activo
  }
  CLIENTES {
    int id PK
    text nombre
    text nit
  }
  AGENCIAS {
    int id PK
    text nombre
    text nit
  }
  EVENTOS {
    int id PK
    text nombre
    text tipo "concierto, feria, carrera, otro"
    date fecha_inicio
    date fecha_fin
    date montaje
    date desmontaje
    text lugar
    text estado
    uuid responsable_id FK
    uuid cerrado_por FK
    timestamptz cerrado_en
  }
  EVENTO_CLIENTES {
    int evento_id FK
    int cliente_id FK
    text rol
  }
  OPS {
    int id PK
    text numero UK
    int evento_id FK
    int cliente_id FK
    int agencia_id FK
    text orden_cliente
    text ejecutivo
  }
  OP_VERSIONES {
    int id PK
    int op_id FK
    int version
    date fecha_emision
    date periodo_desde
    date periodo_hasta
    text mes_facturado
    numeric subtotal_bruto
    numeric subtotal_neto
    numeric impuestos
    numeric total
    text observaciones
    text propuesta_ref "PW"
    timestamptz publicada_en
    text estado
    text pdf_path
    date fecha_evento "leída por la IA"
    jsonb extraccion "lo que leyó la IA, con confianza por campo"
    numeric confianza
    text_arr motivos_revision "por qué quedó por revisar"
    text huella "contenido de las líneas; evita versiones repetidas"
    uuid confirmada_por FK
  }
  OP_LINEAS {
    int id PK
    int op_version_id FK
    text medio
    text programa
    text formato
    int duracion
    int cantidad
    numeric tarifa
    numeric valor_total
    numeric descuento_pct
    numeric valor_bruto
    numeric comision_agencia_pct
    numeric valor_neto
    int producto_id FK
  }
  PRODUCTOS {
    int id PK
    text formato_contiene
    text nombre
    text entrega
    text prueba_requerida
  }
  FICHAS_EJECUCION {
    int id PK
    int op_linea_id FK
    text detalle_cliente
    uuid autor_id FK
    timestamptz actualizada
  }
  PLANTILLAS_TAREA {
    int id PK
    text tipo_evento
    int area_id FK
    text descripcion
  }
  TAREAS {
    int id PK
    int evento_id FK
    int area_id FK
    int op_linea_id FK "null si viene de plantilla"
    int plantilla_id FK
    text descripcion
    text estado
    date fecha_limite "por defecto según el área"
    uuid responsable_id FK
    uuid completada_por FK
    timestamptz completada_en
  }
  ACUSES {
    int id PK
    int op_version_id FK
    uuid usuario_id FK
    int area_id FK
    timestamptz fecha
  }
  EJECUCIONES {
    int id PK
    int op_linea_id FK
    int cantidad_ejecutada
    timestamptz actualizado_en
  }
  EVIDENCIAS {
    int id PK
    int ejecucion_id FK "null si es de una tarea"
    int tarea_id FK "null si es de una ejecución"
    uuid usuario_id FK
    text nombre
    text tipo "imagen o pdf"
    text path "Supabase Storage"
    text nota
    timestamptz fecha
  }
  DOCUMENTOS {
    int id PK
    int evento_id FK
    text tipo "cotizacion_btl u orden_cliente"
    text path
    int version
    uuid subido_por FK
    timestamptz fecha
  }
  TAREA_NOTAS {
    bigint id PK
    int tarea_id FK
    uuid usuario_id FK
    text tipo "hecho, cambio o aclaracion"
    text nota
    bool marco_hecha
    timestamptz fecha
  }
  NOTIFICACIONES {
    bigint id PK
    int op_version_id FK
    int area_id FK
    uuid destinatario_id FK
    text canal "correo o chat"
    text motivo "nueva version, recordatorio, vencida"
    timestamptz enviada_en
  }
  TRABAJOS {
    bigint id PK
    text pdf_path "archivo por leer"
    int op_version_id FK "null hasta crear el borrador"
    text estado "pendiente, procesando, listo, error"
    int intentos
    text error
    timestamptz creado_en
  }
  REGLAS_AREA {
    int id PK
    text campo "medio, programa o formato"
    text contiene "texto que se busca"
    int prioridad
    int area_id FK
    text plantilla_tarea
  }
  COMENTARIOS {
    bigint id PK
    int evento_id FK "NULL = canal General"
    uuid usuario_id FK
    text texto
    text_arr menciones "áreas con @"
    boolean acuerdo
    text ref_tipo "op o documento"
    int ref_id
    timestamptz fecha
  }
  LECTURAS {
    uuid usuario_id PK
    text hilo PK "evento_id o general"
    bigint ultimo_leido
  }
  AUDITORIA {
    bigint id PK
    uuid usuario_id FK
    text tabla
    int registro_id
    jsonb antes
    jsonb despues
    timestamptz fecha
  }
```

**Tablas y para qué sirve cada una:**

| Grupo | Tablas | Para qué |
|---|---|---|
| Personas | `areas`, `usuarios` | Área, rol, si es jefe y si ve valores en pesos. |
| Comercial | `clientes`, `agencias`, `eventos`, `evento_clientes` | El evento como entidad, con sus varios clientes. |
| OP | `ops`, `op_versiones`, `op_lineas` | Cada OP, cada versión (inmutable) y sus líneas vendidas. |
| Configuración | `productos`, `fichas_ejecucion`, `plantillas_tarea`, `reglas_area` | Qué se entrega por producto, qué área atiende cada línea y tareas por tipo de evento. |
| Trabajo | `tareas`, `tarea_notas`, `confirmaciones`, `ejecuciones`, `evidencias`, `documentos` | Qué hace cada área, su historial de notas, la confirmación de recibido (quién confirmó qué versión) y la prueba de lo ejecutado. |
| Comunicación | `comentarios`, `lecturas` | Hilo por evento en lugar de correos sueltos. |
| Control | `auditoria`, `notificaciones`, `trabajos` | Quién cambió qué, a quién se avisó de cada versión y el estado de cada lectura con IA (reintentos y errores). |

Notas clave:
- **`op_versiones` es inmutable:** un ajuste crea una fila nueva. El diff entre versiones se calcula comparando sus `op_lineas`.
- **`confirmaciones` (de recibido) apunta a una versión**, no a la OP: así se sabe si Técnica vio el ajuste del 8 de marzo o solo la versión original.
- **Valores en pesos:** las columnas de valores de `op_lineas` (tarifa, totales, descuento, comisión) y de `op_versiones` (subtotales, impuestos, total) se exponen solo mediante una vista con RLS según `areas.ve_valores`. Las demás áreas consultan una vista sin esas columnas.
- **`reglas_area`** hace configurable el mapeo línea → área (en la propuesta rápida, la hoja `Reglas`), editable por un administrador sin desplegar.
- **`auditoria`** se llena con triggers de PostgreSQL.
- **`tareas`** guarda quién la completó y cuándo (`completada_por`, `completada_en`), y `comentarios` reemplaza los correos sueltos: un hilo por evento y un canal **General** (`evento_id` nulo, donde publican Pauta y el administrador). Las `menciones` (@Área) notifican solo a esas áreas, `acuerdo` marca las decisiones que se muestran en el resumen del evento y `ref_tipo`/`ref_id` enlazan el mensaje a una OP o documento. `lecturas` guarda el último mensaje leído por usuario y hilo para calcular los no leídos.
- **Plazos:** `tareas.fecha_limite` se calcula al crear la tarea con el plazo del área (Pauta 3 días antes del evento, Radio y Digital 1 día antes, BTL y Técnica el día del `montaje`) y se puede ajustar. Un job diario de n8n avisa por Google Chat de lo que vence mañana y de lo vencido.
- **Ejecución:** `ejecuciones` registra cuánto se ejecutó de cada línea vendida y `evidencias` guarda certificados de emisión, capturas y fotos en Storage. Con eso se arma el informe de ejecución para el cliente (sin valores) y se cierra el evento (`cerrado_por`, `cerrado_en`).
- **Métricas:** vistas SQL sobre `confirmaciones` (horas entre `op_versiones.publicada_en` y la confirmación de recibido), `tareas` (vencidas y hechas a tiempo) y `ejecuciones`. No necesitan tablas propias.

### 3.2.1 Roles y permisos

| Rol / área | Ve valores $ | Carga OP | Crea eventos | Adjunta documentos | Administra |
|---|---|---|---|---|---|
| Administrador | No | No | Sí | No | Usuarios, reglas de asignación, auditoría |
| Pauta | Sí | Sí | Sí | Sí | — |
| Comercial | Sí | No | Sí | Sí | — |
| BTL | Sí | No | No | Sí (cotización) | — |
| Técnica, Radio, Digital | No | No | No | No | — |

El administrador no ve valores (mínimo privilegio): gestiona la plataforma, no el negocio. Los permisos se aplican con RLS en PostgreSQL; la interfaz solo los refleja. Un PDF que contiene valores (OP, cotización BTL) solo lo abren Comercial, Pauta y BTL; las demás áreas ven la versión estructurada sin valores.

### 3.3 Escalado

- **Volumen:** decenas o cientos de eventos al mes caben de sobra en un PostgreSQL gestionado. El cuello de botella es la extracción con LLM, por eso va en una **cola asíncrona** con reintentos; el usuario sube el PDF y ve el borrador cuando está listo.
- **Más fuentes:** la cotización BTL y la orden del cliente entran por el mismo pipeline (`documentos` + extractor por tipo).
- **Integración futura con el CRM:** cuando haya API, se reemplaza solo la entrada (PDF → API). El modelo y el frontend no cambian.
- **Más áreas o marcas:** son filas en `areas` y `reglas_area`, no código nuevo.
- **Costo de IA controlado:** una llamada por versión de OP; se guarda la extracción en `jsonb` para no repetirla.

### 3.4 Mantenimiento

- Migraciones SQL versionadas en el repositorio (Supabase CLI).
- Pruebas de extracción con las OP de ejemplo como casos fijos (pytest): si el formato del CRM cambia, fallan las pruebas antes que producción.
- Métricas de calidad de la IA: porcentaje de borradores corregidos por Pauta, campos más corregidos.
- Prompts y esquemas versionados junto al código.
- CI en GitHub Actions: lint, pruebas, despliegue del frontend en Vercel y del backend en contenedor.
- La lógica de negocio vive en la base (RLS, triggers) y en FastAPI; n8n solo envía mensajes, para no tener reglas escondidas en flujos.
- Entornos separados de pruebas y producción; las claves van en variables de entorno, nunca en el repositorio.
- Respaldos automáticos de la base y de los archivos, con prueba periódica de restauración.
- Monitoreo: errores del backend y trabajos de lectura fallidos (`trabajos`) avisan a quien mantiene la aplicación.

### 3.5 Plan de adopción

1. Semanas 1–2: propuesta rápida en n8n (ya construida y probada con datos ficticios), con pocas áreas piloto (Pauta, BTL, Técnica). Se mide cuánto tardan las áreas en confirmar y cuántas OP quedan *Por revisar*.
2. Semanas 3–6: aplicación con eventos, OP versionadas, confirmaciones de recibido y tablero; se migran los datos de Sheets y el código de extracción y validación de los nodos de n8n pasa a FastAPI con sus pruebas. n8n queda solo para avisos.
3. Después: extracción de cotización BTL, checklists por área, reportes post-evento.
