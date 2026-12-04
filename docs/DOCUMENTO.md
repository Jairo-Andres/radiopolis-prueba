# Radiopolis · Del OP al evento listo

Prueba técnica — Desarrollador IA. Todos los datos usados son ficticios (OP90001 y OP90002 de ejemplo).

---

## 1. Planificación

### 1.1 Cómo entiendo el problema

La OP es un documento **comercial y contable**: dice qué se vendió y cuánto vale. Las áreas que ejecutan el evento necesitan un documento **operativo**: qué hay que hacer, quién, cuándo y qué cambió. Hoy no existe el puente entre los dos, así que cada área reconstruye el evento leyendo PDF sueltos, correos y cotizaciones.

El problema no es "leer un PDF". Son cuatro problemas encadenados:

| Síntoma (enunciado) | Causa de fondo | Qué necesita la solución |
|---|---|---|
| No hay un lugar único | El **evento** no existe como entidad: solo aparece como texto en "Producto" y "Observaciones" de cada OP | Crear el evento como entidad y colgar de él OP, cotización BTL y orden del cliente |
| No queda registro | La información se envía, pero no se confirma | Acuse de recibo por área y por **versión** |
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

### 1.4 Supuestos (si no hay respuesta)

- S1. Cotización BTL y orden del cliente son PDF/Excel que una persona adjunta manualmente al evento.
- S2. Un ajuste mantiene el número de OP y genera una **nueva versión**; la versión anterior queda como historial, nunca se borra.
- S3. Pauta crea o confirma el evento al cargar la primera OP (es quien emite la OP y ya conoce el evento).
- S4. Volumen bajo–medio: decenas de eventos al mes, no miles. Esto pesa en la elección de herramientas.
- S5. "Lista" por área = acusó recibo de la última versión **y** completó sus tareas.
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
| Las áreas no adoptan la herramienta | Avisar por los canales que ya usan (correo, Google Chat) y que el acuse sea un clic |
| Formato del PDF del CRM cambia | La extracción usa un LLM con esquema, no posiciones fijas; casos de prueba con OP de ejemplo |

---

## 2. Propuesta rápida

**Objetivo:** en 1–2 semanas, que cada OP nueva o ajustada llegue a las áreas correctas con registro de recibido, usando lo que la empresa ya tiene.

**Herramientas y por qué:**
- **n8n** (ya existe en la empresa): orquesta el flujo sin desplegar un servidor nuevo.
- **Google Drive / Gmail** (todos tienen cuenta): entrada de PDF sin cambiar hábitos.
- **LLM con salida estructurada** (ej. Claude o Gemini vía nodo de n8n): convierte el PDF en JSON con un esquema fijo. Un LLM tolera cambios de formato mejor que un parser por posiciones.
- **Google Sheets**: almacenamiento visible y editable por personas no técnicas; suficiente para el volumen supuesto.
- **Google Chat o correo**: aviso a cada área por el canal que ya usa.

**Flujo:**

```mermaid
flowchart LR
  A[PDF de OP en carpeta Drive<br/>'OP entrantes'] --> B[n8n: trigger nuevo archivo]
  B --> C[Extraer texto del PDF]
  C --> D[LLM → JSON con esquema<br/>OP, cliente, evento, líneas]
  D --> E{Validación<br/>sumas y campos}
  E -- falla --> R[Aviso a Pauta para revisar]
  E -- ok --> F{¿OP ya existe?}
  F -- no --> G[Crear filas: Evento/OP/Líneas]
  F -- sí --> H[Nueva versión + diff de líneas]
  G --> I[Reglas línea → área<br/>crear tareas]
  H --> I
  I --> J[Aviso por área<br/>sin valores $ para Técnica/Radio/Digital]
  J --> K[Botón 'Recibido'<br/>webhook n8n]
  K --> L[Hoja 'Acuses':<br/>usuario, área, versión, fecha]
```

**Hojas de Google Sheets:** `Eventos`, `OP` (número, versión, cliente, fecha), `Lineas`, `Tareas` (área, estado), `Acuses`, `Cambios`. Una hoja separada con valores en pesos compartida solo con Comercial, Pauta y BTL.

**Qué resuelve:** registro de recibido, aviso inmediato, detección de cambios, una hoja que sirve de tablero básico.

**Límites (y por qué no es la solución final):**
- Sheets no es una base relacional: sin integridad entre evento, OP y líneas; fácil de romper editando a mano.
- Permisos por archivo/hoja, no por fila: ocultar pesos obliga a duplicar datos.
- Sin interfaz propia: el tablero es una hoja filtrada.
- Auditoría débil: cualquiera con edición puede alterar el historial.
- Lógica repartida en nodos de n8n: difícil de probar y versionar a medida que crece.

Sirve para **validar el proceso** (qué tareas genera cada línea, qué acusan las áreas) antes de invertir en la aplicación.

---

## 3. Propuesta de largo plazo

### 3.1 Arquitectura

