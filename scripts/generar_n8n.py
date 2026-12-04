import json, os, sys

OUT = sys.argv[1]

SHEET = {"__rl": True, "mode": "id", "value": "REEMPLAZAR_ID_DE_LA_HOJA"}
def hoja(nombre): return {"__rl": True, "mode": "name", "value": nombre}
CRED_SHEETS = {"googleSheetsOAuth2Api": {"id": "", "name": "Google Sheets Radiopolis"}}
CRED_DRIVE = {"googleDriveOAuth2Api": {"id": "", "name": "Google Drive Radiopolis"}}
CRED_GMAIL = {"gmailOAuth2": {"id": "", "name": "Gmail Radiopolis"}}

def code(path):
    txt = open(os.path.join(OUT, 'codigo', path), encoding='utf-8').read()
    # Los nodos que arman correos llevan la plantilla común al inicio (n8n no comparte código entre nodos).
    if '// usa: _correo.js' in txt:
        txt = code('_correo.js') + '\n' + txt
    return txt

def node(nid, name, typ, ver, pos, params, cred=None, extra=None):
    n = {"id": nid, "name": name, "type": typ, "typeVersion": ver, "position": pos, "parameters": params}
    if cred: n["credentials"] = cred
    if extra: n.update(extra)
    return n

def nota(nid, pos, texto, w=380, h=260):
    return node(nid, f"Nota {nid}", "n8n-nodes-base.stickyNote", 1, pos, {"content": texto, "width": w, "height": h})

def leer(nid, name, pos, nombre):
    return node(nid, name, "n8n-nodes-base.googleSheets", 4.5, pos,
                {"operation": "read", "documentId": SHEET, "sheetName": hoja(nombre),
                 # Números sin formato (la hoja muestra "$ 1.080.000", pero el código recibe 1080000).
                 "options": {"outputFormatting": {"values": {"general": "UNFORMATTED_VALUE", "date": "FORMATTED_STRING"}}}},
                # Google responde 503 de vez en cuando: 3 intentos con 3 s de espera.
                CRED_SHEETS, {"alwaysOutputData": True, "executeOnce": True, "retryOnFail": True, "maxTries": 3, "waitBetweenTries": 3000})

def agregar(nid, name, pos, nombre):
    return node(nid, name, "n8n-nodes-base.googleSheets", 4.5, pos,
                {"operation": "append", "documentId": SHEET, "sheetName": hoja(nombre),
                 "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [], "schema": []},
                 "options": {"handlingExtraData": "ignoreIt"}}, CRED_SHEETS)

def si(nid, name, pos, expr):
    return node(nid, name, "n8n-nodes-base.if", 2, pos, {
        "conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict"},
                       "conditions": [{"id": f"c{nid}", "leftValue": expr, "rightValue": True,
                                       "operator": {"type": "boolean", "operation": "true", "singleValue": True}}],
                       "combinator": "and"}, "options": {}})

def codigo(nid, name, pos, archivo):
    return node(nid, name, "n8n-nodes-base.code", 2, pos, {"jsCode": code(archivo)})

def correo(nid, name, pos, para, asunto, cuerpo, tipo="html"):
    return node(nid, name, "n8n-nodes-base.gmail", 2.1, pos,
                {"sendTo": para, "subject": asunto, "emailType": tipo, "message": cuerpo, "options": {"appendAttribution": False}}, CRED_GMAIL)

def conecta(pares):
    c = {}
    for a, b, *salida in pares:
        idx = salida[0] if salida else 0
        c.setdefault(a, {"main": []})
        while len(c[a]["main"]) <= idx: c[a]["main"].append([])
        c[a]["main"][idx].append({"node": b, "type": "main", "index": 0})
    return c

def actualizar(nid, name, pos, nombre, col):
    return node(nid, name, "n8n-nodes-base.googleSheets", 4.5, pos,
                {"operation": "update", "documentId": SHEET, "sheetName": hoja(nombre),
                 "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [col], "schema": []},
                 "options": {"handlingExtraData": "ignoreIt"}}, CRED_SHEETS)

