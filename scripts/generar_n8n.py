import json, os, sys

OUT = sys.argv[1]

SHEET = {"__rl": True, "mode": "id", "value": "REEMPLAZAR_ID_DE_LA_HOJA"}
def hoja(nombre): return {"__rl": True, "mode": "name", "value": nombre}
CRED_SHEETS = {"googleSheetsOAuth2Api": {"id": "", "name": "Google Sheets Radiopolis"}}
CRED_DRIVE = {"googleDriveOAuth2Api": {"id": "", "name": "Google Drive Radiopolis"}}
CRED_GMAIL = {"gmailOAuth2": {"id": "", "name": "Gmail Radiopolis"}}

def code(path):
    return open(os.path.join(OUT, 'codigo', path), encoding='utf-8').read()

def node(nid, name, typ, ver, pos, params, cred=None, extra=None):
    n = {"id": nid, "name": name, "type": typ, "typeVersion": ver, "position": pos, "parameters": params}
    if cred: n["credentials"] = cred
    if extra: n.update(extra)
    return n

def nota(nid, pos, texto, w=380, h=260):
    return node(nid, f"Nota {nid}", "n8n-nodes-base.stickyNote", 1, pos, {"content": texto, "width": w, "height": h})

def leer(nid, name, pos, nombre):
    return node(nid, name, "n8n-nodes-base.googleSheets", 4.5, pos,
                {"operation": "read", "documentId": SHEET, "sheetName": hoja(nombre), "options": {}},
                CRED_SHEETS, {"alwaysOutputData": True, "executeOnce": True})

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

# ---------------- Flujo 1: ingesta de OP ----------------
n = [
    nota("n1", [-40, -360], "## 1 · Ingesta de OP\nUn PDF nuevo en la carpeta **OP entrantes** se lee con IA, se valida y, si todo cuadra, se guarda como versión nueva, se generan las tareas por área y se avisa **al jefe de cada área**, sin valores en pesos.\n\nSi algo no cuadra (sumas o un campo dudoso), la OP queda **Por revisar** y se avisa a Pauta. La IA nunca publica sola.\n\nAntes de usar: ver `n8n/README.md` (credenciales, ID de la hoja, carpeta y variables).", 520, 240),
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
        {"httpHeaderAuth": {"id": "", "name": "Gemini API (x-goog-api-key)"}}),
    codigo("v1", "Validar extracción", [1100, 0], "validar.js"),
    si("i1", "¿Cuadra y sin dudas?", [1320, 0], "={{ $json.ok }}"),
    # rama: por revisar
    codigo("r1", "Fila Por revisar", [1540, 220], "por_revisar.js"),
    agregar("r2", "Guardar OP por revisar", [1760, 220], "OP"),
    correo("r3", "Avisar a Pauta", [1980, 220], "={{ $('Configuración').first().json.cfg.correoPauta }}",
           "=Revisar {{ $('Validar extracción').first().json.numero }} antes de publicar",
           "={{ $('Fila Por revisar').first().json.mensaje }}", "text"),
    # rama: publicar
    leer("l1", "Leer líneas anteriores", [1540, -120], "Lineas"),
    leer("l2", "Leer reglas", [1760, -120], "Reglas"),
    leer("l3", "Leer catálogo", [1980, -120], "Catalogo"),
    leer("l4", "Leer usuarios", [2200, -120], "Usuarios"),
    codigo("f1", "Filas de líneas", [2420, -120], "filas_lineas.js"),
    agregar("g1", "Guardar líneas", [2640, -120], "Lineas"),
    codigo("c1", "Versionar y asignar", [2860, -120], "versionar.js"),
    codigo("f2", "Filas de tareas", [3080, -260], "filas_tareas.js"),
    agregar("g2", "Guardar tareas", [3300, -260], "Tareas"),
    {**codigo("o3", "Fila OP publicada", [3520, -260], "fila_op.js"), "executeOnce": True},
    agregar("g3", "Guardar OP publicada", [3740, -260], "OP"),
    si("i3", "¿El área tiene jefe?", [3080, 0], "={{ !!$json.correo }}"),
    correo("m1", "Aviso al jefe de cada área", [3300, -20], "={{ $json.correo }}", "={{ $json.asunto }}", "={{ $json.mensaje }}"),
    correo("m2", "Avisar a Pauta: área sin jefe", [3300, 160], "={{ $('Configuración').first().json.cfg.correoPauta }}",
           "={{ $json.area }} no tiene jefe activo", "=La OP {{ $json.numero }} (v{{ $json.version }}) le asigna tareas a {{ $json.area }}, pero el área no tiene jefe activo en la hoja Usuarios. Nadie recibió el aviso.", "text"),
]
c = conecta([
    ("PDF nuevo en OP entrantes", "Configuración"), ("Configuración", "Descargar PDF"), ("Descargar PDF", "Extraer texto"),
    ("Extraer texto", "Armar pedido a la IA"), ("Armar pedido a la IA", "IA: PDF a JSON"),
    ("IA: PDF a JSON", "Validar extracción"), ("Validar extracción", "¿Cuadra y sin dudas?"),
    ("¿Cuadra y sin dudas?", "Leer líneas anteriores", 0), ("¿Cuadra y sin dudas?", "Fila Por revisar", 1),
    ("Fila Por revisar", "Guardar OP por revisar"), ("Guardar OP por revisar", "Avisar a Pauta"),
    ("Leer líneas anteriores", "Leer reglas"), ("Leer reglas", "Leer catálogo"), ("Leer catálogo", "Leer usuarios"),
    ("Leer usuarios", "Filas de líneas"), ("Filas de líneas", "Guardar líneas"), ("Guardar líneas", "Versionar y asignar"),
    ("Versionar y asignar", "Filas de tareas"), ("Filas de tareas", "Guardar tareas"),
    ("Guardar tareas", "Fila OP publicada"), ("Fila OP publicada", "Guardar OP publicada"),
    ("Versionar y asignar", "¿El área tiene jefe?"),
    ("¿El área tiene jefe?", "Aviso al jefe de cada área", 0), ("¿El área tiene jefe?", "Avisar a Pauta: área sin jefe", 1),
])
flujo1 = {"name": "Radiopolis · 1 Ingesta de OP", "nodes": n, "connections": c, "active": False,
          "settings": {"executionOrder": "v1"}, "pinData": {}}

