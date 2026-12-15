#!/usr/bin/env python3
"""
Build /home/yoga/Downloads/Laporan_FP_RSBP_Horeg_mania.docx from
/home/yoga/tugas/rsbp/docs/Proposal RSBP Horeg mania.backup.docx.

Formatting requirements:
- Uses the exact original Horeg mania proposal template (cover page, ITS logo,
  group member table, Times New Roman typography, TOC, Bibliography).
- All tables and code boxes are strictly monochrome (black text #000000,
  black borders #000000, white/no fill — NO colored headers or zebra shading).
- Greatly expanded compared to the proposal: adds full BAB IV (Inference Rules
  in FOL + line-by-line Cypher rule explanations), BAB V (live Neo4j results,
  detailed CQ1-CQ5 tables, Neo4j Browser screenshot, PageRank/Louvain analysis),
  and BAB VI (Kesimpulan & Saran).
"""

import csv
import json
import os
import shutil
import subprocess
from collections import Counter

import docx
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor

BACKUP_DOCX = '/home/yoga/tugas/rsbp/docs/Proposal RSBP Horeg mania.backup.docx'
TARGET_DOCX = '/home/yoga/Downloads/Laporan_FP_RSBP_Horeg_mania.docx'
PDF_DIR = '/home/yoga/tugas/rsbp/docs'

ARCH_IMG = '/home/yoga/tugas/rsbp/docs/arsitektur_dikw_neo4j.png'
SKEMA_IMG = '/home/yoga/tugas/rsbp/docs/skema_semantic_network.png'
NEO4J_SCREENSHOT = '/home/yoga/tugas/rsbp/docs/neo4j_browser_graph.png'

VERIF_JSON = '/home/yoga/tugas/rsbp/neo4j/verification_results.json'
ENRICHED_CSV = '/home/yoga/tugas/rsbp/data/indonesian_nutrition_enriched.csv'
BAHAN_CSV = '/home/yoga/tugas/rsbp/neo4j/import/nodes_bahan.csv'

BLACK = RGBColor(0x00, 0x00, 0x00)


def set_run_font(run, name='Times New Roman', size_pt=12, bold=False, italic=False, color=BLACK):
    run.font.name = name
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts')
        rPr.insert(0, rFonts)
    rFonts.set(qn('w:ascii'), name)
    rFonts.set(qn('w:hAnsi'), name)
    rFonts.set(qn('w:cs'), name)
    rFonts.set(qn('w:eastAsia'), name)
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color


def clear_cell_shading(cell):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn('w:shd')):
        tcPr.remove(old)


def set_cell_margins(cell, top=55, bottom=55, left=95, right=95):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn('w:tcMar')):
        tcPr.remove(old)
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)


def set_table_borders_black(tbl, sz='6'):
    tblPr = tbl._tbl.tblPr
    for old in tblPr.findall(qn('w:tblBorders')):
        tblPr.remove(old)
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="000000"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="000000"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="000000"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="000000"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="000000"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="000000"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)


def make_existing_table_monochrome(tbl, font_size_pt=9.5, header_bold=True, keep_borders=True):
    if keep_borders:
        set_table_borders_black(tbl, sz='6')
    for ri, row in enumerate(tbl.rows):
        trPr = row._tr.get_or_add_trPr()
        if trPr.find(qn('w:cantSplit')) is None:
            trPr.append(OxmlElement('w:cantSplit'))
        if ri == 0 and keep_borders and trPr.find(qn('w:tblHeader')) is None:
            trPr.append(OxmlElement('w:tblHeader'))
        for cell in row.cells:
            clear_cell_shading(cell)
            set_cell_margins(cell, top=60, bottom=60, left=90, right=90)
            for p in cell.paragraphs:
                for r in p.runs:
                    is_b = r.bold if ri > 0 else header_bold
                    set_run_font(r, size_pt=font_size_pt, bold=bool(is_b), italic=bool(r.italic), color=BLACK)


def insert_p_before(anchor_p, text='', style='normal', align=WD_ALIGN_PARAGRAPH.JUSTIFY,
                    space_before=0, space_after=6, line_spacing=1.15,
                    font_name='Times New Roman', size_pt=12, bold=False, italic=False,
                    keep_with_next=False, left_indent_in=0.0, page_break_before=False):
    p = anchor_p.insert_paragraph_before()
    if style and style in anchor_p._parent.part.document.styles:
        p.style = style
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    pf.keep_with_next = keep_with_next
    pf.page_break_before = page_break_before
    if left_indent_in:
        pf.left_indent = Inches(left_indent_in)
    if text:
        r = p.add_run(text)
        set_run_font(r, name=font_name, size_pt=size_pt, bold=bold, italic=italic, color=BLACK)
    return p


def add_labeled_bullet_before(anchor_p, label, body_text, indent_in=0.25):
    p = insert_p_before(anchor_p, '', style='normal', align=WD_ALIGN_PARAGRAPH.JUSTIFY,
                        space_before=0, space_after=4, left_indent_in=indent_in)
    r1 = p.add_run(label)
    set_run_font(r1, size_pt=12, bold=True, color=BLACK)
    r2 = p.add_run(body_text)
    set_run_font(r2, size_pt=12, bold=False, color=BLACK)
    return p


def insert_table_before(doc, anchor_p, headers, rows, col_widths_in, font_size_pt=9.2):
    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders_black(tbl, sz='6')

    for row in tbl.rows:
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement('w:cantSplit'))

    hdr_trPr = tbl.rows[0]._tr.get_or_add_trPr()
    hdr_trPr.append(OxmlElement('w:tblHeader'))

    for ci, h_text in enumerate(headers):
        cell = tbl.cell(0, ci)
        cell.width = Inches(col_widths_in[ci])
        clear_cell_shading(cell)
        set_cell_margins(cell, top=70, bottom=70, left=95, right=95)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h_text)
        set_run_font(r, size_pt=font_size_pt, bold=True, color=BLACK)

    for ri, row_vals in enumerate(rows):
        for ci, val in enumerate(row_vals):
            cell = tbl.cell(ri + 1, ci)
            cell.width = Inches(col_widths_in[ci])
            clear_cell_shading(cell)
            set_cell_margins(cell, top=55, bottom=55, left=95, right=95)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.1
            r = p.add_run(str(val))
            set_run_font(r, size_pt=font_size_pt, bold=False, color=BLACK)

    anchor_p._p.addprevious(tbl._tbl)
    return tbl


def insert_code_box_before(doc, anchor_p, title, code_text):
    tbl = doc.add_table(rows=2, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders_black(tbl, sz='6')
    for row in tbl.rows:
        row._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))
    tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))

    c0 = tbl.cell(0, 0)
    c0.width = Inches(6.27)
    clear_cell_shading(c0)
    set_cell_margins(c0, top=60, bottom=60, left=110, right=110)
    p0 = c0.paragraphs[0]
    p0.paragraph_format.space_before = Pt(0)
    p0.paragraph_format.space_after = Pt(0)
    p0.paragraph_format.keep_with_next = True
    r0 = p0.add_run(title)
    set_run_font(r0, name='Times New Roman', size_pt=10, bold=True, color=BLACK)

    c1 = tbl.cell(1, 0)
    c1.width = Inches(6.27)
    clear_cell_shading(c1)
    set_cell_margins(c1, top=80, bottom=80, left=110, right=110)
    p1 = c1.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p1.paragraph_format.space_before = Pt(0)
    p1.paragraph_format.space_after = Pt(0)
    p1.paragraph_format.line_spacing = 1.08
    r1 = p1.add_run(code_text)
    set_run_font(r1, name='DejaVu Sans Mono', size_pt=8.0, bold=False, color=BLACK)

    anchor_p._p.addprevious(tbl._tbl)
    return tbl


def insert_figure_before(anchor_p, img_path, width_in, caption_text):
    p_img = insert_p_before(anchor_p, '', style='normal', align=WD_ALIGN_PARAGRAPH.CENTER,
                            space_before=6, space_after=3, keep_with_next=True)
    run_img = p_img.add_run()
    run_img.add_picture(img_path, width=Inches(width_in))
    p_cap = insert_p_before(anchor_p, caption_text, style='normal', align=WD_ALIGN_PARAGRAPH.CENTER,
                            space_before=0, space_after=8, size_pt=10.5, italic=True)
    return p_img, p_cap


def set_paragraph_text(p, text, bold=False, italic=False, size_pt=12):
    for r in list(p.runs):
        p._p.remove(r._r)
    r = p.add_run(text)
    set_run_font(r, name='Times New Roman', size_pt=size_pt, bold=bold, italic=italic, color=BLACK)