def publicacion(x, y, fila_op):
    """Nodos comunes para publicar una OP validada (flujo 1 y flujo de aprobación).
    Usan $('Validar extracción') y $('Configuración'), que ambos flujos tienen con ese nombre."""
    nodos = [
        leer("l1", "Leer líneas anteriores", [x, y], "Lineas"),
        leer("l2", "Leer reglas", [x + 220, y], "Reglas"),
        leer("l3", "Leer catálogo", [x + 440, y], "Catalogo"),
        leer("l4", "Leer usuarios", [x + 660, y], "Usuarios"),
        codigo("f1", "Filas de líneas", [x + 880, y], "filas_lineas.js"),
        agregar("g1", "Guardar líneas", [x + 1100, y], "Lineas"),
        codigo("c1", "Versionar y asignar", [x + 1320, y], "versionar.js"),
        codigo("f2", "Filas de tareas", [x + 1540, y - 160], "filas_tareas.js"),
        agregar("g2", "Guardar tareas", [x + 1760, y - 160], "Tareas"),
        {**codigo("o3", "Estado de la OP", [x + 1980, y - 160], fila_op), "executeOnce": True},
        si("i3", "¿El área tiene jefe?", [x + 1540, y + 120], "={{ !!$json.correo }}"),
        correo("m1", "Aviso al jefe de cada área", [x + 1760, y + 60], "={{ $json.correo }}", "={{ $json.asunto }}", "={{ $json.mensaje }}"),
        correo("m2", "Avisar a Pauta: área sin jefe", [x + 1760, y + 240], "={{ $('Configuración').first().json.cfg.correoPauta }}",
               "={{ $json.asunto }}", "={{ $json.mensaje }}"),
    ]
    pares = [("Leer líneas anteriores", "Leer reglas"), ("Leer reglas", "Leer catálogo"), ("Leer catálogo", "Leer usuarios"),
             ("Leer usuarios", "Filas de líneas"), ("Filas de líneas", "Guardar líneas"), ("Guardar líneas", "Versionar y asignar"),
             ("Versionar y asignar", "Filas de tareas"), ("Filas de tareas", "Guardar tareas"), ("Guardar tareas", "Estado de la OP"),
             ("Versionar y asignar", "¿El área tiene jefe?"),
             ("¿El área tiene jefe?", "Aviso al jefe de cada área", 0), ("¿El área tiene jefe?", "Avisar a Pauta: área sin jefe", 1)]
    return nodos, pares

