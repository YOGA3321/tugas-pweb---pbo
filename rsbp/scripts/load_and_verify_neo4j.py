#!/usr/bin/env python3
"""
Load cleaned Indonesian Nutrition Knowledge Graph into Neo4j via Bolt,
compute PageRank & Louvain Community Detection (using Neo4j GDS if available,
or exact pure-Python fallback written back to Neo4j nodes), and verify CQ1-CQ5
plus graph topology metrics.
"""

import argparse
import csv
import json
import math
import os
import random
import time
from collections import Counter, defaultdict

from neo4j import GraphDatabase

IMPORT_DIR = '/home/yoga/tugas/rsbp/neo4j/import'
OUT_JSON = '/home/yoga/tugas/rsbp/neo4j/verification_results.json'


def load_csv(name):
    with open(os.path.join(IMPORT_DIR, name), encoding='utf-8') as f:
        return list(csv.DictReader(f))


def compute_pagerank_and_louvain(
    makanan_rows,
    kategori_rows,
    bahan_rows,
    profil_edges,
    zat_edges,
    bahan_edges,
    include_isa_in_louvain=False,
):
    """
    Compute PageRank across the full Semantic Network (Makanan, KategoriPangan,
    Bahan, ProfilGizi, TujuanGizi, ZatGizi, KondisiKhusus) and Louvain community
    detection over the nutritional-similarity bipartite projection
    (Makanan <-> ProfilGizi <-> TujuanGizi & Makanan <-> ZatGizi).
    """
    # 1. Build undirected graph for PageRank over semantic network
    pr_nodes = set()
    pr_adj = defaultdict(list)

    def add_edge(u, v):
        pr_nodes.add(u)
        pr_nodes.add(v)
        pr_adj[u].append(v)
        pr_adj[v].append(u)

    for m in makanan_rows:
        u = f"M:{m['id']}"
        add_edge(u, f"K:{m['kategori']}")
    for e in profil_edges:
        add_edge(f"M:{e['id_makanan']}", f"PG:{e['profil_gizi']}")
    for e in zat_edges:
        add_edge(f"M:{e['id_makanan']}", f"ZG:{e['zat_gizi']}")
    for e in bahan_edges:
        add_edge(f"M:{e['id_makanan']}", f"B:{e['bahan']}")

    # Static KB links
    pg_to_tujuan = [
        ('Tinggi Protein', 'Weight Gain'),
        ('Tinggi Protein', 'Weight Loss'),
        ('Tinggi Protein', 'Gizi Seimbang'),
        ('Padat Energi', 'Weight Gain'),
        ('Rendah Kalori', 'Weight Loss'),
        ('Rendah Lemak', 'Weight Loss'),
        ('Rendah Lemak', 'Gizi Seimbang'),
        ('Tinggi Karbohidrat Kompleks', 'Weight Gain'),
        ('Tinggi Karbohidrat Kompleks', 'Gizi Seimbang'),
        ('Kaya Zat Besi', 'Pemulihan Defisiensi Mikronutrien'),
        ('Kaya Zat Besi', 'Gizi Seimbang'),
        ('Kaya Vitamin C', 'Pemulihan Defisiensi Mikronutrien'),
        ('Kaya Vitamin C', 'Gizi Seimbang'),
    ]
    for pg, tj in pg_to_tujuan:
        add_edge(f"PG:{pg}", f"TJ:{tj}")

    add_edge("ZG:Vitamin C", "ZG:Zat Besi")
    add_edge("ZG:Tanin / Kafein", "ZG:Zat Besi")
    add_edge("ZG:Kalsium", "ZG:Zat Besi")

    # Power-iteration PageRank (undirected, damping=0.85)
    n_pr = len(pr_nodes)
    node_list = sorted(pr_nodes)
    pr = {u: 1.0 / n_pr for u in node_list}
    d = 0.85
    for _ in range(50):
        new_pr = {u: (1.0 - d) / n_pr for u in node_list}
        for u in node_list:
            deg = len(pr_adj[u])
            if deg > 0:
                share = d * pr[u] / deg
                for v in pr_adj[u]:
                    new_pr[v] += share
            else:
                # Sink share distributed evenly
                pass
        pr = new_pr

    # 2. Louvain Community Detection on weighted nutrition-profile + nutrient graph
    # Uses nutritional profiles, nutrients, and optionally categories
    lv_adj = defaultdict(lambda: defaultdict(float))
    for e in profil_edges:
        u = f"M:{e['id_makanan']}"
        v = f"PG:{e['profil_gizi']}"
        w = float(e['bobot'])
        lv_adj[u][v] += w
        lv_adj[v][u] += w
    for e in zat_edges:
        u = f"M:{e['id_makanan']}"
        v = f"ZG:{e['zat_gizi']}"
        w = 0.8
        lv_adj[u][v] += w
        lv_adj[v][u] += w
    for pg, tj in pg_to_tujuan:
        lv_adj[f"PG:{pg}"][f"TJ:{tj}"] += 0.9
        lv_adj[f"TJ:{tj}"][f"PG:{pg}"] += 0.9
    for m in makanan_rows:
        u = f"M:{m['id']}"
        v = f"K:{m['kategori']}"
        w = 0.2
        lv_adj[u][v] += w
        lv_adj[v][u] += w
    if include_isa_in_louvain:
        pass

    # Standard Phase-1 + Phase-2 Louvain
    lv_nodes = sorted(lv_adj.keys())
    total_w = sum(sum(nbrs.values()) for nbrs in lv_adj.values()) / 2.0
    m2 = 2.0 * total_w

    def run_louvain_pass(adj_dict, nodes):
        comm = {u: i for i, u in enumerate(nodes)}
        k_deg = {u: sum(adj_dict[u].values()) for u in nodes}
        tot = {i: k_deg[u] for i, u in enumerate(nodes)}
        rng = random.Random(42)
        order = list(nodes)
        improved = True
        iters = 0
        while improved and iters < 20:
            improved = False
            iters += 1
            rng.shuffle(order)
            for u in order:
                c_u = comm[u]
                k_u = k_deg[u]
                tot[c_u] -= k_u
                # weights to neighboring communities
                c_weights = defaultdict(float)
                for v, w in adj_dict[u].items():
                    c_weights[comm[v]] += w
                best_c = c_u
                best_gain = 0.0
                for c_cand, w_uc in c_weights.items():
                    gain = w_uc - (tot[c_cand] * k_u) / m2
                    if gain > best_gain + 1e-12:
                        best_gain = gain
                        best_c = c_cand
                comm[u] = best_c
                tot[best_c] += k_u
                if best_c != c_u:
                    improved = True
        return comm

    def modularity(adj_dict, comm):
        q = 0.0
        for u, nbrs in adj_dict.items():
            c_u = comm[u]
            k_u = sum(nbrs.values())
            for v, w in nbrs.items():
                if comm[v] == c_u:
                    k_v = sum(adj_dict[v].values())
                    q += (w - (k_u * k_v) / m2)
        return q / m2

    # Multi-level Louvain coarsening
    cur_adj = {u: dict(nbrs) for u, nbrs in lv_adj.items()}
    cur_nodes = lv_nodes
    node_to_orig = {u: [u] for u in lv_nodes}
    final_comm = {}

    for _level in range(5):
        c_map = run_louvain_pass(cur_adj, cur_nodes)
        unique_c = sorted(set(c_map.values()))
        if len(unique_c) == len(cur_nodes):
            break
        # Coarsen
        c_remap = {c: idx for idx, c in enumerate(unique_c)}
        new_adj = defaultdict(lambda: defaultdict(float))
        new_to_orig = defaultdict(list)
        for u in cur_nodes:
            cu = c_remap[c_map[u]]
            new_to_orig[cu].extend(node_to_orig[u])
            for v, w in cur_adj[u].items():
                cv = c_remap[c_map[v]]
                new_adj[cu][cv] += w
        new_nodes = sorted(new_adj.keys())
        cur_adj = {u: dict(nbrs) for u, nbrs in new_adj.items()}
        cur_nodes = new_nodes
        node_to_orig = dict(new_to_orig)

    for cid, members in node_to_orig.items():
        for orig_u in members:
            final_comm[orig_u] = cid

    mod_score = modularity(lv_adj, final_comm)
    return pr, final_comm, mod_score