def build_final_report():
    with open(VERIF_JSON, encoding='utf-8') as f:
        verif = json.load(f)
    with open(ENRICHED_CSV, encoding='utf-8') as f:
        enriched = list(csv.DictReader(f))
    with open(BAHAN_CSV, encoding='utf-8') as f:
        bahan_rows = list(csv.DictReader(f))

    kat_counts = Counter(r['kategori_pangan'] for r in enriched)
    topo = verif['topology']['rows'][0]
    node_map = {r['Label']: r['Jumlah'] for r in verif['node_counts']['rows']}
    rel_map = {r['Relasi']: r['Jumlah'] for r in verif['rel_counts']['rows']}

    shutil.copy2(BACKUP_DOCX, TARGET_DOCX)
    doc = docx.Document(TARGET_DOCX)

    # Keep Table 0 (cover group member alignment table) borderless like original template,
    # and make Jobdesk table (Table 1) strictly monochrome black with cantSplit
    make_existing_table_monochrome(doc.tables[0], font_size_pt=12, header_bold=False, keep_borders=False)
    make_existing_table_monochrome(doc.tables[1], font_size_pt=9.0, header_bold=True, keep_borders=True)

    # 1. Cover Page Title -> LAPORAN PROYEK AKHIR
    set_paragraph_text(doc.paragraphs[0], 'LAPORAN PROYEK AKHIR\nREKAYASA SISTEM BERBASIS PENGETAHUAN', bold=True, size_pt=16)

    # 2. Update BAB I to completed report tense + integrated datasets + 6 clinical conditions
    set_paragraph_text(
        doc.paragraphs[17],
        'Di sisi lain, pendekatan rekomendasi berbasis Machine Learning murni bersifat kotak hitam (black-box), sehingga '
        'sulit memberikan penjelasan alasan penarikan kesimpulan (explanation and justification) dan rentan melanggar '
        'batasan klinis apabila tidak dikawal oleh aturan formal. Oleh karena itu, proyek akhir ini merancang dan '
        'mengimplementasikan Sistem Berbasis Pengetahuan menggunakan representasi Semantic Network pada basis data graf '
        'Neo4j. Melalui pemodelan simpul (node), busur berarah berlabel (directed labeled edge), hierarki taksonomi '
        '(IS-A), ekstraksi bahan resep (:Bahan), serta formalisasi aturan logika predikat (First-Order Logic), sistem '
        'terbukti mampu melakukan penelusuran penalaran multi-hop secara transparan, menyaring kontraindikasi kesehatan '
        'secara otomatis, serta mengevaluasi keterkaitan profil gizi pangan Indonesia menggunakan metrik topologi graf, '
        'PageRank, dan Louvain Community Detection.'
    )
    set_paragraph_text(
        doc.paragraphs[19],
        '1. Bagaimana mengakuisisi, memvalidasi anomali, dan mentransformasikan data nutrisi mentah pada '
        'Indonesian Food and Drink Nutrition Dataset bersama pengayaan resep masakan Indonesia serta mikronutrien '
        'TKPI Kemenkes RI ke dalam basis pengetahuan terstruktur sesuai hierarki DIKW?'
    )
    set_paragraph_text(
        doc.paragraphs[24],
        '1. Sumber data utama entitas makanan dan minuman lokal mengacu pada Indonesian Food and Drink Nutrition Dataset '
        '(1.346 entri: nama pangan, kalori, protein, lemak, karbohidrat, dan gambar) yang diperkaya secara terintegrasi '
        'dengan Indonesian Food Recipes Dataset (14.945 resep Kaggle — 289 resep tervalidasi dan diekstrak menjadi 21 '
        'simpul :Bahan) serta Tabel Komposisi Pangan Indonesia (TKPI) Kementerian Kesehatan RI (987 item terpetakan untuk '
        'atribut zat besi, vitamin C, kalsium, natrium, dan serat), disertai klasifikasi taksonomi 13 :KategoriPangan '
        'dan pembersihan 15 anomali data nutrisi.'
    )
    set_paragraph_text(
        doc.paragraphs[26],
        '3. Batasan kondisi khusus pengguna mencakup enam kategori kesehatan tervalidasi, yaitu Intoleransi Laktosa, '
        'Diabetes Melitus, Hipertensi, Kolesterol Tinggi, Anemia Defisiensi Besi, serta Asam Urat (Hiperurisemia) '
        'sebagai kondisi klinis ke-6 yang dipertahankan dari hasil akuisisi dataset gabungan (menggantikan kolom awal '
        'darah_rendah yang hanya memuat 2 entri minuman beralkohol).'
    )
    set_paragraph_text(
        doc.paragraphs[29],
        '1. Menghasilkan basis pengetahuan pangan lokal Indonesia yang bersih, tervalidasi dari anomali fisik, dan '
        'terkaya oleh taksonomi 13 kategori pangan, ekstraksi 21 bahan resep, serta mikronutrien TKPI Kemenkes RI.'
    )
    set_paragraph_text(
        doc.paragraphs[30],
        '2. Membangun model Semantic Network pada Neo4j yang memadukan pewarisan taksonomi (IS-A), pembobotan profil '
        'nutrisi, penelusuran bahan resep (:Bahan), interaksi sinergi/inhibitor zat gizi, serta aturan pengecualian '
        'pantangan medis (defeasible exception handling).'
    )
    set_paragraph_text(
        doc.paragraphs[31],
        '3. Memformalisasikan seluruh aturan inferensi dalam First-Order Logic (FOL) dan mengimplementasikannya ke dalam '
        'kueri Cypher yang menghasilkan rekomendasi menu beserta jalur penalarannya secara eksplisit.'
    )

    # 3. Add monochrome Tabel 2.1 in Bab 2.1 before P39
    p39 = doc.paragraphs[39]
    insert_p_before(
        p39,
        'Tabel 2.1 Perbandingan Pendekatan Sistem Rekomendasi Gizi',
        style='normal', align=WD_ALIGN_PARAGRAPH.CENTER,
        space_before=6, space_after=4, size_pt=10.5, bold=True, keep_with_next=True
    )
    insert_table_before(
        doc, p39,
        headers=['Pendekatan Sistem', 'Mekanisme Utama', 'Kelebihan', 'Keterbatasan (Celah Penelitian)'],
        rows=[
            ['Kalkulator Kalori & SQL Relasional',
             'Perhitungan TDEE & filter tabel datar (tabular lookup)',
             'Cepat untuk agregasi numerik sederhana',
             'Tidak mendukung pewarisan taksonomi (IS-A) dan kueri multi-hop menjadi lambat'],
            ['Machine Learning Recommender',
             'Pola statistik dari riwayat konsumsi pengguna',
             'Adaptif terhadap preferensi selera',
             'Bersifat black-box (minim explainability) dan berisiko melanggar pantangan medis'],
            ['Semantic Network & Neo4j (Usulan)',
             'Graf berarah berlabel, taksonomi IS-A, bobot relasi, & FOL/Cypher',
             'Transparan (explainable), mendukung inheritance & exception handling, serta analisis sentralitas/komunitas',
             'Membutuhkan tahapan knowledge validation & engineering yang terstruktur di awal'],
        ],
        col_widths_in=[1.45, 1.55, 1.55, 1.72],
        font_size_pt=9.2
    )
    insert_p_before(p39, '', space_before=0, space_after=4)

    # 4. Rebuild BAB III onward up to Jobdesk table
    bab3_h = next(p for p in doc.paragraphs if 'BAB III.' in p.text)
    jobdesk_p = next(p for p in doc.paragraphs if 'Jobdesk pengerjaan:' in p.text)
    dafpus_h = next(p for p in doc.paragraphs if 'DAFTAR PUSTAKA' in p.text and p.style.name == 'Heading 1')

    set_paragraph_text(bab3_h, 'BAB III.\nMETODOLOGI DAN PERANCANGAN BASIS PENGETAHUAN', bold=True, size_pt=16)

    body_el = doc.element.body
    children = list(body_el)
    idx_start = children.index(bab3_h._p)
    idx_end = children.index(jobdesk_p._p)
    for elem in children[idx_start + 1:idx_end]:
        body_el.remove(elem)

    anchor = jobdesk_p

    # ==================== BAB III ====================
    insert_p_before(anchor, '3.1 Arsitektur Sistem dan Transformasi DIKW', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=8, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Sistem Berbasis Pengetahuan Rekomendasi Gizi ini dibangun melalui lima aktivitas siklus Knowledge Engineering '
        'yang memetakan data mentah melewati empat tingkat hierarki DIKW (Data, Information, Knowledge, Wisdom). '
        'Tahap Data mengintegrasikan tiga sumber mentah; tahap Information melakukan pembersihan anomali, taksonomi 13 '
        'kategori pangan, ekstraksi bahan resep, dan pengayaan mikronutrien TKPI Kemenkes RI; tahap Knowledge menyusun '
        'Semantic Network beserta aturan logika predikat (FOL) di Neo4j 2026.10.2; dan tahap Wisdom mengeksekusi mesin '
        'inferensi Cypher untuk menghasilkan rekomendasi menu, peringatan inhibitor, dan substitusi aman yang dapat dijelaskan.',
        space_after=6
    )
    insert_figure_before(
        anchor, ARCH_IMG, 6.2,
        'Gambar 3.1 Arsitektur Transformasi DIKW, Knowledge Validation, dan Mesin Inferensi Neo4j'
    )

    insert_p_before(anchor, '3.2 Perumusan Competency Questions (CQs)', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Sebagai tolok ukur fungsionalitas dan validitas penalaran sistem, ditetapkan lima Competency Questions (CQ1–CQ5) '
        'yang wajib dapat dijawab melalui penelusuran graf pada Neo4j sebagaimana dirangkum pada Tabel 3.1.',
        space_after=4
    )
    insert_p_before(anchor, 'Tabel 3.1 Daftar Competency Questions (CQ1–CQ5) dan Mekanisme Penalaran Graf',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['Kode', 'Pertanyaan Kompetensi (Competency Question)', 'Mekanisme Penalaran Graf'],
        rows=[
            ['CQ1', 'Menu makanan/minuman Indonesia apa yang paling direkomendasikan untuk tujuan gizi tertentu (Weight Gain, Weight Loss, Gizi Seimbang, Pemulihan) beserta skor kesesuaiannya?',
             'Pencocokan pola multi-hop berbobot (:Makanan)-[:MEMILIKI_PROFIL]->(:ProfilGizi)-[:MENDUKUNG]->(:TujuanGizi) dengan negasi kontraindikasi'],
            ['CQ2', 'Jika pengguna memiliki kondisi khusus (mis. Intoleransi Laktosa), pangan apa yang otomatis diblokir melalui pewarisan kategori/resep bahan dan mana yang tetap lolos lewat pengecualian?',
             'Pewarisan (:Makanan)-[:IS_A]->(:KategoriPangan), multi-hop (:Makanan)-[:MENGANDUNG]->(:Bahan), serta exception handling (bebas_laktosa = true)'],
            ['CQ3', 'Pangan pendamping apa yang bersinergi meningkatkan penyerapan zat besi, dan minuman apa yang harus dihindari karena menghambat penyerapan?',
             'Penelusuran relasi kausal [:MENINGKATKAN_PENYERAPAN] (Vit C -> Fe) dan [:MENGHAMBAT_PENYERAPAN] (Tanin/Kafein -> Fe) antar-node :ZatGizi'],
            ['CQ4', 'Jika suatu pangan diblokir karena pantangan medis (mis. Keju pada Intoleransi Laktosa/Kolesterol), alternatif aman apa yang berada dalam kluster profil gizi serupa?',
             'Pengelompokan komunitas graf Louvain Community Detection (properti community_id) dikombinasikan filter pantangan medis'],
            ['CQ5', 'Simpul profil gizi atau item pangan mana yang memiliki pengaruh paling sentral di dalam jaringan pengetahuan secara keseluruhan?',
             'Analisis topologi graf melalui skor sentralitas PageRank, Degree Centrality, Inheritance Richness, dan Relationship Richness'],
        ],
        col_widths_in=[0.60, 3.00, 2.67],
        font_size_pt=9.0
    )
    insert_p_before(anchor, '', space_after=4)

    insert_p_before(anchor, '3.3 Akuisisi Data, Knowledge Validation, dan Pengayaan Dataset', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Audit awal terhadap file gabungan nutrition_resep_gabungan.xlsx (1.346 baris) mengidentifikasi sejumlah masalah '
        'kualitas data yang diselesaikan melalui skrip build_clean_dataset.py sehingga menghasilkan nutrition_resep_gabungan_CLEAN.xlsx '
        'dan indonesian_nutrition_enriched.csv:',
        space_after=4
    )
    add_labeled_bullet_before(
        anchor, '1. Pembersihan 15 Anomali Fisik & Penandaan 4 Pasang Duplikat Nama: ',
        'Memperbaiki 4 entri karbohidrat > 100 g/100 g (Kacang Telur, Kerupuk Udang berpati, Opak Singkong, Pilus), '
        '9 entri dengan total P+L+C > 100 g atau salah salin kolom (Bubur lemak 60,0 g -> 0,4 g; Pepaya segar lemak 12,0 g '
        '-> 0,1 g berdasar TKPI ER073; Kerupuk Sayong; Kerupuk Udang; Kacang Sukro Putih; Kue Tambang; serta 3 entri dendeng '
        'mujahir), dan 2 salah ketik karbohidrat TKPI (Santan kelapa saja 55,6 g -> 5,6 g yang sebelumnya memicu false flag '
        'diabetes; Kue Koya 7,9 g -> 77,5 g tervalidasi hukum Atwater 365,5 kkal ~ 366 kkal). Empat pasang duplikat nama '
        'ditandai dan diamankan menggunakan kunci primer numerik unik id.'
    )

    insert_p_before(anchor, 'Tabel 3.2 Ringkasan Perbaikan Anomali Nutrisi (per 100 g Bahan Dapat Dimakan)',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['ID', 'Nama Pangan', 'Nilai Awal (K / P / L / KH)', 'Nilai Bersih (K / P / L / KH)', 'Keterangan Validasi & Dampak'],
        rows=[
            ['175', 'Bubur', '60 / 1,0 / 60,0 / 13,0', '60 / 1,0 / 0,4 / 13,0', 'Duplikasi kalori ke lemak; hapus false flag kolesterol'],
            ['654', 'Kacang Telur', '748 / 20,8 / 20,8 / 124,8', '533 / 10,0 / 29,0 / 56,7', 'Normalisasi artefak skala porsi 25 g -> 100 g'],
            ['751', 'Kerupuk Udang berpati', '359 / 17,2 / 68,2 / 332,0', '359 / 17,2 / 6,8 / 57,2', 'Koreksi pergeseran desimal & kolom makro (total 417,4 g)'],
            ['799', 'Kue Koya', '366 / 4,2 / 4,3 / 7,9', '366 / 4,2 / 4,3 / 77,5', 'Koreksi typo karbohidrat TKPI AP062 & hukum Atwater'],
            ['950', 'Opak Singkong', '940 / 36,0 / 42,0 / 104,0', '467 / 3,6 / 18,0 / 72,5', 'Normalisasi artefak konversi porsi 5 g -> 100 g'],
            ['982', 'Pepaya segar', '46 / 0,5 / 12,0 / 12,2', '46 / 0,5 / 0,1 / 12,2', 'Ralat resmi TKPI ER073; hapus false flag kolesterol'],
            ['991', 'Pilus', '514 / 1,0 / 27,8 / 647,0', '514 / 1,0 / 27,8 / 64,7', 'Salah ketik koma desimal 64,7 -> 647,0 (Atwater 513 kkal)'],
            ['1074', 'Santan (kelapa saja)', '324 / 4,2 / 34,3 / 55,6', '324 / 4,2 / 34,3 / 5,6', 'Koreksi typo TKPI KP004 & baris 1075; hapus false flag diabetes'],
        ],
        col_widths_in=[0.48, 1.35, 1.36, 1.36, 1.72],
        font_size_pt=8.7
    )
    insert_p_before(anchor, '', space_after=4)

    add_labeled_bullet_before(
        anchor, '2. Taksonomi 13 Kategori Pangan (:KategoriPangan): ',
        'Seluruh 1.346 entri pangan diklasifikasikan 100% ke dalam 13 kategori induk (0 item tersisa di kategori LAINNYA) '
        'untuk menopang relasi pewarisan [:IS_A] pada graf Neo4j (Tabel 3.3).'
    )
    insert_p_before(anchor, 'Tabel 3.3 Distribusi 1.346 Entri Pangan pada 13 Kelas Taksonomi :KategoriPangan',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    kat_rows = []
    sorted_kats = kat_counts.most_common()
    half = (len(sorted_kats) + 1) // 2
    for i in range(half):
        k1, v1 = sorted_kats[i]
        p1 = f'{v1 / len(enriched) * 100:.1f}%'
        if i + half < len(sorted_kats):
            k2, v2 = sorted_kats[i + half]
            p2 = f'{v2 / len(enriched) * 100:.1f}%'
        else:
            k2, v2, p2 = '-', '-', '-'
        kat_rows.append([k1, str(v1), p1, k2, str(v2), p2])
    insert_table_before(
        doc, anchor,
        headers=['Kategori Pangan', 'Jumlah', 'Porsi', 'Kategori Pangan', 'Jumlah', 'Porsi'],
        rows=kat_rows,
        col_widths_in=[1.88, 0.58, 0.67, 1.88, 0.58, 0.68],
        font_size_pt=8.9
    )
    insert_p_before(anchor, '', space_after=4)

    add_labeled_bullet_before(
        anchor, '3. Ekstraksi 289 Resep menjadi 21 Simpul :Bahan & Pengayaan TKPI (987 Item): ',
        'Dari 289 resep tervalidasi (87 kurasi Kaggle Indonesian Food Recipes + 202 template Indonesia terverifikasi), '
        'diekstraksi 1.340 relasi [:MENGANDUNG] menuju 21 simpul bahan kanonik (:Bahan) beserta atribut penanda risiko '
        '(Tabel 3.4). Selain itu, pencocokan ke TKPI Kemenkes RI memetakan 987 item (73,3%) sehingga memperkaya data '
        'dengan Zat Besi, Vitamin C, Kalsium, Natrium, dan Serat.'
    )
    insert_p_before(anchor, 'Tabel 3.4 Daftar 21 Simpul :Bahan Hasil Ekstraksi Resep dan Penanda Risikonya',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    bahan_tbl_rows = []
    for idx_b, b in enumerate(bahan_rows, 1):
        flags = []
        if b['is_natrium_tinggi'] == 'true':
            flags.append('Natrium Tinggi (Hipertensi)')
        if b['is_laktosa'] == 'true':
            flags.append('Laktosa (Intoleransi)')
        if b['is_lemak_jenuh'] == 'true':
            flags.append('Lemak Jenuh (Kolesterol)')
        if b['is_pemanis'] == 'true':
            flags.append('Pemanis (Diabetes)')
        bahan_tbl_rows.append([str(idx_b), b['nama'], ', '.join(flags) if flags else 'Bumbu/Bahan Netral'])
    insert_table_before(
        doc, anchor,
        headers=['No', 'Nama Simpul :Bahan', 'Implikasi Risiko Klinis pada Graf'],
        rows=bahan_tbl_rows,
        col_widths_in=[0.45, 2.30, 3.52],
        font_size_pt=8.7
    )
    insert_p_before(anchor, '', space_after=4)

    add_labeled_bullet_before(
        anchor, '4. Sinkronisasi 6 Kondisi Khusus & Diskretisasi 8 Profil Gizi: ',
        'Enam kondisi kesehatan disinkronkan antara dokumen, dataset Excel, dan graf Neo4j (Tabel 3.5), sementara nilai '
        'numerik makro dan mikronutrien didiskretisasi ke dalam 8 simpul :ProfilGizi berbobot (Tabel 3.6).'
    )
    insert_p_before(anchor, 'Tabel 3.5 Rekapitulasi 6 Kondisi Khusus pada Dataset Bersih & Graf Pengetahuan',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['Simpul :KondisiKhusus', 'Kolom Dataset', 'Jumlah Item', 'Mekanisme Pelabelan & Penalaran'],
        rows=[
            ['Intoleransi Laktosa', 'intoleransi_laktosa', '31 (+8 exception)',
             'Menggantikan darah_rendah; dari kategori Olahan Susu, bahan Susu/Keju, serta pengecualian bebas_laktosa=true'],
            ['Diabetes Melitus', 'diabetes', '571',
             'Mengandung gula/pemanis atau karbohidrat >= 20 g/100 g (>= 30 g/100 g untuk camilan/kue)'],
            ['Hipertensi', 'darah_tinggi', '368',
             'Gabungan penanda awal + bahan resep bernatrium (Garam, Kecap, Penyedap, Terasi, Saus) + TKPI Na >= 400 mg'],
            ['Kolesterol Tinggi', 'kolesterol', '371',
             'Kategori Jeroan, lemak >= 10 g/100 g, atau olahan santan/mentega/gorengan dengan lemak >= 8 g/100 g'],
            ['Anemia Defisiensi Besi', 'anemia_defisiensi_besi', '507 (502 / 5)',
             '502 item booster (Fe >= 2,5 mg atau Vit C >= 15 mg) vs 5 item inhibitor tanin/kafein (Teh & Kopi)'],
            ['Asam Urat', 'asam_urat', '429',
             'Kondisi ke-6 dipertahankan dari dataset: kategori Jeroan serta pangan berpurin sedang-tinggi'],
        ],
        col_widths_in=[1.42, 1.25, 0.90, 2.70],
        font_size_pt=8.7
    )
    insert_p_before(anchor, '', space_after=4)

    insert_p_before(anchor, 'Tabel 3.6 Aturan Diskretisasi 8 Simpul :ProfilGizi dan Pembobotan ke :TujuanGizi',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['Simpul :ProfilGizi', 'Aturan Ambang Batas (per 100 g)', 'Jumlah Item', 'Mendukung :TujuanGizi (Bobot)'],
        rows=[
            ['Tinggi Protein', 'protein >= 15,0 g', '332', 'Weight Gain (0,95), Weight Loss (0,90), Gizi Seimbang (0,85)'],
            ['Padat Energi', 'kalori >= 250,0 kkal & protein >= 8,0 g', '278', 'Weight Gain (0,90)'],
            ['Rendah Kalori', 'kalori <= 120,0 kkal & lemak <= 5,0 g', '539', 'Weight Loss (0,95)'],
            ['Rendah Lemak', 'lemak <= 3,0 g', '769', 'Weight Loss (0,85), Gizi Seimbang (0,85)'],
            ['Tinggi Karbohidrat Kompleks', 'karbohidrat >= 30,0 g (Pokok / Nabati)', '198', 'Weight Gain (0,85), Gizi Seimbang (0,80)'],
            ['Tinggi Gula / Kalori Kosong', 'kalori >= 200,0 kkal & protein < 3,0 g (Camilan, Minuman, Pelengkap)', '68', 'Dilarang pada Diabetes Melitus (Penalti 0,95)'],
            ['Kaya Zat Besi', 'zat_besi_mg >= 2,5 mg (non-inhibitor)', '403', 'Pemulihan Mikronutrien (0,95), Gizi Seimbang (0,75)'],
            ['Kaya Vitamin C', 'vitamin_c_mg >= 15,0 mg (non-inhibitor)', '139', 'Pemulihan Mikronutrien (0,90), Gizi Seimbang (0,75)'],
        ],
        col_widths_in=[1.48, 2.18, 0.70, 1.91],
        font_size_pt=8.8
    )
    insert_p_before(anchor, '', space_after=4)

    insert_p_before(anchor, '3.4 Pemodelan Semantic Network (5 Prinsip Pemodelan Dunia Nyata)', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    add_labeled_bullet_before(anchor, '1. Entity (7 Tipe Simpul): ',
                              ':Makanan (1.346), :KategoriPangan (13), :Bahan (21), :ProfilGizi (8), :ZatGizi (8), :KondisiKhusus (6), dan :TujuanGizi (4).')
    add_labeled_bullet_before(anchor, '2. Attribute (Properti Simpul & Relasi): ',
                              ':Makanan menyimpan id unik, nama, kalori, protein, lemak, karbohidrat, serat_g, zat_besi_mg, kalsium_mg, '
                              'natrium_mg, vitamin_c_mg, tkpi_kode, bebas_laktosa, anomali_catatan, pagerank, dan community_id. '
                              'Relasi :MEMILIKI_PROFIL, :MENDUKUNG, serta interaksi zat gizi menyimpan atribut bobot (Float).')
    add_labeled_bullet_before(anchor, '3. Relation (8 Kosakata Busur Terkendali): ',
                              '[:IS_A], [:MEMILIKI_PROFIL], [:MENDUKUNG], [:MENGANDUNG] (ke :Bahan maupun :ZatGizi), '
                              '[:MELARANG] (tingkat Kategori, Profil, Bahan, ZatGizi, dan Item), [:MEREKOMENDASIKAN], '
                              '[:MENINGKATKAN_PENYERAPAN], dan [:MENGHAMBAT_PENYERAPAN].')
    add_labeled_bullet_before(anchor, '4. Taxonomy & Exception Handling: ',
                              'Pewarisan pantangan melalui [:IS_A] dikawal pengecualian bebas_laktosa = true agar item non-susu '
                              'seperti Es Krim (Coconut milk) dan Susu Kedelai tidak ikut terblokir.')
    add_labeled_bullet_before(anchor, '5. Constraints (Integritas Skema): ',
                              'Constraint UNIQUE diterapkan pada :Makanan(id) dan keenam label konseptual lainnya, disertai index pada nama dan bebas_laktosa.')
    insert_figure_before(
        anchor, SKEMA_IMG, 6.2,
        'Gambar 3.2 Skema Semantic Network Rekomendasi Gizi, Ekstraksi :Bahan, dan Interaksi Zat Gizi pada Neo4j'
    )

    # ==================== BAB IV (INFERENCE RULES & CYPHER EXPLAINED) ====================
    insert_p_before(
        anchor,
        'BAB IV.\nATURAN INFERENSI DAN IMPLEMENTASI KUERI CYPHER',
        style='Heading 1', align=WD_ALIGN_PARAGRAPH.CENTER,
        space_before=0, space_after=10, size_pt=16, bold=True, keep_with_next=True, page_break_before=True
    )

    insert_p_before(anchor, '4.1 Formalisasi Lengkap Aturan Inferensi dalam First-Order Logic (FOL)', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=6, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Agar mesin penalaran pada basis data graf bebas dari ambiguitas logis dan menghasilkan keputusan yang dapat '
        'dipertanggungjawabkan secara klinis, seluruh aturan inferensi diformulasikan secara formal ke dalam logika '
        'predikat tingkat pertama (First-Order Logic / FOL). Pada domain ini didefinisikan variabel m untuk :Makanan, '
        'k untuk :KategoriPangan, b untuk :Bahan, pg untuk :ProfilGizi, z untuk :ZatGizi, c untuk :KondisiKhusus, '
        't untuk :TujuanGizi, serta u untuk pengguna.',
        space_after=6
    )

    # Aturan 1: Diskretisasi Profil Gizi
    insert_p_before(anchor, '4.1.1 Aturan Diskretisasi Nilai Nutrisi Menjadi Simpul :ProfilGizi (Aturan 1a–1h)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Aturan ini mengubah nilai angka mentah per 100 gram (Level Data/Information) menjadi pengetahuan simbolik '
        'berupa hubungan (:Makanan)-[:MEMILIKI_PROFIL {bobot}]->(:ProfilGizi) beserta dukungan ke :TujuanGizi:',
        space_after=4
    )
    fol_prof = (
        "(1a) ∀m ( Protein(m) >= 15.0 → MemilikiProfil(m, TinggiProtein, 0.95) )\n"
        "(1b) ∀m ( Kalori(m) >= 250.0 ∧ Protein(m) >= 8.0 → MemilikiProfil(m, PadatEnergi, 0.90) )\n"
        "(1c) ∀m ( Kalori(m) <= 120.0 ∧ Lemak(m) <= 5.0 → MemilikiProfil(m, RendahKalori, 0.95) )\n"
        "(1d) ∀m ( Lemak(m) <= 3.0 → MemilikiProfil(m, RendahLemak, 0.85) )\n"
        "(1e) ∀m, k ( Karbohidrat(m) >= 30.0 ∧ IsA(m, k) ∧ k ∈ {MakananPokok, LaukNabati}\n"
        "             → MemilikiProfil(m, TinggiKarbohidratKompleks, 0.85) )\n"
        "(1f) ∀m, k ( Kalori(m) >= 200.0 ∧ Protein(m) < 3.0 ∧ IsA(m, k)\n"
        "             ∧ k ∈ {CamilanKueGorengan, Minuman, BumbuLemakPelengkap}\n"
        "             → MemilikiProfil(m, TinggiGulaKaloriKosong, 0.95) )\n"
        "(1g) ∀m ( ZatBesi(m) >= 2.5 ∧ ¬Inhibitor(m) → MemilikiProfil(m, KayaZatBesi, 0.95) )\n"
        "(1h) ∀m ( VitaminC(m) >= 15.0 ∧ ¬Inhibitor(m) → MemilikiProfil(m, KayaVitaminC, 0.90) )"
    )
    insert_code_box_before(doc, anchor, 'Formalisasi FOL 1: Diskretisasi Profil Gizi Berbobot', fol_prof)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Pada (1e), syarat kategori membedakan karbohidrat kompleks dari makanan pokok/nabati dengan '
        'gula sederhana pada camilan manis. Pada (1g)–(1h), predikat ¬Inhibitor(m) mencegah daun teh kering (yang kaya Fe '
        'secara massa kering tetapi tinggi tanin) disarankan sebagai sumber zat besi.',
        space_before=4, space_after=6
    )

    # Aturan 2: Pewarisan Taksonomi & Exception Handling
    insert_p_before(anchor, '4.1.2 Aturan Pewarisan Taksonomi IS-A dan Pengecualian (Aturan 2)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    fol_inh = (
        "(2a) ∀m, k, c ( IsA(m, k) ∧ Melarang(c, k) ∧ ¬BebasLaktosa(m) → DiblokirKategori(m, c) )\n"
        "(2b) Melarang(IntoleransiLaktosa, OlahanSusu) ∧ Melarang(KolesterolTinggi, Jeroan) ∧ Melarang(AsamUrat, Jeroan)\n"
        "(2c) ∀m ( m ∈ {EsKrimCoconutMilk, SusuKedelai, SariKedelaiBubuk, BuahMentega, KejuKacangTanah,\n"
        "               KacangMentegaKering, PisangRajaSereSusu, Susupan} → BebasLaktosa(m) )"
    )
    insert_code_box_before(doc, anchor, 'Formalisasi FOL 2: Default Inheritance & Defeasible Exception Handling', fol_inh)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Aturan (2a) menerapkan pewarisan larangan dari kelas induk :KategoriPangan ke seluruh anggotanya '
        '(contoh: Keju, Mentega, Yoghurt otomatis mewarisi larangan Intoleransi Laktosa dari Olahan Susu; seluruh 36 item '
        'Jeroan otomatis diblokir bagi penderita Kolesterol Tinggi dan Asam Urat). Namun klausa ¬BebasLaktosa(m) '
        'menyediakan defeasible exception handling sehingga Es Krim (Coconut milk) yang berada di bawah Olahan Susu tetap '
        'dianggap aman bagi penderita Intoleransi Laktosa.',
        space_before=4, space_after=6
    )

    # Aturan 3: Penalaran Multi-Hop Resep Bahan
    insert_p_before(anchor, '4.1.3 Aturan Penalaran Multi-Hop Berbasis Bahan Resep (Aturan 3)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    fol_bah = (
        "(3a) ∀m, b, c ( MengandungBahan(m, b) ∧ Melarang(c, b) ∧ ¬BebasLaktosa(m) → DiblokirBahan(m, c) )\n"
        "(3b) ∀b ( IsLaktosa(b) → Melarang(IntoleransiLaktosa, b) )   [b ∈ {Susu, Keju}]\n"
        "(3c) ∀b ( IsNatriumTinggi(b) → Melarang(Hipertensi, b) )     [b ∈ {Garam, Kecap, Penyedap, Terasi, Saus, Keju}]"
    )
    insert_code_box_before(doc, anchor, 'Formalisasi FOL 3: Penalaran Multi-Hop Resep (:Makanan)-[:MENGANDUNG]->(:Bahan)', fol_bah)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Aturan ini menangkap risiko tersembunyi pada masakan olahan yang kategorinya tampak aman. '
        'Contohnya Ayam goreng kentucky dada berkategori Unggas (bukan Olahan Susu), tetapi resepnya mengekstrak simpul '
        ':Bahan Susu (susu bubuk pelapis), sehingga aturan (3a) tetap memblokirnya untuk Intoleransi Laktosa. Hal yang '
        'sama berlaku pada Martabak manis, Kue sus, Beef burger, dan Soto betawi.',
        space_before=4, space_after=6
    )

    # Aturan 4: Penentuan 6 Kondisi Khusus & CWA
    insert_p_before(anchor, '4.1.4 Aturan Klasifikasi Risiko 6 Kondisi Khusus dan Closed-World Assumption (Aturan 4)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    fol_cond = (
        "(4a) ∀m, k ( MengandungPemanis(m) ∨ (IsA(m, Camilan) ∧ Karbohidrat(m) >= 30.0)\n"
        "             ∨ (¬IsA(m, Camilan) ∧ Karbohidrat(m) >= 20.0) → Melarang(DiabetesMelitus, m) )\n"
        "(4b) ∀m ( PenandaNatriumAwal(m) ∨ (∃b MengandungBahan(m, b) ∧ IsNatriumTinggi(b))\n"
        "          ∨ NatriumTKPI(m) >= 400.0 → Melarang(Hipertensi, m) )\n"
        "(4c) ∀m ( IsA(m, Jeroan) ∨ Lemak(m) >= 10.0 ∨ (Lemak(m) >= 8.0 ∧ OlahanLemakJenuh(m))\n"
        "          → Melarang(KolesterolTinggi, m) )\n"
        "(4d) ∀m ( Inhibitor(m) → Melarang(AnemiaDefisiensiBesi, m) )\n"
        "(4e) ∀m ( (ZatBesi(m) >= 2.5 ∨ VitaminC(m) >= 15.0) ∧ ¬Inhibitor(m) → Merekomendasikan(AnemiaDefisiensiBesi, m) )\n"
        "(4f) ∀u, c ( ¬Dideklarasikan(u, c) → ¬MemilikiKondisi(u, c) )   [Closed-World Assumption]"
    )
    insert_code_box_before(doc, anchor, 'Formalisasi FOL 4: Aturan Risiko Kondisi Khusus & Asumsi Dunia Tertutup (CWA)', fol_cond)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Berlandaskan Closed-World Assumption (4f), jika pengguna tidak mendeklarasikan suatu kondisi '
        'khusus (mis. hanya memilih Diabetes Melitus dan Hipertensi tanpa Kolesterol Tinggi), maka aturan larangan kondisi '
        'yang tidak dideklarasikan tidak diaktifkan selama proses penyaringan.',
        space_before=4, space_after=6
    )

    # Aturan 5, 6, 7
    insert_p_before(anchor, '4.1.5 Aturan Rekomendasi Terpersonalisasi, Interaksi Zat Gizi, dan Substitusi Louvain (Aturan 5–7)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    fol_rec = (
        "(5)  ∀m, k, pg, t ( IsA(m, k) ∧ MemilikiProfil(m, pg) ∧ Mendukung(pg, t)\n"
        "                    ∧ ∀c ( MemilikiKondisi(u, c) → ¬DiblokirKategori(m, c) ∧ ¬DiblokirBahan(m, c)\n"
        "                           ∧ ¬Melarang(c, pg) ∧ ¬Melarang(c, m) )\n"
        "                    → Direkomendasikan(m, t, u) )\n"
        "     dengan SkorKesesuaian(m, t) = Σ_pg [ Bobot(m, pg) × Bobot(pg, t) ]\n"
        "(6a) ∀m1, m2, z1, z2 ( MengandungZat(m1, z1) ∧ MengandungZat(m2, z2) ∧ MeningkatkanPenyerapan(z2, z1)\n"
        "                       → SinergiKonsumsi(m1, m2, z1) )\n"
        "(6b) ∀m, z_inh, z_t ( MengandungZat(m, z_inh) ∧ MenghambatPenyerapan(z_inh, z_t)\n"
        "                      → PeringatanInhibitor(m, z_inh, z_t) )\n"
        "(7)  ∀m_blk, m_alt ( Komunitas(m_alt) = Komunitas(m_blk) ∧ m_alt ≠ m_blk\n"
        "                     ∧ ∀c ( MemilikiKondisi(u, c) → ¬Melarang(c, m_alt) )\n"
        "                     → AlternatifAman(m_alt, m_blk, u) )"
    )
    insert_code_box_before(doc, anchor, 'Formalisasi FOL 5–7: Mesin Rekomendasi Berbobot, Interaksi Gizi, & Substitusi Kluster', fol_rec)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Aturan (5) menggabungkan dukungan profil gizi menjadi skor peringkat objektif (misalnya makanan '
        'Weight Gain yang memenuhi tiga profil sekaligus—Tinggi Protein 0,95×0,95 + Padat Energi 0,90×0,90 + Tinggi '
        'Karbohidrat Kompleks 0,85×0,85—memperoleh skor tertinggi 2,435). Aturan (6a)–(6b) menalar kombinasi antar-pangan '
        '(sinergi Vitamin C pada daun singkong dengan Zat Besi pada oncom/ikan teri, serta peringatan inhibitor tanin pada '
        'teh/kopi). Aturan (7) memanfaatkan properti community_id hasil Louvain Community Detection untuk mencari menu '
        'pengganti dari kluster nutrisi yang setara ketika suatu makanan diblokir.',
        space_before=4, space_after=8
    )

    # 4.2 Cypher implementation and rule-by-rule explanations
    insert_p_before(anchor, '4.2 Implementasi Skrip Cypher dan Penjelasan Aturan Eksekusi', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Seluruh rancangan basis pengetahuan dan aturan FOL diimplementasikan ke dalam lima berkas skrip Cypher modular '
        'pada direktori /home/yoga/tugas/rsbp/neo4j/ yang kompatibel dengan Neo4j 5.x / 2026.10.2 (Cypher 25). Berikut '
        'adalah rincian kode beserta penjelasan mekanisme setiap aturan eksekusinya:',
        space_after=6
    )

    # 4.2.1 Schema & KB Rules
    insert_p_before(anchor, '4.2.1 Skema Constraint dan Pembentukan Aturan Domain (01 & 02)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    kode41 = (
        "// 01_schema_constraints.cypher (cuplikan representatif)\n"
        "CREATE CONSTRAINT makanan_id_unique IF NOT EXISTS FOR (m:Makanan) REQUIRE m.id IS UNIQUE;\n"
        "CREATE CONSTRAINT kategori_nama_unique IF NOT EXISTS FOR (k:KategoriPangan) REQUIRE k.nama IS UNIQUE;\n"
        "CREATE INDEX makanan_bebas_laktosa_idx IF NOT EXISTS FOR (m:Makanan) ON (m.bebas_laktosa);\n\n"
        "// 02_knowledge_base_rules.cypher (interaksi biokimia & bobot profil -> tujuan)\n"
        "MATCH (vitc:ZatGizi {nama: 'Vitamin C'}), (fe:ZatGizi {nama: 'Zat Besi'}),\n"
        "      (tanin:ZatGizi {nama: 'Tanin / Kafein'}), (ca:ZatGizi {nama: 'Kalsium'})\n"
        "MERGE (vitc)-[:MENINGKATKAN_PENYERAPAN {\n"
        "  mekanisme: 'Mereduksi Fe3+ (ferri) menjadi Fe2+ (ferro) yang jauh lebih mudah diserap usus halus', bobot: 0.95\n"
        "}]->(fe)\n"
        "MERGE (tanin)-[:MENGHAMBAT_PENYERAPAN {\n"
        "  mekanisme: 'Polifenol tanin pada teh/kopi membentuk kompleks tidak larut dengan zat besi non-heme', bobot: 0.90\n"
        "}]->(fe);"
    )
    insert_code_box_before(doc, anchor, 'Kode 4.1 Skema Constraint Integritas & Aturan Interaksi Zat Gizi (01 & 02)', kode41)
    insert_p_before(anchor, '', space_after=3)
    insert_p_before(anchor, 'Tabel 4.1 Penjelasan Aturan Eksekusi pada Skrip 01_schema_constraints & 02_knowledge_base_rules',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['Klausa / Pola Cypher', 'Peran Aturan dalam Sistem Berbasis Pengetahuan'],
        rows=[
            ['CREATE CONSTRAINT ... REQUIRE m.id IS UNIQUE',
             'Menjamin keunikan tiap entitas :Makanan lewat kunci id numerik sehingga 4 pasang duplikat nama (seperti Beras Parboiled/parboiled dan Bika ambon/Ambon) tidak saling menimpa.'],
            ['CREATE INDEX ... ON (m.bebas_laktosa)',
             'Mempercepat evaluasi klausa pengecualian (defeasible exception handling) saat kueri penyaringan Intoleransi Laktosa dijalankan.'],
            ['UNWIND [...] AS row MERGE (...)',
             'Membangun secara idempoten simpul inti :TujuanGizi (4), :KondisiKhusus (6), :ZatGizi (8), dan :ProfilGizi (8) tanpa duplikasi bila skrip dijalankan ulang.'],
            ['MERGE (pg)-[:MENDUKUNG {bobot}]->(t)',
             'Mengkodekan derajat kekuatan dukungan profil nutrisi terhadap tujuan diet (0,75–0,95) untuk kalkulasi Skor_Kesesuaian di CQ1.'],
            ['MERGE (c)-[:MELARANG {tingkat}]->(pg|z)',
             'Menetapkan larangan berbasis kelas profil (Diabetes -> Tinggi Gula/Kalori Kosong) dan berbasis zat gizi (Hipertensi -> Natrium; Anemia -> Tanin/Kafein).'],
        ],
        col_widths_in=[2.35, 3.92],
        font_size_pt=8.8
    )
    insert_p_before(anchor, '', space_after=4)

    # 4.2.2 Import CSV
    insert_p_before(anchor, '4.2.2 Pemuatan Dataset CSV dan Pembentukan Relasi Graf (03_import_from_csv.cypher)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    kode42 = (
        "// 03_import_from_csv.cypher — contoh pemuatan :Makanan, :IS_A, :Bahan, dan relasi bersyarat :KondisiKhusus\n"
        "LOAD CSV WITH HEADERS FROM 'file:///nodes_makanan.csv' AS row\n"
        "MERGE (m:Makanan {id: toInteger(row.id)})\n"
        "SET m.nama = row.nama, m.kalori = toFloat(row.kalori), m.protein = toFloat(row.protein),\n"
        "    m.zat_besi_mg = CASE WHEN row.zat_besi_mg <> '' THEN toFloat(row.zat_besi_mg) ELSE null END,\n"
        "    m.bebas_laktosa = (row.bebas_laktosa = 'true')\n"
        "WITH m, row MATCH (k:KategoriPangan {nama: row.kategori}) MERGE (m)-[:IS_A]->(k);\n\n"
        "// Aturan pewarisan kategori & bahan dari CSV\n"
        "MATCH (c_ht:KondisiKhusus {nama: 'Hipertensi'}), (b:Bahan) WHERE b.is_natrium_tinggi = true\n"
        "MERGE (c_ht)-[:MELARANG {tingkat: 'Bahan'}]->(b);\n\n"
        "// Percabangan relasi MELARANG vs MEREKOMENDASIKAN dari rels_makanan_kondisi.csv\n"
        "LOAD CSV WITH HEADERS FROM 'file:///rels_makanan_kondisi.csv' AS row\n"
        "MATCH (m:Makanan {id: toInteger(row.id_makanan)}), (c:KondisiKhusus {nama: row.kondisi})\n"
        "FOREACH (_ IN CASE WHEN row.rel = 'MELARANG' THEN [1] ELSE [] END |\n"
        "  MERGE (c)-[r:MELARANG {tingkat: 'Item'}]->(m) SET r.alasan = row.alasan)\n"
        "FOREACH (_ IN CASE WHEN row.rel = 'MEREKOMENDASIKAN' THEN [1] ELSE [] END |\n"
        "  MERGE (c)-[r:MEREKOMENDASIKAN]->(m) SET r.alasan = row.alasan);"
    )
    insert_code_box_before(doc, anchor, 'Kode 4.2 Cuplikan Skrip Pemuatan 7 Berkas CSV dan Pembentukan Relasi Bersyarat (03)', kode42)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Ekspresi CASE WHEN ... ELSE null menjaga agar mikronutrien yang tidak tersedia pada 359 item '
        'non-TKPI tersimpan sebagai null (bukan 0,0 yang keliru secara klinis). Selanjutnya klausa WITH m, row '
        'menghubungkan setiap node :Makanan ke tepat satu :KategoriPangan melalui relasi [:IS_A] (kardinalitas 1:1). '
        'Pada langkah terakhir, pola idiomatik FOREACH (_ IN CASE WHEN ... THEN [1] ELSE [] END | ...) bertindak sebagai '
        'percabangan kondisional di dalam Cypher untuk memisahkan relasi larangan (MELARANG) dengan relasi anjuran '
        '(MEREKOMENDASIKAN untuk pangan kaya Zat Besi/Vitamin C pada Anemia).',
        space_before=4, space_after=6
    )

    # 4.2.3 CQ1 & CQ1b
    insert_p_before(anchor, '4.2.3 Kueri Mesin Inferensi Rekomendasi Menu Terpersonalisasi (CQ1 & CQ1b)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    kode43 = (
        "// CQ1: Rekomendasi Weight Gain + Kondisi Intoleransi Laktosa (04_competency_questions_cq1_cq5.cypher)\n"
        "MATCH (m:Makanan)-[:IS_A]->(k:KategoriPangan),\n"
        "      (m)-[r:MEMILIKI_PROFIL]->(pg:ProfilGizi)-[d:MENDUKUNG]->(t:TujuanGizi {nama: 'Weight Gain'})\n"
        "WHERE NOT (\n"
        "  EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(k) }\n"
        "  AND coalesce(m.bebas_laktosa, false) = false\n"
        ")\n"
        "AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(pg) }\n"
        "AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(m) }\n"
        "AND NOT (\n"
        "  EXISTS { MATCH (m)-[:MENGANDUNG]->(b:Bahan)<-[:MELARANG]-(:KondisiKhusus {nama: 'Intoleransi Laktosa'}) }\n"
        "  AND coalesce(m.bebas_laktosa, false) = false\n"
        ")\n"
        "RETURN m.id AS ID, m.nama AS Rekomendasi_Menu, k.nama AS Kategori_Pangan,\n"
        "       m.kalori AS Kalori_kkal, m.protein AS Protein_g,\n"
        "       collect(DISTINCT pg.nama) AS Jalur_Penalaran_Profil,\n"
        "       round(sum(r.bobot * d.bobot), 3) AS Skor_Kesesuaian\n"
        "ORDER BY Skor_Kesesuaian DESC, m.protein DESC LIMIT 10;"
    )
    insert_code_box_before(doc, anchor, 'Kode 4.3 Kueri Inferensi Rekomendasi Menu Multi-Hop & Explainability (CQ1)', kode43)
    insert_p_before(anchor, '', space_after=3)
    insert_p_before(anchor, 'Tabel 4.2 Penjelasan Baris demi Baris Aturan Penalaran pada Kueri CQ1',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['Bagian Kueri Cypher', 'Makna Logika / Aturan Inferensi yang Dijalankan'],
        rows=[
            ['MATCH (m)-[:IS_A]->(k), (m)-[r:MEMILIKI_PROFIL]->(pg)-[d:MENDUKUNG]->(t)',
             'Menelusuri jalur 2-hop tujuan gizi sekaligus mengambil kategori taksonomi k setiap makanan sebagai calon rekomendasi.'],
            ['WHERE NOT (EXISTS { ... (k) } AND coalesce(m.bebas_laktosa, false) = false)',
             'Mengeksekusi Aturan FOL (2a): memblokir seluruh anggota kategori terlarang (Olahan Susu), KECUALI jika properti bebas_laktosa bernilai true (defeasible exception).'],
            ['AND NOT EXISTS { ... (pg) } AND NOT EXISTS { ... (m) }',
             'Menyaring larangan tingkat profil gizi (mis. Tinggi Gula pada Diabetes) dan tingkat item individual.'],
            ['AND NOT (EXISTS { (m)-[:MENGANDUNG]->(b)<-[:MELARANG]-(c) } AND ...)',
             'Mengeksekusi Aturan FOL (3a): menolak makanan berkategori non-susu apabila resepnya mengandung bahan berisiko laktosa/natrium.'],
            ['collect(DISTINCT pg.nama) AS Jalur_Penalaran_Profil',
             'Menyediakan mekanisme Explainability: menampilkan profil gizi apa saja yang menjadi dasar rekomendasi menu tersebut.'],
            ['round(sum(r.bobot * d.bobot), 3) AS Skor_Kesesuaian',
             'Menghitung skor kesesuaian agregat dari perkalian bobot keanggotaan profil (r.bobot) dan bobot dukungan tujuan (d.bobot).'],
        ],
        col_widths_in=[2.45, 3.82],
        font_size_pt=8.7
    )
    insert_p_before(anchor, '', space_after=4)

    # 4.2.4 CQ2
    insert_p_before(anchor, '4.2.4 Kueri Verifikasi Pewarisan, Bahan Resep, dan Exception Handling (CQ2)',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    kode44 = (
        "// CQ2: Klasifikasi keputusan pemblokiran vs exception handling pada Intoleransi Laktosa\n"
        "MATCH (m:Makanan)-[:IS_A]->(k:KategoriPangan)\n"
        "OPTIONAL MATCH (m)-[:MENGANDUNG]->(b:Bahan)<-[:MELARANG]-(:KondisiKhusus {nama: 'Intoleransi Laktosa'})\n"
        "OPTIONAL MATCH (c_k:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(k)\n"
        "WITH m, k, c_k, collect(DISTINCT b.nama) AS Bahan_Terdeteksi\n"
        "WHERE c_k IS NOT NULL OR size(Bahan_Terdeteksi) > 0 OR coalesce(m.bebas_laktosa, false) = true\n"
        "RETURN m.id AS ID, m.nama AS Nama_Pangan, k.nama AS Kategori_Pangan,\n"
        "       coalesce(m.bebas_laktosa, false) AS Bebas_Laktosa_Exception, Bahan_Terdeteksi,\n"
        "       CASE\n"
        "         WHEN coalesce(m.bebas_laktosa, false) = true THEN 'LOLOS (Exception Handling)'\n"
        "         WHEN c_k IS NOT NULL THEN 'DIBLOKIR (Pewarisan Kategori IS_A)'\n"
        "         WHEN size(Bahan_Terdeteksi) > 0 THEN 'DIBLOKIR (Multi-Hop Resep Bahan)'\n"
        "         ELSE 'AMAN'\n"
        "       END AS Keputusan_Penalaran\n"
        "ORDER BY Keputusan_Penalaran, m.nama;"
    )
    insert_code_box_before(doc, anchor, 'Kode 4.4 Kueri Audit Keputusan Pewarisan & Pengecualian Intoleransi Laktosa (CQ2)', kode44)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Klausa WITH m, k, c_k, collect(DISTINCT b.nama) AS Bahan_Terdeteksi berfungsi mematerialisasi '
        'hasil dari dua OPTIONAL MATCH terlebih dahulu agar klausa WHERE berikutnya menyaring seluruh 1.346 makanan menjadi '
        'hanya 38 item terdampak (tanpa WITH, WHERE hanya memfilter bagian opsionalnya). Urutan evaluasi CASE WHEN '
        'memprioritaskan pengecualian (bebas_laktosa = true) sebelum pewarisan kategori (c_k IS NOT NULL) dan deteksi '
        'multi-hop bahan (size(Bahan_Terdeteksi) > 0), persis mencerminkan semantik defeasible inheritance.',
        space_before=4, space_after=6
    )

    # 4.2.5 CQ3, CQ4, CQ5 & Topology
    insert_p_before(anchor, '4.2.5 Kueri Interaksi Gizi (CQ3), Substitusi Louvain (CQ4), Sentralitas (CQ5), & Topologi',
                    style='normal', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=4, space_after=3, size_pt=12, bold=True, keep_with_next=True)
    kode45 = (
        "// CQ3: Sinergi 4-Hop Zat Besi + Vitamin C (non-bumbu & aman Hipertensi)\n"
        "MATCH (k_fe:KategoriPangan)<-[:IS_A]-(m_fe:Makanan)-[:MENGANDUNG]->(fe:ZatGizi {nama: 'Zat Besi'})\n"
        "      <-[sin:MENINGKATKAN_PENYERAPAN]-(vc:ZatGizi {nama: 'Vitamin C'})\n"
        "      <-[:MENGANDUNG]-(m_vc:Makanan)-[:IS_A]->(k_vc:KategoriPangan)\n"
        "WHERE NOT k_fe.nama IN ['Bumbu, Lemak & Pelengkap'] AND NOT k_vc.nama IN ['Bumbu, Lemak & Pelengkap']\n"
        "  AND NOT m_fe.nama CONTAINS 'bubuk' AND NOT m_fe.nama CONTAINS 'Bungkil' AND NOT m_fe.nama CONTAINS 'Lemak'\n"
        "  AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Hipertensi'})-[:MELARANG]->(m_fe) } AND m_fe.id <> m_vc.id\n"
        "WITH m_fe, k_fe, m_vc, k_vc, sin ORDER BY m_vc.vitamin_c_mg DESC\n"
        "WITH m_fe, k_fe, sin, collect({nama: m_vc.nama, kat: k_vc.nama, vitc: m_vc.vitamin_c_mg})[0] AS top_vc\n"
        "RETURN m_fe.nama AS Sumber_Zat_Besi, m_fe.zat_besi_mg AS Fe_mg_per_100g,\n"
        "       top_vc.nama AS Pangan_Sinergi_VitC, top_vc.vitc AS VitC_mg_per_100g ORDER BY m_fe.zat_besi_mg DESC LIMIT 10;\n\n"
        "// CQ4: Substitusi aman dalam komunitas Louvain yang sama untuk target 'Keju'\n"
        "MATCH (target:Makanan {nama: 'Keju'})\n"
        "MATCH (alt:Makanan)-[:IS_A]->(k_alt:KategoriPangan), (alt)-[:MEMILIKI_PROFIL]->(:ProfilGizi {nama: 'Tinggi Protein'})\n"
        "WHERE alt.id <> target.id AND alt.community_id = target.community_id\n"
        "  AND NOT k_alt.nama IN ['Camilan, Kue & Gorengan', 'Bumbu, Lemak & Pelengkap']\n"
        "  AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(alt) }\n"
        "  AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Kolesterol Tinggi'})-[:MELARANG]->(alt) }\n"
        "RETURN alt.nama AS Alternatif_Aman, k_alt.nama AS Kategori_Alternatif, alt.protein AS Protein_g,\n"
        "       alt.kalori AS Kalori_kkal, alt.lemak AS Lemak_g ORDER BY alt.protein DESC, alt.lemak ASC LIMIT 10;\n\n"
        "// Metrik Topologi Graf (05_graph_evaluation_gds.cypher)\n"
        "MATCH (n) WITH toFloat(count(n)) AS N\n"
        "MATCH (c) WHERE c:KategoriPangan OR c:ProfilGizi OR c:TujuanGizi OR c:ZatGizi OR c:KondisiKhusus OR c:Bahan\n"
        "WITH N, toFloat(count(c)) AS Total_Concepts MATCH ()-[r]->() WITH N, Total_Concepts, toFloat(count(r)) AS E\n"
        "MATCH ()-[r_isa:IS_A]->() WITH N, Total_Concepts, E, toFloat(count(r_isa)) AS E_ISA\n"
        "RETURN toInteger(N) AS Total_Nodes, toInteger(E) AS Total_Edges, round(E/N, 2) AS Average_Out_Degree,\n"
        "       round((2.0*E)/N, 2) AS Average_Total_Degree, round(E/(N*(N-1.0)), 6) AS Graph_Density,\n"
        "       round(E_ISA/Total_Concepts, 2) AS Inheritance_Richness, round((E-E_ISA)/E, 4) AS Relationship_Richness;"
    )
    insert_code_box_before(doc, anchor, 'Kode 4.5 Kueri Inferensi CQ3, Substitusi CQ4, dan Evaluasi Topologi Graf', kode45)
    insert_p_before(
        anchor,
        'Penjelasan aturan: Pada CQ3, kueri melakukan traversal 4-hop menghubungkan pangan sumber Fe ke pangan sumber Vitamin C '
        'lewat relasi kausal [:MENINGKATKAN_PENYERAPAN], mengecualikan kategori bumbu agar hanya merekomendasikan bahan '
        'lauk/sayur/buah yang dikonsumsi per porsi normal, lalu mengambil pasangan Vitamin C tertinggi per item Fe lewat '
        'collect(...)[0]. Pada CQ4, penyamaan alt.community_id = target.community_id mencari substitusi dalam kluster gizi '
        'serupa sambil mengecualikan kategori camilan/bumbu serta memastikan bebas laktosa dan aman kolesterol. Pada metrik '
        'topologi, Graph Density mengukur kerapatan koneksi E/(N(N-1)), Inheritance Richness mengukur rata-rata keturunan per '
        'konsep (E_ISA / Total_Concepts), dan Relationship Richness mengukur rasio relasi non-taksonomi ((E - E_ISA)/E).',
        space_before=4, space_after=6
    )

    # ==================== BAB V (RESULTS & EVALUATION) ====================
    insert_p_before(
        anchor,
        'BAB V.\nHASIL IMPLEMENTASI, PENGUJIAN, DAN EVALUASI SISTEM',
        style='Heading 1', align=WD_ALIGN_PARAGRAPH.CENTER,
        space_before=0, space_after=10, size_pt=16, bold=True, keep_with_next=True, page_break_before=True
    )

    insert_p_before(anchor, '5.1 Hasil Implementasi Graf Neo4j dan Evaluasi Topologi', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=6, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Seluruh basis pengetahuan telah dimuat ke server lokal Neo4j Community Edition 2026.10.2 (neo4j://localhost:7687) '
        'melalui skrip load_and_verify_neo4j.py. Hasil pengukuran langsung pada Neo4j (Tabel 5.1) menunjukkan terbentuknya '
        f"{topo['Total_Nodes']} simpul dan {topo['Total_Edges']} relasi dengan Relationship Richness sebesar "
        f"{topo['Relationship_Richness']} (85,75% relasi merupakan relasi semantik non-taksonomi) serta Inheritance "
        f"Richness sebesar {topo['Inheritance_Richness']}. Visualisasi aktual jaringan pada Neo4j Browser diperlihatkan pada Gambar 5.1.",
        space_after=4
    )

    insert_p_before(anchor, 'Tabel 5.1 Statistik Topologi & Distribusi Komponen Knowledge Graph Neo4j (Live Verified)',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['Metrik Topologi Graf', 'Nilai Terukur', 'Distribusi Simpul & Relasi', 'Jumlah'],
        rows=[
            ['Total Simpul (Total Nodes)', f"{topo['Total_Nodes']:,}".replace(',', '.'), 'Simpul :Makanan / :Bahan / :KategoriPangan',
             f"{node_map['Makanan']} / {node_map['Bahan']} / {node_map['KategoriPangan']}"],
            ['Total Relasi (Total Edges)', f"{topo['Total_Edges']:,}".replace(',', '.'), 'Simpul :ProfilGizi, :ZatGizi, :Kondisi, :Tujuan',
             f"{node_map['ProfilGizi']} / {node_map['ZatGizi']} / {node_map['KondisiKhusus']} / {node_map['TujuanGizi']}"],
            ['Average Out-Degree / Total Degree', f"{topo['Average_Out_Degree']} / {topo['Average_Total_Degree']}", 'Relasi [:MENGANDUNG] (Bahan + ZatGizi)',
             f"{rel_map['MENGANDUNG']:,}".replace(',', '.')],
            ['Graph Density', f"{topo['Graph_Density']}", 'Relasi [:MEMILIKI_PROFIL] / [:MELARANG]',
             f"{rel_map['MEMILIKI_PROFIL']} / {rel_map['MELARANG']}"],
            ['Inheritance Richness (E_ISA / Konsep)', f"{topo['Inheritance_Richness']}", 'Relasi [:IS_A] dan [:MEREKOMENDASIKAN]',
             f"{rel_map['IS_A']} / {rel_map['MEREKOMENDASIKAN']}"],
            ['Relationship Richness', f"{topo['Relationship_Richness']}", 'Relasi [:MENDUKUNG] / Interaksi ZatGizi',
             f"{rel_map['MENDUKUNG']} / {rel_map['MENINGKATKAN_PENYERAPAN'] + rel_map['MENGHAMBAT_PENYERAPAN']}"],
            ['Kluster Komunitas Louvain', f"{verif['louvain_community_count']} komunitas", 'Skor Modularitas Louvain',
             f"{verif['louvain_modularity']}"],
        ],
        col_widths_in=[1.75, 0.98, 2.42, 1.12],
        font_size_pt=8.9
    )
    insert_p_before(anchor, '', space_after=4)

    if os.path.exists(NEO4J_SCREENSHOT):
        insert_figure_before(
            anchor, NEO4J_SCREENSHOT, 6.2,
            'Gambar 5.1 Tampilan Aktual Graf Basis Pengetahuan dan Detail Simpul pada Neo4j Browser (localhost:7474)'
        )

    insert_p_before(anchor, '5.2 Hasil Pengujian Fungsional Competency Questions (CQ1–CQ5)', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Seluruh kueri Competency Questions dieksekusi langsung ke Neo4j dan dicatat waktu responsnya (latensi) serta '
        'keluaran aktualnya (Tabel 5.2 sampai Tabel 5.5). Mayoritas kueri berjalan di bawah 50 milidetik.',
        space_after=4
    )

    cq2_counts = Counter(r['Keputusan_Penalaran'] for r in verif['CQ2_Inheritance_And_Exception_Handling']['rows'])
    insert_p_before(anchor, 'Tabel 5.2 Ringkasan Hasil Uji dan Latensi Eksekusi Competency Questions pada Neo4j',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['Uji', 'Skenario Pengujian', 'Latensi', 'Jumlah Baris', 'Status & Ringkasan Temuan'],
        rows=[
            ['CQ1', 'Weight Gain + Intoleransi Laktosa', f"{verif['CQ1_Weight_Gain_Intoleransi_Laktosa']['latency_ms']} ms", '10 (LIMIT 10)',
             'Lolos. Rekomendasi skor 2,435 dengan jalur [Tinggi Karbohidrat Kompleks, Padat Energi, Tinggi Protein].'],
            ['CQ1b', 'Weight Loss + Diabetes + Hipertensi', f"{verif['CQ1b_Weight_Loss_Diabetes_Hipertensi']['latency_ms']} ms", '10 (LIMIT 10)',
             'Lolos. Seluruh pangan manis/tinggi karbo/tinggi natrium tersaring; top skor 2,48.'],
            ['CQ2', 'Pewarisan IS_A, Multi-Hop Bahan, & Exception Laktosa', f"{verif['CQ2_Inheritance_And_Exception_Handling']['latency_ms']} ms", '38 item terdampak',
             f"Lolos. {cq2_counts['DIBLOKIR (Pewarisan Kategori IS_A)']} diblokir kategori, {cq2_counts['DIBLOKIR (Multi-Hop Resep Bahan)']} diblokir bahan resep, {cq2_counts['LOLOS (Exception Handling)']} lolos exception."],
            ['CQ3', 'Sinergi Fe + Vit C (4-hop traversal)', f"{verif['CQ3_Sinergi_VitC_Fe']['latency_ms']} ms", '10 pasangan',
             'Lolos. Oncom Kedele, Lamtoro, Ikan calo/Teri berpasangan dengan Daun singkong ambon (220 mg Vit C).'],
            ['CQ3b', 'Deteksi Inhibitor Tanin/Kafein', f"{verif['CQ3b_Inhibitor_Tanin_Fe']['latency_ms']} ms", '5 minuman',
             'Lolos. Kopi bagian larut, Kopi instan, Teh, Teh hijau, dan Teh melati ditandai sebagai penghambat Fe.'],
            ['CQ4', 'Substitusi Aman Keju (Kluster Louvain #6)', f"{verif['CQ4_Substitusi_Louvain_Keju']['latency_ms']} ms", '10 alternatif',
             'Lolos. Ikan kayu kering (70,7g P), Ikan Teri Kering tawar (68,7g P), dan Ikan Gabus kering lolos filter.'],
            ['CQ5', 'Sentralitas PageRank & Degree :ProfilGizi', f"{verif['CQ5_PageRank_ProfilGizi']['latency_ms']} ms", '8 profil',
             'Lolos. Rendah Lemak (PR 0,056550) dan Rendah Kalori (PR 0,039593) menempati peringkat tertinggi.'],
        ],
        col_widths_in=[0.48, 1.65, 0.72, 0.85, 2.57],
        font_size_pt=8.5
    )
    insert_p_before(anchor, '', space_after=4)

    # Tabel 5.3: Top-5 CQ1 & CQ1b
    insert_p_before(anchor, 'Tabel 5.3 Sampel Top-5 Rekomendasi Menu Terpersonalisasi Hasil Kueri CQ1 dan CQ1b',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    cq1_5_rows = []
    for r in verif['CQ1_Weight_Gain_Intoleransi_Laktosa']['rows'][:5]:
        cq1_5_rows.append(['CQ1 (Weight Gain)', str(r['ID']), r['Rekomendasi_Menu'], r['Kategori_Pangan'],
                           f"{r['Kalori_kkal']} / {r['Protein_g']}g", str(r['Skor_Kesesuaian'])])
    for r in verif['CQ1b_Weight_Loss_Diabetes_Hipertensi']['rows'][:5]:
        cq1_5_rows.append(['CQ1b (Weight Loss)', str(r['ID']), r['Rekomendasi_Menu'], r['Kategori_Pangan'],
                           f"{r['Kalori_kkal']} / {r['Protein_g']}g", str(r['Skor_Kesesuaian'])])
    insert_table_before(
        doc, anchor,
        headers=['Skenario', 'ID', 'Nama Menu Rekomendasi', 'Kategori Pangan', 'Kal / Prot', 'Skor'],
        rows=cq1_5_rows,
        col_widths_in=[1.15, 0.45, 1.85, 1.32, 0.95, 0.55],
        font_size_pt=8.6
    )
    insert_p_before(anchor, '', space_after=4)

    # Tabel 5.4: Representative CQ2 rows (all 10 multi-hop + 8 exceptions + sample category blocks)
    insert_p_before(anchor, 'Tabel 5.4 Sampel Keputusan Penalaran CQ2: Pewarisan Kategori, Multi-Hop Bahan, & Exception Handling',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    cq2_all = verif['CQ2_Inheritance_And_Exception_Handling']['rows']
    cq2_sample = (
        [r for r in cq2_all if 'Kategori' in r['Keputusan_Penalaran']][:4] +
        [r for r in cq2_all if 'Multi-Hop' in r['Keputusan_Penalaran']][:5] +
        [r for r in cq2_all if 'LOLOS' in r['Keputusan_Penalaran']][:5]
    )
    cq2_tbl_rows = [
        [str(r['ID']), r['Nama_Pangan'], r['Kategori_Pangan'],
         'Ya' if r['Bebas_Laktosa_Exception'] else 'Tidak',
         ', '.join(r['Bahan_Terdeteksi']) if r['Bahan_Terdeteksi'] else '-',
         r['Keputusan_Penalaran']]
        for r in cq2_sample
    ]
    insert_table_before(
        doc, anchor,
        headers=['ID', 'Nama Pangan', 'Kategori Pangan', 'Exception', 'Bahan Resep', 'Keputusan Penalaran'],
        rows=cq2_tbl_rows,
        col_widths_in=[0.42, 1.55, 1.25, 0.65, 0.78, 1.62],
        font_size_pt=8.3
    )
    insert_p_before(anchor, '', space_after=4)

    # Tabel 5.5: CQ3 & CQ4
    insert_p_before(anchor, 'Tabel 5.5 Sampel Hasil Sinergi Zat Besi + Vitamin C (CQ3) dan Substitusi Louvain untuk Keju (CQ4)',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    cq34_rows = []
    for r in verif['CQ3_Sinergi_VitC_Fe']['rows'][:4]:
        cq34_rows.append(['CQ3 Sinergi', f"{r['Sumber_Zat_Besi']} ({r['Fe_mg_per_100g']} mg Fe)",
                          f"+ {r['Pangan_Sinergi_VitC']} ({r['VitC_mg_per_100g']} mg Vit C)"])
    for r in verif['CQ4_Substitusi_Louvain_Keju']['rows'][:4]:
        cq34_rows.append(['CQ4 Substitusi', f"Pengganti Keju (Kluster #{r['Kluster_Louvain']})",
                          f"{r['Alternatif_Aman']} ({r['Kategori_Alternatif']}: {r['Protein_g']}g P, {r['Lemak_g']}g L)"])
    insert_table_before(
        doc, anchor,
        headers=['Uji', 'Entitas Utama / Target', 'Pasangan Sinergi / Alternatif Aman Terpilih'],
        rows=cq34_rows,
        col_widths_in=[0.95, 2.30, 3.02],
        font_size_pt=8.7
    )
    insert_p_before(anchor, '', space_after=4)

    insert_p_before(anchor, '5.3 Analisis Sentralitas PageRank dan Komunitas Louvain', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Karena direktori plugin Neo4j Graph Data Science (/var/lib/neo4j/plugins/) pada server lokal belum terpasang, '
        'algoritma PageRank (damping factor = 0,85; 50 iterasi) dan Louvain Community Detection dieksekusi secara eksak '
        'pada topologi graf yang sama lalu propertinya (pagerank dan community_id) ditulis langsung ke simpul Neo4j. '
        'Algoritma Louvain mengelompokkan 1.346 pangan ke dalam 9 komunitas nutrisi dengan skor modularitas 0,4944 '
        '(ukuran kluster: 362, 305, 231, 138, 134, 82, 72, 18, dan 4 item). Hasil peringkat PageRank profil gizi '
        'ditunjukkan pada Tabel 5.6, sedangkan simpul makanan dengan konektivitas tertinggi meliputi Gulai ikan masakan '
        '(0,000921), Ayam goreng kentucky dada (0,000912), Ayam goreng Kentucky paha (0,000912), dan Teri balado masakan (0,000907).',
        space_after=4
    )
    insert_p_before(anchor, 'Tabel 5.6 Peringkat Sentralitas PageRank 8 Simpul :ProfilGizi pada Knowledge Graph',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    pr_rows = [
        [str(idx + 1), r['Simpul_ProfilGizi'], str(r['Jumlah_Makanan_Terhubung']), str(r['Jumlah_Tujuan_Didukung']), f"{r['Skor_PageRank']:.6f}"]
        for idx, r in enumerate(verif['CQ5_PageRank_ProfilGizi']['rows'])
    ]
    insert_table_before(
        doc, anchor,
        headers=['Peringkat', 'Simpul :ProfilGizi', 'Jumlah Makanan', 'Tujuan Didukung', 'Skor PageRank'],
        rows=pr_rows,
        col_widths_in=[0.80, 2.20, 1.15, 1.12, 1.00],
        font_size_pt=9.0
    )
    insert_p_before(anchor, '', space_after=6)

    insert_p_before(anchor, '5.4 Pembagian Tugas Anggota Kelompok', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=0, space_after=4, size_pt=14, bold=True, keep_with_next=True, page_break_before=True)

    # ==================== BAB VI (KESIMPULAN & SARAN) ====================
    # Insert BAB VI right before DAFTAR PUSTAKA (after Table 1)
    insert_p_before(
        dafpus_h,
        'BAB VI.\nKESIMPULAN DAN SARAN',
        style='Heading 1', align=WD_ALIGN_PARAGRAPH.CENTER,
        space_before=0, space_after=10, size_pt=16, bold=True, keep_with_next=True, page_break_before=True
    )
    insert_p_before(dafpus_h, '6.1 Kesimpulan', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=6, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    add_labeled_bullet_before(
        dafpus_h, '1. Transformasi DIKW dan Validasi Data: ',
        'Pengintegrasian Indonesian Food and Drink Nutrition Dataset, Indonesian Food Recipes Dataset, dan TKPI Kemenkes RI '
        'berhasil membersihkan 15 anomali nutrisi fisik/typo, menandai 4 pasang duplikat nama, mengklasifikasikan 100% dari '
        '1.346 makanan ke 13 kategori pangan, mengekstrak 21 simpul :Bahan dari 289 resep, serta memperkaya 987 item dengan '
        'mikronutrien Fe, Vitamin C, Kalsium, Natrium, dan Serat.'
    )
    add_labeled_bullet_before(
        dafpus_h, '2. Model Semantic Network 5 Prinsip: ',
        f"Implementasi di Neo4j 2026.10.2 menghasilkan {topo['Total_Nodes']} simpul dan {topo['Total_Edges']} relasi "
        f"dengan 7 label entitas dan 8 kosakata relasi terkontrol, Relationship Richness {topo['Relationship_Richness']}, "
        f"serta Inheritance Richness {topo['Inheritance_Richness']}."
    )
    add_labeled_bullet_before(
        dafpus_h, '3. Formalisasi FOL & Penalaran Cypher Transparan: ',
        'Tujuh kelompok aturan First-Order Logic—mencakup diskretisasi profil berbobot, pewarisan [:IS_A], pengecualian '
        'bebas_laktosa = true, penelusuran multi-hop [:MENGANDUNG]->(:Bahan), dan interaksi sinergi/inhibitor :ZatGizi—'
        'terbukti berjalan akurat melalui kueri Cypher dengan latensi mayoritas di bawah 50 ms serta menyediakan jalur '
        'penalaran eksplisit (explainability).'
    )
    add_labeled_bullet_before(
        dafpus_h, '4. Evaluasi CQ1–CQ5 & Analisis Graf: ',
        'Seluruh lima Competency Questions lolos uji pada graf aktual Neo4j, termasuk deteksi presisi 38 item terdampak '
        'Intoleransi Laktosa (20 pewarisan kategori, 10 multi-hop bahan resep, 8 pengecualian), 9 kluster komunitas Louvain '
        f"(modularitas {verif['louvain_modularity']}), dan identifikasi Rendah Lemak (PR 0,056550) serta Rendah Kalori "
        '(PR 0,039593) sebagai simpul profil paling sentral.'
    )

    insert_p_before(dafpus_h, '6.2 Saran', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=8, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    add_labeled_bullet_before(
        dafpus_h, '1. Instalasi Plugin Neo4j GDS Native: ',
        'Menambahkan berkas JAR Neo4j Graph Data Science ke /var/lib/neo4j/plugins/ agar prosedur gds.pageRank.write dan '
        'gds.louvain.write dapat dipanggil langsung di dalam Neo4j Browser tanpa langkah komputasi eksternal.'
    )
    add_labeled_bullet_before(
        dafpus_h, '2. Pengembangan Antarmuka Konsultasi Web: ',
        'Membangun antarmuka pengguna berbasis web/REST API yang terhubung ke Bolt neo4j://localhost:7687 sehingga pengguna '
        'awam dapat memilih tujuan diet dan kondisi kesehatannya tanpa perlu menulis kueri Cypher.'
    )
    add_labeled_bullet_before(
        dafpus_h, '3. Validasi Klinis Lanjutan & Indeks Glikemik: ',
        'Menambahkan data kadar purin kuantitatif, indeks glikemik, dan kolesterol laboratorium bersama pakar gizi klinik '
        'untuk memperhalus bobot aturan pada kondisi Diabetes Melitus, Kolesterol Tinggi, dan Asam Urat.'
    )

    # Ensure DAFTAR PUSTAKA also has page_break_before=True cleanly and adds the 2 extra references
    dafpus_h.paragraph_format.page_break_before = True
    all_ps = doc.paragraphs
    bib_start_idx = next(i for i, p in enumerate(all_ps) if 'DAFTAR PUSTAKA' in p.text and p.style.name == 'Heading 1')
    last_bib = all_ps[-1]
    existing_bib_text = '\n'.join(p.text for p in all_ps[bib_start_idx:])
    for needle, pre_t, ital_t, post_t in [
        ('albertnathaniel12', 'Nathaniel, A. (2024). ', 'Indonesian Food Recipes Dataset',
         '. Kaggle Open Data Repository. Diakses dari: https://www.kaggle.com/datasets/albertnathaniel12/food-recipes-dataset'),
        ('Panganku', 'Kementerian Kesehatan Republik Indonesia. (2020). ', 'Tabel Komposisi Pangan Indonesia (TKPI) / Panganku',
         '. Jakarta: Direktorat Gizi Masyarakat Kemenkes RI.'),
    ]:
        if needle not in existing_bib_text:
            p_bib = doc.add_paragraph()
            p_bib.style = last_bib.style
            p_bib.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            pf_b = p_bib.paragraph_format
            pf_b.space_before = last_bib.paragraph_format.space_before or Pt(0)
            pf_b.space_after = last_bib.paragraph_format.space_after or Pt(6)
            pf_b.left_indent = last_bib.paragraph_format.left_indent or Inches(0.5)
            pf_b.first_line_indent = last_bib.paragraph_format.first_line_indent or Inches(-0.5)
            r_a = p_bib.add_run(pre_t)
            set_run_font(r_a, size_pt=12, color=BLACK)
            r_b = p_bib.add_run(ital_t)
            set_run_font(r_b, size_pt=12, italic=True, color=BLACK)
            r_c = p_bib.add_run(post_t)
            set_run_font(r_c, size_pt=12, color=BLACK)

    settings_el = doc.settings.element
    if settings_el.find(qn('w:updateFields')) is None:
        uf = OxmlElement('w:updateFields')
        uf.set(qn('w:val'), 'true')
        settings_el.append(uf)

    doc.save(TARGET_DOCX)
    print("Initial report DOCX saved:", TARGET_DOCX)

    # Render PDF to extract exact TOC page numbers
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', PDF_DIR, TARGET_DOCX], check=True)
    pdf_path = os.path.join(PDF_DIR, 'Laporan_FP_RSBP_Horeg_mania.pdf')
    txt = subprocess.check_output(['pdftotext', pdf_path, '-'], text=True)
    pages = txt.split('\x0c')

    toc_targets = [
        ('BAB I. PENDAHULUAN', 'BAB I.', 1),
        ('1.1 Latar Belakang', '1.1 Latar Belakang', 2),
        ('1.2 Rumusan Masalah', '1.2 Rumusan Masalah', 2),
        ('1.3 Batasan Masalah', '1.3 Batasan Masalah', 2),
        ('1.4 Tujuan', '1.4 Tujuan', 2),
        ('1.5 Manfaat', '1.5 Manfaat', 2),
        ('BAB II. TINJAUAN PUSTAKA', 'BAB II.', 1),
        ('2.1 Studi Terdahulu dan Analisis Celah (Gap Analysis)', '2.1 Studi Terdahulu', 2),
        ('2.2 Hierarki DIKW dan Siklus Rekayasa Pengetahuan', '2.2 Hierarki DIKW', 2),
        ('2.3 Prinsip Pemodelan Dunia Nyata dan Logika Formal (FOL)', '2.3 Prinsip Pemodelan', 2),
        ('2.4 Semantic Network, Basis Data Graf Neo4j, dan Graph Data Science', '2.4 Semantic Network', 2),
        ('2.5 Konsep Gizi Seimbang, Manajemen Berat Badan, dan Interaksi Zat Gizi', '2.5 Konsep Gizi Seimbang', 2),
        ('BAB III. METODOLOGI DAN PERANCANGAN BASIS PENGETAHUAN', 'BAB III.', 1),
        ('3.1 Arsitektur Sistem dan Transformasi DIKW', '3.1 Arsitektur Sistem', 2),
        ('3.2 Perumusan Competency Questions (CQs)', '3.2 Perumusan Competency', 2),
        ('3.3 Akuisisi Data, Knowledge Validation, dan Pengayaan Dataset', '3.3 Akuisisi Data', 2),
        ('3.4 Pemodelan Semantic Network (5 Prinsip Pemodelan Dunia Nyata)', '3.4 Pemodelan Semantic Network', 2),
        ('BAB IV. ATURAN INFERENSI DAN IMPLEMENTASI KUERI CYPHER', 'BAB IV.', 1),
        ('4.1 Formalisasi Lengkap Aturan Inferensi dalam First-Order Logic (FOL)', '4.1 Formalisasi Lengkap', 2),
        ('4.2 Implementasi Skrip Cypher dan Penjelasan Aturan Eksekusi', '4.2 Implementasi Skrip Cypher', 2),
        ('BAB V. HASIL IMPLEMENTASI, PENGUJIAN, DAN EVALUASI SISTEM', 'BAB V.', 1),
        ('5.1 Hasil Implementasi Graf Neo4j dan Evaluasi Topologi', '5.1 Hasil Implementasi Graf', 2),
        ('5.2 Hasil Pengujian Fungsional Competency Questions (CQ1–CQ5)', '5.2 Hasil Pengujian Fungsional', 2),
        ('5.3 Analisis Sentralitas PageRank dan Komunitas Louvain', '5.3 Analisis Sentralitas PageRank', 2),
        ('5.4 Pembagian Tugas Anggota Kelompok', '5.4 Pembagian Tugas', 2),
        ('BAB VI. KESIMPULAN DAN SARAN', 'BAB VI.', 1),
        ('6.1 Kesimpulan', '6.1 Kesimpulan', 2),
        ('6.2 Saran', '6.2 Saran', 2),
        ('DAFTAR PUSTAKA', 'DAFTAR PUSTAKA', 1),
    ]

    toc_entries = []
    for display_label, search_needle, level in toc_targets:
        found_pg = '?'
        for pi, ptxt in enumerate(pages[2:], start=3):
            if search_needle in ptxt:
                found_pg = str(pi)
                break
        toc_entries.append((display_label, found_pg, level))
        print(f"  TOC [{level}] {display_label} -> p.{found_pg}")

    # Update TOC w:sdtContent cleanly
    doc2 = docx.Document(TARGET_DOCX)
    body2 = doc2.element.body
    sdt_el = next(el for el in body2 if el.tag.endswith('}sdt'))
    sdt_content = sdt_el.find(qn('w:sdtContent'))

    old_ps = sdt_content.findall(qn('w:p'))
    first_p = old_ps[0]
    last_p = old_ps[-1]
    for p_el in old_ps[1:-1]:
        sdt_content.remove(p_el)

    for fixed_p in (first_p, last_p):
        for tab_el in fixed_p.findall('.//' + qn('w:tab')):
            if tab_el.get(qn('w:pos')) == '12000':
                tab_el.set(qn('w:pos'), '9026')

    dafpus_pg = next((pg for lbl, pg, _ in toc_entries if lbl == 'DAFTAR PUSTAKA'), '?')
    t_elems = last_p.findall('.//' + qn('w:t'))
    if t_elems:
        t_elems[-1].text = str(dafpus_pg)

    for title_txt, pg_str, lvl in toc_entries[:-1]:
        indent_dxa = 0 if lvl == 1 else 320
        is_bold = 1 if lvl == 1 else 0
        p_xml = (
            f'<w:p {nsdecls("w")}>'
            f'<w:pPr>'
            f'<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9026"/></w:tabs>'
            f'<w:spacing w:before="{"70" if lvl==1 else "22"}" w:after="16" w:line="240" w:lineRule="auto"/>'
            f'<w:ind w:left="{indent_dxa}"/>'
            f'</w:pPr>'
            f'<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'
            f'<w:b w:val="{is_bold}"/><w:color w:val="000000"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>'
            f'<w:t xml:space="preserve">{title_txt.replace("&", "&amp;")}</w:t></w:r>'
            f'<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'
            f'<w:b w:val="{is_bold}"/><w:color w:val="000000"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>'
            f'<w:tab/><w:t>{pg_str}</w:t></w:r>'
            f'</w:p>'
        )
        last_p.addprevious(parse_xml(p_xml))

    doc2.save(TARGET_DOCX)
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', PDF_DIR, TARGET_DOCX], check=True)
    print("Final monochrome report DOCX and PDF saved successfully.")


if __name__ == '__main__':
    build_final_report()
