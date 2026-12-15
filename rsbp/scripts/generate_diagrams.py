import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

DOCS_DIR = '/home/yoga/tugas/rsbp/docs'
os.makedirs(DOCS_DIR, exist_ok=True)


def draw_architecture_diagram():
    fig, ax = plt.subplots(figsize=(14, 6.2), dpi=220)
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 6.2)
    ax.axis('off')
    fig.patch.set_facecolor('#FFFFFF')

    outer = FancyBboxPatch((0.2, 0.2), 13.6, 5.8, boxstyle="round,pad=0.1,rounding_size=0.18",
                           facecolor='#F8FAFC', edgecolor='#CBD5E1', linewidth=1.5, zorder=1)
    ax.add_patch(outer)

    ax.text(7.0, 5.58, "ARSITEKTUR REKAYASA PENGETAHUAN & SISTEM INFERENSI GIZI (DIKW - NEO4J)",
            ha='center', va='center', fontsize=13.5, fontweight='bold', color='#0F172A', zorder=5)

    boxes = [
        {
            'x': 0.55, 'w': 2.9,
            'hdr': '#475569', 'body': '#E2E8F0', 'edge': '#334155',
            'title': "1. DATA MENTAH\n(DIKW: Data)",
            'lines': [
                "• Nutrition Dataset (1.346 item)",
                "• Food Recipes Kaggle (14.945)",
                "• TKPI Kemenkes RI (1.146 entri)",
                "• Atribut: kalori, P, L, KH,",
                "  Fe, Vit C, Na, Ca, Serat"
            ]
        },
        {
            'x': 3.85, 'w': 3.05,
            'hdr': '#1D4ED8', 'body': '#DBEAFE', 'edge': '#1E40AF',
            'title': "2. KNOWLEDGE ENG.\n(DIKW: Information)",
            'lines': [
                "• Cleaning 15 Anomali & 4 Duplikat",
                "• 13 Taksonomi :KategoriPangan",
                "• Ekstraksi 21 :Bahan (289 resep)",
                "• 8 :ProfilGizi & 987 Match TKPI",
                "• 6 Kondisi + Exception Handling"
            ]
        },
        {
            'x': 7.3, 'w': 3.0,
            'hdr': '#047857', 'body': '#D1FAE5', 'edge': '#065F46',
            'title': "3. SEMANTIC NETWORK\n(DIKW: Knowledge)",
            'lines': [
                "• Neo4j 2026.10.2 (Bolt/Cypher)",
                "• 7 Tipe Simpul & Controlled Arcs",
                "• Pewarisan [:IS_A] & [:MELARANG]",
                "• Sinergi / Inhibitor :ZatGizi",
                "• PageRank & Louvain Clustering"
            ]
        },
        {
            'x': 10.7, 'w': 2.75,
            'hdr': '#B45309', 'body': '#FEF3C7', 'edge': '#92400E',
            'title': "4. INFERENCE & UI\n(DIKW: Wisdom)",
            'lines': [
                "• Mesin Inferensi Cypher",
                "• Filter Kontraindikasi 6 Kondisi",
                "• Rekomendasi & Substitusi Menu",
                "• Explainability Path + Skor",
                "• Evaluasi CQ1–CQ5 & Latensi"
            ]
        }
    ]

    for b in boxes:
        x, w = b['x'], b['w']
        body = FancyBboxPatch((x, 1.48), w, 3.62, boxstyle="round,pad=0.02,rounding_size=0.14",
                              facecolor=b['body'], edgecolor=b['edge'], linewidth=1.6, zorder=3)
        ax.add_patch(body)
        hdr = FancyBboxPatch((x, 4.15), w, 0.95, boxstyle="round,pad=0.02,rounding_size=0.14",
                             facecolor=b['hdr'], edgecolor=b['edge'], linewidth=1.6, zorder=4)
        ax.add_patch(hdr)
        ax.text(x + w/2, 4.62, b['title'], ha='center', va='center',
                fontsize=10.5, fontweight='bold', color='white', zorder=5)
        ax.text(x + 0.14, 2.82, "\n".join(b['lines']), ha='left', va='center',
                fontsize=9.3, color='#0F172A', linespacing=1.6, zorder=5)

    for x1, x2 in [(3.48, 3.82), (6.93, 7.27), (10.33, 10.67)]:
        arr = FancyArrowPatch((x1, 3.3), (x2, 3.3), arrowstyle='-|>,head_length=7,head_width=4.5',
                              color='#1E293B', linewidth=2.2, zorder=6)
        ax.add_patch(arr)

    fb = FancyArrowPatch((12.0, 1.42), (2.0, 1.42),
                         connectionstyle="arc3,rad=-0.12",
                         arrowstyle='<->,head_length=6,head_width=4',
                         linestyle='--', color='#64748B', linewidth=1.7, zorder=2)
    ax.add_patch(fb)

    pill = FancyBboxPatch((2.4, 0.42), 9.2, 0.44, boxstyle="round,pad=0.04,rounding_size=0.12",
                          facecolor='#FFFFFF', edgecolor='#94A3B8', linewidth=1.2, zorder=6)
    ax.add_patch(pill)
    ax.text(7.0, 0.64,
            "Siklus Validasi Pengetahuan: Audit 15 Anomali, Competency Questions (CQ1–CQ5), & Evaluasi PageRank / Louvain",
            ha='center', va='center', fontsize=9.2, color='#334155', fontweight='medium', zorder=7)

    out_path = f'{DOCS_DIR}/arsitektur_dikw_neo4j.png'
    plt.tight_layout(pad=0.15)
    plt.savefig(out_path, dpi=220)
    plt.close()


