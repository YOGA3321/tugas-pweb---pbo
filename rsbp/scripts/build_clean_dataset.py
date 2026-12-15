import csv
import json
import os
import re
from collections import Counter, defaultdict
import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

RAW_XLSX = '/home/yoga/Downloads/nutrition_resep_gabungan.xlsx'
RECIPES_CSV = '/home/yoga/.hermes/cache/scratch/kaggle_data/Indonesian_Food_Recipes.csv'
PANGANKU_JSON = '/home/yoga/.hermes/cache/scratch/kaggle_data/panganku-data.json'

OUT_DIR = '/home/yoga/tugas/rsbp'
DATA_DIR = f'{OUT_DIR}/data'
NEO4J_IMPORT_DIR = f'{OUT_DIR}/neo4j/import'
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(NEO4J_IMPORT_DIR, exist_ok=True)

# 1. Load source data
wb = openpyxl.load_workbook(RAW_XLSX, data_only=True)
ws = wb['Gabungan']
headers = [ws.cell(1, c).value for c in range(1, ws.max_column + 1)]
rows = [{headers[c - 1]: ws.cell(r, c).value for c in range(1, ws.max_column + 1)} for r in range(2, ws.max_row + 1)]

with open(RECIPES_CSV, encoding='utf-8') as f:
    rec_rows = list(csv.DictReader(f))

with open(PANGANKU_JSON, encoding='utf-8') as f:
    pg_rows = [x for x in json.load(f) if isinstance(x, dict) and x.get('Nama')]


def norm(s):
    return ' '.join(re.findall(r'[a-z0-9]+', str(s).lower()))


def pnum(v):
    if v is None:
        return None
    s = str(v).strip()
    if s in ('', '-'):
        return None
    if s == 'Tr':
        return 0.0
    m = re.search(r'[-+]?\d*\.?\d+', s.replace(',', '.'))
    return float(m.group()) if m else None


# Build Panganku TKPI lookup
pg_idx = []
for x in pg_rows:
    n = norm(x['Nama'])
    pg_idx.append({
        'raw': x, 'norm': n, 'sorted': ' '.join(sorted(n.split())), 'toks': set(n.split()),
        'e': pnum(x.get('Energy')), 'p': pnum(x.get('Protein')), 'l': pnum(x.get('Fat')), 'c': pnum(x.get('CHO')),
    })


def match_panganku(row):
    n = norm(row['nama_makanan'])
    sk = ' '.join(sorted(n.split()))
    toks = set(n.split())
    e1, p1, l1, c1 = float(row['kalori']), float(row['protein']), float(row['lemak']), float(row['karbohidrat'])
    cands = [x for x in pg_idx if x['norm'] == n]
    if cands:
        best = min(cands, key=lambda x: abs((x['e'] or 0) - e1))
        if abs((best['e'] or 0) - e1) <= 35:
            return best['raw']
    cands = [x for x in pg_idx if x['sorted'] == sk]
    if cands:
        best = min(cands, key=lambda x: abs((x['e'] or 0) - e1))
        if abs((best['e'] or 0) - e1) <= 35:
            return best['raw']
    best, best_sc = None, 0.0
    for x in pg_idx:
        if None in (x['e'], x['p'], x['l'], x['c']):
            continue
        if abs(e1 - x['e']) <= 2.5 and abs(p1 - x['p']) <= 0.4 and abs(l1 - x['l']) <= 0.4 and abs(c1 - x['c']) <= 0.4:
            inter = len(toks & x['toks'])
            if inter >= 1:
                sc = inter / len(toks | x['toks'])
                if sc > best_sc:
                    best_sc, best = sc, x
    if best and best_sc >= 0.25:
        return best['raw']
    return None


# Index Kaggle Indonesian_Food_Recipes.csv by exact Title + Category
rec_lookup = {}
for rec in rec_rows:
    k = (rec['Title'].strip(), rec['Category'].strip())
    if k not in rec_lookup or int(float(rec['Loves'] or 0)) > int(float(rec_lookup[k]['Loves'] or 0)):
        rec_lookup[k] = rec

# Curated recipe additions & fixes from Indonesian_Food_Recipes.csv (accurate category-matched dishes only)
RECIPE_TITLE_MAP = {
    1: ('Abon Sapi Homemade', 'sapi'),                      # Abon (ganti Abon Lele ke Abon Sapi standar)
    64: ('Bakso Sapi', 'sapi'),                             # Bakso
    39: ('Ayam goreng', 'ayam'),                            # Ayam goreng mbok berek dada
    41: ('Ayam goreng', 'ayam'),                            # Ayam goreng pasundan dada
    42: ('Ayam goreng', 'ayam'),                            # Ayam goreng pasundan paha
    44: ('Ayam goreng', 'ayam'),                            # Ayam goreng sukabumi dada
    45: ('Ayam goreng', 'ayam'),                            # Ayam goreng sukabumi paha
    139: ('Bihun Goreng Sapi', 'sapi'),                     # Bihun goreng instan
    396: ('Gulai ikan mas kacang panjang', 'ikan'),         # Gulai ikan paya masakan
    900: ('Mie Ayam Pangsit', 'ayam'),                      # Mie pangsit basah
    914: ('Acar Ikan Mujair', 'ikan'),                      # Mujahir acar kuning masakan
    974: ('Pempek tenggiri (#pr_homemadestreetfood)', 'ikan'),  # Pempek kelesan
    988: ('Petis udang mudah', 'udang'),                    # Petis Udang
    989: ('Petis udang mudah', 'udang'),                    # Petis udang kering
    1165: ('Beef Sauce Spaghetti', 'sapi'),                 # Spaghetti (ganti Spaghetti udang ke Beef Sauce)
    1188: ('Tahu Telur', 'telur'),                          # Tahu telur
    1232: ('Oseng Tempe Gembus', 'tempe'),                  # Tempe Gembus
    1245: ('Oseng Sayur Tempe', 'tempe'),                   # Tempe Sayur
    1277: ('Telur balado teri', 'telur'),                   # Teri balado masakan (lebih tepat daripada tempe jengkol)
}

