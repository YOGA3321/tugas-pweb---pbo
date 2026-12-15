// ============================================================================
// 04_competency_questions_cq1_cq5.cypher
// Kumpulan Kueri Mesin Inferensi untuk Menguji CQ1 - CQ5
// ============================================================================

// ----------------------------------------------------------------------------
// CQ1: Rekomendasi Menu Multi-Hop Berbobot + Explainability
// Contoh Skenario: Tujuan 'Weight Gain' + Kondisi 'Intoleransi Laktosa'
// ----------------------------------------------------------------------------
MATCH (m:Makanan)-[:IS_A]->(k:KategoriPangan),
      (m)-[r:MEMILIKI_PROFIL]->(pg:ProfilGizi)-[d:MENDUKUNG]->(t:TujuanGizi {nama: 'Weight Gain'})
WHERE NOT (
  EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(k) }
  AND coalesce(m.bebas_laktosa, false) = false
)
AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(pg) }
AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(m) }
AND NOT (
  EXISTS { MATCH (m)-[:MENGANDUNG]->(b:Bahan)<-[:MELARANG]-(:KondisiKhusus {nama: 'Intoleransi Laktosa'}) }
  AND coalesce(m.bebas_laktosa, false) = false
)
RETURN m.id AS ID,
       m.nama AS Rekomendasi_Menu,
       k.nama AS Kategori_Pangan,
       m.kalori AS Kalori_kkal,
       m.protein AS Protein_g,
       collect(DISTINCT pg.nama) AS Jalur_Penalaran_Profil,
       round(sum(r.bobot * d.bobot), 3) AS Skor_Kesesuaian
ORDER BY Skor_Kesesuaian DESC, m.protein DESC
LIMIT 10;

// ----------------------------------------------------------------------------
// CQ1b: Rekomendasi Diet 'Weight Loss' Aman untuk 'Diabetes Melitus' & 'Hipertensi'
// ----------------------------------------------------------------------------
MATCH (m:Makanan)-[:IS_A]->(k:KategoriPangan),
      (m)-[r:MEMILIKI_PROFIL]->(pg:ProfilGizi)-[d:MENDUKUNG]->(t:TujuanGizi {nama: 'Weight Loss'})
WHERE NOT EXISTS {
  MATCH (c:KondisiKhusus)-[:MELARANG]->(m)
  WHERE c.nama IN ['Diabetes Melitus', 'Hipertensi']
}
AND NOT EXISTS {
  MATCH (c:KondisiKhusus)-[:MELARANG]->(pg)
  WHERE c.nama IN ['Diabetes Melitus', 'Hipertensi']
}
AND NOT EXISTS {
  MATCH (m)-[:MENGANDUNG]->(b:Bahan)<-[:MELARANG]-(c:KondisiKhusus)
  WHERE c.nama IN ['Diabetes Melitus', 'Hipertensi']
}
RETURN m.id AS ID,
       m.nama AS Rekomendasi_Menu,
       k.nama AS Kategori_Pangan,
       m.kalori AS Kalori_kkal,
       m.protein AS Protein_g,
       m.lemak AS Lemak_g,
       m.karbohidrat AS Karbohidrat_g,
       collect(DISTINCT pg.nama) AS Jalur_Penalaran_Profil,
       round(sum(r.bobot * d.bobot), 3) AS Skor_Kesesuaian
ORDER BY Skor_Kesesuaian DESC, m.protein DESC, m.kalori ASC
LIMIT 10;

