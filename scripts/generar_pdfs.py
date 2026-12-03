"""Genera los PDF ficticios del prototipo con el mismo formato de las OP de ejemplo.

Uso (desde la raíz del repo):
    python -m venv .venv && .venv/Scripts/pip install reportlab
    .venv/Scripts/python scripts/generar_pdfs.py

Todos los datos son ficticios. Salida: prototipo/public/docs/
"""
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

SALIDA = Path(__file__).resolve().parent.parent / "prototipo" / "public" / "docs"
AVISO = "DOCUMENTO DE EJEMPLO PARA PRUEBA TÉCNICA. TODOS LOS DATOS SON FICTICIOS."
GRIS = colors.HexColor("#eeeeee")
BORDE = colors.HexColor("#bbbbbb")
P = ParagraphStyle("p", fontName="Helvetica", fontSize=7.5, leading=9)
PB = ParagraphStyle("pb", parent=P, fontName="Helvetica-Bold")


def pesos(n):
    return "$ " + f"{round(n):,}".replace(",", ".")


def encabezado(titulo_der):
    t = Table([[Paragraph("<b>RADIOPOLIS</b>", ParagraphStyle("h", fontName="Helvetica-Bold", fontSize=15)),
                Paragraph(f'<font color="#b00000"><b>{AVISO}</b></font>', ParagraphStyle("a", fontSize=8, alignment=1)),
                Paragraph(f"<b>{titulo_der}</b>", ParagraphStyle("o", fontName="Helvetica-Bold", fontSize=12, alignment=2))]],
              colWidths=[60 * mm, 130 * mm, 60 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    return t


def grilla(pares):
    """pares: lista de filas, cada fila con 3 parejas (etiqueta, valor)."""
    filas = [[c for par in fila for c in (Paragraph(f"<b>{par[0]}</b>", P), Paragraph(str(par[1]), P))] for fila in pares]
    t = Table(filas, colWidths=[28 * mm, 62 * mm, 28 * mm, 36 * mm, 30 * mm, 66 * mm])
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.4, BORDE), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    return t


def tabla(cab, filas, anchos, num_desde=None):
    datos = [[Paragraph(f"<b>{c}</b>", P) for c in cab]] + [[Paragraph(str(c), P) for c in f] for f in filas]
    t = Table(datos, colWidths=[a * mm for a in anchos], repeatRows=1)
    estilo = [("GRID", (0, 0), (-1, -1), 0.4, BORDE), ("BACKGROUND", (0, 0), (-1, 0), GRIS),
              ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]
    t.setStyle(TableStyle(estilo))
    return t


def totales(filas):
    t = Table([[Paragraph(f"<b>{a}</b>", P), Paragraph(f"<b>{b}</b>", P), Paragraph(f"<b>{c}</b>", P)] for a, b, c in filas],
              colWidths=[35 * mm, 40 * mm, 30 * mm], hAlign="RIGHT")
    return t


def guardar(nombre, elementos):
    SALIDA.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(SALIDA / nombre), pagesize=landscape(letter), leftMargin=14 * mm, rightMargin=14 * mm,
                            topMargin=14 * mm, bottomMargin=14 * mm, title=nombre, author="Prototipo Radiopolis (ficticio)")
    doc.build(elementos)
    print("OK", nombre)