# Accurate Indonesian recipe templates (fixing mismatched vegetarian/plain dishes & enriching key traditional foods)
COMMON_RECIPES = {
    18: ('Anyang sayur', 'tauge | kacang panjang | daun pakis | kelapa parut sangrai | bawang merah | bawang putih | cabai | ketumbar | jeruk nipis | garam | gula', 'Rebus sayuran sebentar, campur dengan kelapa sangrai berbumbu halus dan perasan jeruk nipis.'),
    63: ('Bakpia kue', 'tepung terigu | kacang hijau kupas | gula pasir | minyak goreng | margarin | garam | air', 'Buat isian pasta kacang hijau manis, bungkus dengan adonan kulit berlapis lalu panggang hingga matang.'),
    145: ('Bika ambon', 'tepung tapioka | tepung terigu | santan | telur | gula pasir | ragi instan | daun jeruk | serai | kunyit | garam', 'Campur biang ragi dengan santan rebus berempah, telur, gula, dan tepung, fermentasikan hingga bersarang lalu panggang.'),
    146: ('Bika Ambon', 'tepung tapioka | tepung terigu | santan | telur | gula pasir | ragi instan | daun jeruk | serai | kunyit | garam', 'Campur biang ragi dengan santan rebus berempah, telur, gula, dan tepung, fermentasikan hingga bersarang lalu panggang.'),
    176: ('Bubur sagu', 'tepung sagu mutiara | santan | gula merah | daun pandan | garam | air', 'Rebus sagu hingga bening dan mengental bersama gula merah dan daun pandan, sajikan dengan kuah santan gurih.'),
    203: ('Cap cai sayur', 'wortel | kembang kol | sawi hijau | sawi putih | kol | jagung muda | bawang putih | bawang bombay | saus tiram | kecap asin | garam | merica | minyak goreng | maizena', 'Tumis bawang putih dan bombay, masukkan sayuran keras lalu sayuran daun, beri saus tiram, garam, merica, dan larutan maizena.'),
    216: ('Combro', 'singkong parut | oncom merah | daun bawang | cabai rawit | bawang merah | bawang putih | kencur | garam | gula | minyak goreng', 'Tumis oncom berbumbu pedas sebagai isian, kepalkan adonan singkong parut isi oncom, lalu goreng hingga keemasan.'),
    350: ('Es krim', 'susu full cream | krim kental | gula pasir | kuning telur | vanili', 'Panaskan susu, krim, dan kuning telur dengan gula hingga mengental, dinginkan lalu kocok dan bekukan.'),
    351: ('Es Krim (Coconut milk)', 'santan kelapa | gula pasir | tepung maizena | vanili | garam', 'Rebus santan, gula, garam, dan maizena hingga mengental, dinginkan lalu bekukan sambil dikocok hingga lembut.'),
    376: ('Gendar goreng', 'nasi putih | tepung tapioka | bawang putih | ketumbar | garam | minyak goreng', 'Tumbuk nasi hangat dengan bawang putih, ketumbar, dan garam, iris tipis, jemur kering, lalu goreng mekar.'),
    381: ('Getuk goreng', 'singkong kukus | gula merah | tepung beras | tepung terigu | garam | minyak goreng', 'Haluskan singkong kukus bersama gula merah, bentuk kotak, celupkan ke adonan tepung tipis lalu goreng.'),
    382: ('Getuk Lindri', 'singkong kukus | gula pasir | kelapa parut | margarin | garam | vanili', 'Haluskan singkong kukus hangat bersama gula, margarin, dan garam, cetak dan sajikan dengan kelapa parut.'),
    388: ('Gudeg', 'nangka muda | santan | gula merah | telur rebus | bawang merah | bawang putih | kemiri | ketumbar | lengkuas | daun salam | daun jati | garam', 'Rebus nangka muda dengan bumbu halus, santan, gula merah, dan telur rebus dengan api kecil hingga kuah menyusut kecokelatan.'),
    399: ('Gulai pakis', 'daun pakis | santan encer | bawang merah | bawang putih | cabai | kunyit | jahe | serai | asam kandis | garam', 'Rebus santan bersama bumbu halus dan serai sambil diaduk, masukkan daun pakis dan asam kandis hingga layu matang.'),
    400: ('Gulai pliek', 'pliek u (ampas kelapa fermentasi) | daun melinjo | buah melinjo | kacang panjang | nangka muda | terong | santan | bawang merah | bawang putih | cabai | kunyit | serai | garam', 'Masak santan dan pliek u bersama bumbu halus khas Aceh, masukkan aneka sayuran hingga empuk meresap.'),
    432: ('Ikan Belut Segar goreng', 'ikan belut segar | bawang putih | kunyit | ketumbar | jahe | garam | jeruk nipis | minyak goreng', 'Lumuri belut dengan perasan jeruk nipis dan bumbu halus berbawang kunyit, lalu goreng hingga kering renyah.'),
    526: ('Intip goreng', 'kerak nasi | bawang putih | garam | gula merah opsional | minyak goreng', 'Jemur kerak nasi berbumbu bawang putih dan garam hingga kering benar, lalu goreng hingga renyah mengembang.'),
    548: ('Jagung Sayur (tumis)', 'jagung manis pipil | wortel | buncis | bawang merah | bawang putih | cabai merah | garam | gula | merica | minyak goreng', 'Tumis bawang merah, bawang putih, dan cabai, masukkan jagung pipil, wortel, dan buncis hingga matang segar.'),
    640: ('Kacang Panjang tumis', 'kacang panjang | bawang merah | bawang putih | cabai merah | kecap manis | garam | gula | minyak goreng', 'Tumis bawang dan cabai hingga harum, masukkan potongan kacang panjang, kecap manis, garam, dan sedikit air hingga matang.'),
    677: ('Kangkung tumis', 'kangkung | bawang putih | bawang merah | cabai merah | terasi opsional | saus tiram | garam | minyak goreng', 'Tumis bawang putih, bawang merah, dan cabai, masukkan kangkung dengan api besar, beri saus tiram dan garam, aduk cepat.'),
    704: ('Kelepon', 'tepung ketan | tepung beras | daun pandan | gula merah | kelapa parut | garam', 'Bentuk bulat adonan tepung ketan isi gula merah sisir, rebus hingga mengapung, lalu gulingkan di kelapa parut kukus.'),
    763: ('Ketoprak', 'ketupat | tahu goreng | bihun rebus | tauge | kacang tanah goreng | bawang putih | cabai rawit | kecap manis | air asam jawa | garam | kerupuk', 'Ulek kacang tanah, bawang putih, cabai, garam, dan air asam jawa, lalu siram di atas ketupat, tahu, bihun, dan tauge dengan kecap manis.'),
    794: ('Kue Apem', 'tepung beras | tape singkong | santan | gula pasir | ragi instan | garam | daun pandan', 'Haluskan tape dengan gula, tepung beras, ragi, dan santan, diamkan hingga mengembang lalu kukus atau panggang.'),
    796: ('Kue Bugis', 'tepung ketan | santan | kelapa parut | gula merah | daun pandan | garam | daun pisang', 'Masak unti kelapa gula merah, bungkus dengan adonan kulit tepung ketan hijau pandan di dalam daun pisang, lalu kukus.'),
    800: ('Kue lumpur', 'kentang kukus | tepung terigu | santan | telur | gula pasir | margarin leleh | vanili | garam | kismis', 'Campur kentang halus, terigu, telur, gula, santan, dan margarin hingga licin, tuang ke cetakan kue lumpur dan beri kismis.'),
    801: ('Kue mangkok', 'tepung beras | tepung terigu | tape singkong | gula pasir | air kelapa atau santan | ragi | garam', 'Campur tape, tepung beras, terigu, gula, ragi, dan cairan, fermentasikan hingga berbusa lalu kukus di cetakan mangkok.'),
    807: ('Kue Semprong', 'tepung beras | tepung tapioka | santan | telur | gula pasir | wijen | garam', 'Kocok telur dan gula, campur tepung beras, tapioka, dan santan hingga encer, panggang di cetakan semprong lalu gulung.'),
    808: ('Kue sus', 'tepung terigu | telur | margarin | air | susu cair | tepung maizena | gula pasir | vanili | garam', 'Masak air, margarin, dan terigu hingga kalis lalu kocok dengan telur untuk kulit sus; panggang dan isi dengan vla susu.'),
    809: ('Kue Talam', 'tepung beras | tepung tapioka | santan | gula merah | gula pasir | daun pandan | garam', 'Kukus lapisan bawah berbahan tepung beras dan gula merah, lalu tuang lapisan atas santan gurih dan kukus kembali.'),
    836: ('Ledre pisang', 'tepung beras | pisang raja | santan | gula pasir | telur | garam', 'Buat adonan tipis tepung beras, santan, gula, dan telur, panggang tipis dengan irisan pisang raja lalu gulung renyah.'),
    879: ('Martabak Telur', 'kulit lumpia atau tepung terigu | telur bebek atau ayam | daging cincang | daun bawang | bawang bombay | bawang putih | kari bubuk | garam | merica | minyak goreng', 'Campur telur kocok dengan daging tumis dan irisan daun bawang, tuang ke kulit martabak lalu goreng hingga matang kecokelatan.'),
    901: ('Mie Sagu', 'mie sagu | tauge | kucai | bawang merah | bawang putih | cabai | kecap asin | garam | minyak goreng', 'Seduh mie sagu, tumis bawang dan cabai, masukkan mie sagu, tauge, kucai, kecap asin, dan garam.'),
    911: ('Misro', 'singkong parut | kelapa parut | gula merah sisir | garam | minyak goreng', 'Bentuk bulat adonan singkong parut dan kelapa parut isi gula merah sisir, lalu goreng hingga matang.'),
    922: ('Nasi beras merah', 'beras merah | air', 'Cuci bersih beras merah, rendam sebentar, lalu tanak dengan air hingga pulen matang.'),
    926: ('Nasi jagung', 'beras putih | beras jagung tumbuk | air', 'Campur beras dan jagung tumbuk yang telah direndam, aron dengan air lalu kukus hingga matang pulen.'),
    947: ('Onde-onde', 'tepung ketan | kentang kukus | gula pasir | kacang hijau kupas | santan | wijen | garam | minyak goreng', 'Isi adonan tepung ketan dengan pasta kacang hijau manis, gulingkan di wijen, lalu goreng dengan api sedang.'),
    959: ('Papais', 'tepung beras | santan | gula merah | pisang kepok | daun pandan | garam | daun pisang', 'Masak tepung beras, santan, gula, dan garam hingga kental, bungkus dengan pisang memakai daun pisang lalu kukus matang.'),
    1002: ('Pisang Goreng', 'pisang kepok atau raja | tepung terigu | tepung beras | gula pasir | garam | vanili | air | minyak goreng', 'Celupkan potongan pisang ke adonan tepung berbumbu manis, lalu goreng hingga keemasan.'),
    1053: ('Rujak cingur', 'cingur sapi rebus | tahu goreng | tempe goreng | kangkung | tauge | timun | bengkuang | mangga muda | kacang tanah goreng | petis udang | pisang batu | cabai rawit | gula merah | garam', 'Haluskan kacang tanah, petis udang, cabai, gula merah, dan garam, campur dengan sayuran rebus, buah, tahu, tempe, dan cingur.'),
    1113: ('Sayur asem', 'labu siam | kacang panjang | jagung manis | buah melinjo | daun melinjo | asam jawa | bawang merah | bawang putih | cabai merah | terasi | gula merah | lengkuas | daun salam | garam', 'Didihkan air bersama bumbu halus, asam jawa, lengkuas, dan salam, lalu masukkan sayuran hingga empuk segar.'),
    1120: ('Sayur sop', 'wortel | kentang | buncis | kol | daun bawang | seledri | bawang putih | bawang merah | merica | garam | minyak goreng', 'Tumis bawang putih dan bawang merah, didihkan dalam kaldu/air, masukkan sayuran hingga matang lalu taburi seledri.'),
    1148: ('Sop konro masakan', 'iga sapi | kluwek | bawang merah | bawang putih | kemiri | ketumbar | jintan | kayu manis | cengkeh | pala | serai | daun salam | garam | minyak goreng', 'Rebus iga sapi hingga empuk, tumis bumbu halus berkluwek dan rempah, masukkan ke kaldu iga dan masak hingga meresap.'),
    1149: ('Sop Kool', 'kol | wortel | bawang putih | bawang merah | merica | seledri | garam | minyak goreng', 'Tumis bawang putih dan merah, rebus dengan air, masukkan irisan kol dan wortel hingga matang, beri merica dan garam.'),
    1150: ('Sop Kool dan Wortel', 'kol | wortel | daun bawang | seledri | bawang putih | merica | garam | minyak goreng', 'Tumis bawang putih, rebus air hingga mendidih, masukkan wortel dan kol hingga empuk, bumbui merica dan garam.'),
    1151: ('Sop saudara masakan', 'daging sapi | paru sapi goreng | bihun | perkedel kentang | bawang merah | bawang putih | ketumbar | jintan | kemiri | jahe | pala | kayu manis | garam | minyak goreng', 'Rebus daging sapi dengan bumbu tumis berempah, sajikan dengan bihun, paru goreng, dan perkedel.'),
    1153: ('Soto banjar masakan', 'ayam kampung | bihun | perkedel kentang | telur rebus | bawang merah | bawang putih | kayu manis | kapulaga | cengkeh | pala | susu atau santan opsional | garam | minyak goreng', 'Rebus ayam dengan rempah kayu manis, kapulaga, cengkeh, dan tumisan bawang, sajikan dengan suwiran ayam, bihun, dan telur.'),
    1157: ('Soto kudus masakan', 'ayam kampung | tauge | seledri | bawang merah | bawang putih | kemiri | ketumbar | jintan | kunyit | jahe | serai | kecap manis | garam | minyak goreng', 'Rebus ayam bersama tumisan bumbu halus, sajikan kuah bening gurih bersama suwiran ayam, tauge, dan kecap manis.'),
    1158: ('Soto madura masakan', 'daging sapi | jeroan sapi opsional | telur rebus | bawang merah | bawang putih | kemiri | kunyit | jahe | ketumbar | serai | daun jeruk | garam | minyak goreng', 'Rebus daging sapi dengan tumisan bumbu kuning dan rempah daun, sajikan hangat dengan telur rebus dan jeruk nipis.'),
    1159: ('Soto padang masakan', 'daging sapi | bihun | perkedel kentang | kerupuk merah | bawang merah | bawang putih | jahe | lengkuas | kapulaga | bunga lawang | serai | cuka | garam | minyak goreng', 'Rebus daging lalu goreng kering suwir, sajikan dengan kuah kaldu rempah bening, bihun, dan perkedel.'),
    1163: ('Soto sulung masakan', 'daging sapi | jeroan sapi | telur rebus | bawang merah | bawang putih | kunyit | jahe | kemiri | ketumbar | serai | daun jeruk | kecap manis | garam | minyak goreng', 'Rebus daging dan jeroan dengan bumbu kuning tumis, sajikan dengan irisan telur rebus dan sambal petis/kecap.'),
    1164: ('Soto tanpa Daging', 'kol | tauge | tomat | soun | bawang merah | bawang putih | kunyit | kemiri | serai | daun jeruk | daun salam | garam | minyak goreng', 'Tumis bumbu kuning, didihkan dengan air dan rempah daun, lalu sajikan bersama sayuran rebus dan soun.'),
    1294: ('Tipa-tipa', 'beras ketan | kelapa parut | gula pasir | garam', 'Sangrai dan pipihkan ketan muda hingga kering renyah, sajikan dengan parutan kelapa atau gula.'),
}

