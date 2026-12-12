"""Builds the downloadable PDFs in public/: the DFARS checklist and four alloy datasheets."""
import sys
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

OUT = sys.argv[1]
RED = colors.HexColor('#d63a37')
ss = getSampleStyleSheet()
H1 = ParagraphStyle('h1', parent=ss['Title'], alignment=0, fontSize=20, leading=24, spaceAfter=6)
KICK = ParagraphStyle('k', parent=ss['Normal'], textColor=RED, fontSize=8.5, leading=11, spaceAfter=4)
BODY = ParagraphStyle('b', parent=ss['Normal'], fontSize=10, leading=14, spaceAfter=8)
SMALL = ParagraphStyle('s', parent=ss['Normal'], fontSize=8, leading=10.5, textColor=colors.HexColor('#6b5a59'))
CELL = ParagraphStyle('c', parent=ss['Normal'], fontSize=9, leading=12)

def footer(c, d):
    c.saveState()
    c.setFont('Helvetica', 7.5)
    c.setFillColor(colors.HexColor('#6b5a59'))
    c.drawString(0.75 * inch, 0.5 * inch, 'Redoubt Fastener Co. · Chicago, IL · redoubtfastener.com')
    c.drawRightString(7.75 * inch, 0.5 * inch, 'Reference document — confirm values against the governing specification.')
    c.restoreState()

def table(rows, widths, header=True):
    data = [[Paragraph(str(x), CELL) for x in r] for r in rows]
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    style = [
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#e2d6d4')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]
    if header:
        style.append(('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#faf2f1')))
    t.setStyle(TableStyle(style))
    return t

def doc(path, story):
    d = SimpleDocTemplate(path, pagesize=letter, leftMargin=0.75 * inch, rightMargin=0.75 * inch,
                          topMargin=0.7 * inch, bottomMargin=0.8 * inch,
                          title=story[1].text if hasattr(story[1], 'text') else 'Redoubt', author='Redoubt Fastener Co.')
    d.build(story, onFirstPage=footer, onLaterPages=footer)

# DFARS checklist
clauses = [
    ('Berry Amendment / TAA restriction', '10 U.S.C. § 4862; DFARS 252.225-7012; FAR 52.225-5',
     'Covered textile, clothing and closure components are domestic when the end-product is Berry-covered; TAA governs designated-country end products.'),
    ('Qualified-source requirement', 'FAR 52.209-1 (qualification requirements) · QPL / QML for MIL-PRF items',
     'Where a part is on a qualified products list, it must come from a listed source — or the qualification must be complete before award.'),
    ('Specialty-metals clause', 'DFARS 252.225-7009',
     'Stainless, alloy and tool steel, titanium and certain nickel / cobalt alloys are melted or produced in the U.S. or a qualifying country.'),
    ('Buyer CAGE code disclosure', 'FAR 52.204-16 · FAR 52.204-7 (SAM.gov)',
     'Your CAGE code and UEI appear on the RFQ, PO and packing list so the lot links to the right registration record.'),
    ('Country-of-origin assertions', 'FAR 52.225-18 / DFARS 252.225-7000',
     'Country of origin is stated per line item on the quote and confirmed on the certificate of conformance.'),
]
story = [
    Paragraph('DEFENSE TEAM · ONE-PAGE CHECKLIST', KICK),
    Paragraph('DFARS compliance checklist', H1),
    Paragraph('Pre-flight these five clauses before your first formal RFQ. Initial each row for your internal audit trail.', BODY),
    Spacer(1, 6),
    table([['Clause', 'Reference', 'What it means for the lot', 'Sign-off']] + [[a, b, c, ''] for a, b, c in clauses],
          [1.45 * inch, 1.6 * inch, 3.15 * inch, 0.8 * inch]),
    Spacer(1, 12),
    Paragraph('Redoubt CAGE / UEI: pending SAM.gov activation — confirmed on the first formal RFQ response. '
              'This checklist is a plain-English aid, not legal advice; the clauses invoked in your contract govern.', SMALL),
]
doc(f'{OUT}/dfars-checklist.pdf', story)

sheets = {
    'cres-300': ('CRES 300-Series Stainless', 'AMS 5639',
                 'Austenitic corrosion-resistant stainless for marine, high-humidity, and aerospace structural use.',
                 [('Specification', 'ASTM A276 · AMS 5639 · AMS 5643'), ('Common grades', '302 · 304 · 316 · 321'),
                  ('Service temperature', '-425°F to +1200°F'), ('Magnetic response', 'Austenitic — non-magnetic (annealed)'),
                  ('Finish', 'Passivation per ASTM A967'), ('Typical use', 'Shipboard, ground vehicle, aerospace structural')]),
    'alloy-cad': ('Alloy Steel w/ Cadmium Plating', 'MIL-S-1222H',
                  'High-strength alloy steel with cadmium plating for corrosion protection in aerospace environments.',
                  [('Specification', 'MIL-S-1222H · QQ-P-416F Type II'), ('Common grades', '8740 · 4340 · 4140'),
                   ('Tensile range', '125,000 – 300,000 psi (per MIL-SPEC grade)'), ('Plating class', 'Cadmium, chromate conversion'),
                   ('Hardness range', '26–34 HRC (typical)'), ('Typical use', 'Aerospace, weapons platforms, land systems')]),
    'titanium': ('Titanium — Grade 5 / Grade 9', 'AMS 4928',
                 'Lightweight, high-strength titanium for weight-sensitive defense applications.',
                 [('Specification', 'AMS 4928 · AMS 4967 · MIL-T-9047'), ('Common grades', 'Ti-6Al-4V (Grade 5) · Ti-3Al-2.5V (Grade 9)'),
                  ('Density', '0.160 lb/in³ (4.43 g/cm³)'), ('Strength-to-weight', '~2× alloy steel at 56% weight'),
                  ('Corrosion resistance', 'Excellent in marine and chloride environments'), ('Typical use', 'Aircraft structures, naval, ground mobility')]),
    'inconel': ('Inconel 718 / A-286', 'AMS 5663',
                'High-temperature superalloys that keep their mechanical properties at sustained elevated temperature.',
                [('Specification', 'AMS 5663 · AMS 5731 · ASTM A453'), ('Common grades', 'Inconel 718 · A-286'),
                 ('Service temperature', 'Cryogenic to +1300°F sustained'), ('Yield strength', '125,000 – 210,000 psi'),
                 ('Oxidation resistance', 'Excellent at sustained high temperature'), ('Typical use', 'Jet engines, missiles, high-temp assemblies')]),
}
for slug, (title, spec, blurb, rows) in sheets.items():
    story = [
        Paragraph(f'MATERIAL DATASHEET · {spec}', KICK),
        Paragraph(title, H1),
        Paragraph(blurb, BODY),
        Spacer(1, 6),
        table([['Property', 'Value']] + [list(r) for r in rows], [2.2 * inch, 4.8 * inch]),
        Spacer(1, 12),
        Paragraph('Each Redoubt lot ships with a certificate of conformance and material certs traceable to the melt source. '
                  'Request a sample at redoubtfastener.com/dfars-fasteners#sample or a quote at redoubtfastener.com/rfq.', BODY),
        Paragraph('Typical values for reference. The governing ASTM / AMS / MIL specification and the lot certification take precedence.', SMALL),
    ]
    doc(f'{OUT}/datasheets/{slug}.pdf', story)
print('ok')