# ---------- Órdenes de pauta ----------
def op(o):
    filas, sub_bruto, sub_neto = [], 0, 0
    for medio, prog, formato, dur, cant, tarifa, dcto, vol in o["lineas"]:
        total = tarifa * cant
        bruto = total * (1 - dcto)
        neto = bruto * (1 - vol)
        sub_bruto += bruto
        sub_neto += neto
        filas.append([medio, prog, formato, dur or "-", f"{cant:,}".replace(",", "."), pesos(tarifa), pesos(total),
                      f"{dcto * 100:.2f}%", pesos(bruto), f"{vol * 100:.0f}%", pesos(neto)])
    imp = sub_bruto * 0.19
    el = [encabezado(f"ORDEN No. {o['numero']}"), Spacer(1, 4 * mm),
          grilla([[("CIUDAD", o["ciudad"]), ("FECHA", o["fecha"]), ("ORDEN CLIENTE No.", o["orden_cliente"])],
                  [("AGENCIA", o["agencia"]), ("TIPO PROPUESTA", "NORMAL"), ("NIT.", o["nit"])],
                  [("ANUNCIANTE", o["anunciante"]), ("PERIODO DESDE", o["desde"]), ("MES FACTURADO", o["mes"])],
                  [("PRODUCTO", o["producto"]), ("PERIODO HASTA", o["hasta"]), ("ELABORADO POR", "Analista de Pauta")],
                  [("ASIGNADO A", o["ejecutivo"]), ("GRUPO DE VENTA", o["grupo"]), ("CeCO", "GENERAL")]]),
          Spacer(1, 4 * mm),
          tabla(["EMISORA / PRODUCTO", "PROGRAMA / SECCIÓN", "FORMATO", "DUR.", "CANT.", "TARIFA", "VALOR TOTAL",
                 "DCTO %", "VALOR BRUTO", "VOL AGEN", "VALOR NETO"], filas,
                [28, 30, 28, 12, 13, 24, 26, 16, 25, 14, 27]),
          Spacer(1, 2 * mm),
          totales([("SUB - TOTAL", pesos(sub_bruto), pesos(sub_neto)), ("IMPUESTOS", pesos(imp), ""), ("TOTAL", pesos(sub_bruto + imp), "")]),
          Spacer(1, 5 * mm), Paragraph("<b>OBSERVACIONES:</b>", P)]
    el += [Paragraph(x, P) for x in o["obs"]]
    el += [Spacer(1, 4 * mm), Paragraph("<b>APROBACIONES:</b> DIRECTOR MEDIOS - GERENTE COMERCIAL - DIRECTORA COMERCIAL", P)]
    guardar(f"{o['numero']}-v{o['version']}.pdf", el)


FESTIVAL = "Evento: Festival Gastronómico de Ejemplo, 12 al 14 de marzo de 2027, Parque Central de Ejemplo."
BASE = dict(ciudad="BOGOTA", mes="Marzo", grupo="Bogota")

OPS = [
    dict(BASE, numero="OP90001", version=1, fecha="2027-03-05", orden_cliente="55001-1", agencia="AGENCIA EJEMPLO DE MEDIOS SAS",
         nit="900000000", anunciante="BEBIDAS FICTICIAS DEL VALLE SAS", producto="FESTIVAL GASTRONÓMICO DE EJEMPLO",
         desde="2027-03-01", hasta="2027-03-14", ejecutivo="Ejecutivo Comercial 1",
         lineas=[("EMISORA A FM", "MUSICAL", "PROMO", None, 60, 400000, .9, .1),
                 ("EMISORA B FM", "MUSICAL", "PROMO", None, 60, 380000, .9, .1),
                 ("EMISORA A FM", "PROGRAMA DE LA MAÑANA", "MENCION", 20, 20, 900000, .88, .1),
                 ("EMISORA B FM", "MUSICAL", "CUÑA", 30, 40, 650000, .9, .1),
                 ("MARCA DIGITAL", "REDES SOCIALES", "REEL", None, 1, 3000000, .4, .15),
                 ("MARCA DIGITAL", "BTL", "EVENTO BTL", None, 1, 30000000, 0, .1)],
         obs=[FESTIVAL, "05 MAR versión inicial de la propuesta PW90001."]),
    dict(numero="OP90010", version=1, fecha="2027-03-01", orden_cliente="991-2", agencia="AGENCIA EJEMPLO DE MEDIOS SAS",
         nit="900000000", anunciante="TELEFONÍA INVENTADA SAS", producto="CONCIERTO PARQUE NORTE DE EJEMPLO",
         desde="2027-03-01", hasta="2027-03-20", ejecutivo="Ejecutivo Comercial 3", ciudad="MEDELLIN", mes="Marzo", grupo="Medellin",
         lineas=[("EMISORA A FM", "MUSICAL", "CUÑA", 30, 80, 650000, .9, .1),
                 ("MARCA DIGITAL", "BTL", "EVENTO BTL", None, 1, 25000000, 0, .1)],
         obs=["Evento: Concierto Parque Norte de Ejemplo, 20 de marzo de 2027, Parque Norte de Ejemplo.", "Patrocinador principal.",
              "01 MAR legalización de la propuesta PW90010 con aprobación del cliente para facturación."]),
    dict(numero="OP90020", version=1, fecha="2027-03-08", orden_cliente="4410-1", agencia="CENTRAL DE MEDIOS INVENTADA LTDA",
         nit="900000001", anunciante="BANCO IMAGINARIO SA", producto="FERIA UNIVERSITARIA DE EJEMPLO",
         desde="2027-03-20", hasta="2027-04-03", ejecutivo="Ejecutivo Comercial 1", ciudad="CALI", mes="Marzo", grupo="Cali",
         lineas=[("MARCA DIGITAL", "REDES SOCIALES", "REEL", None, 3, 3000000, .4, .15)],
         obs=["Evento: Feria Universitaria de Ejemplo, 2 y 3 de abril de 2027, Campus de Ejemplo.",
              "08 MAR legalización de la propuesta PW90020 con aprobación del cliente para facturación."]),
    # OP nueva: la que se usa en "Cargar OP"
    dict(numero="OP90003", version=1, fecha="2027-03-11", orden_cliente="3305-1", agencia="AGENCIA EJEMPLO DE MEDIOS SAS",
         nit="900000000", anunciante="ALIMENTOS INVENTADOS SAS", producto="FERIA UNIVERSITARIA DE EJEMPLO",
         desde="2027-03-20", hasta="2027-04-03", ejecutivo="Ejecutivo Comercial 2", ciudad="CALI", mes="Marzo", grupo="Cali",
         lineas=[("EMISORA B FM", "MUSICAL", "PROMO", None, 40, 380000, .9, .1),
                 ("MARCA DIGITAL", "TIKTOK", "VIDEO", None, 1, 3600000, .4, .15),
                 ("MARCA DIGITAL", "BTL", "EVENTO BTL", None, 1, 15000000, 0, .1)],
         obs=["Evento: Feria Universitaria de Ejemplo, 2 y 3 de abril de 2027, Campus de Ejemplo.", "Segundo patrocinador del evento.",
              "11 MAR legalización de la propuesta PW90003 con aprobación del cliente para facturación."]),
]


