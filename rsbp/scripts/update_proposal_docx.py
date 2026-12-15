#!/usr/bin/env python3
"""
Update /home/yoga/Downloads/Proposal RSBP Horeg mania.docx in place
from /home/yoga/tugas/rsbp/docs/Proposal RSBP Horeg mania.backup.docx,
integrating all cleaned dataset findings, 13-category taxonomy, :Bahan nodes,
6 synchronized clinical conditions, updated DIKW & Semantic Network diagrams,
Cypher scripts, live verified Neo4j evaluation results (CQ1-CQ5, topology,
PageRank & Louvain), and updated Bibliography.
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
TARGET_DOCX = '/home/yoga/Downloads/Proposal RSBP Horeg mania.docx'
ARCH_IMG = '/home/yoga/tugas/rsbp/docs/arsitektur_dikw_neo4j.png'
SKEMA_IMG = '/home/yoga/tugas/rsbp/docs/skema_semantic_network.png'
VERIF_JSON = '/home/yoga/tugas/rsbp/neo4j/verification_results.json'
ENRICHED_CSV = '/home/yoga/tugas/rsbp/data/indonesian_nutrition_enriched.csv'
PDF_DIR = '/home/yoga/tugas/rsbp/docs'


def set_run_font(run, name='Times New Roman', size_pt=12, bold=False, italic=False, color=None):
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


def set_cell_shading(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn('w:shd')):
        tcPr.remove(old)
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def set_cell_margins(cell, top=80, bottom=80, left=120, right=120):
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


def set_table_borders(tbl, color='94A3B8', sz='4'):
    tblPr = tbl._tbl.tblPr
    for old in tblPr.findall(qn('w:tblBorders')):
        tblPr.remove(old)
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)


def insert_p_before(anchor_p, text='', style='normal', align=WD_ALIGN_PARAGRAPH.JUSTIFY,
                    space_before=0, space_after=6, line_spacing=1.15,
                    font_name='Times New Roman', size_pt=12, bold=False, italic=False, color=None,
                    keep_with_next=False, left_indent_in=0.0):
    p = anchor_p.insert_paragraph_before()
    if style and style in anchor_p._parent.part.document.styles:
        p.style = style
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    pf.keep_with_next = keep_with_next
    if left_indent_in:
        pf.left_indent = Inches(left_indent_in)
    if text:
        r = p.add_run(text)
        set_run_font(r, name=font_name, size_pt=size_pt, bold=bold, italic=italic, color=color)
    return p


def add_labeled_bullet_before(anchor_p, label, body_text, indent_in=0.25):
    p = insert_p_before(anchor_p, '', style='normal', align=WD_ALIGN_PARAGRAPH.JUSTIFY,
                        space_before=0, space_after=4, left_indent_in=indent_in)
    r1 = p.add_run(label)
    set_run_font(r1, size_pt=12, bold=True)
    r2 = p.add_run(body_text)
    set_run_font(r2, size_pt=12, bold=False)
    return p


def insert_table_before(doc, anchor_p, headers, rows, col_widths_in, font_size_pt=9.5,
                        header_bg='1F4E78', zebra_bg='F8FAFC'):
    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)

    # Prevent row split across pages
    for row in tbl.rows:
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement('w:cantSplit'))

    # Repeat header row on page break
    hdr_trPr = tbl.rows[0]._tr.get_or_add_trPr()
    hdr_trPr.append(OxmlElement('w:tblHeader'))

    for ci, h_text in enumerate(headers):
        cell = tbl.cell(0, ci)
        cell.width = Inches(col_widths_in[ci])
        set_cell_shading(cell, header_bg)
        set_cell_margins(cell, top=90, bottom=90, left=100, right=100)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h_text)
        set_run_font(r, size_pt=font_size_pt, bold=True, color=RGBColor(0xFF, 0xFF, 0xFF))

    for ri, row_vals in enumerate(rows):
        for ci, val in enumerate(row_vals):
            cell = tbl.cell(ri + 1, ci)
            cell.width = Inches(col_widths_in[ci])
            if ri % 2 == 1:
                set_cell_shading(cell, zebra_bg)
            set_cell_margins(cell, top=52, bottom=52, left=95, right=95)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.1
            r = p.add_run(str(val))
            set_run_font(r, size_pt=font_size_pt, bold=False, color=RGBColor(0x0F, 0x17, 0x2A))

    anchor_p._p.addprevious(tbl._tbl)
    return tbl


def insert_code_box_before(doc, anchor_p, title, code_text):
    tbl = doc.add_table(rows=2, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color='CBD5E1', sz='6')

    c0 = tbl.cell(0, 0)
    c0.width = Inches(6.27)
    set_cell_shading(c0, '1E293B')
    set_cell_margins(c0, top=70, bottom=70, left=120, right=120)
    p0 = c0.paragraphs[0]
    p0.paragraph_format.space_before = Pt(0)
    p0.paragraph_format.space_after = Pt(0)
    p0.paragraph_format.keep_with_next = True
    r0 = p0.add_run(title)
    set_run_font(r0, name='Times New Roman', size_pt=10, bold=True, color=RGBColor(0xFF, 0xFF, 0xFF))

    c1 = tbl.cell(1, 0)
    c1.width = Inches(6.27)
    set_cell_shading(c1, 'F1F5F9')
    set_cell_margins(c1, top=90, bottom=90, left=120, right=120)
    p1 = c1.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p1.paragraph_format.space_before = Pt(0)
    p1.paragraph_format.space_after = Pt(0)
    p1.paragraph_format.line_spacing = 1.08
    r1 = p1.add_run(code_text)
    set_run_font(r1, name='DejaVu Sans Mono', size_pt=8.2, bold=False, color=RGBColor(0x0F, 0x17, 0x2A))

    anchor_p._p.addprevious(tbl._tbl)
    return tbl


def insert_figure_before(anchor_p, img_path, width_in, caption_text):
    p_img = insert_p_before(anchor_p, '', style='normal', align=WD_ALIGN_PARAGRAPH.CENTER,
                            space_before=6, space_after=3, keep_with_next=True)
    run_img = p_img.add_run()
    run_img.add_picture(img_path, width=Inches(width_in))
    p_cap = insert_p_before(anchor_p, caption_text, style='normal', align=WD_ALIGN_PARAGRAPH.CENTER,
                            space_before=0, space_after=8, size_pt=10.5, italic=True, color=RGBColor(0x33, 0x41, 0x55))
    return p_img, p_cap


def set_paragraph_text(p, text, bold=False, italic=False, size_pt=12):
    for r in list(p.runs):
        p._p.remove(r._r)
    r = p.add_run(text)
    set_run_font(r, name='Times New Roman', size_pt=size_pt, bold=bold, italic=italic)


def build_updated_docx():
    # Load live verified data
    with open(VERIF_JSON, encoding='utf-8') as f:
        verif = json.load(f)
    with open(ENRICHED_CSV, encoding='utf-8') as f:
        enriched = list(csv.DictReader(f))

    kat_counts = Counter(r['kategori_pangan'] for r in enriched)
    topo = verif['topology']['rows'][0]
    node_map = {r['Label']: r['Jumlah'] for r in verif['node_counts']['rows']}
    rel_map = {r['Relasi']: r['Jumlah'] for r in verif['rel_counts']['rows']}

    # Restore cleanly from backup
    shutil.copy2(BACKUP_DOCX, TARGET_DOCX)
    doc = docx.Document(TARGET_DOCX)

    # 1. Update Bab 1.2 (P19), Bab 1.3 (P24, P26), Bab 1.4 (P29, P30)
    set_paragraph_text(
        doc.paragraphs[19],
        '1. Bagaimana mengakuisisi, memvalidasi anomali, dan mentransformasikan data nutrisi mentah pada '
        'Indonesian Food and Drink Nutrition Dataset bersama pengayaan resep masakan Indonesia serta mikronutrien '
        'TKPI Kemenkes RI ke dalam basis pengetahuan terstruktur sesuai hierarki DIKW?'
    )
    set_paragraph_text(
        doc.paragraphs[24],
        '1. Sumber data utama entitas makanan dan minuman lokal mengacu pada dataset publik Indonesian Food and Drink '
        'Nutrition Dataset (1.346 entri: nama pangan, kalori, protein, lemak, karbohidrat, dan gambar) yang diperkaya '
        'secara terintegrasi dengan Indonesian Food Recipes Dataset (14.945 resep Kaggle — 289 resep tervalidasi dan '
        'diekstrak menjadi 21 simpul :Bahan) serta Tabel Komposisi Pangan Indonesia (TKPI) Kementerian Kesehatan RI '
        '(987 item dipetakan untuk atribut zat besi, vitamin C, kalsium, natrium, dan serat), disertai klasifikasi '
        'taksonomi 13 :KategoriPangan dan pembersihan 15 anomali data nutrisi.'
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
        'terkaya oleh taksonomi 13 kategori pangan, ekstraksi bahan resep, serta mikronutrien TKPI Kemenkes RI.'
    )
    set_paragraph_text(
        doc.paragraphs[30],
        '2. Membangun model Semantic Network pada Neo4j yang memadukan pewarisan taksonomi (IS-A), pembobotan profil '
        'nutrisi, penelusuran bahan resep (:Bahan), interaksi sinergi/inhibitor zat gizi, serta aturan pengecualian '
        'pantangan medis (defeasible exception handling).'
    )

    # 2. Add Tabel 2.1 in Bab 2.1 (right before P39 '2.2 Hierarki DIKW...')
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
        font_size_pt=9.5
    )
    insert_p_before(p39, '', space_before=0, space_after=4)

    # 3. Rebuild BAB III (replace paragraphs between 'BAB III.' heading and 'Jobdesk pengerjaan:')
    # Find anchors dynamically
    bab3_h = next(p for p in doc.paragraphs if 'BAB III.' in p.text)
    jobdesk_p = next(p for p in doc.paragraphs if 'Jobdesk pengerjaan:' in p.text)
    dafpus_h = next(p for p in doc.paragraphs if 'DAFTAR PUSTAKA' in p.text and p.style.name == 'Heading 1')

    # Update BAB III title slightly
    set_paragraph_text(bab3_h, 'BAB III.\nDESAIN SISTEM DAN IMPLEMENTASI', bold=True, size_pt=16)

    # Remove old body paragraphs strictly between bab3_h and jobdesk_p
    body_el = doc.element.body
    children = list(body_el)
    idx_start = children.index(bab3_h._p)
    idx_end = children.index(jobdesk_p._p)
    for elem in children[idx_start + 1:idx_end]:
        body_el.remove(elem)

    # Now insert comprehensive Bab 3 sections before jobdesk_p
    anchor = jobdesk_p

    # --- 3.1 ---
    insert_p_before(anchor, '3.1 Arsitektur Sistem dan Alur Kerja DIKW', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=8, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Desain arsitektur Sistem Berbasis Pengetahuan Rekomendasi Gizi ini mengintegrasikan lima aktivitas inti Knowledge '
        'Engineering ke dalam hierarki DIKW (Data, Information, Knowledge, Wisdom). Alur kerja dimulai dari akuisisi '
        'tiga sumber data mentah (Data Level), dilanjutkan proses audit, pembersihan anomali, klasifikasi taksonomi 13 '
        'kategori pangan, ekstraksi simpul bahan resep, serta pengayaan mikronutrien TKPI Kemenkes RI (Information Level). '
        'Pengetahuan kemudian dimodelkan ke dalam Semantic Network pada basis data graf Neo4j 2026.10.2 yang dikawal aturan '
        'First-Order Logic (Knowledge Level), sehingga mesin inferensi Cypher mampu mengeksekusi penelusuran multi-hop '
        'untuk menghasilkan rekomendasi dan substitusi menu yang transparan beserta jalur penalarannya (Wisdom Level).',
        space_after=6
    )
    insert_figure_before(
        anchor, ARCH_IMG, 6.2,
        'Gambar 3.1 Arsitektur Transformasi DIKW, Knowledge Validation, dan Mesin Inferensi Neo4j'
    )

    # --- 3.2 ---
    insert_p_before(anchor, '3.2 Perumusan Competency Questions (CQs)', style='Heading 2',
                    align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Sebagai tolok ukur fungsionalitas dan kelengkapan basis pengetahuan pada Neo4j, dirumuskan lima Competency '
        'Questions (CQ1–CQ5) yang harus dapat dijawab secara deterministik dan dapat dijelaskan melalui penelusuran graf:',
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
        col_widths_in=[0.65, 2.95, 2.67],
        font_size_pt=9.2
    )
    insert_p_before(anchor, '', space_after=4)

    # --- 3.3 ---
    insert_p_before(anchor, '3.3 Akuisisi Pengetahuan, Pembersihan Data (Knowledge Validation), dan Pengayaan',
                    style='Heading 2', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Tahap Knowledge Validation terhadap file gabungan awal (nutrition_resep_gabungan.xlsx, 1.346 baris) menemukan '
        'empat celah kualitas data yang diselesaikan secara terprogram melalui skrip Python build_clean_dataset.py sehingga '
        'menghasilkan dataset bersih nutrition_resep_gabungan_CLEAN.xlsx dan indonesian_nutrition_enriched.csv:',
        space_after=4
    )

    add_labeled_bullet_before(
        anchor,
        '1. Normalisasi 15 Anomali Fisik & Salah Ketik Data (per 100 g): ',
        'Ditemukan 4 entri dengan karbohidrat > 100 g/100 g (Kacang Telur 124,8 g; Kerupuk Udang berpati 332,0 g; '
        'Opak Singkong 104,0 g; Pilus 647,0 g), 9 entri dengan total P+L+C > 100 g atau salah salin kolom yang memicu '
        'false positive pantangan kolesterol (Bubur L=60,0 g -> 0,4 g; Pepaya segar L=12,0 g -> 0,1 g sesuai ralat TKPI '
        'ER073; Kerupuk Sayong; Kerupuk Udang; Kacang Sukro Putih; Kue Tambang; serta 3 entri dendeng mujahir), dan 2 '
        'salah ketik karbohidrat terhadap referensi TKPI Kemenkes RI (Santan kelapa saja 55,6 g -> 5,6 g yang sebelumnya '
        'memicu false flag diabetes; Kue Koya 7,9 g -> 77,5 g tervalidasi persamaan Atwater 365,5 kkal ~ 366 kkal). Selain '
        'itu, 4 pasang duplikat nama (case-insensitive: Beras Parboiled/parboiled, Bika ambon/Ambon, Rebon segar, Terasi '
        'Merah/merah) ditandai dan diamankan menggunakan kunci primer numerik unik id.'
    )

    insert_p_before(anchor, 'Tabel 3.2 Sampel Perbaikan Anomali Nutrisi (Knowledge Validation per 100 g)',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    insert_table_before(
        doc, anchor,
        headers=['ID', 'Nama Pangan', 'Nilai Awal (K / P / L / KH)', 'Nilai Bersih (K / P / L / KH)', 'Keterangan Validasi & Dampak'],
        rows=[
            ['175', 'Bubur', '60 / 1,0 / 60,0 / 13,0', '60 / 1,0 / 0,4 / 13,0', 'Duplikasi angka kalori ke lemak; hapus false flag kolesterol'],
            ['654', 'Kacang Telur', '748 / 20,8 / 20,8 / 124,8', '533 / 10,0 / 29,0 / 56,7', 'Normalisasi artefak skala porsi 25 g -> 100 g'],
            ['751', 'Kerupuk Udang berpati', '359 / 17,2 / 68,2 / 332,0', '359 / 17,2 / 6,8 / 57,2', 'Koreksi pergeseran desimal & kolom makro (total 417,4 g)'],
            ['799', 'Kue Koya', '366 / 4,2 / 4,3 / 7,9', '366 / 4,2 / 4,3 / 77,5', 'Koreksi typo karbohidrat berdasar TKPI AP062 & hukum Atwater'],
            ['950', 'Opak Singkong', '940 / 36,0 / 42,0 / 104,0', '467 / 3,6 / 18,0 / 72,5', 'Normalisasi artefak konversi porsi 5 g -> 100 g'],
            ['982', 'Pepaya segar', '46 / 0,5 / 12,0 / 12,2', '46 / 0,5 / 0,1 / 12,2', 'Ralat resmi TKPI ER073; hapus false flag kolesterol'],
            ['991', 'Pilus', '514 / 1,0 / 27,8 / 647,0', '514 / 1,0 / 27,8 / 64,7', 'Salah ketik koma desimal 64,7 -> 647,0 (Atwater 513 kkal)'],
            ['1074', 'Santan (kelapa saja)', '324 / 4,2 / 34,3 / 55,6', '324 / 4,2 / 34,3 / 5,6', 'Koreksi typo TKPI KP004 & baris 1075; hapus false flag diabetes'],
        ],
        col_widths_in=[0.50, 1.35, 1.35, 1.35, 1.72],
        font_size_pt=8.8
    )
    insert_p_before(anchor, '', space_after=4)

    add_labeled_bullet_before(
        anchor,
        '2. Klasifikasi Taksonomi 13 Kategori Pangan (:KategoriPangan): ',
        'Kolom resep_kategori awal hanya terisi pada 78 dari 1.346 baris. Dibangun pengklasifikasi berbasis aturan '
        'deterministik dan kurasi override sehingga 100% dari 1.346 entri pangan terpetakan bersih ke 13 kategori induk '
        '(0 item tersisa di kategori LAINNYA).'
    )

    insert_p_before(anchor, 'Tabel 3.3 Distribusi 1.346 Entri Pangan ke dalam 13 Kelas Taksonomi :KategoriPangan',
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
        font_size_pt=9.0
    )
    insert_p_before(anchor, '', space_after=4)

    add_labeled_bullet_before(
        anchor,
        '3. Pengayaan Resep, Ekstraksi :Bahan, dan Mikronutrien TKPI Kemenkes RI: ',
        'Cakupan resep ditingkatkan menjadi 289 masakan tervalidasi (87 resep kurasi dari dataset Kaggle Indonesian Food '
        'Recipes setelah memperbaiki salah-cocok pada sayur tumis/beras merah/es krim/spageti, serta 202 template resep '
        'Indonesia). Dari bahan resep diekstraksi 1.340 relasi [:MENGANDUNG] ke 21 simpul kanonik :Bahan (Garam, Kecap, '
        'Penyedap, Terasi/Petis, Saus, Santan, Minyak Goreng, Gula, Susu, Keju, Mentega/Margarin, Telur, Tepung, dll.). '
        'Secara paralel, pencocokan ke TKPI Kemenkes RI berhasil memetakan 987 item (73,3%) sehingga tersedia atribut '
        'Zat Besi (403 item >= 2,5 mg), Vitamin C (139 item >= 15 mg), Kalsium (331 item >= 100 mg), Serat (223 item >= 3 g), '
        'dan Natrium.'
    )

    add_labeled_bullet_before(
        anchor,
        '4. Sinkronisasi 6 Kondisi Khusus dan Diskretisasi 8 Profil Gizi: ',
        'Kondisi darah_rendah awal (hanya 2 entri alkohol) digantikan dengan intoleransi_laktosa (31 item berbahan/kategori '
        'susu disertai 8 pengecualian bebas_laktosa = true seperti Es Krim Coconut milk dan Susu Kedelai) serta '
        'anemia_defisiensi_besi (507 item: 502 sumber Fe/Vit C dan 5 inhibitor tanin pada teh/kopi), sambil menyinkronkan '
        'diabetes (571 item), hipertensi/darah_tinggi (368 item setelah menangkap natrium dari bahan resep & TKPI Na >= 400 mg), '
        'kolesterol (371 item), dan mempertahankan asam_urat (429 item) sebagai kondisi klinis ke-6.'
    )

    insert_p_before(anchor, 'Tabel 3.4 Aturan Diskretisasi 8 Simpul :ProfilGizi dan Pembobotan ke :TujuanGizi',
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
        font_size_pt=8.9
    )
    insert_p_before(anchor, '', space_after=4)

    # --- 3.4 ---
    insert_p_before(anchor, '3.4 Pemodelan Semantic Network (5 Prinsip Pemodelan Dunia Nyata)',
                    style='Heading 2', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Struktur basis data graf pada Neo4j 2026.10.2 dibangun dengan menerapkan lima prinsip pemodelan dunia nyata secara ketat:',
        space_after=4
    )
    add_labeled_bullet_before(
        anchor, '1. Entity (7 Tipe Simpul/Nodes): ',
        ':Makanan (1.346), :KategoriPangan (13), :Bahan (21), :ProfilGizi (8), :ZatGizi (8), :KondisiKhusus (6), dan :TujuanGizi (4).'
    )
    add_labeled_bullet_before(
        anchor, '2. Attribute (Properti Simpul & Busur): ',
        'Simpul :Makanan menyimpan id (Integer unik), nama, kalori, protein, lemak, karbohidrat, serat_g, zat_besi_mg, '
        'kalsium_mg, natrium_mg, vitamin_c_mg, tkpi_kode, gambar, resep_judul, resep_sumber, bebas_laktosa (Boolean), '
        'anomali_catatan, pagerank (Float), serta community_id (Integer). Relasi :MEMILIKI_PROFIL, :MENDUKUNG, dan '
        'interaksi zat gizi dilengkapi bobot kuantitatif (Float).'
    )
    add_labeled_bullet_before(
        anchor, '3. Relation (8 Kosakata Busur Berarah Terkendali): ',
        '[:IS_A], [:MEMILIKI_PROFIL], [:MENDUKUNG], [:MENGANDUNG] (menghubungkan makanan ke :Bahan maupun :ZatGizi), '
        '[:MELARANG] (tingkat Kategori, Profil, Bahan, ZatGizi, dan Item), [:MEREKOMENDASIKAN], '
        '[:MENINGKATKAN_PENYERAPAN], dan [:MENGHAMBAT_PENYERAPAN].'
    )
    add_labeled_bullet_before(
        anchor, '4. Taxonomy & Defeasible Exception Handling: ',
        'Relasi (:Makanan)-[:IS_A]->(:KategoriPangan) mewariskan larangan otomatis (misalnya Intoleransi Laktosa melarang '
        'Olahan Susu; Kolesterol Tinggi & Asam Urat melarang Jeroan), namun dikawal mekanisme pengecualian melalui '
        'properti bebas_laktosa = true agar Es Krim (Coconut milk) di bawah Olahan Susu maupun Susu Kedelai dan Keju '
        'Kacang Tanah tidak salah blokir.'
    )
    add_labeled_bullet_before(
        anchor, '5. Constraints (Batasan Integritas Skema): ',
        'Menerapkan constraint UNIQUE pada :Makanan(id) serta nama keenam entitas konseptual lainnya, index pada '
        ':Makanan(nama) dan :Makanan(bebas_laktosa), serta kardinalitas 1:1 antara setiap :Makanan dan :KategoriPangan.'
    )
    insert_figure_before(
        anchor, SKEMA_IMG, 6.2,
        'Gambar 3.2 Skema Semantic Network Rekomendasi Gizi, Ekstraksi :Bahan, dan Interaksi Zat Gizi pada Neo4j'
    )

    # --- 3.5 ---
    insert_p_before(anchor, '3.5 Formalisasi Logika Predikat (FOL) dan Skrip Cypher',
                    style='Heading 2', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Sebelum ditransformasikan menjadi kueri Cypher pada Neo4j, aturan penalaran diformalisasikan ke dalam '
        'First-Order Logic (FOL) untuk menjamin konsistensi semantik dan kejelasan jalur penjelasan:',
        space_after=4
    )
    insert_p_before(
        anchor,
        'Aturan 1 — Rekomendasi Menu dengan Pewarisan Kategori, Filter Multi-Hop Bahan, & Exception Handling:',
        space_before=2, space_after=2, bold=True, size_pt=11.5
    )
    insert_p_before(
        anchor,
        '∀m, k, pg, t, c ( IsA(m, k) ∧ MemilikiProfil(m, pg) ∧ Mendukung(pg, t) ∧ '
        '¬(Melarang(c, k) ∧ ¬BebasLaktosa(m)) ∧ ¬Melarang(c, pg) ∧ '
        '¬(∃b Mengandung(m, b) ∧ Melarang(c, b) ∧ ¬BebasLaktosa(m)) ∧ ¬Melarang(c, m) → Direkomendasikan(m, t, c) )',
        align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=6,
        font_name='DejaVu Sans Mono', size_pt=9.2, italic=False
    )
    insert_p_before(
        anchor,
        'Aturan 2 — Deteksi Sinergi Penyerapan & Peringatan Inhibitor Zat Besi:',
        space_before=2, space_after=2, bold=True, size_pt=11.5
    )
    insert_p_before(
        anchor,
        '∀m1, m2, z1, z2 ( Mengandung(m1, z1) ∧ Mengandung(m2, z2) ∧ MeningkatkanPenyerapan(z2, z1) → SinergiKonsumsi(m1, m2, z1) )\n'
        '∀m, z_inh, z_target ( Mengandung(m, z_inh) ∧ MenghambatPenyerapan(z_inh, z_target) → PeringatanInhibitor(m, z_inh, z_target) )',
        align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=6,
        font_name='DejaVu Sans Mono', size_pt=9.2, italic=False
    )

    kode1 = (
        "CREATE CONSTRAINT makanan_id_unique IF NOT EXISTS FOR (m:Makanan) REQUIRE m.id IS UNIQUE;\n"
        "// Pemuatan entitas :Makanan, relasi taksonomi [:IS_A], :ProfilGizi, :Bahan, dan :ZatGizi\n"
        "LOAD CSV WITH HEADERS FROM 'file:///nodes_makanan.csv' AS row\n"
        "MERGE (m:Makanan {id: toInteger(row.id)})\n"
        "SET m.nama = row.nama, m.kalori = toFloat(row.kalori), m.protein = toFloat(row.protein),\n"
        "    m.lemak = toFloat(row.lemak), m.karbohidrat = toFloat(row.karbohidrat),\n"
        "    m.zat_besi_mg = CASE WHEN row.zat_besi_mg <> '' THEN toFloat(row.zat_besi_mg) ELSE null END,\n"
        "    m.vitamin_c_mg = CASE WHEN row.vitamin_c_mg <> '' THEN toFloat(row.vitamin_c_mg) ELSE null END,\n"
        "    m.tkpi_kode = row.tkpi_kode, m.bebas_laktosa = (row.bebas_laktosa = 'true')\n"
        "WITH m, row MATCH (k:KategoriPangan {nama: row.kategori}) MERGE (m)-[:IS_A]->(k);"
    )
    insert_code_box_before(doc, anchor, 'Kode 3.1 Constraint Skema & Skrip Cypher Pembentukan Graf Pengetahuan Neo4j', kode1)
    insert_p_before(anchor, '', space_after=4)

    kode2 = (
        "// CQ1: Rekomendasi Weight Gain + Intoleransi Laktosa dengan Pewarisan, Filter Bahan, & Exception\n"
        "MATCH (m:Makanan)-[:IS_A]->(k:KategoriPangan),\n"
        "      (m)-[r:MEMILIKI_PROFIL]->(pg:ProfilGizi)-[d:MENDUKUNG]->(t:TujuanGizi {nama: 'Weight Gain'})\n"
        "WHERE NOT (EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(k) }\n"
        "           AND coalesce(m.bebas_laktosa, false) = false)\n"
        "  AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(m) }\n"
        "  AND NOT (EXISTS { MATCH (m)-[:MENGANDUNG]->(b:Bahan)<-[:MELARANG]-(:KondisiKhusus {nama: 'Intoleransi Laktosa'}) }\n"
        "           AND coalesce(m.bebas_laktosa, false) = false)\n"
        "RETURN m.id AS ID, m.nama AS Rekomendasi_Menu, k.nama AS Kategori_Pangan,\n"
        "       m.kalori AS Kalori_kkal, m.protein AS Protein_g,\n"
        "       collect(DISTINCT pg.nama) AS Jalur_Penalaran_Profil,\n"
        "       round(sum(r.bobot * d.bobot), 3) AS Skor_Kesesuaian\n"
        "ORDER BY Skor_Kesesuaian DESC, m.protein DESC LIMIT 10;"
    )
    insert_code_box_before(doc, anchor, 'Kode 3.2 Kueri Mesin Inferensi Multi-Hop & Explainability (CQ1)', kode2)
    insert_p_before(anchor, '', space_after=6)

    # --- 3.6 ---
    insert_p_before(anchor, '3.6 Hasil Implementasi Graf Neo4j dan Evaluasi Pengujian (CQ1–CQ5, PageRank, & Louvain)',
                    style='Heading 2', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)
    insert_p_before(
        anchor,
        'Basis data graf di-import dan dievaluasi secara langsung pada server lokal Neo4j Community Edition 2026.10.2 '
        '(neo4j://localhost:7687) melalui skrip load_and_verify_neo4j.py. Karena direktori plugin Neo4j Graph Data '
        'Science (GDS) belum terpasang pada server lokal, perhitungan PageRank (damping = 0,85; 50 iterasi) dan '
        'Louvain Community Detection dilakukan secara eksak atas topologi graf yang sama lalu hasilnya dituliskan kembali '
        'ke properti pagerank dan community_id di setiap simpul Neo4j agar kueri CQ4 dan CQ5 tetap berjalan native di Cypher.',
        space_after=4
    )

    insert_p_before(anchor, 'Tabel 3.5 Statistik Topologi & Distribusi Komponen Knowledge Graph Neo4j (Live Verified)',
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

    insert_p_before(anchor, 'Tabel 3.6 Hasil Pengujian Competency Questions (CQ1–CQ5) & Latensi Eksekusi Live Neo4j',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
    cq1_top = ', '.join(f"{r['Rekomendasi_Menu']} ({r['Protein_g']}g P, skor {r['Skor_Kesesuaian']})" for r in verif['CQ1_Weight_Gain_Intoleransi_Laktosa']['rows'][:3])
    cq1b_top = ', '.join(f"{r['Rekomendasi_Menu']} ({r['Kalori_kkal']} kkal, {r['Protein_g']}g P)" for r in verif['CQ1b_Weight_Loss_Diabetes_Hipertensi']['rows'][:3])
    cq2_counts = Counter(r['Keputusan_Penalaran'] for r in verif['CQ2_Inheritance_And_Exception_Handling']['rows'])
    cq3_top = ', '.join(f"{r['Sumber_Zat_Besi']} ({r['Fe_mg_per_100g']} mg Fe)" for r in verif['CQ3_Sinergi_VitC_Fe']['rows'][:3])
    cq4_top = ', '.join(f"{r['Alternatif_Aman']} ({r['Protein_g']}g P)" for r in verif['CQ4_Substitusi_Louvain_Keju']['rows'][:3])

    insert_table_before(
        doc, anchor,
        headers=['Uji CQ', 'Skenario Uji', 'Latensi', 'Ringkasan Hasil Terverifikasi di Neo4j'],
        rows=[
            ['CQ1', 'Weight Gain + Intoleransi Laktosa',
             f"{verif['CQ1_Weight_Gain_Intoleransi_Laktosa']['latency_ms']} ms",
             f"Top 3: {cq1_top}; jalur profil [Tinggi Karbohidrat Kompleks, Padat Energi, Tinggi Protein]."],
            ['CQ1b', 'Weight Loss + Diabetes + Hipertensi',
             f"{verif['CQ1b_Weight_Loss_Diabetes_Hipertensi']['latency_ms']} ms",
             f"Top 3: {cq1b_top}; seluruh item tinggi gula/karbo/natrium otomatis tersaring (skor 2,48)."],
            ['CQ2', 'Pewarisan IS_A, Multi-Hop Bahan, & Exception Intoleransi Laktosa',
             f"{verif['CQ2_Inheritance_And_Exception_Handling']['latency_ms']} ms",
             f"{verif['CQ2_Inheritance_And_Exception_Handling']['row_count']} item terdampak terdeteksi presisi: "
             f"{cq2_counts['DIBLOKIR (Pewarisan Kategori IS_A)']} diblokir kategori Olahan Susu, "
             f"{cq2_counts['DIBLOKIR (Multi-Hop Resep Bahan)']} diblokir multi-hop bahan resep (Ayam Kentucky, Martabak manis, Kue sus, Soto betawi), "
             f"dan {cq2_counts['LOLOS (Exception Handling)']} lolos exception bebas_laktosa=true (Es Krim Coconut milk, Susu Kedelai, Keju Kacang Tanah, dll.)."],
            ['CQ3', 'Sinergi Vit C + Fe & Inhibitor Tanin Teh/Kopi',
             f"{verif['CQ3_Sinergi_VitC_Fe']['latency_ms']} ms / {verif['CQ3b_Inhibitor_Tanin_Fe']['latency_ms']} ms",
             f"Sinergi Fe + Daun singkong ambon segar (220 mg Vit C): {cq3_top}; serta terdeteksi 5 minuman inhibitor tanin (Teh & Kopi)."],
            ['CQ4', 'Substitusi Aman untuk Keju (Kluster Louvain #6)',
             f"{verif['CQ4_Substitusi_Louvain_Keju']['latency_ms']} ms",
             f"Dalam komunitas #6 (bebas laktosa & kolesterol aman): {cq4_top}."],
            ['CQ5', 'Sentralitas PageRank & Degree :ProfilGizi',
             f"{verif['CQ5_PageRank_ProfilGizi']['latency_ms']} ms",
             "Rendah Lemak (769 makanan, PR 0,056550) & Rendah Kalori (539 makanan, PR 0,039593) menempati sentralitas tertinggi."],
        ],
        col_widths_in=[0.55, 1.55, 0.85, 3.32],
        font_size_pt=8.7
    )
    insert_p_before(anchor, '', space_after=4)

    insert_p_before(anchor, 'Tabel 3.7 Peringkat Sentralitas PageRank 8 Simpul :ProfilGizi pada Knowledge Graph',
                    align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=4, size_pt=10.5, bold=True, keep_with_next=True)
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

    # --- 3.7 ---
    insert_p_before(anchor, '3.7 Pembagian Tugas Anggota Kelompok',
                    style='Heading 2', align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=4, size_pt=14, bold=True, keep_with_next=True)

    # Style existing Jobdesk table (Table 1) nicely
    job_tbl = doc.tables[1]
    set_table_borders(job_tbl, color='94A3B8', sz='4')
    for ci, cell in enumerate(job_tbl.rows[0].cells):
        set_cell_shading(cell, '1F4E78')
        set_cell_margins(cell, top=80, bottom=80, left=90, right=90)
        for p in cell.paragraphs:
            for r in p.runs:
                set_run_font(r, size_pt=9.5, bold=True, color=RGBColor(0xFF, 0xFF, 0xFF))
    for ri in range(1, len(job_tbl.rows)):
        for cell in job_tbl.rows[ri].cells:
            if ri % 2 == 0:
                set_cell_shading(cell, 'F8FAFC')
            set_cell_margins(cell, top=70, bottom=70, left=90, right=90)
            for p in cell.paragraphs:
                for r in p.runs:
                    set_run_font(r, size_pt=9.0, bold=False, color=RGBColor(0x0F, 0x17, 0x2A))

    # 4. Update DAFTAR PUSTAKA (add Kaggle Recipes & TKPI Kemenkes RI with matching hanging indent)
    all_ps = doc.paragraphs
    bib_start_idx = next(i for i, p in enumerate(all_ps) if 'DAFTAR PUSTAKA' in p.text and p.style.name == 'Heading 1')
    last_bib = all_ps[-1]
    existing_bib_text = '\n'.join(p.text for p in all_ps[bib_start_idx:])
    for entry_parts in [
        ('albertnathaniel12', 'Nathaniel, A. (2024). ', 'Indonesian Food Recipes Dataset',
         '. Kaggle Open Data Repository. Diakses dari: https://www.kaggle.com/datasets/albertnathaniel12/food-recipes-dataset'),
        ('Panganku', 'Kementerian Kesehatan Republik Indonesia. (2020). ', 'Tabel Komposisi Pangan Indonesia (TKPI) / Panganku',
         '. Jakarta: Direktorat Gizi Masyarakat Kemenkes RI.'),
    ]:
        needle, pre_t, ital_t, post_t = entry_parts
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
            set_run_font(r_a, size_pt=12)
            r_b = p_bib.add_run(ital_t)
            set_run_font(r_b, size_pt=12, italic=True)
            r_c = p_bib.add_run(post_t)
            set_run_font(r_c, size_pt=12)

    # Enable updateFields in settings.xml so Word refreshes TOC on open
    settings_el = doc.settings.element
    if settings_el.find(qn('w:updateFields')) is None:
        uf = OxmlElement('w:updateFields')
        uf.set(qn('w:val'), 'true')
        settings_el.append(uf)

    doc.save(TARGET_DOCX)
    print("Initial DOCX saved to:", TARGET_DOCX)

    # Convert to PDF to inspect actual heading page numbers & update TOC display cache
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', PDF_DIR, TARGET_DOCX], check=True)
    pdf_path = os.path.join(PDF_DIR, 'Proposal RSBP Horeg mania.pdf')
    txt = subprocess.check_output(['pdftotext', pdf_path, '-'], text=True)
    pages = txt.split('\x0c')

    # Locate exact page number of every Heading 1 / Heading 2 in the rendered PDF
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
        ('BAB III. DESAIN SISTEM DAN IMPLEMENTASI', 'BAB III.', 1),
        ('3.1 Arsitektur Sistem dan Alur Kerja DIKW', '3.1 Arsitektur Sistem', 2),
        ('3.2 Perumusan Competency Questions (CQs)', '3.2 Perumusan Competency', 2),
        ('3.3 Akuisisi Pengetahuan, Pembersihan Data (Knowledge Validation), dan Pengayaan', '3.3 Akuisisi Pengetahuan', 2),
        ('3.4 Pemodelan Semantic Network (5 Prinsip Pemodelan Dunia Nyata)', '3.4 Pemodelan Semantic Network', 2),
        ('3.5 Formalisasi Logika Predikat (FOL) dan Skrip Cypher', '3.5 Formalisasi Logika Predikat', 2),
        ('3.6 Hasil Implementasi Graf Neo4j dan Evaluasi Pengujian (CQ1–CQ5 & GDS)', '3.6 Hasil Implementasi Graf', 2),
        ('3.7 Pembagian Tugas Anggota Kelompok', '3.7 Pembagian Tugas', 2),
        ('DAFTAR PUSTAKA', 'DAFTAR PUSTAKA', 1),
    ]

    toc_entries = []
    for display_label, search_needle, level in toc_targets:
        found_pg = None
        for pi, ptxt in enumerate(pages[2:], start=3):  # skip cover (1) & TOC (2)
            if search_needle in ptxt:
                found_pg = pi
                break
        if found_pg is None:
            found_pg = '?'
        toc_entries.append((display_label, str(found_pg), level))
        print(f"  TOC [{level}] {display_label} -> p.{found_pg}")

    # Replace cached lines inside w:sdtContent so TOC displays accurate pages everywhere
    doc2 = docx.Document(TARGET_DOCX)
    body2 = doc2.element.body
    sdt_el = next(el for el in body2 if el.tag.endswith('}sdt'))
    sdt_content = sdt_el.find(qn('w:sdtContent'))

    # Preserve first paragraph (TOC header + fldChar begin) and last paragraph (DAFTAR PUSTAKA + fldChar end)
    old_ps = sdt_content.findall(qn('w:p'))
    first_p = old_ps[0]
    last_p = old_ps[-1]
    for p_el in old_ps[1:-1]:
        sdt_content.remove(p_el)

    # Fix tab width to fit 6.27in content area (9026 dxa) on first_p & last_p
    for fixed_p in (first_p, last_p):
        for tab_el in fixed_p.findall('.//' + qn('w:tab')):
            if tab_el.get(qn('w:pos')) == '12000':
                tab_el.set(qn('w:pos'), '9026')

    # Update DAFTAR PUSTAKA page number inside last_p
    dafpus_pg = next((pg for lbl, pg, _ in toc_entries if lbl == 'DAFTAR PUSTAKA'), '?')
    t_elems = last_p.findall('.//' + qn('w:t'))
    if t_elems:
        t_elems[-1].text = str(dafpus_pg)

    # Insert updated entries (excluding DAFTAR PUSTAKA which lives in last_p) before last_p
    for title_txt, pg_str, lvl in toc_entries[:-1]:
        indent_dxa = 0 if lvl == 1 else 320
        is_bold = 1 if lvl == 1 else 0
        p_xml = (
            f'<w:p {nsdecls("w")}>'
            f'<w:pPr>'
            f'<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9026"/></w:tabs>'
            f'<w:spacing w:before="{"80" if lvl==1 else "30"}" w:after="20" w:line="240" w:lineRule="auto"/>'
            f'<w:ind w:left="{indent_dxa}"/>'
            f'</w:pPr>'
            f'<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'
            f'<w:b w:val="{is_bold}"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>'
            f'<w:t xml:space="preserve">{title_txt.replace("&", "&amp;")}</w:t></w:r>'
            f'<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'
            f'<w:b w:val="{is_bold}"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>'
            f'<w:tab/><w:t>{pg_str}</w:t></w:r>'
            f'</w:p>'
        )
        last_p.addprevious(parse_xml(p_xml))

    doc2.save(TARGET_DOCX)
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', PDF_DIR, TARGET_DOCX], check=True)
    print("Final updated DOCX and verification PDF saved successfully.")


if __name__ == '__main__':
    build_updated_docx()
