"""Genera un cuaderno desde un archivo JSON local. No publica ni llama a IA."""
import argparse
import json
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Image,
                                Table, TableStyle, PageBreak, KeepTogether)
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parent
DEFAULT_LOGO = ROOT.parent / 'public' / 'logo192.png'


def path_from(base, path):
    p = Path(path)
    return p if p.is_absolute() else (base / p).resolve()


def register_fonts(style, base):
    regular = path_from(base, style.get('fuente', 'C:/Windows/Fonts/comic.ttf'))
    bold = path_from(base, style.get('fuente_negrita', 'C:/Windows/Fonts/comicbd.ttf'))
    pdfmetrics.registerFont(TTFont('TallerRegular', str(regular)))
    pdfmetrics.registerFont(TTFont('TallerBold', str(bold)))
    pdfmetrics.registerFontFamily('TallerRegular', normal='TallerRegular', bold='TallerBold')


def ptext(text):
    return escape(str(text)).replace('\n', '<br/>')


def scaled_image(path, max_w, max_h):
    reader = ImageReader(str(path))
    w, h = reader.getSize()
    scale = min(max_w / w, max_h / h)
    return Image(str(path), width=w * scale, height=h * scale)


def generate(config_path, output_path):
    config_path = Path(config_path).resolve()
    base = config_path.parent
    data = json.loads(config_path.read_text(encoding='utf-8'))
    style = data.get('estilo', {})
    register_fonts(style, base)
    main = colors.HexColor(style.get('color_principal', '#087f8c'))
    ink = colors.HexColor(style.get('color_texto', '#193b4d'))
    line = colors.HexColor(style.get('color_lineas', '#98c4cb'))
    margin = float(style.get('margen_mm', 10)) * mm
    size = float(style.get('tamano_texto', 12))
    logo = path_from(base, style['logo']) if style.get('logo') else DEFAULT_LOGO
    footer = style.get('pie', 'Material gratuito de webdelmaestro.com. Prohibida su venta.')
    page_title = data['titulo']
    page_style = ParagraphStyle('body', fontName='TallerRegular', fontSize=size,
                                leading=size * 1.35, textColor=ink, spaceAfter=5 * mm)
    heading_style = ParagraphStyle('heading', parent=page_style, fontName='TallerBold',
                                   fontSize=size + 2, leading=(size + 2) * 1.3,
                                   textColor=main, spaceAfter=4 * mm)
    cover_title = ParagraphStyle('cover', parent=heading_style, fontSize=23, leading=30,
                                 alignment=TA_CENTER, spaceAfter=7 * mm)
    cover_subtitle = ParagraphStyle('coversub', parent=page_style, fontSize=15, leading=21,
                                    alignment=TA_CENTER, spaceAfter=5 * mm)
    note_style = ParagraphStyle('note', parent=page_style, fontSize=9, leading=12)
    page_width, page_height = (210 * mm, 297 * mm)
    doc = SimpleDocTemplate(str(output_path), pagesize=(page_width, page_height),
                            leftMargin=margin, rightMargin=margin, topMargin=43 * mm,
                            bottomMargin=17 * mm, title=page_title, author='Web del Maestro')
    available = page_width - 2 * margin

    def background(c, document):
        c.saveState()
        if document.page > 1:
            c.drawImage(str(logo), margin, page_height - 19 * mm, width=11 * mm,
                        height=11 * mm, preserveAspectRatio=True, mask='auto')
            c.setFillColor(main); c.setFont('TallerBold', 8)
            c.drawString(margin + 14 * mm, page_height - 10 * mm, 'WEB DEL MAESTRO')
            c.setFillColor(ink); c.setFont('TallerBold', 11)
            header = data['paginas'][document.page - 2].get('encabezado', page_title)
            c.drawString(margin + 14 * mm, page_height - 16 * mm, header)
            c.setStrokeColor(main); c.line(margin, page_height - 21 * mm, page_width - margin, page_height - 21 * mm)
            c.setFont('TallerRegular', 9)
            c.drawString(margin, page_height - 29 * mm, 'Nombre: ______________________________')
            c.drawRightString(page_width - margin, page_height - 29 * mm, 'Fecha: ______________')
        c.setStrokeColor(line); c.line(margin, 12 * mm, page_width - margin, 12 * mm)
        c.setFillColor(ink); c.setFont('TallerRegular', 7.5)
        c.drawString(margin, 7 * mm, footer)
        c.restoreState()

    story = [Spacer(1, 5 * mm), scaled_image(logo, 25 * mm, 25 * mm), Spacer(1, 7 * mm),
             Paragraph('WEB DEL MAESTRO', cover_subtitle),
             Paragraph(ptext(page_title), cover_title),
             Paragraph(ptext(data['categoria']), cover_subtitle)]
    cover_image = data.get('imagen_portada')
    if cover_image:
        story.extend([Spacer(1, 7 * mm), scaled_image(path_from(base, cover_image), available * .7, 90 * mm)])
    if data.get('subtitulo'):
        story.extend([Spacer(1, 8 * mm), Paragraph(ptext(data['subtitulo']), cover_subtitle)])
    story.append(PageBreak())

    def block(item):
        kind = item['tipo']
        content = []
        if item.get('titulo'):
            content.append(Paragraph(ptext(item['titulo']), heading_style))
        if item.get('instruccion'):
            content.append(Paragraph(ptext(item['instruccion']), page_style))
        if kind == 'texto':
            content.append(Paragraph(ptext(item.get('texto', '')), page_style))
        elif kind == 'lineas':
            rows = int(item.get('cantidad', 3))
            table = Table([[''] for _ in range(rows)], colWidths=[available], rowHeights=12 * mm)
            table.setStyle(TableStyle([('LINEBELOW', (0, 0), (-1, -1), .6, line)]))
            content.append(table)
        elif kind == 'casillas':
            cells = item['elementos']
            cells = [Paragraph(ptext(v) if v is not None else '&#160;',
                               ParagraphStyle('cell', parent=page_style, alignment=TA_CENTER, spaceAfter=0)) for v in cells]
            table = Table([cells], colWidths=[available / len(cells)] * len(cells), rowHeights=16 * mm)
            table.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), .8, line),
                                       ('VALIGN', (0, 0), (-1, -1), 'MIDDLE')]))
            content.append(table)
        elif kind == 'opciones':
            for choice in item['elementos']:
                content.append(Paragraph('&#9633;  ' + ptext(choice), page_style))
        elif kind == 'dibujo':
            height = float(item.get('alto_mm', 45)) * mm
            table = Table([['']], colWidths=[available], rowHeights=[height])
            table.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 1, line)]))
            content.append(table)
        elif kind == 'imagen':
            content.append(scaled_image(path_from(base, item['archivo']), available,
                                        float(item.get('alto_mm', 32)) * mm))
        else:
            raise ValueError('Tipo de actividad no reconocido: ' + kind)
        content.append(Spacer(1, float(item.get('espacio_mm', 5)) * mm))
        return KeepTogether(content)

    for i, page in enumerate(data['paginas']):
        if page.get('titulo'):
            story.append(Paragraph(ptext(page['titulo']), heading_style))
        for item in page['actividades']:
            story.append(block(item))
        if i < len(data['paginas']) - 1:
            story.append(PageBreak())
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    doc.build(story, onFirstPage=background, onLaterPages=background)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Generar un cuaderno PDF desde JSON')
    parser.add_argument('contenido', help='Ruta al archivo JSON')
    parser.add_argument('salida', help='Ruta del PDF resultante')
    args = parser.parse_args()
    generate(args.contenido, args.salida)