# ---------- Cotizaciones BTL ----------
def cotizacion(c):
    filas, total = [], 0
    for i, (desc, area, cant, unidad, vu) in enumerate(c["items"], 1):
        total += cant * vu
        filas.append([i, desc, cant, unidad, pesos(vu), pesos(cant * vu), area])
    el = [encabezado(f"COTIZACIÓN BTL No. {c['numero']}"), Spacer(1, 4 * mm),
          grilla([[("EVENTO", c["evento"]), ("FECHA", c["fecha"]), ("VIGENCIA", "15 días")],
                  [("CLIENTE(S)", c["clientes"]), ("LUGAR", c["lugar"]), ("ELABORADO POR", "Productor BTL")],
                  [("FECHAS EVENTO", c["fechas"]), ("MONTAJE", c["montaje"]), ("CIUDAD", c["ciudad"])]]),
          Spacer(1, 4 * mm),
          tabla(["#", "DESCRIPCIÓN", "CANT.", "UNIDAD", "VALOR UNITARIO", "VALOR TOTAL", "ÁREA RESPONSABLE"], filas,
                [8, 98, 14, 20, 30, 30, 50]),
          Spacer(1, 2 * mm),
          totales([("COSTO PRODUCCIÓN", pesos(total), ""), ("IMPUESTOS", pesos(total * .19), ""), ("TOTAL", pesos(total * 1.19), "")]),
          Spacer(1, 5 * mm), Paragraph("<b>OBSERVACIONES:</b>", P)]
    el += [Paragraph(x, P) for x in c["obs"]]
    el += [Spacer(1, 4 * mm), Paragraph("<b>APROBACIONES:</b> COORDINADOR BTL - DIRECTORA COMERCIAL", P)]
    guardar(f"{c['numero']}.pdf", el)