# ---------------- Flujo 2: recibido ----------------
n2 = [
    nota("n2", [-40, -320], "## 2 · Confirmar recibido\nEl botón **Recibido** del correo abre este webhook. Solo vale si el enlace está firmado (no se puede inventar ni editar) y si quien lo recibió **sigue siendo el jefe activo** de esa área según la hoja Usuarios. Queda en la hoja Acuses: área, OP, versión, quién y cuándo.", 480, 200),
    node("w1", "Clic en Recibido", "n8n-nodes-base.webhook", 2, [0, 0],
         {"httpMethod": "GET", "path": "radiopolis-recibido", "responseMode": "responseNode", "options": {}},
         extra={"webhookId": "radiopolis-recibido"}),
    codigo("cf2", "Configuración", [180, 160], "configuracion.js"),
    leer("u1", "Leer usuarios", [400, 0], "Usuarios"),
    codigo("k1", "Validar jefe y firma", [440, 0], "validar_recibido.js"),
    si("i2", "¿Es válido?", [660, 0], "={{ $json.valido }}"),
    agregar("a1", "Guardar acuse", [880, -100], "Acuses"),
    node("o1", "Responder: registrado", "n8n-nodes-base.respondToWebhook", 1.1, [1100, -100], {
        "respondWith": "text", "responseBody": "={{ $('Validar jefe y firma').first().json.html }}",
        "options": {"responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}}),
    node("o2", "Responder: no válido", "n8n-nodes-base.respondToWebhook", 1.1, [880, 120], {
        "respondWith": "text", "responseBody": "={{ $json.html }}",
        "options": {"responseCode": 403, "responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}}),
]
c2 = conecta([("Clic en Recibido", "Configuración"), ("Configuración", "Leer usuarios"), ("Leer usuarios", "Validar jefe y firma"),
              ("Validar jefe y firma", "¿Es válido?"), ("¿Es válido?", "Guardar acuse", 0),
              ("¿Es válido?", "Responder: no válido", 1), ("Guardar acuse", "Responder: registrado")])
flujo2 = {"name": "Radiopolis · 2 Confirmar recibido", "nodes": n2, "connections": c2, "active": False,
          "settings": {"executionOrder": "v1"}, "pinData": {}}

for nombre, f in [("01-ingesta-op.json", flujo1), ("02-recibido.json", flujo2)]:
    with open(os.path.join(OUT, nombre), "w", encoding="utf-8") as fh:
        json.dump(f, fh, ensure_ascii=False, indent=2)
print("ok")