// ----------------------------------------------------------------------------
// CQ2: Uji Pewarisan Taksonomi [:IS_A], Multi-Hop Bahan, & Exception Handling
// Menampilkan item yang DIBLOKIR oleh Kategori/Bahan vs LOLOS karena
// defeasible exception (bebas_laktosa = true) untuk Intoleransi Laktosa.
// ----------------------------------------------------------------------------
MATCH (m:Makanan)-[:IS_A]->(k:KategoriPangan)
OPTIONAL MATCH (m)-[:MENGANDUNG]->(b:Bahan)<-[:MELARANG]-(:KondisiKhusus {nama: 'Intoleransi Laktosa'})
OPTIONAL MATCH (c_k:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(k)
WITH m, k, c_k, collect(DISTINCT b.nama) AS Bahan_Terdeteksi
WHERE c_k IS NOT NULL OR size(Bahan_Terdeteksi) > 0 OR coalesce(m.bebas_laktosa, false) = true
RETURN m.id AS ID,
       m.nama AS Nama_Pangan,
       k.nama AS Kategori_Pangan,
       coalesce(m.bebas_laktosa, false) AS Bebas_Laktosa_Exception,
       Bahan_Terdeteksi,
       CASE
         WHEN coalesce(m.bebas_laktosa, false) = true THEN 'LOLOS (Exception Handling)'
         WHEN c_k IS NOT NULL THEN 'DIBLOKIR (Pewarisan Kategori IS_A)'
         WHEN size(Bahan_Terdeteksi) > 0 THEN 'DIBLOKIR (Multi-Hop Resep Bahan)'
         ELSE 'AMAN'
       END AS Keputusan_Penalaran
ORDER BY Keputusan_Penalaran, m.nama;

// ----------------------------------------------------------------------------
// CQ3: Deteksi Sinergi Penyerapan (Fe + Vitamin C) vs Inhibitor (Tanin Teh/Kopi)
// ----------------------------------------------------------------------------
MATCH (k_fe:KategoriPangan)<-[:IS_A]-(m_fe:Makanan)-[r_fe:MENGANDUNG]->(fe:ZatGizi {nama: 'Zat Besi'})
      <-[sin:MENINGKATKAN_PENYERAPAN]-(vc:ZatGizi {nama: 'Vitamin C'})
      <-[r_vc:MENGANDUNG]-(m_vc:Makanan)-[:IS_A]->(k_vc:KategoriPangan)
WHERE NOT k_fe.nama IN ['Bumbu, Lemak & Pelengkap']
  AND NOT k_vc.nama IN ['Bumbu, Lemak & Pelengkap']
  AND NOT m_fe.nama CONTAINS 'bubuk'
  AND NOT m_fe.nama CONTAINS 'Bungkil'
  AND NOT m_fe.nama CONTAINS 'Lemak'
  AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Hipertensi'})-[:MELARANG]->(m_fe) }
  AND m_fe.id <> m_vc.id
WITH m_fe, k_fe, m_vc, k_vc, sin
ORDER BY m_vc.vitamin_c_mg DESC
WITH m_fe, k_fe, sin, collect({nama: m_vc.nama, kat: k_vc.nama, vitc: m_vc.vitamin_c_mg})[0] AS top_vc
RETURN m_fe.nama AS Sumber_Zat_Besi,
       k_fe.nama AS Kategori_Fe,
       m_fe.zat_besi_mg AS Fe_mg_per_100g,
       top_vc.nama AS Pangan_Sinergi_VitC,
       top_vc.kat AS Kategori_VitC,
       top_vc.vitc AS VitC_mg_per_100g,
       sin.mekanisme AS Penjelasan_Sinergi
ORDER BY m_fe.zat_besi_mg DESC
LIMIT 10;

MATCH (m_inh:Makanan)-[:MENGANDUNG]->(inh:ZatGizi)-[h:MENGHAMBAT_PENYERAPAN]->(fe:ZatGizi {nama: 'Zat Besi'})
WHERE inh.nama = 'Tanin / Kafein'
RETURN m_inh.id AS ID,
       m_inh.nama AS Minuman_Inhibitor,
       inh.nama AS Senyawa_Penghambat,
       h.mekanisme AS Peringatan_Klinis
ORDER BY m_inh.nama;

// ----------------------------------------------------------------------------
// CQ4: Substitusi Pangan Alternatif dalam Kluster Komunitas Louvain Serupa
// Contoh: Pengganti aman untuk 'Keju' bagi penderita Intoleransi Laktosa + Kolesterol
// ----------------------------------------------------------------------------
MATCH (target:Makanan {nama: 'Keju'})
MATCH (alt:Makanan)-[:IS_A]->(k_alt:KategoriPangan),
      (alt)-[:MEMILIKI_PROFIL]->(pg:ProfilGizi {nama: 'Tinggi Protein'})
WHERE alt.id <> target.id
  AND alt.community_id = target.community_id
  AND NOT k_alt.nama IN ['Camilan, Kue & Gorengan', 'Bumbu, Lemak & Pelengkap']
  AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Intoleransi Laktosa'})-[:MELARANG]->(alt) }
  AND NOT EXISTS { MATCH (:KondisiKhusus {nama: 'Kolesterol Tinggi'})-[:MELARANG]->(alt) }
RETURN target.nama AS Pangan_Diblokir,
       target.community_id AS Kluster_Louvain,
       alt.nama AS Alternatif_Aman,
       k_alt.nama AS Kategori_Alternatif,
       alt.protein AS Protein_g,
       alt.kalori AS Kalori_kkal,
       alt.lemak AS Lemak_g
ORDER BY alt.protein DESC, alt.lemak ASC
LIMIT 10;

// ----------------------------------------------------------------------------
// CQ5: Evaluasi Sentralitas Graf (PageRank & Degree Centrality)
// ----------------------------------------------------------------------------
MATCH (pg:ProfilGizi)
OPTIONAL MATCH (m:Makanan)-[:MEMILIKI_PROFIL]->(pg)
OPTIONAL MATCH (pg)-[:MENDUKUNG]->(t:TujuanGizi)
RETURN pg.nama AS Simpul_ProfilGizi,
       count(DISTINCT m) AS Jumlah_Makanan_Terhubung,
       count(DISTINCT t) AS Jumlah_Tujuan_Didukung,
       round(coalesce(pg.pagerank, 0.0), 6) AS Skor_PageRank
ORDER BY Jumlah_Makanan_Terhubung DESC, Skor_PageRank DESC;