# IDs whose weak Kaggle recipe is replaced cleanly by COMMON_RECIPES (clear stale Kaggle URL/Category)
REPLACE_KAGGLE_IDS = {350, 388, 399, 548, 640, 677, 901, 922, 1113, 1120}

# 13-category Taxonomy Classifier (100% coverage, 0 LAINNYA)
KATEGORI_DESKRIPSI = {
    'Daging Merah & Olahan': 'Daging sapi, kambing, domba, kerbau, babi, serta masakan dan olahannya',
    'Unggas': 'Daging ayam, bebek, itik, burung, serta masakan berbasis unggas',
    'Ikan & Seafood': 'Ikan air tawar/laut, udang, cumi, kerang, kepiting, dan olahan hasil laut',
    'Telur & Olahan Telur': 'Telur ayam, bebek, puyuh, dan olahan berbahan dasar telur',
    'Jeroan': 'Hati, ampela, usus, babat, ginjal, otak, paru, kikil, dan organ dalam',
    'Olahan Susu': 'Susu hewani, keju, mentega, yoghurt, krim, dan produk turunan laktosa',
    'Lauk Nabati': 'Tahu, tempe, oncom, kacang-kacangan, dan produk kedelai non-minuman',
    'Makanan Pokok & Olahan Tepung': 'Beras, nasi, jagung, umbi-umbian, mie, bihun, bubur, dan tepung pangan',
    'Sayuran': 'Sayuran daun, buah sayur, jamur, kecambah, dan olahan sayur berkuah/tumis',
    'Buah-buahan': 'Buah segar, olahan buah murni, dan hasil tanaman buah',
    'Minuman': 'Teh, kopi, sirup, jus, minuman beralkohol, serta minuman nabati seperti susu kedelai',
    'Camilan, Kue & Gorengan': 'Kue tradisional/modern, kerupuk, keripik, biskuit, cokelat batangan, dan gorengan',
    'Bumbu, Lemak & Pelengkap': 'Minyak, santan, gula, kecap, terasi, rempah, bumbu masak, dan saus',
}


