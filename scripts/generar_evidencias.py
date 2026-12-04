"""Genera las imágenes de evidencia ficticias (SVG) del prototipo.

Uso (desde la raíz del repo): python scripts/generar_evidencias.py
Salida: prototipo/public/evidencias/. Todos los datos son ficticios.
"""
from pathlib import Path

SALIDA = Path(__file__).resolve().parent.parent / "prototipo" / "public" / "evidencias"
AVISO = "EVIDENCIA FICTICIA · PRUEBA TÉCNICA"


def certificado(nombre, emisora, producto, total, emitidas):
    filas = "".join(
        f'<text x="60" y="{250 + i * 34}" font-size="18" fill="#334155">{d} mar 2027 · {producto} · {h}</text>'
        f'<text x="740" y="{250 + i * 34}" font-size="18" fill="#059669" text-anchor="end">Emitida ✓</text>'
        for i, (d, h) in enumerate([("1", "07:15"), ("2", "12:40"), ("4", "17:05"), ("6", "08:20"), ("8", "13:10"), ("10", "18:45")]))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
<rect width="800" height="560" fill="#fff"/><rect x="20" y="20" width="760" height="520" fill="none" stroke="#cbd5e1" stroke-width="2"/>
<text x="60" y="80" font-family="Helvetica" font-size="26" font-weight="700" fill="#0f172a">CERTIFICADO DE EMISIÓN</text>
<text x="60" y="112" font-family="Helvetica" font-size="18" fill="#475569">{emisora} · del 1 al 10 de marzo de 2027</text>
<text x="740" y="80" font-family="Helvetica" font-size="14" fill="#b00000" text-anchor="end">{AVISO}</text>
<text x="60" y="170" font-family="Helvetica" font-size="20" fill="#0f172a">Emitidas: <tspan font-weight="700">{emitidas} de {total}</tspan> {producto.lower()}s</text>
<line x1="60" y1="200" x2="740" y2="200" stroke="#e2e8f0"/>
<g font-family="Helvetica">{filas}</g>
<text x="60" y="500" font-family="Helvetica" font-size="14" fill="#94a3b8">Extracto del log de emisión. Generado por el sistema de automatización (ficticio).</text>
</svg>'''
    (SALIDA / nombre).write_text(svg, encoding="utf-8")


def captura(nombre, titulo, detalle):
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="560" height="800" viewBox="0 0 560 800">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs>
<rect width="560" height="800" fill="#0f172a"/><rect x="30" y="90" width="500" height="560" rx="18" fill="url(#g)"/>
<text x="280" y="60" font-family="Helvetica" font-size="16" fill="#fca5a5" text-anchor="middle">{AVISO}</text>
<text x="280" y="340" font-family="Helvetica" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">{titulo}</text>
<text x="280" y="390" font-family="Helvetica" font-size="20" fill="#e0e7ff" text-anchor="middle">{detalle}</text>
<circle cx="280" cy="480" r="40" fill="rgba(255,255,255,.25)"/><path d="M268 460 L300 480 L268 500 Z" fill="#fff"/>
<text x="50" y="700" font-family="Helvetica" font-size="20" fill="#fff">♥ 1.284   💬 96   ↗ 210</text>
<text x="50" y="740" font-family="Helvetica" font-size="16" fill="#94a3b8">Publicado el 8 mar 2027 · cuenta de la marca digital (ficticia)</text>
</svg>'''
    (SALIDA / nombre).write_text(svg, encoding="utf-8")


if __name__ == "__main__":
    SALIDA.mkdir(parents=True, exist_ok=True)
    certificado("cert-emision-a.svg", "EMISORA A FM", "PROMO", 60, 40)
    certificado("cert-emision-b.svg", "EMISORA B FM", "PROMO", 60, 36)
    certificado("cert-emision-c.svg", "EMISORA A FM", "CUÑA", 80, 30)
    captura("reel-1.svg", "Festival Gastronómico", "Reel 1 · Bebidas Ficticias del Valle")
    print("Listo:", ", ".join(p.name for p in SALIDA.iterdir()))