```mermaid
flowchart TB
  subgraph Usuarios
    U1[Comercial / Pauta / BTL]
    U2[Técnica / Radio / Digital]
  end
  subgraph Frontend
    FE[React + Vite<br/>Vercel]
  end
  subgraph Supabase
    AUTH[Auth<br/>Google Workspace SSO]
    DB[(PostgreSQL<br/>+ RLS por rol)]
    ST[Storage<br/>PDF de OP y documentos]
    RT[Realtime<br/>cambios en vivo]
  end
  subgraph Backend
    API[FastAPI · Python<br/>ingesta y extracción]
    Q[Cola de trabajos<br/>tabla jobs / pg]
    LLM[LLM con salida<br/>estructurada]
  end
  N8N[n8n<br/>notificaciones y recordatorios]
  CHAT[Google Chat / Gmail]

  U1 & U2 --> FE
  FE --> AUTH
  FE -->|supabase-js con RLS| DB
  FE -->|subir PDF| ST
  ST -->|evento de carga| API
  API --> Q --> LLM
  API -->|borrador de OP| DB
  DB -->|webhook: nueva versión, tarea vencida| N8N
  N8N --> CHAT
  DB --> RT --> FE
```

**Decisiones:**
- **React + Vite:** SPA sencilla para un uso interno, sin necesidad de SEO ni renderizado en servidor. Despliegue estático barato.
- **Supabase (PostgreSQL):** permitido por las reglas, da autenticación con Google (todos tienen cuenta corporativa), **Row Level Security** para que los pesos solo los vean Comercial, Pauta y BTL desde la propia base de datos, almacenamiento de PDF y Realtime para el tablero. Evita construir login, permisos y archivos desde cero.
- **FastAPI (Python):** la extracción con IA es la parte con lógica real (llamar al LLM, validar sumas, comparar versiones, sugerir evento). Python tiene el mejor ecosistema para PDF y LLM y se puede probar con pytest.
- **n8n se mantiene** para notificaciones y recordatorios: el equipo ya lo conoce y cambiar un mensaje no exige desplegar código.
- **El LLM solo propone.** Toda extracción entra como `borrador`; Pauta la confirma en la interfaz.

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

  AREAS {
    int id PK
    text nombre
    bool ve_valores
  }
  USUARIOS {
    uuid id PK
    text email
    int area_id FK
    text rol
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
    timestamptz publicada_en
    text estado
    text pdf_path
    jsonb extraccion "incluye la confianza por campo"
    numeric confianza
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
    numeric valor_neto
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
    int autor_id FK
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
    int ejecucion_id FK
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
    text tipo
    text path
    int version
  }
  REGLAS_AREA {
    int id PK
    text medio_patron
    text formato_patron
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

Notas clave:
- **`op_versiones` es inmutable:** un ajuste crea una fila nueva. El diff entre versiones se calcula comparando sus `op_lineas`.
- **`acuses` apunta a una versión**, no a la OP: así se sabe si Técnica vio el ajuste del 8 de marzo o solo la versión original.
- **Valores en pesos:** `tarifa` y `valor_neto` se exponen solo mediante una vista con RLS según `areas.ve_valores`. Las demás áreas consultan una vista sin esas columnas.
- **`reglas_area`** hace configurable el mapeo línea → área (hoy en código o en n8n), editable por un administrador sin desplegar.
- **`auditoria`** se llena con triggers de PostgreSQL.
- **`tareas`** guarda quién la completó y cuándo (`completada_por`, `completada_en`), y `comentarios` reemplaza los correos sueltos: un hilo por evento y un canal **General** (`evento_id` nulo, donde publican Pauta y el administrador). Las `menciones` (@Área) notifican solo a esas áreas, `acuerdo` marca las decisiones que se muestran en el resumen del evento y `ref_tipo`/`ref_id` enlazan el mensaje a una OP o documento. `lecturas` guarda el último mensaje leído por usuario y hilo para calcular los no leídos.
- **Plazos:** `tareas.fecha_limite` se calcula al crear la tarea con el plazo del área (Pauta 3 días antes del evento, Radio y Digital 1 día antes, BTL y Técnica el día del `montaje`) y se puede ajustar. Un job diario de n8n avisa por Google Chat de lo que vence mañana y de lo vencido.
- **Ejecución:** `ejecuciones` registra cuánto se ejecutó de cada línea vendida y `evidencias` guarda certificados de emisión, capturas y fotos en Storage. Con eso se arma el informe de ejecución para el cliente (sin valores) y se cierra el evento (`cerrado_por`, `cerrado_en`).
- **Métricas:** vistas SQL sobre `acuses` (horas entre `op_versiones.publicada_en` y el acuse), `tareas` (vencidas y hechas a tiempo) y `ejecuciones`. No necesitan tablas propias.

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

### 3.5 Plan de adopción

1. Semanas 1–2: propuesta rápida en n8n, con pocas áreas piloto (Pauta, BTL, Técnica).
2. Semanas 3–6: aplicación con eventos, OP versionadas, acuses y tablero; se migran los datos de Sheets.
3. Después: extracción de cotización BTL, checklists por área, reportes post-evento.