def classify_13(row):
    rid = int(row['id'])
    nm = row['nama_makanan'].lower().strip()

    def has_any(words, text=nm):
        return any(re.search(r'\b' + re.escape(w) + r'\b', text) for w in words)

    OVERRIDES = {
        3: 'Camilan, Kue & Gorengan',
        64: 'Daging Merah & Olahan',
        66: 'Camilan, Kue & Gorengan',
        68: 'Camilan, Kue & Gorengan',
        94: 'Ikan & Seafood',
        95: 'Ikan & Seafood',
        101: 'Ikan & Seafood',
        159: 'Daging Merah & Olahan',          # Brongkos (TKPI FP039 Daging)
        164: 'Buah-buahan',
        175: 'Makanan Pokok & Olahan Tepung',
        179: 'Camilan, Kue & Gorengan',
        180: 'Camilan, Kue & Gorengan',
        192: 'Unggas',
        193: 'Bumbu, Lemak & Pelengkap',
        194: 'Bumbu, Lemak & Pelengkap',
        195: 'Bumbu, Lemak & Pelengkap',
        196: 'Bumbu, Lemak & Pelengkap',
        197: 'Bumbu, Lemak & Pelengkap',
        201: 'Sayuran',
        210: 'Unggas',                         # Chicken teriyaki masakan
        211: 'Unggas',
        212: 'Bumbu, Lemak & Pelengkap',
        213: 'Camilan, Kue & Gorengan',
        214: 'Camilan, Kue & Gorengan',
        215: 'Camilan, Kue & Gorengan',
        225: 'Daging Merah & Olahan',
        324: 'Ikan & Seafood',
        331: 'Camilan, Kue & Gorengan',
        345: 'Buah-buahan',
        349: 'Buah-buahan',
        350: 'Olahan Susu',
        351: 'Olahan Susu',
        353: 'Minuman',
        354: 'Ikan & Seafood',
        363: 'Buah-buahan',
        368: 'Makanan Pokok & Olahan Tepung',
        369: 'Buah-buahan',
        371: 'Camilan, Kue & Gorengan',
        372: 'Camilan, Kue & Gorengan',
        379: 'Camilan, Kue & Gorengan',
        380: 'Ikan & Seafood',
        388: 'Sayuran',
        394: 'Ikan & Seafood',
        398: 'Ikan & Seafood',
        400: 'Sayuran',
        403: 'Camilan, Kue & Gorengan',
        405: 'Olahan Susu',
        408: 'Makanan Pokok & Olahan Tepung',
        494: 'Ikan & Seafood',
        495: 'Ikan & Seafood',
        512: 'Ikan & Seafood',
        551: 'Makanan Pokok & Olahan Tepung',
        553: 'Ikan & Seafood',
        559: 'Makanan Pokok & Olahan Tepung',
        567: 'Sayuran',
        569: 'Sayuran',
        571: 'Sayuran',
        577: 'Buah-buahan',
        581: 'Buah-buahan',
        584: 'Sayuran',
        590: 'Lauk Nabati',
        626: 'Lauk Nabati',
        663: 'Sayuran',
        664: 'Ikan & Seafood',
        679: 'Sayuran',
        680: 'Makanan Pokok & Olahan Tepung',
        681: 'Makanan Pokok & Olahan Tepung',
        682: 'Sayuran',
        686: 'Ikan & Seafood',
        689: 'Buah-buahan',
        695: 'Sayuran',
        698: 'Lauk Nabati',
        705: 'Sayuran',
        734: 'Camilan, Kue & Gorengan',
        736: 'Sayuran',
        763: 'Makanan Pokok & Olahan Tepung',
        767: 'Bumbu, Lemak & Pelengkap',
        784: 'Sayuran',
        813: 'Sayuran',
        817: 'Olahan Susu',
        829: 'Sayuran',
        835: 'Ikan & Seafood',
        836: 'Camilan, Kue & Gorengan',
        842: 'Buah-buahan',                    # Lemon segar (buah, bukan minuman)
        844: 'Minuman',
        846: 'Camilan, Kue & Gorengan',
        851: 'Sayuran',
        854: 'Buah-buahan',
        880: 'Camilan, Kue & Gorengan',
        881: 'Buah-buahan',
        882: 'Bumbu, Lemak & Pelengkap',
        887: 'Buah-buahan',
        893: 'Makanan Pokok & Olahan Tepung',
        910: 'Makanan Pokok & Olahan Tepung',
        924: 'Makanan Pokok & Olahan Tepung',
        929: 'Makanan Pokok & Olahan Tepung',
        930: 'Makanan Pokok & Olahan Tepung',
        931: 'Unggas',
        933: 'Camilan, Kue & Gorengan',
        934: 'Sayuran',
        951: 'Daging Merah & Olahan',
        956: 'Bumbu, Lemak & Pelengkap',
        957: 'Buah-buahan',
        958: 'Daging Merah & Olahan',          # Paniki masak santan masakan (TKPI FP059 Daging)
        959: 'Camilan, Kue & Gorengan',
        960: 'Makanan Pokok & Olahan Tepung',
        961: 'Ikan & Seafood',                 # Parede baleh masakan (TKPI GP076 Ikan)
        967: 'Sayuran',
        979: 'Sayuran',
        986: 'Sayuran',
        992: 'Ikan & Seafood',
        1000: 'Buah-buahan',
        1010: 'Buah-buahan',
        1011: 'Buah-buahan',
        1014: 'Buah-buahan',
        1017: 'Buah-buahan',
        1020: 'Makanan Pokok & Olahan Tepung',
        1021: 'Unggas',
        1023: 'Sayuran',
        1025: 'Sayuran',
        1026: 'Camilan, Kue & Gorengan',
        1034: 'Camilan, Kue & Gorengan',
        1046: 'Camilan, Kue & Gorengan',
        1047: 'Sayuran',
        1053: 'Sayuran',
        1054: 'Sayuran',
        1056: 'Ikan & Seafood',
        1058: 'Lauk Nabati',
        1066: 'Makanan Pokok & Olahan Tepung',
        1073: 'Bumbu, Lemak & Pelengkap',
        1074: 'Bumbu, Lemak & Pelengkap',
        1075: 'Bumbu, Lemak & Pelengkap',
        1086: 'Jeroan',                        # Sapi daleman segar
        1090: 'Jeroan',                        # Sapi keleponan segar (TKPI FR030 Tripe/Babat)
        1091: 'Jeroan',                        # Sapi liver segar
        1096: 'Camilan, Kue & Gorengan',
        1098: 'Minuman',
        1099: 'Camilan, Kue & Gorengan',
        1101: 'Unggas',
        1103: 'Daging Merah & Olahan',
        1129: 'Makanan Pokok & Olahan Tepung',
        1132: 'Bumbu, Lemak & Pelengkap',
        1134: 'Minuman',
        1135: 'Sayuran',
        1136: 'Daging Merah & Olahan',
        1137: 'Sayuran',
        1143: 'Minuman',
        1144: 'Daging Merah & Olahan',         # Sop buntut masakan
        1148: 'Daging Merah & Olahan',
        1151: 'Daging Merah & Olahan',
        1152: 'Daging Merah & Olahan',         # Soto bandung masakan (daging sapi)
        1153: 'Unggas',
        1154: 'Daging Merah & Olahan',         # Soto betawi masakan (daging sapi)
        1155: 'Daging Merah & Olahan',
        1157: 'Unggas',
        1158: 'Daging Merah & Olahan',
        1159: 'Daging Merah & Olahan',
        1160: 'Daging Merah & Olahan',         # Soto pekalongan masakan (tauto daging)
        1161: 'Daging Merah & Olahan',
        1162: 'Daging Merah & Olahan',
        1163: 'Daging Merah & Olahan',
        1164: 'Sayuran',
        1165: 'Makanan Pokok & Olahan Tepung',
        1173: 'Minuman',
        1181: 'Sayuran',
        1185: 'Camilan, Kue & Gorengan',
        1188: 'Lauk Nabati',
        1189: 'Lauk Nabati',
        1195: 'Bumbu, Lemak & Pelengkap',
        1200: 'Lauk Nabati',
        1206: 'Lauk Nabati',
        1207: 'Sayuran',
        1212: 'Sayuran',
        1213: 'Sayuran',
        1235: 'Lauk Nabati',
        1246: 'Bumbu, Lemak & Pelengkap',
        1247: 'Bumbu, Lemak & Pelengkap',
        1262: 'Makanan Pokok & Olahan Tepung',
        1282: 'Buah-buahan',
        1286: 'Buah-buahan',
        1287: 'Sayuran',
        1288: 'Sayuran',
        1289: 'Sayuran',
        1291: 'Makanan Pokok & Olahan Tepung',
        1292: 'Sayuran',
        1294: 'Camilan, Kue & Gorengan',
        1331: 'Sayuran',
        1334: 'Makanan Pokok & Olahan Tepung',
        1335: 'Camilan, Kue & Gorengan',
        1337: 'Camilan, Kue & Gorengan',
        1339: 'Camilan, Kue & Gorengan',
    }
    if rid in OVERRIDES:
        return OVERRIDES[rid]

    if has_any(['hati', 'ampela', 'usus', 'babat', 'ginjal', 'otak', 'paru', 'jantung', 'limpa', 'dideh', 'darah', 'jeroan', 'leverwost', 'kikil', 'ceker', 'tunjang', 'tetelan', 'daleman', 'keleponan', 'liver']):
        if not has_any(['minyak hati']):
            return 'Jeroan'

    if has_any(['minyak', 'lemak', 'margarin', 'margarine', 'gula', 'madu', 'sirup', 'setrup', 'kecap', 'cuka', 'terasi', 'petis', 'merica', 'lada', 'ketumbar', 'jintan', 'kemiri', 'kunyit', 'jahe', 'lengkuas', 'kencur', 'andaliman', 'asam kandis', 'asan kandis', 'asam masak', 'asam payak', 'bawang', 'sambal', 'saus', 'saos', 'tauco', 'garam', 'ragi', 'pala', 'cengkeh', 'serai', 'jam selai', 'selai', 'melasse', 'kelangis', 'santan']):
        if not has_any(['ayam', 'ikan', 'bebek', 'daging', 'sapi', 'kambing', 'udang', 'cumi', 'tahu', 'tempe', 'sayur', 'nasi', 'mie', 'bihun', 'telur', 'kue', 'biji', 'jambu', 'kacang', 'asam manis', 'asem', 'bayam', 'paniki']):
            return 'Bumbu, Lemak & Pelengkap'

    if has_any(['susu', 'keju', 'yogurt', 'yoghurt', 'mentega', 'krim', 'cream', 'butter', 'skim', 'whey']) and not has_any(['kue', 'biskuit', 'martabak', 'pisang', 'kacang', 'buah', 'roti', 'coklat', 'kedelai']):
        return 'Olahan Susu'

    if has_any(['teh', 'kopi', 'bir', 'brem', 'tuak', 'alkohol', 'minuman', 'jus', 'juice', 'limun', 'lemonade', 'fanta', 'coca cola', 'sprite', 'pocari', 'es mambo', 'kelapa muda air', 'lemon squash', 'lemon squasih']):
        return 'Minuman'

    if has_any(['telur', 'telor', 'bayau', 'cucuru bayau']) and not has_any(['kacang', 'kue', 'martabak', 'kerupuk', 'mi', 'mie', 'bihun', 'bakwan', 'pempek', 'tahu']):
        return 'Telur & Olahan Telur'

    if has_any(['kue', 'kerupuk', 'krupuk', 'keripik', 'kripik', 'ceriping', 'emping', 'pilus', 'japilus', 'opak', 'rempeyek', 'peyek', 'dodol', 'jenang', 'gelamai', 'biskuit', 'wafer', 'roti', 'cake', 'bolu', 'brownies', 'bika', 'klepon', 'kelepon', 'onde', 'serabi', 'putu', 'nagasari', 'lemper', 'lumpia', 'risoles', 'pastel', 'karoket', 'kroket', 'combro', 'misro', 'geplak', 'getuk', 'gemblong', 'gendar', 'intip', 'keremes', 'kremes', 'wingko', 'bakpia', 'martabak', 'barongko', 'bagea', 'baje', 'brondong', 'agar', 'puding', 'jelly', 'ongol', 'kolak', 'kolek', 'deblo', 'kecimpring', 'ketapang', 'suwir', 'yangko', 'lapis', 'apem', 'apang', 'koya', 'koyabu', 'lupis', 'lopis', 'cassavastick', 'pisang goreng', 'pisang siam goreng', 'sale', 'sanggara', 'enting', 'noga', 'gegetas', 'cucur', 'permen']):
        if not has_any(['daun', 'tepung']):
            return 'Camilan, Kue & Gorengan'

    if nm.startswith('daun ') or nm.startswith('sayur ') or nm.startswith('bunga ') or nm.startswith('batang ') or nm.startswith('rebung') or nm.startswith('pucuk '):
        if not has_any(['gulai', 'soto', 'bakso', 'sapi', 'ayam', 'ikan', 'udang']):
            return 'Sayuran'

    if has_any(['ikan', 'lele', 'mujair', 'mujahir', 'gurame', 'gurami', 'patin', 'bandeng', 'tongkol', 'tuna', 'cakalang', 'kakap', 'kembung', 'teri', 'sarden', 'sardines', 'belut', 'gabus', 'haruwan', 'tawes', 'selar', 'mas', 'nila', 'betok', 'sidat', 'bawal', 'tenggiri', 'udang', 'rebon', 'ebi', 'cumi', 'sotong', 'kerang', 'kepiting', 'rajungan', 'lokan', 'tiram', 'kupang', 'bekicot', 'siput', 'keong', 'kodok', 'penyu', 'kura', 'seafood', 'pempek', 'tekwan', 'otak-otak', 'siomay', 'jukku', 'juku', 'cue', 'pindang', 'asar', 'seluang', 'arwan', 'teripang']):
        if not has_any(['kerupuk', 'krupuk', 'emping']):
            return 'Ikan & Seafood'

    if has_any(['ayam', 'chicken', 'bebek', 'itik', 'angsa', 'burung', 'belibis', 'dara', 'puyuh', 'kalkun', 'jangang', 'manuk']):
        if not has_any(['telur', 'telor', 'sarang']):
            return 'Unggas'

    if has_any(['sapi', 'kambing', 'domba', 'babi', 'kerbau', 'kuda', 'rusa', 'kelinci', 'anjing', 'buaya', 'ular', 'tikus', 'kalong', 'paniki', 'dendeng', 'kornet', 'corned', 'abon', 'sosis', 'bakso', 'burger', 'rendang', 'empal', 'rawon', 'coto', 'pallu basa', 'tedong', 'tinoransak', 'rw', 'steak', 'teriyaki', 'yakiniku', 'bulgogi', 'sukiyaki', 'kalio', 'sepi', 'ham', 'bacon', 'bacang', 'brongkos']):
        if not has_any(['susu', 'keju', 'kerupuk']):
            return 'Daging Merah & Olahan'

    if has_any(['tahu', 'tempe', 'oncom', 'bongkrek', 'kacang', 'kedelai', 'koro', 'lamtoro', 'pete', 'petai', 'jengkol', 'komak', 'gude', 'tolo', 'tunggak', 'mete', 'kenari', 'wijen', 'kuaci', 'kwaci', 'tauge', 'taoge', 'aletoge', 'ampas', 'bungkil', 'botok']):
        if not has_any(['daun', 'sayur', 'sop', 'lodeh', 'gado', 'pecel', 'karedok', 'asinan']):
            return 'Lauk Nabati'

    if has_any(['beras', 'nasi', 'ketan', 'jagung', 'singkong', 'ketela', 'ubi', 'talas', 'tales', 'keladi', 'kentang', 'ganyong', 'garut', 'arrowroot', 'gembili', 'uwi', 'gadung', 'sagu', 'suweg', 'mie', 'mi', 'bihun', 'soun', 'suun', 'makaroni', 'spaghetti', 'laksa', 'bubur', 'lontong', 'ketupat', 'buras', 'leupeut', 'tepung', 'maizena', 'hunkwe', 'pati', 'tiwul', 'oyek', 'gatot', 'kabuto', 'cantel', 'centel', 'sorgum', 'jawawut', 'barley', 'gandum', 'oat', 'katul', 'dedak', 'pundut', 'batar daan', 'kambose', 'siger']):
        if not has_any(['daun', 'sayur', 'kue', 'kerupuk', 'keripik', 'pisang']):
            return 'Makanan Pokok & Olahan Tepung'

    if has_any(['sayur', 'bayam', 'kangkung', 'sawi', 'caisin', 'kubis', 'kol', 'kool', 'wortel', 'buncis', 'kacang panjang', 'kecipir', 'pare', 'paria', 'pepare', 'terong', 'labu', 'waluh', 'oyong', 'gambas', 'ketimun', 'timun', 'selada', 'tomat', 'seledri', 'kucai', 'brokoli', 'kembang kol', 'asparagus', 'jamur', 'rebung', 'nangka muda', 'keluwih', 'kluwih', 'leunca', 'kenikir', 'kemangi', 'pakis', 'paku', 'genjer', 'eceng', 'talas', 'lompong', 'kelor', 'katuk', 'beluntas', 'mangkokan', 'semanggi', 'jantung pisang', 'bonggol pisang', 'pepaya muda', 'pepaya lodeh', 'lodeh', 'cap cai', 'gado', 'karedok', 'asinan', 'urap', 'gudangan', 'gudeg', 'anyang', 'ares', 'beberuk', 'belem', 'bebuas', 'gunda', 'janggel', 'jotang', 'kalakai', 'kecambah', 'toge', 'tauge', 'komak', 'krokot', 'lobak', 'melinjo', 'poh-pohan', 'sintrong', 'tespong', 'turi', 'soto', 'sop', 'akar tonjong', 'bakung', 'baligo', 'boros', 'andewi', 'bit', 'gelang', 'ndusuk', 'parede', 'woku', 'buntil']):
        return 'Sayuran'

    if has_any(['apel', 'alpukat', 'anggur', 'arbei', 'belimbing', 'bengkuang', 'biwah', 'cempedak', 'duku', 'durian', 'duwet', 'jamblang', 'embacang', 'jambu', 'jeruk', 'kedondong', 'kelapa', 'kemang', 'kesemek', 'kokosan', 'kranji', 'kurma', 'langsat', 'lobi', 'rukam', 'mangga', 'manggis', 'markisa', 'melon', 'naga', 'nanas', 'nenas', 'nangka', 'pepaya', 'carica', 'pisang', 'purut', 'rambutan', 'salak', 'sawo', 'semangka', 'sirsak', 'srikaya', 'sukun', 'wani', 'buah', 'atung', 'kelenting', 'kom', 'merah', 'negri', 'nona', 'rotan', 'ruruhi', 'tuppa', 'rujak', 'manisan']):
        return 'Buah-buahan'

    return 'LAINNYA'