COTIZACIONES = [
    dict(numero="COT-BTL-301", fecha="2027-03-02", evento="Festival Gastronómico de Ejemplo",
         clientes="Bebidas Ficticias del Valle SAS / Electrodomésticos Imaginarios SAS", lugar="Parque Central de Ejemplo",
         fechas="12 al 14 de marzo de 2027", montaje="11 mar desde las 14:00", ciudad="Bogotá",
         items=[("Tarima 8×6 m con techo", "Técnica · BTL", 1, "unidad", 6500000),
                ("Sonido e iluminación para tarima (según rider)", "Técnica", 3, "día", 2800000),
                ("Stand de marca 3×3 m — Bebidas Ficticias", "BTL", 1, "unidad", 3200000),
                ("Stand de marca 3×3 m — Electrodomésticos Imaginarios", "BTL", 1, "unidad", 3200000),
                ("Punto de conexión a internet para transmisión en vivo", "Técnica · Digital", 1, "servicio", 900000),
                ("Impulsadores (4) y coordinador (1)", "BTL", 3, "día", 1500000),
                ("Entrega de muestras de bebida", "BTL", 3000, "unidad", 450)],
         obs=["Incluye transporte y montaje. Desmontaje el 15 de marzo antes de las 10:00.",
              "Rider técnico de la tarima se entrega a Técnica 48 horas antes del montaje."]),
    dict(numero="COT-BTL-310", fecha="2027-02-25", evento="Concierto Parque Norte de Ejemplo", clientes="Telefonía Inventada SAS",
         lugar="Parque Norte de Ejemplo", fechas="20 de marzo de 2027", montaje="20 mar desde las 08:00", ciudad="Medellín",
         items=[("Carpa 6×3 m con branding", "BTL", 1, "unidad", 4200000),
                ("Pantalla LED 3×2 m", "Técnica", 1, "día", 3800000),
                ("Impulsadores", "BTL", 6, "persona", 250000)],
         obs=["Activación en la entrada del concierto de 16:00 a 23:00."]),
]


# ---------- Órdenes del cliente ----------
def orden_cliente(o):
    filas = [[i, r, a] for i, (r, a) in enumerate(o["items"], 1)]
    el = [encabezado(f"ORDEN DEL CLIENTE No. {o['numero']}"), Spacer(1, 4 * mm),
          grilla([[("AGENCIA", o["agencia"]), ("FECHA", o["fecha"]), ("OP RELACIONADA", o["op"])],
                  [("ANUNCIANTE", o["anunciante"]), ("EVENTO", o["evento"]), ("CONTACTO", "Ejecutivo de cuenta (agencia)")]]),
          Spacer(1, 4 * mm), Paragraph("<b>REQUERIMIENTOS DEL CLIENTE PARA EL PATROCINIO</b>", P), Spacer(1, 2 * mm),
          tabla(["#", "REQUERIMIENTO", "ÁREAS RADIOPOLIS"], filas, [10, 170, 70]),
          Spacer(1, 5 * mm), Paragraph("<b>OBSERVACIONES:</b>", P)]
    el += [Paragraph(x, P) for x in o["obs"]]
    el += [Spacer(1, 4 * mm), Paragraph("<b>FIRMA:</b> DIRECTOR DE CUENTA - AGENCIA", P)]
    guardar(f"OC-{o['numero']}.pdf", el)


ORDENES = [
    dict(numero="55001-1", fecha="2027-03-04", op="OP90001", agencia="AGENCIA EJEMPLO DE MEDIOS SAS",
         anunciante="BEBIDAS FICTICIAS DEL VALLE SAS", evento="Festival Gastronómico de Ejemplo",
         items=[("Logo en tarima y en piezas digitales del festival", "BTL · Digital"),
                ("Mención del patrocinador en cada presentación en tarima", "Radio · BTL"),
                ("Transmisión en vivo el sábado 13 a las 17:00", "Digital · Técnica"),
                ("Informe con fotos y métricas al cierre", "Digital · Comercial")],
         obs=["Las piezas gráficas las entrega la agencia el 9 de marzo."]),
    dict(numero="7720-3", fecha="2027-03-10", op="OP90002", agencia="CENTRAL DE MEDIOS INVENTADA LTDA",
         anunciante="ELECTRODOMÉSTICOS IMAGINARIOS SAS", evento="Festival Gastronómico de Ejemplo",
         items=[("Stand con exhibición de 6 productos y punto eléctrico", "BTL · Técnica"),
                ("Video de TikTok grabado en el stand el viernes 12", "Digital"),
                ("Mensaje masivo a comunidades de WhatsApp el jueves 11", "Digital")],
         obs=["Orden enviada un día antes del evento."]),
]

if __name__ == "__main__":
    for o in OPS:
        op(o)
    for c in COTIZACIONES:
        cotizacion(c)
    for o in ORDENES:
        orden_cliente(o)