# ---------------- Flujo 1: ingesta de OP ----------------
pub, pub_pares = publicacion(1540, -120, "fila_op.js")
pub.append(agregar("g3", "Guardar OP publicada", [3740, -280], "OP"))
pub_pares.append(("Estado de la OP", "Guardar OP publicada"))
n = [
    nota("n1", [-40, -420], "## 1 · Ingesta de OP\nUn PDF nuevo en la carpeta **OP entrantes** se lee con IA, se valida y, si todo cuadra, se guarda como versión nueva, se generan las tareas por área y se avisa **al jefe de cada área**, sin valores en pesos.\n\nSi algo no cuadra (sumas, evento o un campo dudoso), la OP queda **Por revisar**: lo leído va a la pestaña Borradores y se avisa a Pauta, que corrige y la marca *Aprobada* (flujo 5). La IA nunca publica sola.", 520, 260),
    node("t1", "PDF nuevo en OP entrantes", "n8n-nodes-base.googleDriveTrigger", 1, [0, 0], {
        "pollTimes": {"item": [{"mode": "everyMinute"}]}, "triggerOn": "specificFolder",
        "folderToWatch": {"__rl": True, "mode": "id", "value": "REEMPLAZAR_ID_CARPETA_OP_ENTRANTES"},
        "event": "fileCreated", "options": {}}, CRED_DRIVE),
    codigo("cf", "Configuración", [110, 160], "configuracion.js"),
    node("d1", "Descargar PDF", "n8n-nodes-base.googleDrive", 3, [220, 0], {
        "operation": "download", "fileId": {"__rl": True, "mode": "id", "value": "={{ $json.id }}"}, "options": {}}, CRED_DRIVE),
    node("x1", "Extraer texto", "n8n-nodes-base.extractFromFile", 1, [440, 0], {"operation": "pdf", "options": {}}),
    codigo("p1", "Armar pedido a la IA", [660, 0], "pedido_ia.js"),
    node("h1", "IA: PDF a JSON", "n8n-nodes-base.httpRequest", 4.2, [880, 0], {
        "method": "POST", "url": "={{ $json.url }}",
        "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
        "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.body) }}", "options": {"timeout": 120000}},
        {"httpHeaderAuth": {"id": "", "name": "Gemini API (x-goog-api-key)"}},
        # Gemini responde 503 en picos de demanda: 5 intentos con 5 s de espera; si aun así falla,
        # la salida de error espera 60 s y hace un segundo intento (los picos suelen durar más de 25 s).
        extra={"retryOnFail": True, "maxTries": 5, "waitBetweenTries": 5000, "onError": "continueErrorOutput"}),
    node("w2", "Esperar 60 s", "n8n-nodes-base.wait", 1.1, [880, 220], {"resume": "timeInterval", "amount": 60, "unit": "seconds"},
         extra={"webhookId": "radiopolis-ia-espera"}),
    node("h2", "IA: segundo intento", "n8n-nodes-base.httpRequest", 4.2, [1100, 220], {
        "method": "POST", "url": "={{ $('Armar pedido a la IA').first().json.url }}",
        "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
        "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($('Armar pedido a la IA').first().json.body) }}", "options": {"timeout": 120000}},
        {"httpHeaderAuth": {"id": "", "name": "Gemini API (x-goog-api-key)"}},
        extra={"retryOnFail": True, "maxTries": 5, "waitBetweenTries": 5000}),
    codigo("v1", "Validar extracción", [1100, 0], "validar.js"),
    si("i1", "¿Cuadra y sin dudas?", [1320, 0], "={{ $json.ok }}"),
    codigo("r1", "Fila Por revisar", [1540, 300], "por_revisar.js"),
    agregar("r2", "Guardar OP por revisar", [1760, 300], "OP"),
    correo("r3", "Avisar a Pauta", [1980, 300], "={{ $('Configuración').first().json.cfg.correoPauta }}",
           "=Revisar {{ $('Validar extracción').first().json.numero || $('Validar extracción').first().json.archivo }} antes de publicar",
           "={{ $('Fila Por revisar').first().json.mensaje }}"),
    codigo("r4", "Filas de borrador", [2200, 300], "filas_borrador.js"),
    agregar("r5", "Guardar borrador", [2420, 300], "Borradores"),
] + pub
c = conecta([
    ("PDF nuevo en OP entrantes", "Configuración"), ("Configuración", "Descargar PDF"), ("Descargar PDF", "Extraer texto"),
    ("Extraer texto", "Armar pedido a la IA"), ("Armar pedido a la IA", "IA: PDF a JSON"),
    ("IA: PDF a JSON", "Validar extracción", 0), ("IA: PDF a JSON", "Esperar 60 s", 1),
    ("Esperar 60 s", "IA: segundo intento"), ("IA: segundo intento", "Validar extracción"), ("Validar extracción", "¿Cuadra y sin dudas?"),
    ("¿Cuadra y sin dudas?", "Leer líneas anteriores", 0), ("¿Cuadra y sin dudas?", "Fila Por revisar", 1),
    ("Fila Por revisar", "Guardar OP por revisar"), ("Guardar OP por revisar", "Avisar a Pauta"),
    ("Avisar a Pauta", "Filas de borrador"), ("Filas de borrador", "Guardar borrador"),
] + pub_pares)
flujo1 = {"name": "Radiopolis · 1 Ingesta de OP", "nodes": n, "connections": c, "active": False,
          "settings": {"executionOrder": "v1", "timezone": "America/Bogota"}, "pinData": {}}