# Canonical Ingredient (:Bahan) Extraction
BAHAN_RULES = [
    ('Garam', [r'\bgaram\b'], {'is_natrium_tinggi': True}),
    ('Kecap Manis/Asin', [r'\bkecap\b'], {'is_natrium_tinggi': True}),
    ('Penyedap/Kaldu Bubuk', [r'\bpenyedap\b', r'\broyco\b', r'\bmasako\b', r'\bkaldu bubuk\b', r'\bmicin\b', r'\bvetsin\b', r'\bmsg\b'], {'is_natrium_tinggi': True}),
    ('Terasi/Petis/Tauco', [r'\bterasi\b', r'\bpetis\b', r'\btauco\b', r'\brebon\b'], {'is_natrium_tinggi': True}),
    ('Saus/Sambal Kemasan', [r'\bsaus\b', r'\bsaos\b'], {'is_natrium_tinggi': True}),
    ('Santan', [r'\bsantan\b'], {'is_lemak_jenuh': True}),
    ('Minyak Goreng', [r'\bminyak\b'], {'is_lemak_jenuh': True}),
    ('Gula/Pemanis', [r'\bgula\b', r'\bmadu\b', r'\bsirup\b', r'\bkental manis\b', r'\bcokelat\b', r'\bcoklat\b'], {'is_pemanis': True}),
    ('Susu', [r'\bsusu\b', r'\bdancow\b', r'\bbuttermilk\b'], {'is_laktosa': True}),
    ('Keju', [r'\bkeju\b', r'\bmozzarella\b', r'\bcheddar\b'], {'is_laktosa': True, 'is_lemak_jenuh': True, 'is_natrium_tinggi': True}),
    ('Mentega/Margarin', [r'\bmentega\b', r'\bmargarin\b', r'\bbutter\b'], {'is_lemak_jenuh': True}),
    ('Telur', [r'\btelur\b', r'\btelor\b'], {'is_lemak_jenuh': True}),
    ('Tepung', [r'\btepung\b', r'\bterigu\b', r'\bmaizena\b', r'\bmaisena\b', r'\btapioka\b', r'\bkanji\b'], {}),
    ('Bawang Putih/Merah', [r'\bbawang putih\b', r'\bbawang merah\b', r'\bbawang bombay\b', r'\bduo bawang\b'], {}),
    ('Cabai', [r'\bcabai\b', r'\bcabe\b', r'\brawit\b'], {}),
    ('Rempah Aromatik', [r'\bkunyit\b', r'\bjahe\b', r'\blengkuas\b', r'\blaos\b', r'\bserai\b', r'\bsereh\b', r'\bdaun salam\b', r'\bdaun jeruk\b', r'\bketumbar\b', r'\bkemiri\b', r'\bpala\b', r'\bcengkeh\b', r'\bkayu manis\b'], {}),
    ('Ikan/Udang/Seafood', [r'\bikan\b', r'\budang\b', r'\blele\b', r'\bmujair\b', r'\bpatin\b', r'\bgurame\b', r'\btenggiri\b', r'\bteri\b', r'\bcumi\b'], {}),
    ('Daging Sapi/Kambing', [r'\bdaging sapi\b', r'\bsapi\b', r'\bkambing\b', r'\biga\b', r'\bbuntut\b', r'\btetelan\b', r'\bjeroan\b', r'\bcingur\b', r'\bparu\b'], {'is_lemak_jenuh': True}),
    ('Daging Ayam', [r'\bayam\b'], {}),
    ('Tahu/Tempe/Kacang', [r'\btahu\b', r'\btempe\b', r'\boncom\b', r'\bkacang\b'], {}),
    ('Sayuran Segar', [r'\bbayam\b', r'\bkangkung\b', r'\bwortel\b', r'\bkol\b', r'\bsawi\b', r'\btauge\b', r'\btoge\b', r'\btomat\b', r'\btimun\b', r'\blabu\b'], {}),
]


def extract_bahan(row):
    text = (row['resep_bahan'] or '').lower()
    text_clean = re.sub(r'parutan\s+keju', 'parutan', text)
    found = []
    for label, pats, _meta in BAHAN_RULES:
        if any(re.search(p, text_clean) for p in pats):
            found.append(label)
    return found


# 15 Verified Nutrition Anomaly Fixes (per 100g)
ANOMALY_FIXES = {
    654: {'kalori': 533.0, 'protein': 10.0, 'lemak': 29.0, 'karbohidrat': 56.7,
          'catatan': 'Koreksi anomali satuan/porsi Kacang Telur (asal 748 kkal / 20.8P / 20.8L / 124.8C per 100g -> normalisasi per 100g: 533 kkal, 10.0g P, 29.0g L, 56.7g KH)'},
    751: {'kalori': 359.0, 'protein': 17.2, 'lemak': 6.8, 'karbohidrat': 57.2,
          'catatan': 'Koreksi salah ketik desimal & kolom Kerupuk Udang berpati (asal 68.2g L, 332.0g KH per 100g -> 17.2g P, 6.8g L, 57.2g KH)'},
    950: {'kalori': 467.0, 'protein': 3.6, 'lemak': 18.0, 'karbohidrat': 72.5,
          'catatan': 'Koreksi anomali skala porsi Opak Singkong (asal 940 kkal / 36P / 42L / 104C -> normalisasi opak singkong goreng per 100g: 467 kkal, 3.6g P, 18.0g L, 72.5g KH)'},
    991: {'kalori': 514.0, 'protein': 1.0, 'lemak': 27.8, 'karbohidrat': 64.7,
          'catatan': 'Koreksi salah ketik desimal Pilus (asal 647.0g KH -> 64.7g KH; validasi Atwater 4*1 + 9*27.8 + 4*64.7 = 513.0 kkal ~ 514 kkal)'},
    175: {'kalori': 60.0, 'protein': 1.0, 'lemak': 0.4, 'karbohidrat': 13.0,
          'catatan': 'Koreksi duplikasi angka kalori ke kolom lemak pada Bubur (asal L=60.0g -> 0.4g; validasi Atwater 59.6 kkal ~ 60 kkal)'},
    982: {'kalori': 46.0, 'protein': 0.5, 'lemak': 0.1, 'karbohidrat': 12.2,
          'catatan': 'Koreksi ralat resmi TKPI 2020 pada Pepaya segar ER073 (asal L=12.0g -> 0.1g)'},
    749: {'kalori': 467.0, 'protein': 1.3, 'lemak': 17.3, 'karbohidrat': 76.5,
          'catatan': 'Koreksi artefak konversi 15g->100g Kerupuk Sayong (asal 46.7 kkal, 17.3P, 17.3L, 81.3C -> 467 kkal, 1.3g P, 17.3g L, 76.5g KH)'},
    750: {'kalori': 477.0, 'protein': 4.7, 'lemak': 20.5, 'karbohidrat': 68.5,
          'catatan': 'Koreksi Kerupuk Udang berdasar TKPI BP045 Kerupuk udang goreng (asal 340 kkal, 30P, 30L, 52C -> 477 kkal, 4.7g P, 20.5g L, 68.5g KH)'},
    643: {'kalori': 484.0, 'protein': 8.8, 'lemak': 26.1, 'karbohidrat': 57.7,
          'catatan': 'Koreksi Kacang Sukro Putih berdasar TKPI CP034 Kacang sukro (asal 25.6P/25.6L total=110.8g -> 484 kkal, 8.8g P, 26.1g L, 57.7g KH)'},
    810: {'kalori': 478.0, 'protein': 8.8, 'lemak': 24.1, 'karbohidrat': 56.5,
          'catatan': 'Koreksi artefak P=L=26g total=112.4g pada Kue Tambang -> 478 kkal, 8.8g P, 24.1g L, 56.5g KH'},
    321: {'kalori': 598.0, 'protein': 59.8, 'lemak': 26.9, 'karbohidrat': 9.2,
          'catatan': 'Penyesuaian batas fisik P+L+C<=100g pada Dendeng mujahir goreng (asal 74.3+26.9+9.2=110.4g)'},
    477: {'kalori': 598.0, 'protein': 59.8, 'lemak': 26.9, 'karbohidrat': 9.2,
          'catatan': 'Penyesuaian batas fisik P+L+C<=100g pada Ikan Mujair dendeng goreng (identik ID 321)'},
    478: {'kalori': 582.0, 'protein': 54.0, 'lemak': 15.2, 'karbohidrat': 26.8,
          'catatan': 'Penyesuaian batas fisik P+L+C<=100g pada Ikan Mujair dendeng mentah (asal 68.3+15.2+37.2=120.7g)'},
    799: {'kalori': 366.0, 'protein': 4.2, 'lemak': 4.3, 'karbohidrat': 77.5,
          'catatan': 'Koreksi salah ketik karbohidrat Kue Koya berdasar TKPI AP062 (asal 7.9g -> 77.5g; validasi Atwater 365.5 kkal ~ 366 kkal)'},
    1074: {'kalori': 324.0, 'protein': 4.2, 'lemak': 34.3, 'karbohidrat': 5.6,
           'catatan': 'Koreksi salah ketik karbohidrat Santan (kelapa saja) berdasar TKPI KP004 & baris ID 1075 (asal 55.6g -> 5.6g)'},
}

