// ============================================================================
// 03_import_from_csv.cypher
// Memuat seluruh entitas & relasi dari /home/yoga/tugas/rsbp/neo4j/import/*.csv
// Catatan: Untuk Neo4j LOAD CSV, salin isi folder import/ ke direktori import
// Neo4j, atau jalankan /home/yoga/tugas/rsbp/scripts/load_and_verify_neo4j.py
// yang melakukan import langsung melalui Bolt Python driver tanpa sudo.
// ============================================================================

// 1. Muat 13 Kategori Pangan (:KategoriPangan)
LOAD CSV WITH HEADERS FROM 'file:///nodes_kategori.csv' AS row
MERGE (k:KategoriPangan {nama: row.nama})
SET k.deskripsi = row.deskripsi;

// Aturan Pewarisan Pantangan Tingkat Kategori (:KondisiKhusus)-[:MELARANG]->(:KategoriPangan)
MATCH (c_il:KondisiKhusus {nama: 'Intoleransi Laktosa'}),
      (c_kol:KondisiKhusus {nama: 'Kolesterol Tinggi'}),
      (c_au:KondisiKhusus {nama: 'Asam Urat'}),
      (k_susu:KategoriPangan {nama: 'Olahan Susu'}),
      (k_jeroan:KategoriPangan {nama: 'Jeroan'})
MERGE (c_il)-[:MELARANG {tingkat: 'Kategori', pengecualian: 'bebas_laktosa = true'}]->(k_susu)
MERGE (c_kol)-[:MELARANG {tingkat: 'Kategori'}]->(k_jeroan)
MERGE (c_au)-[:MELARANG {tingkat: 'Kategori'}]->(k_jeroan);

// 2. Muat 21 Bahan Ekstraksi Resep (:Bahan) & aturan risiko bahan
LOAD CSV WITH HEADERS FROM 'file:///nodes_bahan.csv' AS row
MERGE (b:Bahan {nama: row.nama})
SET b.is_natrium_tinggi = (row.is_natrium_tinggi = 'true'),
    b.is_laktosa = (row.is_laktosa = 'true'),
    b.is_lemak_jenuh = (row.is_lemak_jenuh = 'true'),
    b.is_pemanis = (row.is_pemanis = 'true');

MATCH (c_ht:KondisiKhusus {nama: 'Hipertensi'}),
      (b:Bahan)
WHERE b.is_natrium_tinggi = true
MERGE (c_ht)-[:MELARANG {tingkat: 'Bahan'}]->(b);

MATCH (c_il:KondisiKhusus {nama: 'Intoleransi Laktosa'}),
      (b:Bahan)
WHERE b.is_laktosa = true
MERGE (c_il)-[:MELARANG {tingkat: 'Bahan'}]->(b);

// 3. Muat 1.346 Makanan (:Makanan) dan relasi Taksonomi [:IS_A]
LOAD CSV WITH HEADERS FROM 'file:///nodes_makanan.csv' AS row
MERGE (m:Makanan {id: toInteger(row.id)})
SET m.nama = row.nama,
    m.kalori = toFloat(row.kalori),
    m.protein = toFloat(row.protein),
    m.lemak = toFloat(row.lemak),
    m.karbohidrat = toFloat(row.karbohidrat),
    m.serat_g = CASE WHEN row.serat_g <> '' THEN toFloat(row.serat_g) ELSE null END,
    m.zat_besi_mg = CASE WHEN row.zat_besi_mg <> '' THEN toFloat(row.zat_besi_mg) ELSE null END,
    m.kalsium_mg = CASE WHEN row.kalsium_mg <> '' THEN toFloat(row.kalsium_mg) ELSE null END,
    m.natrium_mg = CASE WHEN row.natrium_mg <> '' THEN toFloat(row.natrium_mg) ELSE null END,
    m.vitamin_c_mg = CASE WHEN row.vitamin_c_mg <> '' THEN toFloat(row.vitamin_c_mg) ELSE null END,
    m.tkpi_kode = row.tkpi_kode,
    m.gambar = row.gambar,
    m.resep_judul = row.resep_judul,
    m.resep_sumber = row.resep_sumber,
    m.resep_url = row.resep_url,
    m.bebas_laktosa = (row.bebas_laktosa = 'true'),
    m.anomali_catatan = row.anomali_catatan
WITH m, row
MATCH (k:KategoriPangan {nama: row.kategori})
MERGE (m)-[:IS_A]->(k);

// 4. Relasi (:Makanan)-[:MENGANDUNG]->(:Bahan)
LOAD CSV WITH HEADERS FROM 'file:///rels_makanan_bahan.csv' AS row
MATCH (m:Makanan {id: toInteger(row.id_makanan)}),
      (b:Bahan {nama: row.bahan})
MERGE (m)-[:MENGANDUNG]->(b);

// 5. Relasi (:Makanan)-[:MENGANDUNG]->(:ZatGizi)
LOAD CSV WITH HEADERS FROM 'file:///rels_makanan_zat_gizi.csv' AS row
MATCH (m:Makanan {id: toInteger(row.id_makanan)}),
      (z:ZatGizi {nama: row.zat_gizi})
MERGE (m)-[r:MENGANDUNG]->(z)
SET r.kadar = row.kadar,
    r.nilai = toFloat(row.nilai);

// 6. Relasi (:Makanan)-[:MEMILIKI_PROFIL]->(:ProfilGizi)
LOAD CSV WITH HEADERS FROM 'file:///rels_makanan_profil_gizi.csv' AS row
MATCH (m:Makanan {id: toInteger(row.id_makanan)}),
      (pg:ProfilGizi {nama: row.profil_gizi})
MERGE (m)-[r:MEMILIKI_PROFIL]->(pg)
SET r.bobot = toFloat(row.bobot);

// 7. Relasi (:KondisiKhusus)-[:MELARANG|:MEREKOMENDASIKAN]->(:Makanan)
LOAD CSV WITH HEADERS FROM 'file:///rels_makanan_kondisi.csv' AS row
MATCH (m:Makanan {id: toInteger(row.id_makanan)}),
      (c:KondisiKhusus {nama: row.kondisi})
FOREACH (_ IN CASE WHEN row.rel = 'MELARANG' THEN [1] ELSE [] END |
  MERGE (c)-[r:MELARANG {tingkat: 'Item'}]->(m)
  SET r.alasan = row.alasan
)
FOREACH (_ IN CASE WHEN row.rel = 'MEREKOMENDASIKAN' THEN [1] ELSE [] END |
  MERGE (c)-[r:MEREKOMENDASIKAN]->(m)
  SET r.alasan = row.alasan
);