# ---------------- Flujo 2: recibido ----------------
n2 = [
    nota("n2", [-40, -320], "## 2 · Confirmar recibido\nEl botón **Recibido** del correo abre este webhook. Solo vale si el enlace está firmado (no se puede inventar ni editar) y si quien lo recibió **sigue siendo el jefe activo** de esa área según la hoja Usuarios. Queda en la pestaña Confirmaciones: área, OP, versión, quién y cuándo (un segundo clic no duplica la fila). Responde con una página que muestra la OP, las tareas del área con su enlace **Reportar avance** y qué áreas ya confirmaron, sin valores en pesos.", 480, 200),
    node("w1", "Clic en Recibido", "n8n-nodes-base.webhook", 2, [0, 0],
         {"httpMethod": "GET", "path": "radiopolis-recibido", "responseMode": "responseNode", "options": {}},
         extra={"webhookId": "radiopolis-recibido"}),
    codigo("cf2", "Configuración", [180, 160], "configuracion.js"),
    leer("u1", "Leer usuarios", [400, 0], "Usuarios"),
    leer("u2", "Leer OP", [400, 180], "OP"),
    leer("u3", "Leer tareas", [400, 360], "Tareas"),
    leer("u4", "Leer confirmaciones", [400, 540], "Confirmaciones"),
    codigo("k1", "Validar jefe y firma", [620, 0], "validar_recibido.js"),
    si("i2", "¿Es válido?", [840, 0], "={{ $json.valido }}"),
    si("i3", "¿Primera vez?", [1060, -100], "={{ $json.nuevo }}"),
    agregar("a1", "Guardar confirmación", [1280, -200], "Confirmaciones"),
    node("o1", "Responder: registrado", "n8n-nodes-base.respondToWebhook", 1.1, [1500, -100], {
        "respondWith": "text", "responseBody": "={{ $('Validar jefe y firma').first().json.html }}",
        "options": {"responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}}),
    node("o2", "Responder: no válido", "n8n-nodes-base.respondToWebhook", 1.1, [1060, 120], {
        "respondWith": "text", "responseBody": "={{ $json.html }}",
        "options": {"responseCode": 403, "responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}}),
]
c2 = conecta([("Clic en Recibido", "Configuración"), ("Configuración", "Leer usuarios"), ("Leer usuarios", "Leer OP"),
              ("Leer OP", "Leer tareas"), ("Leer tareas", "Leer confirmaciones"), ("Leer confirmaciones", "Validar jefe y firma"),
              ("Validar jefe y firma", "¿Es válido?"), ("¿Es válido?", "¿Primera vez?", 0), ("¿Es válido?", "Responder: no válido", 1),
              ("¿Primera vez?", "Guardar confirmación", 0), ("¿Primera vez?", "Responder: registrado", 1), ("Guardar confirmación", "Responder: registrado")])
flujo2 = {"name": "Radiopolis · 2 Confirmar recibido", "nodes": n2, "connections": c2, "active": False,
          "settings": {"executionOrder": "v1"}, "pinData": {}}

# ---------------- Flujo 3: tareas y evidencias ----------------
n3 = [
    nota("n3", [-40, -380], "## 3 · Tareas y evidencias\nCada tarea del correo trae un enlace **Reportar avance** (firmado con el id de la tarea; se puede reenviar a quien la hace). Al abrirlo se ve qué entregar y qué prueba dejar; quien la hace escribe su nombre, una nota y sube la evidencia. Para marcarla como hecha la evidencia es obligatoria. La evidencia queda en la carpeta **Evidencias** de Drive, la tarea se actualiza en la hoja y la nota queda en el historial (pestaña Notas).", 520, 240),
    node("w3", "Abrir tarea", "n8n-nodes-base.webhook", 2, [0, -80],
         {"httpMethod": "GET", "path": "radiopolis-tarea", "responseMode": "responseNode", "options": {}}, extra={"webhookId": "radiopolis-tarea-get"}),
    node("w4", "Enviar avance", "n8n-nodes-base.webhook", 2, [0, 120],
         {"httpMethod": "POST", "path": "radiopolis-tarea", "responseMode": "responseNode", "options": {}}, extra={"webhookId": "radiopolis-tarea-post"}),
    codigo("cf3", "Configuración", [220, 0], "configuracion.js"),
    leer("lt", "Leer tareas", [440, 0], "Tareas"),
    codigo("tk", "Tarea", [660, 0], "tarea.js"),
    si("ig", "¿Guardar?", [880, 0], "={{ $json.accion === 'guardar' }}"),
    node("rf", "Responder: formulario o error", "n8n-nodes-base.respondToWebhook", 1.1, [1100, 200], {
        "respondWith": "text", "responseBody": "={{ $json.html }}",
        "options": {"responseCode": "={{ $json.codigo }}", "responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}}),
    si("ia", "¿Trae evidencia?", [1100, -100], "={{ $json.conArchivo }}"),
    node("up", "Subir evidencia a Drive", "n8n-nodes-base.googleDrive", 3, [1320, -200], {
        "name": "={{ $json.archivo }}", "driveId": {"__rl": True, "mode": "list", "value": "My Drive"},
        "folderId": {"__rl": True, "mode": "id", "value": "REEMPLAZAR_ID_CARPETA_EVIDENCIAS"},
        "inputDataFieldName": "evidencia", "options": {}}, CRED_DRIVE),
    codigo("fa", "Fila de avance", [1540, -100], "fila_avance.js"),
    actualizar("ut", "Actualizar tarea", [1760, -100], "Tareas", "id"),
    node("rg", "Responder: guardado", "n8n-nodes-base.respondToWebhook", 1.1, [1980, -100], {
        "respondWith": "text", "responseBody": "={{ $('Tarea').first().json.html }}",
        "options": {"responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}}),
    {**codigo("fn", "Fila de nota", [2200, -100], "fila_nota.js"), "executeOnce": True},
    agregar("gn", "Guardar nota", [2420, -100], "Notas"),
]
c3 = conecta([("Abrir tarea", "Configuración"), ("Enviar avance", "Configuración"), ("Configuración", "Leer tareas"),
              ("Leer tareas", "Tarea"), ("Tarea", "¿Guardar?"), ("¿Guardar?", "¿Trae evidencia?", 0), ("¿Guardar?", "Responder: formulario o error", 1),
              ("¿Trae evidencia?", "Subir evidencia a Drive", 0), ("¿Trae evidencia?", "Fila de avance", 1), ("Subir evidencia a Drive", "Fila de avance"),
              ("Fila de avance", "Actualizar tarea"), ("Actualizar tarea", "Responder: guardado"), ("Responder: guardado", "Fila de nota"), ("Fila de nota", "Guardar nota")])
flujo3 = {"name": "Radiopolis · 3 Tareas y evidencias", "nodes": n3, "connections": c3, "active": False,
          "settings": {"executionOrder": "v1", "timezone": "America/Bogota"}, "pinData": {}}

# ---------------- Flujo 4: revisión diaria ----------------
n4 = [
    nota("n4", [-40, -340], "## 4 · Revisión diaria (7:00 a. m.)\nMira solo la versión vigente de cada OP. A cada jefe le llega lo vencido, lo que vence en 2 días y las OP que su área no ha confirmado, con los enlaces para resolverlo. Cada tarea pendiente trae su botón **Reportar avance**. A Pauta y a Comercial les llega un resumen con indicadores, avance por evento y por área, tareas vencidas y por vencer, confirmaciones faltantes, OP que esperan revisión y áreas sin jefe.", 480, 220),
    node("s4", "Todos los días 7:00", "n8n-nodes-base.scheduleTrigger", 1.2, [0, 0], {"rule": {"interval": [{"triggerAtHour": 7}]}}),
    codigo("cf4", "Configuración", [200, 0], "configuracion.js"),
    leer("r4t", "Leer tareas", [400, 0], "Tareas"),
    leer("r4a", "Leer confirmaciones", [600, 0], "Confirmaciones"),
    leer("r4u", "Leer usuarios", [800, 0], "Usuarios"),
    leer("r4o", "Leer OP", [1000, 0], "OP"),
    codigo("rv", "Pendientes por área", [1200, 0], "revision.js"),
    correo("rm", "Enviar recordatorio", [1420, 0], "={{ $json.correo }}", "={{ $json.asunto }}", "={{ $json.mensaje }}"),
]
c4 = conecta([("Todos los días 7:00", "Configuración"), ("Configuración", "Leer tareas"), ("Leer tareas", "Leer confirmaciones"),
              ("Leer confirmaciones", "Leer usuarios"), ("Leer usuarios", "Leer OP"), ("Leer OP", "Pendientes por área"), ("Pendientes por área", "Enviar recordatorio")])
flujo4 = {"name": "Radiopolis · 4 Revisión diaria", "nodes": n4, "connections": c4, "active": False,
          "settings": {"executionOrder": "v1", "timezone": "America/Bogota"}, "pinData": {}}

# ---------------- Flujo 5: publicar OP aprobada por Pauta ----------------
pub5, pares5 = publicacion(1100, -120, "estado_op.js")
pub5.append(actualizar("u5", "Marcar OP publicada", [3300, -280], "OP", "row_number"))
pares5.append(("Estado de la OP", "Marcar OP publicada"))
n5 = [
    nota("n5", [-40, -420], "## 5 · Publicar OP aprobada\nCada 5 minutos busca en la pestaña OP una fila que Pauta pasó a **Aprobada** (después de corregir la pestaña Borradores). Publica esa OP igual que el flujo 1: versión, tareas por área y aviso a cada jefe. Si faltan datos, la devuelve a *Por revisar* y avisa a Pauta.", 480, 220),
    node("s5", "Cada 5 minutos", "n8n-nodes-base.scheduleTrigger", 1.2, [0, 0], {"rule": {"interval": [{"field": "minutes", "minutesInterval": 5}]}}),
    codigo("cf5", "Configuración", [180, 0], "configuracion.js"),
    leer("l5o", "Leer OP", [360, 0], "OP"),
    leer("l5b", "Leer borradores", [540, 0], "Borradores"),
    {**codigo("v5", "Validar extracción", [720, 0], "aprobada.js"), "executeOnce": True},
    si("i5", "¿Datos completos?", [900, 0], "={{ $json.ok }}"),
    codigo("e5", "Devolver a Por revisar", [1100, 260], "estado_op.js"),
    actualizar("u6", "Actualizar OP", [1320, 260], "OP", "row_number"),
    correo("m5", "Avisar a Pauta", [1540, 260], "={{ $('Configuración').first().json.cfg.correoPauta }}",
           "=No se pudo publicar {{ $('Validar extracción').first().json.archivo }}", "={{ $('Devolver a Por revisar').first().json.mensaje }}"),
] + pub5
c5 = conecta([("Cada 5 minutos", "Configuración"), ("Configuración", "Leer OP"), ("Leer OP", "Leer borradores"),
              ("Leer borradores", "Validar extracción"), ("Validar extracción", "¿Datos completos?"),
              ("¿Datos completos?", "Leer líneas anteriores", 0), ("¿Datos completos?", "Devolver a Por revisar", 1),
              ("Devolver a Por revisar", "Actualizar OP"), ("Actualizar OP", "Avisar a Pauta")] + pares5)
flujo5 = {"name": "Radiopolis · 5 Publicar OP aprobada", "nodes": n5, "connections": c5, "active": False,
          "settings": {"executionOrder": "v1", "timezone": "America/Bogota"}, "pinData": {}}

# ---------------- Flujo 6: reiniciar la demo ----------------
n6 = [
    nota("n6", [-40, -360], "## 6 · Reiniciar la demo\nEl botón **Reiniciar demo** del Tablero abre una página de confirmación (enlace firmado). Al confirmar, vacía las pestañas de datos (OP, Lineas, Tareas, Confirmaciones, Borradores, Notas; deja los encabezados) y copia los PDF de la carpeta **Muestras demo** a **OP entrantes**, uno cada minuto y medio y primero las versiones 1, para que el flujo 1 los procese en orden. Al final deja avance de ejemplo (confirmaciones, responsables, fechas, tareas hechas y notas). Usuarios, Reglas y Catalogo no se tocan. Solo para el prototipo.", 520, 220),
    node("w6", "Abrir reinicio", "n8n-nodes-base.webhook", 2, [0, -80],
         {"httpMethod": "GET", "path": "radiopolis-reiniciar", "responseMode": "responseNode", "options": {}}, extra={"webhookId": "radiopolis-reiniciar-get"}),
    node("w7", "Confirmar reinicio", "n8n-nodes-base.webhook", 2, [0, 120],
         {"httpMethod": "POST", "path": "radiopolis-reiniciar", "responseMode": "responseNode", "options": {}}, extra={"webhookId": "radiopolis-reiniciar-post"}),
    codigo("cf6", "Configuración", [220, 0], "configuracion.js"),
    codigo("k6", "Validar y armar página", [440, 0], "reiniciar.js"),
    node("o6", "Responder", "n8n-nodes-base.respondToWebhook", 1.1, [660, 0], {
        "respondWith": "text", "responseBody": "={{ $json.html }}",
        "options": {"responseCode": "={{ $json.codigo }}", "responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}}),
    si("i6", "¿Reiniciar?", [880, 0], "={{ $('Validar y armar página').first().json.accion === 'reiniciar' }}"),
]
x, prev, pares6 = 1100, "¿Reiniciar?", [("Abrir reinicio", "Configuración"), ("Confirmar reinicio", "Configuración"),
    ("Configuración", "Validar y armar página"), ("Validar y armar página", "Responder"), ("Responder", "¿Reiniciar?")]
for i, pes in enumerate(["OP", "Lineas", "Tareas", "Confirmaciones", "Borradores", "Notas"]):
    nombre = f"Vaciar {pes}"
    n6.append(node(f"v6{i}", nombre, "n8n-nodes-base.googleSheets", 4.5, [x, 0],
        {"operation": "clear", "documentId": SHEET, "sheetName": hoja(pes), "clear": "wholeSheet", "keepFirstRow": True},
        CRED_SHEETS, {"executeOnce": True}))
    pares6.append((prev, nombre) if i else (prev, nombre, 0))
    prev, x = nombre, x + 200
n6 += [
    node("s6", "PDF de muestra", "n8n-nodes-base.googleDrive", 3, [x, 0], {
        "resource": "fileFolder", "searchMethod": "query", "returnAll": True,
        "queryString": "'REEMPLAZAR_ID_CARPETA_MUESTRAS' in parents and trashed = false and mimeType = 'application/pdf'",
        "filter": {}, "options": {"fields": ["id", "name"]}}, CRED_DRIVE, {"executeOnce": True}),
    # Primero las versiones 1 y después las siguientes, para que OP90001 v2 llegue como cambio de versión.
    node("o7", "Ordenar", "n8n-nodes-base.code", 2, [x + 200, 0], {"jsCode":
        "const v = n => Number((String(n).match(/-v(\\d+)/i) || [0, 1])[1]);\n"
        "return $input.all().sort((a, b) => v(a.json.name) - v(b.json.name) || a.json.name.localeCompare(b.json.name));"}),
    node("b6", "Uno por uno", "n8n-nodes-base.splitInBatches", 3, [x + 400, 0], {"batchSize": 1, "options": {}}),
    node("c6", "Copiar a OP entrantes", "n8n-nodes-base.googleDrive", 3, [x + 620, 100], {
        "operation": "copy", "fileId": {"__rl": True, "mode": "id", "value": "={{ $json.id }}"}, "name": "={{ $json.name }}",
        "sameFolder": False, "driveId": {"__rl": True, "mode": "list", "value": "My Drive"},
        "folderId": {"__rl": True, "mode": "id", "value": "REEMPLAZAR_ID_CARPETA_OP_ENTRANTES"}, "options": {}}, CRED_DRIVE),
    # El flujo 1 revisa la carpeta cada minuto y procesa un PDF por ejecución: se deja uno por minuto y medio.
    node("e6", "Esperar 90 s", "n8n-nodes-base.wait", 1.1, [x + 840, 100], {"resume": "timeInterval", "amount": 90, "unit": "seconds"}, extra={"webhookId": "radiopolis-reiniciar-espera"}),
]
# Cuando terminan las copias: se espera a que el flujo 1 procese la última OP y se deja avance de ejemplo
# (confirmaciones, responsables, fechas, tareas hechas y notas) para que se vean todos los casos.
n6 += [
    node("e7", "Esperar 3 min", "n8n-nodes-base.wait", 1.1, [x + 620, -160], {"resume": "timeInterval", "amount": 3, "unit": "minutes"},
         extra={"webhookId": "radiopolis-reiniciar-espera-2"}),
    leer("d6t", "Leer tareas", [x + 840, -160], "Tareas"),
    leer("d6u", "Leer usuarios", [x + 1060, -160], "Usuarios"),
    {**codigo("d6", "Datos de ejemplo", [x + 1280, -160], "datos_demo.js"), "executeOnce": True},
    node("d6a", "Filas: tareas", "n8n-nodes-base.code", 2, [x + 1500, -320], {"jsCode": "return $json.tareas.map(json => ({ json }));"}),
    actualizar("d6b", "Actualizar tareas", [x + 1720, -320], "Tareas", "id"),
    node("d6c", "Filas: confirmaciones", "n8n-nodes-base.code", 2, [x + 1500, -160], {"jsCode": "return $json.confirmaciones.map(json => ({ json }));"}),
    agregar("d6d", "Guardar confirmaciones", [x + 1720, -160], "Confirmaciones"),
    node("d6e", "Filas: notas", "n8n-nodes-base.code", 2, [x + 1500, 0], {"jsCode": "return $json.notas.map(json => ({ json }));"}),
    agregar("d6f", "Guardar notas", [x + 1720, 0], "Notas"),
]
pares6 += [(prev, "PDF de muestra"), ("PDF de muestra", "Ordenar"), ("Ordenar", "Uno por uno"),
           ("Uno por uno", "Copiar a OP entrantes", 1), ("Copiar a OP entrantes", "Esperar 90 s"), ("Esperar 90 s", "Uno por uno"),
           ("Uno por uno", "Esperar 3 min", 0), ("Esperar 3 min", "Leer tareas"), ("Leer tareas", "Leer usuarios"),
           ("Leer usuarios", "Datos de ejemplo"), ("Datos de ejemplo", "Filas: tareas"), ("Filas: tareas", "Actualizar tareas"),
           ("Datos de ejemplo", "Filas: confirmaciones"), ("Filas: confirmaciones", "Guardar confirmaciones"),
           ("Datos de ejemplo", "Filas: notas"), ("Filas: notas", "Guardar notas")]
flujo6 = {"name": "Radiopolis · 6 Reiniciar demo", "nodes": n6, "connections": conecta(pares6), "active": False,
          "settings": {"executionOrder": "v1", "timezone": "America/Bogota"}, "pinData": {}}

FLUJOS = [("01-ingesta-op.json", flujo1), ("02-recibido.json", flujo2), ("03-tareas.json", flujo3),
          ("04-revision-diaria.json", flujo4), ("05-aprobar-op.json", flujo5),
          ("06-reiniciar-demo.json", flujo6)]

# Copias configuradas (opcional): python scripts/generar_n8n.py n8n n8n/local/config.json
# Reemplaza los REEMPLAZAR_* y los id de credenciales; se escriben en n8n/local/ (no se sube a git).
destino, reemplazos, creds = OUT, {}, {}
if len(sys.argv) > 2:
    conf = json.load(open(sys.argv[2], encoding="utf-8"))
    destino, reemplazos, creds = os.path.join(OUT, "local"), conf["reemplazos"], conf["credenciales"]
for nombre, f in FLUJOS:
    for nd in f["nodes"]:
        for k, cr in nd.get("credentials", {}).items():
            if k in creds: cr["id"] = creds[k]
    texto = json.dumps(f, ensure_ascii=False, indent=2)
    for a, b in reemplazos.items():
        texto = texto.replace(a, b)
    with open(os.path.join(destino, nombre), "w", encoding="utf-8") as fh:
        fh.write(texto)
print("ok")