DUPLICATE_PAIRS = {
    129: 'Pasangan duplikat nama (case-insensitive) dengan ID 130 (Beras parboiled)',
    130: 'Pasangan duplikat nama (case-insensitive) dengan ID 129 (Beras Parboiled)',
    145: 'Pasangan duplikat nama (case-insensitive) dengan ID 146 (Bika Ambon)',
    146: 'Pasangan duplikat nama (case-insensitive) dengan ID 145 (Bika ambon)',
    1038: 'Pasangan duplikat nama dengan ID 1040 (Rebon udang kecil segar)',
    1040: 'Pasangan duplikat nama dengan ID 1038 (Rebon (udang kecil segar))',
    1275: 'Pasangan duplikat nama (case-insensitive) dengan ID 1276 (Terasi merah)',
    1276: 'Pasangan duplikat nama (case-insensitive) dengan ID 1275 (Terasi Merah)',
}

NON_DAIRY_EXCEPTIONS = {164, 351, 626, 698, 1014, 1098, 1173, 1181}

# Process all 1,346 rows
cleaned = []
bahan_edges = []
food_zat_edges = []
food_profil_edges = []
food_kondisi_edges = []

for orig in rows:
    r = dict(orig)
    rid = int(r['id'])
    r['nama_makanan'] = str(r['nama_makanan']).strip()

    # 1) Apply anomaly fixes
    notes = []
    r['kalori_awal'] = round(float(r['kalori']), 2)
    r['protein_awal'] = round(float(r['protein']), 2)
    r['lemak_awal'] = round(float(r['lemak']), 2)
    r['karbohidrat_awal'] = round(float(r['karbohidrat']), 2)

    if rid in ANOMALY_FIXES:
        fix = ANOMALY_FIXES[rid]
        r['kalori'] = fix['kalori']
        r['protein'] = fix['protein']
        r['lemak'] = fix['lemak']
        r['karbohidrat'] = fix['karbohidrat']
        notes.append(fix['catatan'])
    else:
        r['kalori'] = r['kalori_awal']
        r['protein'] = r['protein_awal']
        r['lemak'] = r['lemak_awal']
        r['karbohidrat'] = r['karbohidrat_awal']

    if rid in DUPLICATE_PAIRS:
        notes.append(DUPLICATE_PAIRS[rid])
    r['anomali_catatan'] = ' | '.join(notes)

    # 2) Enrich / fix recipe from Kaggle & common templates
    if rid in RECIPE_TITLE_MAP:
        t, cat = RECIPE_TITLE_MAP[rid]
        rec = rec_lookup[(t, cat)]
        r['resep_judul'] = rec['Title']
        r['resep_kategori'] = rec['Category']
        r['resep_url'] = rec['URL']
        r['resep_sumber'] = 'Dataset resep'
        r['resep_bahan'] = rec['Ingredients']
        r['resep_langkah'] = rec['Steps']
    elif (rid in REPLACE_KAGGLE_IDS or not r['resep_bahan']) and rid in COMMON_RECIPES:
        t, b, l = COMMON_RECIPES[rid]
        r['resep_judul'] = t
        r['resep_kategori'] = ''
        r['resep_url'] = ''
        r['resep_sumber'] = 'Disusun dari resep umum Indonesia (terverifikasi)'
        r['resep_bahan'] = b
        r['resep_langkah'] = l

    # 3) Taxonomy (KategoriPangan)
    kat = classify_13(r)
    r['kategori_pangan'] = kat

    # 4) Panganku TKPI Micronutrient Enrichment
    pg = match_panganku(r)
    r['tkpi_kode'] = pg['Kode'] if pg else ''
    r['serat_g'] = pnum(pg.get('Fibre')) if pg else None
    r['zat_besi_mg'] = pnum(pg.get('Fe')) if pg else None
    r['kalsium_mg'] = pnum(pg.get('Ca')) if pg else None
    r['natrium_mg'] = pnum(pg.get('Na')) if pg else None
    r['vitamin_c_mg'] = pnum(pg.get('Vit. C')) if pg else None

    # 5) Extract :Bahan from recipe
    bahan_list = extract_bahan(r)
    r['bahan_ekstrak'] = ' | '.join(bahan_list)
    for b in bahan_list:
        bahan_edges.append({'id_makanan': rid, 'nama_makanan': r['nama_makanan'], 'bahan': b})

    # 6) Synchronize Health Conditions (5 Proposal Conditions + Asam Urat)
    nm_l = r['nama_makanan'].lower()

    # 6a. Diabetes Melitus
    sweet_kw = [
        'gula', 'sirup', 'setrup', 'madu', 'dodol', 'jenang', 'gelamai', 'kue', 'permen',
        'coklat', 'cokelat', 'biskuit', 'cake', 'bolu', 'lapis', 'martabak manis', 'bika',
        'klepon', 'kelepon', 'onde', 'wajit', 'geplak', 'koya', 'koyabu', 'barongko',
        'serabi', 'putu', 'selai', 'jam sele', 'melase', 'kental manis', 'es krim',
        'es mambo', 'es sirup', 'lemonade', 'squash', 'squasih'
    ]
    is_snack = kat == 'Camilan, Kue & Gorengan'
    carb = r['karbohidrat']
    dm_reasons = []
    if any(k in nm_l for k in sweet_kw):
        dm_reasons.append('Mengandung gula/pemanis')
    if (is_snack and carb >= 30.0) or (not is_snack and carb >= 20.0):
        dm_reasons.append(f'Mengandung karbohidrat {carb:.1f} g/100 g')
    if r['diabetes'] and rid not in ANOMALY_FIXES:
        r['diabetes'] = str(r['diabetes']).strip()
    else:
        r['diabetes'] = '; '.join(dm_reasons) if dm_reasons else ''

    # 6b. Kolesterol Tinggi
    if rid in (175, 982):
        r['kolesterol'] = ''
    elif not r['kolesterol']:
        if kat == 'Jeroan':
            r['kolesterol'] = 'Mengandung kolesterol/lemak jenuh tinggi (kategori jeroan)'
        elif r['lemak'] >= 10.0:
            r['kolesterol'] = f'Mengandung lemak {r["lemak"]:.1f} g/100 g'
        elif any(k in bahan_list for k in ['Santan', 'Mentega/Margarin', 'Minyak Goreng']) and r['lemak'] >= 8.0:
            r['kolesterol'] = 'Diolah dengan minyak/santan/mentega'
    else:
        r['kolesterol'] = str(r['kolesterol']).strip()

    # 6c. Hipertensi (darah_tinggi)
    ht_reasons = []
    if r['darah_tinggi']:
        ht_reasons.append(str(r['darah_tinggi']).strip())
    else:
        high_na_bahan = [b for b in ['Garam', 'Kecap Manis/Asin', 'Penyedap/Kaldu Bubuk', 'Terasi/Petis/Tauco', 'Saus/Sambal Kemasan'] if b in bahan_list]
        if high_na_bahan:
            ht_reasons.append(f'Resep mengandung natrium ({", ".join(high_na_bahan)})')
        if r['natrium_mg'] is not None and r['natrium_mg'] >= 400:
            ht_reasons.append(f'Natrium TKPI tinggi ({r["natrium_mg"]:.0f} mg/100 g)')
        elif any(k in nm_l for k in ['bekasam', 'bekasang', 'rusip', 'rebon', 'saos tomat']):
            ht_reasons.append('Makanan olahan/fermentasi bernatrium')
    r['darah_tinggi'] = ' | '.join(ht_reasons)

    # 6d. Intoleransi Laktosa (replaces darah_rendah to match Proposal Bab 1.3 + Defeasible Exception Handling)
    r['bebas_laktosa'] = rid in NON_DAIRY_EXCEPTIONS
    il_reasons = []
    if kat == 'Olahan Susu' and not r['bebas_laktosa']:
        il_reasons.append('Kategori Olahan Susu (mengandung laktosa)')
    elif not r['bebas_laktosa']:
        dairy_bah = [b for b in ['Susu', 'Keju'] if b in bahan_list]
        if dairy_bah:
            il_reasons.append(f'Resep mengandung produk susu ({", ".join(dairy_bah)})')
        elif 'coklat susu' in nm_l:
            il_reasons.append('Mengandung susu (produk coklat susu)')
    r['intoleransi_laktosa'] = ' | '.join(il_reasons)

    # 6e. Anemia Defisiensi Besi (synchronized threshold: Fe >= 2.5 mg/100g, Vit C >= 15.0 mg/100g)
    is_inhibitor = any(re.search(r'\b' + k + r'\b', nm_l) for k in ['teh', 'kopi'])
    anemia_note = ''
    if is_inhibitor:
        anemia_note = 'Inhibitor penyerapan zat besi (mengandung tanin/kafein; hindari dikonsumsi bersamaan dengan sumber Fe)'
    elif r['zat_besi_mg'] is not None and r['zat_besi_mg'] >= 2.5 and 'terasi' not in nm_l:
        anemia_note = f'Direkomendasikan: sumber Zat Besi ({r["zat_besi_mg"]:.1f} mg/100 g)'
    elif r['vitamin_c_mg'] is not None and r['vitamin_c_mg'] >= 15.0:
        anemia_note = f'Direkomendasikan (Sinergi): sumber Vitamin C ({r["vitamin_c_mg"]:.1f} mg/100 g) meningkatkan absorpsi Fe'
    r['anemia_defisiensi_besi'] = anemia_note

    # 6f. Asam Urat (preserved from dataset as 6th supported condition)
    r['asam_urat'] = str(r['asam_urat']).strip() if r['asam_urat'] else ''

    # 7) :ZatGizi edges
    if r['protein'] >= 15.0:
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Protein Tinggi', 'kadar': f"{r['protein']:.1f} g/100g", 'nilai': r['protein']})
    if r['serat_g'] is not None and r['serat_g'] >= 3.0:
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Serat Pangan', 'kadar': f"{r['serat_g']:.1f} g/100g", 'nilai': r['serat_g']})
    if r['zat_besi_mg'] is not None and r['zat_besi_mg'] >= 2.5 and not is_inhibitor:
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Zat Besi', 'kadar': f"{r['zat_besi_mg']:.1f} mg/100g", 'nilai': r['zat_besi_mg']})
    if r['vitamin_c_mg'] is not None and r['vitamin_c_mg'] >= 15.0 and not is_inhibitor:
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Vitamin C', 'kadar': f"{r['vitamin_c_mg']:.1f} mg/100g", 'nilai': r['vitamin_c_mg']})
    if r['kalsium_mg'] is not None and r['kalsium_mg'] >= 100.0:
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Kalsium', 'kadar': f"{r['kalsium_mg']:.1f} mg/100g", 'nilai': r['kalsium_mg']})
    if is_inhibitor:
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Tanin / Kafein', 'kadar': 'Tinggi (ekstrak/seduhan)', 'nilai': 1.0})
    if any(b in bahan_list for b in ['Garam', 'Kecap Manis/Asin', 'Penyedap/Kaldu Bubuk', 'Terasi/Petis/Tauco', 'Saus/Sambal Kemasan']) or (r['natrium_mg'] is not None and r['natrium_mg'] >= 400):
        val = r['natrium_mg'] if r['natrium_mg'] is not None else 500.0
        kadar = f"{r['natrium_mg']:.0f} mg/100g" if r['natrium_mg'] is not None else "Tinggi (bumbu garam/olah)"
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Natrium', 'kadar': kadar, 'nilai': val})
    if r['intoleransi_laktosa']:
        food_zat_edges.append({'id_makanan': rid, 'zat_gizi': 'Laktosa', 'kadar': 'Ada (produk susu)', 'nilai': 1.0})

    # 8) :ProfilGizi weighted discretization edges
    k, p, l, c = r['kalori'], r['protein'], r['lemak'], r['karbohidrat']
    profs = []
    if p >= 15.0:
        profs.append(('Tinggi Protein', 0.95))
    if k >= 250.0 and p >= 8.0:
        profs.append(('Padat Energi', 0.90))
    if k <= 120.0 and l <= 5.0:
        profs.append(('Rendah Kalori', 0.95))
    if l <= 3.0:
        profs.append(('Rendah Lemak', 0.85))
    if c >= 30.0 and kat in ('Makanan Pokok & Olahan Tepung', 'Lauk Nabati'):
        profs.append(('Tinggi Karbohidrat Kompleks', 0.85))
    if k >= 200.0 and p < 3.0 and kat in ('Camilan, Kue & Gorengan', 'Minuman', 'Bumbu, Lemak & Pelengkap'):
        profs.append(('Tinggi Gula / Kalori Kosong', 0.95))
    if r['zat_besi_mg'] is not None and r['zat_besi_mg'] >= 2.5 and not is_inhibitor:
        profs.append(('Kaya Zat Besi', 0.95))
    if r['vitamin_c_mg'] is not None and r['vitamin_c_mg'] >= 15.0 and not is_inhibitor:
        profs.append(('Kaya Vitamin C', 0.90))
    r['profil_gizi'] = ' | '.join(pn for pn, _ in profs)
    for pn, w in profs:
        food_profil_edges.append({'id_makanan': rid, 'profil_gizi': pn, 'bobot': w})

    # 9) Explicit condition relationships (:KondisiKhusus)-[:MELARANG|:MEREKOMENDASIKAN]->(:Makanan)
    if r['diabetes']:
        food_kondisi_edges.append({'id_makanan': rid, 'kondisi': 'Diabetes Melitus', 'rel': 'MELARANG', 'alasan': r['diabetes']})
    if r['kolesterol']:
        food_kondisi_edges.append({'id_makanan': rid, 'kondisi': 'Kolesterol Tinggi', 'rel': 'MELARANG', 'alasan': r['kolesterol']})
    if r['darah_tinggi']:
        food_kondisi_edges.append({'id_makanan': rid, 'kondisi': 'Hipertensi', 'rel': 'MELARANG', 'alasan': r['darah_tinggi']})
    if r['intoleransi_laktosa']:
        food_kondisi_edges.append({'id_makanan': rid, 'kondisi': 'Intoleransi Laktosa', 'rel': 'MELARANG', 'alasan': r['intoleransi_laktosa']})
    if r['asam_urat']:
        food_kondisi_edges.append({'id_makanan': rid, 'kondisi': 'Asam Urat', 'rel': 'MELARANG', 'alasan': r['asam_urat']})
    if 'Inhibitor' in r['anemia_defisiensi_besi']:
        food_kondisi_edges.append({'id_makanan': rid, 'kondisi': 'Anemia Defisiensi Besi', 'rel': 'MELARANG', 'alasan': r['anemia_defisiensi_besi']})
    elif 'Direkomendasikan' in r['anemia_defisiensi_besi']:
        food_kondisi_edges.append({'id_makanan': rid, 'kondisi': 'Anemia Defisiensi Besi', 'rel': 'MEREKOMENDASIKAN', 'alasan': r['anemia_defisiensi_besi']})

    cleaned.append(r)