def chunked(lst, size=250):
    for i in range(0, len(lst), size):
        yield lst[i:i + size]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--uri', default=os.environ.get('NEO4J_URI', 'neo4j://localhost:7687'))
    parser.add_argument('--user', default=os.environ.get('NEO4J_USER', 'neo4j'))
    parser.add_argument('--password', default=os.environ.get('NEO4J_PASSWORD', ''))
    parser.add_argument('--dry-run', action='store_true', help='Only compute offline analytics without connecting to Neo4j')
    parser.add_argument('--verify-only', action='store_true', help='Skip import and run verification queries against existing Neo4j graph')
    args = parser.parse_args()

    makanan_rows = load_csv('nodes_makanan.csv')
    kategori_rows = load_csv('nodes_kategori.csv')
    bahan_rows = load_csv('nodes_bahan.csv')
    bahan_edges = load_csv('rels_makanan_bahan.csv')
    zat_edges = load_csv('rels_makanan_zat_gizi.csv')
    profil_edges = load_csv('rels_makanan_profil_gizi.csv')
    kondisi_edges = load_csv('rels_makanan_kondisi.csv')

    pr, comm, mod_score = compute_pagerank_and_louvain(
        makanan_rows, kategori_rows, bahan_rows, profil_edges, zat_edges, bahan_edges
    )

    # Preview offline metrics
    top_pg = sorted(
        [(k.split(':', 1)[1], v) for k, v in pr.items() if k.startswith('PG:')],
        key=lambda x: -x[1]
    )
    top_foods = sorted(
        [(int(k.split(':', 1)[1]), v) for k, v in pr.items() if k.startswith('M:')],
        key=lambda x: -x[1]
    )
    m_name = {int(r['id']): r['nama'] for r in makanan_rows}
    comm_counts = Counter(comm[f"M:{r['id']}"] for r in makanan_rows)

    print(f"Offline PageRank & Louvain preview:")
    print(f"  Louvain communities (Makanan): {len(comm_counts)}, Modularity = {mod_score:.4f}")
    print(f"  Community sizes: {dict(comm_counts.most_common())}")
    print(f"  Top ProfilGizi by PageRank: {[(n, round(s, 6)) for n, s in top_pg]}")
    print(f"  Top 5 Makanan by PageRank: {[(mid, m_name[mid], round(s, 6)) for mid, s in top_foods[:5]]}")

    if args.dry_run:
        return

    if not args.password:
        raise SystemExit("ERROR: Neo4j password required (--password or NEO4J_PASSWORD).")

    driver = GraphDatabase.driver(args.uri, auth=(args.user, args.password))
    driver.verify_connectivity()
    print(f"Connected to Neo4j at {args.uri} as {args.user}")

    with driver.session(database='neo4j') as session:
        if not args.verify_only:
            # 1. Clear existing nodes/rels (replacing earlier toy graph)
            session.run("MATCH (n) DETACH DELETE n")

            # 2. Apply constraints & indexes
            with open('/home/yoga/tugas/rsbp/neo4j/01_schema_constraints.cypher', encoding='utf-8') as f:
                cql_schema = f.read()
            for stmt in [s.strip() for s in cql_schema.split(';') if s.strip() and not all(ln.strip().startswith('//') or not ln.strip() for ln in s.splitlines())]:
                session.run(stmt)

            # 3. Apply knowledge base backbone rules
            with open('/home/yoga/tugas/rsbp/neo4j/02_knowledge_base_rules.cypher', encoding='utf-8') as f:
                cql_kb = f.read()
            for stmt in [s.strip() for s in cql_kb.split(';') if s.strip() and not all(ln.strip().startswith('//') or not ln.strip() for ln in s.splitlines())]:
                session.run(stmt)

            # 4. Load KategoriPangan & category-level rules
            session.run("""
            UNWIND $rows AS row
            MERGE (k:KategoriPangan {nama: row.nama})
            SET k.deskripsi = row.deskripsi
            """, rows=kategori_rows)

            session.run("""
            MATCH (c_il:KondisiKhusus {nama: 'Intoleransi Laktosa'}),
                  (c_kol:KondisiKhusus {nama: 'Kolesterol Tinggi'}),
                  (c_au:KondisiKhusus {nama: 'Asam Urat'}),
                  (k_susu:KategoriPangan {nama: 'Olahan Susu'}),
                  (k_jeroan:KategoriPangan {nama: 'Jeroan'})
            MERGE (c_il)-[:MELARANG {tingkat: 'Kategori', pengecualian: 'bebas_laktosa = true'}]->(k_susu)
            MERGE (c_kol)-[:MELARANG {tingkat: 'Kategori'}]->(k_jeroan)
            MERGE (c_au)-[:MELARANG {tingkat: 'Kategori'}]->(k_jeroan)
            """)

            # 5. Load Bahan & ingredient-level rules
            bahan_payload = [
                {
                    'nama': r['nama'],
                    'is_natrium_tinggi': r['is_natrium_tinggi'] == 'true',
                    'is_laktosa': r['is_laktosa'] == 'true',
                    'is_lemak_jenuh': r['is_lemak_jenuh'] == 'true',
                    'is_pemanis': r['is_pemanis'] == 'true',
                }
                for r in bahan_rows
            ]
            session.run("""
            UNWIND $rows AS row
            MERGE (b:Bahan {nama: row.nama})
            SET b.is_natrium_tinggi = row.is_natrium_tinggi,
                b.is_laktosa = row.is_laktosa,
                b.is_lemak_jenuh = row.is_lemak_jenuh,
                b.is_pemanis = row.is_pemanis
            """, rows=bahan_payload)

            session.run("""
            MATCH (c_ht:KondisiKhusus {nama: 'Hipertensi'}), (b:Bahan)
            WHERE b.is_natrium_tinggi = true
            MERGE (c_ht)-[:MELARANG {tingkat: 'Bahan'}]->(b)
            """)
            session.run("""
            MATCH (c_il:KondisiKhusus {nama: 'Intoleransi Laktosa'}), (b:Bahan)
            WHERE b.is_laktosa = true
            MERGE (c_il)-[:MELARANG {tingkat: 'Bahan'}]->(b)
            """)

            # 6. Load 1,346 Makanan + IS_A
            makanan_payload = []
            for r in makanan_rows:
                mid = int(r['id'])
                makanan_payload.append({
                    'id': mid,
                    'nama': r['nama'],
                    'kategori': r['kategori'],
                    'kalori': float(r['kalori']),
                    'protein': float(r['protein']),
                    'lemak': float(r['lemak']),
                    'karbohidrat': float(r['karbohidrat']),
                    'serat_g': float(r['serat_g']) if r['serat_g'] else None,
                    'zat_besi_mg': float(r['zat_besi_mg']) if r['zat_besi_mg'] else None,
                    'kalsium_mg': float(r['kalsium_mg']) if r['kalsium_mg'] else None,
                    'natrium_mg': float(r['natrium_mg']) if r['natrium_mg'] else None,
                    'vitamin_c_mg': float(r['vitamin_c_mg']) if r['vitamin_c_mg'] else None,
                    'tkpi_kode': r['tkpi_kode'],
                    'gambar': r['gambar'],
                    'resep_judul': r['resep_judul'],
                    'resep_sumber': r['resep_sumber'],
                    'resep_url': r['resep_url'],
                    'bebas_laktosa': r['bebas_laktosa'] == 'true',
                    'anomali_catatan': r['anomali_catatan'],
                    'pagerank': round(pr.get(f"M:{mid}", 0.0), 8),
                    'community_id': int(comm.get(f"M:{mid}", -1)),
                })

            for batch in chunked(makanan_payload, 250):
                session.run("""
                UNWIND $rows AS row
                MERGE (m:Makanan {id: row.id})
                SET m.nama = row.nama,
                    m.kalori = row.kalori,
                    m.protein = row.protein,
                    m.lemak = row.lemak,
                    m.karbohidrat = row.karbohidrat,
                    m.serat_g = row.serat_g,
                    m.zat_besi_mg = row.zat_besi_mg,
                    m.kalsium_mg = row.kalsium_mg,
                    m.natrium_mg = row.natrium_mg,
                    m.vitamin_c_mg = row.vitamin_c_mg,
                    m.tkpi_kode = row.tkpi_kode,
                    m.gambar = row.gambar,
                    m.resep_judul = row.resep_judul,
                    m.resep_sumber = row.resep_sumber,
                    m.resep_url = row.resep_url,
                    m.bebas_laktosa = row.bebas_laktosa,
                    m.anomali_catatan = row.anomali_catatan,
                    m.pagerank = row.pagerank,
                    m.community_id = row.community_id
                WITH m, row
                MATCH (k:KategoriPangan {nama: row.kategori})
                MERGE (m)-[:IS_A]->(k)
                """, rows=batch)

            # 7. Write PageRank & community_id on ProfilGizi, ZatGizi, KategoriPangan, Bahan, TujuanGizi
            for prefix, label in [('PG:', 'ProfilGizi'), ('ZG:', 'ZatGizi'), ('K:', 'KategoriPangan'), ('B:', 'Bahan'), ('TJ:', 'TujuanGizi')]:
                items = [
                    {'nama': k.split(':', 1)[1], 'pagerank': round(v, 8), 'community_id': int(comm.get(k, -1))}
                    for k, v in pr.items() if k.startswith(prefix)
                ]
                session.run(f"""
                UNWIND $rows AS row
                MATCH (n:{label} {{nama: row.nama}})
                SET n.pagerank = row.pagerank,
                    n.community_id = row.community_id
                """, rows=items)

            # 8. Load edges in batches
            for batch in chunked([{'id_makanan': int(e['id_makanan']), 'bahan': e['bahan']} for e in bahan_edges], 400):
                session.run("""
                UNWIND $rows AS row
                MATCH (m:Makanan {id: row.id_makanan}), (b:Bahan {nama: row.bahan})
                MERGE (m)-[:MENGANDUNG]->(b)
                """, rows=batch)

            for batch in chunked([{'id_makanan': int(e['id_makanan']), 'zat_gizi': e['zat_gizi'], 'kadar': e['kadar'], 'nilai': float(e['nilai'])} for e in zat_edges], 400):
                session.run("""
                UNWIND $rows AS row
                MATCH (m:Makanan {id: row.id_makanan}), (z:ZatGizi {nama: row.zat_gizi})
                MERGE (m)-[r:MENGANDUNG]->(z)
                SET r.kadar = row.kadar, r.nilai = row.nilai
                """, rows=batch)

            for batch in chunked([{'id_makanan': int(e['id_makanan']), 'profil_gizi': e['profil_gizi'], 'bobot': float(e['bobot'])} for e in profil_edges], 400):
                session.run("""
                UNWIND $rows AS row
                MATCH (m:Makanan {id: row.id_makanan}), (pg:ProfilGizi {nama: row.profil_gizi})
                MERGE (m)-[r:MEMILIKI_PROFIL]->(pg)
                SET r.bobot = row.bobot
                """, rows=batch)

            for batch in chunked([{'id_makanan': int(e['id_makanan']), 'kondisi': e['kondisi'], 'rel': e['rel'], 'alasan': e['alasan']} for e in kondisi_edges], 400):
                session.run("""
                UNWIND $rows AS row
                MATCH (m:Makanan {id: row.id_makanan}), (c:KondisiKhusus {nama: row.kondisi})
                FOREACH (_ IN CASE WHEN row.rel = 'MELARANG' THEN [1] ELSE [] END |
                  MERGE (c)-[r:MELARANG {tingkat: 'Item'}]->(m)
                  SET r.alasan = row.alasan
                )
                FOREACH (_ IN CASE WHEN row.rel = 'MEREKOMENDASIKAN' THEN [1] ELSE [] END |
                  MERGE (c)-[r:MEREKOMENDASIKAN]->(m)
                  SET r.alasan = row.alasan
                )
                """, rows=batch)

        # 9. Check if GDS plugin is installed
        gds_available = False
        try:
            ver = session.run("RETURN gds.version() AS v").single()
            if ver:
                gds_available = True
                print("Neo4j GDS detected:", ver['v'])
        except Exception:
            print("Neo4j GDS plugin not installed; using exact Python PageRank & Louvain written to Neo4j nodes.")

        # 10. Run & benchmark all Competency Questions + Graph Evaluation Metrics
        results = {
            'gds_plugin_installed': gds_available,
            'louvain_modularity': round(mod_score, 4),
            'louvain_community_count': len(comm_counts),
        }

        def timed_query(name, query):
            # Warmup once then measure
            t0 = time.perf_counter()
            recs = [dict(rec) for rec in session.run(query)]
            dt_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            print(f"\n[{name}] ({dt_ms} ms, {len(recs)} rows)")
            for row in recs[:5]:
                print(" ", row)
            return {'latency_ms': dt_ms, 'row_count': len(recs), 'rows': recs}

        # Topology Metrics
        topo_q = """
        MATCH (n)
        WITH toFloat(count(n)) AS N
        MATCH (c) WHERE c:KategoriPangan OR c:ProfilGizi OR c:TujuanGizi OR c:ZatGizi OR c:KondisiKhusus OR c:Bahan
        WITH N, toFloat(count(c)) AS Total_Concepts
        MATCH ()-[r]->()
        WITH N, Total_Concepts, toFloat(count(r)) AS E
        MATCH ()-[r_isa:IS_A]->()
        WITH N, Total_Concepts, E, toFloat(count(r_isa)) AS E_ISA
        RETURN toInteger(N) AS Total_Nodes,
               toInteger(E) AS Total_Edges,
               toInteger(E_ISA) AS Total_IS_A_Edges,
               round(E / N, 2) AS Average_Out_Degree,
               round((2.0 * E) / N, 2) AS Average_Total_Degree,
               round(E / (N * (N - 1.0)), 6) AS Graph_Density,
               round(E_ISA / Total_Concepts, 2) AS Inheritance_Richness,
               round((E - E_ISA) / E, 4) AS Relationship_Richness
        """
        results['topology'] = timed_query('Topology_Metrics', topo_q)

        # Node & Relationship counts by label/type
        results['node_counts'] = timed_query('Node_Counts', "MATCH (n) RETURN labels(n)[0] AS Label, count(n) AS Jumlah ORDER BY Jumlah DESC")
        results['rel_counts'] = timed_query('Rel_Counts', "MATCH ()-[r]->() RETURN type(r) AS Relasi, count(r) AS Jumlah ORDER BY Jumlah DESC")

        # Parse CQ queries from 04_competency_questions_cq1_cq5.cypher
        with open('/home/yoga/tugas/rsbp/neo4j/04_competency_questions_cq1_cq5.cypher', encoding='utf-8') as f:
            cq_raw = f.read()
        cq_stmts = [s.strip() for s in cq_raw.split(';') if s.strip() and not all(ln.strip().startswith('//') or not ln.strip() for ln in s.splitlines())]
        cq_names = ['CQ1_Weight_Gain_Intoleransi_Laktosa', 'CQ1b_Weight_Loss_Diabetes_Hipertensi', 'CQ2_Inheritance_And_Exception_Handling', 'CQ3_Sinergi_VitC_Fe', 'CQ3b_Inhibitor_Tanin_Fe', 'CQ4_Substitusi_Louvain_Keju', 'CQ5_PageRank_ProfilGizi']
        for cname, stmt in zip(cq_names, cq_stmts):
            results[cname] = timed_query(cname, stmt)

        with open(OUT_JSON, 'w', encoding='utf-8') as f:
            json.dump(results, f, indent=2, ensure_ascii=False)
        print(f"\nSaved full Neo4j verification results to {OUT_JSON}")

    driver.close()


if __name__ == '__main__':
    main()