def draw_semantic_network_diagram():
    fig, ax = plt.subplots(figsize=(14.5, 7.8), dpi=220)
    ax.set_xlim(0, 14.5)
    ax.set_ylim(0, 7.8)
    ax.axis('off')
    fig.patch.set_facecolor('#FFFFFF')

    outer = FancyBboxPatch((0.2, 0.2), 14.1, 7.4, boxstyle="round,pad=0.1,rounding_size=0.18",
                           facecolor='#F8FAFC', edgecolor='#CBD5E1', linewidth=1.5, zorder=1)
    ax.add_patch(outer)

    ax.text(7.25, 7.18, "SKEMA SEMANTIC NETWORK REKOMENDASI GIZI & MANAJEMEN BERAT BADAN (NEO4J)",
            ha='center', va='center', fontsize=13.5, fontweight='bold', color='#0F172A', zorder=5)

    nodes = {
        'Kategori': (2.15, 5.85, 2.85, 1.25, ":KategoriPangan (13)", "13 Kelas Taksonomi\n(Olahan Susu, Jeroan, dll.)", '#E0E7FF', '#4338CA', '#312E81'),
        'Kondisi':  (8.05, 5.85, 3.10, 1.25, ":KondisiKhusus (6)", "Laktosa, DM, Hipertensi,\nKolesterol, Anemia, Asam Urat", '#FEE2E2', '#B91C1C', '#7F1D1D'),
        'Makanan':  (2.15, 3.55, 2.95, 1.45, ":Makanan (1.346)", "id, nama, kalori, P, L, KH,\nFe, VitC, Na, bebas_laktosa", '#DBEAFE', '#1D4ED8', '#1E3A8A'),
        'Profil':   (8.05, 3.55, 2.80, 1.35, ":ProfilGizi (8)", "Tinggi Protein, Rendah Kalori,\nKaya Zat Besi, dll.", '#D1FAE5', '#047857', '#064E3B'),
        'Tujuan':   (12.45, 3.55, 2.75, 1.35, ":TujuanGizi (4)", "Weight Loss, Weight Gain,\nGizi Seimbang, Pemulihan", '#FEF3C7', '#B45309', '#78350F'),
        'Bahan':    (2.15, 1.20, 2.85, 1.20, ":Bahan (21)", "Garam, Kecap, Santan,\nSusu, Keju, Minyak, dll.", '#FCE7F3', '#BE185D', '#831843'),
        'ZatGizi':  (8.05, 1.20, 2.95, 1.25, ":ZatGizi (8)", "Zat Besi, Vit C, Kalsium,\nTanin, Natrium, Laktosa", '#F3E8FF', '#7E22CE', '#581C87'),
    }

    for key, (cx, cy, w, h, title, sub, fc, ec, tc) in nodes.items():
        box = FancyBboxPatch((cx - w/2, cy - h/2), w, h, boxstyle="round,pad=0.04,rounding_size=0.22",
                             facecolor=fc, edgecolor=ec, linewidth=2.2, zorder=3)
        ax.add_patch(box)
        ax.text(cx, cy + 0.22, title, ha='center', va='center', fontsize=10.8, fontweight='bold', color=tc, zorder=4)
        ax.text(cx, cy - 0.20, sub, ha='center', va='center', fontsize=8.5, color='#1E293B', linespacing=1.35, zorder=4)

    def draw_edge(p1, p2, label, color, rad=0.0, lx=None, ly=None):
        arr = FancyArrowPatch(p1, p2, connectionstyle=f"arc3,rad={rad}",
                              arrowstyle='-|>,head_length=7,head_width=4.5',
                              color=color, linewidth=2.0, zorder=5)
        ax.add_patch(arr)
        mx = lx if lx is not None else (p1[0] + p2[0]) / 2
        my = ly if ly is not None else (p1[1] + p2[1]) / 2
        ax.text(mx, my, label, ha='center', va='center', fontsize=8.1, fontweight='bold', color=color, zorder=10,
                bbox=dict(boxstyle='round,pad=0.20', facecolor='#FFFFFF', edgecolor=color, linewidth=1.0))

    # Makanan -> Kategori (:IS_A)
    draw_edge((2.15, 4.31), (2.15, 5.19), "[:IS_A]\n(Inheritance)", '#4338CA', lx=1.20, ly=4.75)

    # Makanan -> Profil (:MEMILIKI_PROFIL)
    draw_edge((3.66, 3.55), (6.61, 3.55), "[:MEMILIKI_PROFIL]\n{bobot: Float}", '#047857', lx=5.15, ly=3.55)

    # Profil -> Tujuan (:MENDUKUNG)
    draw_edge((9.49, 3.55), (11.04, 3.55), "[:MENDUKUNG]\n{bobot: Float}", '#B45309', lx=10.26, ly=3.55)

    # Makanan -> Bahan (:MENGANDUNG)
    draw_edge((2.15, 2.79), (2.15, 1.84), "[:MENGANDUNG]\n(Ekstrak Resep)", '#BE185D', lx=1.18, ly=2.32)

    # Makanan -> ZatGizi (:MENGANDUNG)
    draw_edge((3.50, 2.95), (6.54, 1.40), "[:MENGANDUNG]\n{kadar, nilai}", '#7E22CE', rad=0.14, lx=4.75, ly=1.88)

    # Kondisi -> Kategori (:MELARANG)
    draw_edge((6.46, 5.85), (3.62, 5.85), "[:MELARANG]\n(Exception: bebas_laktosa)", '#B91C1C', lx=5.04, ly=5.85)

    # Kondisi -> Profil (:MELARANG)
    draw_edge((8.05, 5.19), (8.05, 4.26), "[:MELARANG]", '#B91C1C', lx=8.05, ly=4.74)

    # Kondisi -> Makanan (:MELARANG / :MEREKOMENDASIKAN)
    draw_edge((6.55, 5.30), (3.65, 4.02), "[:MELARANG |\n:MEREKOMENDASIKAN]", '#DC2626', rad=-0.05, lx=5.08, ly=4.68)

    # Kondisi -> Bahan (:MELARANG) curving cleanly through open channel between Makanan & Profil
    draw_edge((6.82, 5.19), (3.62, 1.48), "[:MELARANG]\n(Natrium / Laktosa)", '#BE123C', rad=-0.20, lx=5.82, ly=2.76)

    # Kondisi -> ZatGizi (:MELARANG) curving cleanly outside [:MENDUKUNG]
    draw_edge((9.52, 5.25), (9.52, 1.78), "[:MELARANG]\n(Tanin / Na / Laktosa)", '#9F1239', rad=-0.46, lx=11.08, ly=2.40)

    # ZatGizi self-loop (:MENINGKATKAN_PENYERAPAN / :MENGHAMBAT_PENYERAPAN)
    loop = FancyArrowPatch((9.56, 1.48), (9.56, 0.94),
                           connectionstyle="arc3,rad=-1.75",
                           arrowstyle='-|>,head_length=7,head_width=4.5',
                           color='#7E22CE', linewidth=2.0, zorder=6)
    ax.add_patch(loop)
    ax.text(12.10, 1.20,
            "[:MENINGKATKAN_PENYERAPAN] (Vit C -> Fe)\n[:MENGHAMBAT_PENYERAPAN] (Tanin/Ca -> Fe)",
            ha='center', va='center', fontsize=8.1, fontweight='bold', color='#6B21A8', zorder=10,
            bbox=dict(boxstyle='round,pad=0.25', facecolor='#FFFFFF', edgecolor='#7E22CE', linewidth=1.1))

    out_path = f'{DOCS_DIR}/skema_semantic_network.png'
    plt.tight_layout(pad=0.15)
    plt.savefig(out_path, dpi=220)
    plt.close()


if __name__ == '__main__':
    draw_architecture_diagram()
    draw_semantic_network_diagram()
    print("Diagrams regenerated successfully.")