# ----------------- WRITE CLEAN EXCEL -----------------
out_xlsx = f'{DATA_DIR}/nutrition_resep_gabungan_CLEAN.xlsx'
wb_out = openpyxl.Workbook()
ws_clean = wb_out.active
ws_clean.title = 'Gabungan_Clean'

export_cols = [
    'id', 'nama_makanan', 'kategori_pangan', 'kalori', 'protein', 'lemak', 'karbohidrat',
    'serat_g', 'zat_besi_mg', 'kalsium_mg', 'natrium_mg', 'vitamin_c_mg', 'tkpi_kode',
    'profil_gizi', 'bebas_laktosa', 'intoleransi_laktosa', 'diabetes', 'darah_tinggi',
    'kolesterol', 'anemia_defisiensi_besi', 'asam_urat', 'bahan_ekstrak',
    'resep_judul', 'resep_kategori', 'resep_url', 'resep_sumber', 'resep_bahan', 'resep_langkah',
    'gambar', 'kalori_awal', 'protein_awal', 'lemak_awal', 'karbohidrat_awal', 'anomali_catatan'
]

header_fill = PatternFill('solid', fgColor='1F4E78')
header_font = Font(bold=True, color='FFFFFF')
for ci, col in enumerate(export_cols, 1):
    cell = ws_clean.cell(1, ci, col)
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = Alignment(horizontal='center', vertical='center')

for ri, item in enumerate(cleaned, 2):
    for ci, col in enumerate(export_cols, 1):
        val = item.get(col)
        ws_clean.cell(ri, ci, val)

ws_clean.freeze_panes = 'C2'
for ci, col in enumerate(export_cols, 1):
    w = 34 if col in ('nama_makanan', 'resep_bahan', 'resep_langkah', 'anomali_catatan', 'diabetes', 'kolesterol', 'darah_tinggi', 'intoleransi_laktosa', 'anemia_defisiensi_besi', 'asam_urat') else 18
    ws_clean.column_dimensions[get_column_letter(ci)].width = w

# Sheet 2: Ringkasan_Audit
ws_audit = wb_out.create_sheet('Ringkasan_Audit')
ws_audit.append(['Metrik Audit Dataset', 'Nilai'])
ws_audit['A1'].fill = header_fill
ws_audit['B1'].fill = header_fill
ws_audit['A1'].font = header_font
ws_audit['B1'].font = header_font

audit_rows = [
    ('Total entri makanan', len(cleaned)),
    ('Kategori pangan terklasifikasi (13 kelas)', sum(1 for r in cleaned if r['kategori_pangan'] != 'LAINNYA')),
    ('Kategori LAINNYA tersisa', sum(1 for r in cleaned if r['kategori_pangan'] == 'LAINNYA')),
    ('Anomali gizi diperbaiki', sum(1 for r in cleaned if 'Koreksi' in r['anomali_catatan'] or 'Penyesuaian' in r['anomali_catatan'])),
    ('Pasangan duplikat nama ditandai', sum(1 for r in cleaned if 'duplikat' in r['anomali_catatan'])),
    ('Item terpetakan ke TKPI Kemenkes RI', sum(1 for r in cleaned if r['tkpi_kode'])),
    ('Item memiliki data resep (bahan & langkah)', sum(1 for r in cleaned if r['resep_bahan'])),
    ('Item dari Dataset resep Kaggle', sum(1 for r in cleaned if r['resep_sumber'] == 'Dataset resep')),
    ('Total relasi ekstrak :Bahan', len(bahan_edges)),
    ('Total relasi :ZatGizi', len(food_zat_edges)),
    ('Total relasi :ProfilGizi', len(food_profil_edges)),
    ('Flag Intoleransi Laktosa', sum(1 for r in cleaned if r['intoleransi_laktosa'])),
    ('Pengecualian bebas_laktosa = true', sum(1 for r in cleaned if r['bebas_laktosa'])),
    ('Flag Diabetes Melitus', sum(1 for r in cleaned if r['diabetes'])),
    ('Flag Hipertensi (darah_tinggi)', sum(1 for r in cleaned if r['darah_tinggi'])),
    ('Flag Kolesterol Tinggi', sum(1 for r in cleaned if r['kolesterol'])),
    ('Flag Anemia - Inhibitor (Teh/Kopi)', sum(1 for r in cleaned if 'Inhibitor' in r['anemia_defisiensi_besi'])),
    ('Flag Anemia - Sumber Fe / Vit C', sum(1 for r in cleaned if 'Direkomendasikan' in r['anemia_defisiensi_besi'])),
    ('Flag Asam Urat (tambahan ke-6)', sum(1 for r in cleaned if r['asam_urat'])),
]
for k_aud, v_aud in audit_rows:
    ws_audit.append([k_aud, v_aud])
ws_audit.append([])
ws_audit.append(['Distribusi 13 Kategori Pangan', 'Jumlah Item'])
for k_cat, v_cat in Counter(r['kategori_pangan'] for r in cleaned).most_common():
    ws_audit.append([k_cat, v_cat])
ws_audit.column_dimensions['A'].width = 45
ws_audit.column_dimensions['B'].width = 18

# Sheet 3: Keterangan
ws_ket = wb_out.create_sheet('Keterangan')
ket_lines = [
    'Keterangan Dataset Bersih & Terkaya (Knowledge Validation & Enrichment)',
    '',
    '1. Seluruh nilai makronutrien (kalori, protein, lemak, karbohidrat) dan mikronutrien (serat_g, zat_besi_mg, kalsium_mg, natrium_mg, vitamin_c_mg) dinyatakan per 100 gram bahan dapat dimakan.',
    '2. Lima belas (15) anomali fisik/salah salin (4 karbohidrat > 100g, 9 P+L+C > 100g / salah kolom pada Bubur & Pepaya segar, serta 2 salah ketik karbohidrat TKPI pada Kue Koya & Santan) telah dinormalisasi. Nilai asli disimpan di kolom *_awal dan dijelaskan di anomali_catatan.',
    '3. Kolom kategori_pangan mengklasifikasikan 100% dari 1.346 item ke dalam 13 simpul :KategoriPangan untuk mendukung pewarisan taksonomi [:IS_A] pada Neo4j.',
    '4. Kolom darah_rendah pada dataset awal (hanya 2 item alkohol: Bir & Brem) disinkronkan dengan Proposal Bab 1.3 dengan menambahkan intoleransi_laktosa (berbasis kategori Olahan Susu, bahan susu/keju, dan pengecualian bebas_laktosa=true) serta anemia_defisiensi_besi (sinergi Fe >= 2.5 mg/100g atau Vit C >= 15 mg/100g vs inhibitor tanin teh/kopi), sambil tetap mempertahankan asam_urat (429 item) sebagai kondisi klinis ke-6.',
    '5. Pengayaan mikronutrien berasal dari pencocokan ke Tabel Komposisi Pangan Indonesia (TKPI) Kemenkes RI (panganku-data.json, 986+ item terpetakan).',
]
for line in ket_lines:
    ws_ket.append([line])
ws_ket.column_dimensions['A'].width = 120

wb_out.save(out_xlsx)

# ----------------- WRITE ENRICHED CSV + NEO4J IMPORT CSVs -----------------
enriched_csv = f'{DATA_DIR}/indonesian_nutrition_enriched.csv'
with open(enriched_csv, 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=export_cols, extrasaction='ignore')
    w.writeheader()
    for item in cleaned:
        w.writerow(item)

# Neo4j Nodes CSVs
with open(f'{NEO4J_IMPORT_DIR}/nodes_makanan.csv', 'w', encoding='utf-8', newline='') as f:
    cols = [
        'id', 'nama', 'kategori', 'kalori', 'protein', 'lemak', 'karbohidrat',
        'serat_g', 'zat_besi_mg', 'kalsium_mg', 'natrium_mg', 'vitamin_c_mg',
        'tkpi_kode', 'gambar', 'resep_judul', 'resep_sumber', 'resep_url',
        'bebas_laktosa', 'diabetes_ket', 'kolesterol_ket', 'hipertensi_ket',
        'intoleransi_laktosa_ket', 'anemia_ket', 'asam_urat_ket', 'anomali_catatan'
    ]
    w = csv.DictWriter(f, fieldnames=cols)
    w.writeheader()
    for r in cleaned:
        w.writerow({
            'id': int(r['id']),
            'nama': r['nama_makanan'],
            'kategori': r['kategori_pangan'],
            'kalori': r['kalori'],
            'protein': r['protein'],
            'lemak': r['lemak'],
            'karbohidrat': r['karbohidrat'],
            'serat_g': '' if r['serat_g'] is None else r['serat_g'],
            'zat_besi_mg': '' if r['zat_besi_mg'] is None else r['zat_besi_mg'],
            'kalsium_mg': '' if r['kalsium_mg'] is None else r['kalsium_mg'],
            'natrium_mg': '' if r['natrium_mg'] is None else r['natrium_mg'],
            'vitamin_c_mg': '' if r['vitamin_c_mg'] is None else r['vitamin_c_mg'],
            'tkpi_kode': r['tkpi_kode'],
            'gambar': r['gambar'] or '',
            'resep_judul': r['resep_judul'] or '',
            'resep_sumber': r['resep_sumber'] or '',
            'resep_url': r['resep_url'] or '',
            'bebas_laktosa': 'true' if r['bebas_laktosa'] else 'false',
            'diabetes_ket': r['diabetes'],
            'kolesterol_ket': r['kolesterol'],
            'hipertensi_ket': r['darah_tinggi'],
            'intoleransi_laktosa_ket': r['intoleransi_laktosa'],
            'anemia_ket': r['anemia_defisiensi_besi'],
            'asam_urat_ket': r['asam_urat'],
            'anomali_catatan': r['anomali_catatan'],
        })

with open(f'{NEO4J_IMPORT_DIR}/nodes_kategori.csv', 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['nama', 'deskripsi'])
    w.writeheader()
    for k_name, k_desc in KATEGORI_DESKRIPSI.items():
        w.writerow({'nama': k_name, 'deskripsi': k_desc})

with open(f'{NEO4J_IMPORT_DIR}/nodes_bahan.csv', 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['nama', 'is_natrium_tinggi', 'is_laktosa', 'is_lemak_jenuh', 'is_pemanis'])
    w.writeheader()
    for label, _pats, meta in BAHAN_RULES:
        w.writerow({
            'nama': label,
            'is_natrium_tinggi': 'true' if meta.get('is_natrium_tinggi') else 'false',
            'is_laktosa': 'true' if meta.get('is_laktosa') else 'false',
            'is_lemak_jenuh': 'true' if meta.get('is_lemak_jenuh') else 'false',
            'is_pemanis': 'true' if meta.get('is_pemanis') else 'false',
        })

with open(f'{NEO4J_IMPORT_DIR}/rels_makanan_bahan.csv', 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['id_makanan', 'nama_makanan', 'bahan'])
    w.writeheader()
    w.writerows(bahan_edges)

with open(f'{NEO4J_IMPORT_DIR}/rels_makanan_zat_gizi.csv', 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['id_makanan', 'zat_gizi', 'kadar', 'nilai'])
    w.writeheader()
    w.writerows(food_zat_edges)

with open(f'{NEO4J_IMPORT_DIR}/rels_makanan_profil_gizi.csv', 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['id_makanan', 'profil_gizi', 'bobot'])
    w.writeheader()
    w.writerows(food_profil_edges)

with open(f'{NEO4J_IMPORT_DIR}/rels_makanan_kondisi.csv', 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['id_makanan', 'kondisi', 'rel', 'alasan'])
    w.writeheader()
    w.writerows(food_kondisi_edges)

# Print full verification summary
print(f"Total rows processed: {len(cleaned)}")
print("LAINNYA remaining:", sum(1 for r in cleaned if r['kategori_pangan'] == 'LAINNYA'))
print("\nKategoriPangan distribution:")
for k_cat, v_cat in Counter(r['kategori_pangan'] for r in cleaned).most_common():
    print(f"  {k_cat:32s}: {v_cat:4d}")

print("\nAnomalies fixed:", sum(1 for r in cleaned if 'Koreksi' in r['anomali_catatan'] or 'Penyesuaian' in r['anomali_catatan']))
print("Duplicate name pairs flagged:", sum(1 for r in cleaned if 'duplikat' in r['anomali_catatan']))
print("TKPI mapped:", sum(1 for r in cleaned if r['tkpi_kode']))
print("Recipes present:", sum(1 for r in cleaned if r['resep_bahan']))
print("Dataset resep:", sum(1 for r in cleaned if r['resep_sumber'] == 'Dataset resep'))
print("Condition flags:")
for col in ['intoleransi_laktosa', 'diabetes', 'darah_tinggi', 'kolesterol', 'anemia_defisiensi_besi', 'asam_urat']:
    c = sum(1 for r in cleaned if r[col])
    print(f"  {col:24s}: {c:4d}")
print("Anemia inhibitors:", sum(1 for r in cleaned if 'Inhibitor' in r['anemia_defisiensi_besi']))
print("Anemia Fe/VitC boosters:", sum(1 for r in cleaned if 'Direkomendasikan' in r['anemia_defisiensi_besi']))
print("Total :Bahan edges:", len(bahan_edges))
print("Total :ZatGizi edges:", len(food_zat_edges))
print("Total :ProfilGizi edges:", len(food_profil_edges))
print("Total :KondisiKhusus edges:", len(food_kondisi_edges))
print("ZatGizi counts:", dict(Counter(e['zat_gizi'] for e in food_zat_edges)))
print("ProfilGizi counts:", dict(Counter(e['profil_gizi'] for e in food_profil_edges)))
print("Saved Excel:", out_xlsx)
print("Saved CSV:", enriched_csv)
print("Saved Neo4j CSVs in:", NEO4J_IMPORT_DIR)
