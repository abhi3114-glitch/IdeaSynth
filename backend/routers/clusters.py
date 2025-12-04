from fastapi import APIRouter, HTTPException
import json
import pickle
import numpy as np
from database import get_db_connection
from ml_engine import cluster_embeddings, extract_keywords, get_closest_samples

router = APIRouter()

@router.get("/{job_id}")
async def get_clusters(job_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if clusters already exist
    cursor.execute("SELECT * FROM clusters WHERE history_id = ?", (job_id,))
    existing_clusters = cursor.fetchall()
    
    if existing_clusters:
        result = []
        for row in existing_clusters:
            result.append({
                "id": row["id"],
                "cluster_index": row["cluster_index"],
                "keywords": json.loads(row["keywords"]),
                "sample_titles": json.loads(row["sample_titles"]),
                "interest_score": row["interest_score"]
            })
        conn.close()
        return result

    # Fetch embeddings
    cursor.execute('''
        SELECT e.id, e.title, e.visit_count, em.vector 
        FROM entries e 
        JOIN embeddings em ON e.id = em.entry_id 
        WHERE e.history_id = ?
    ''', (job_id,))
    
    rows = cursor.fetchall()
    if not rows:
        conn.close()
        raise HTTPException(status_code=404, detail="No embeddings found. Run embedding process first.")
        
    ids = [r["id"] for r in rows]
    titles = [r["title"] for r in rows]
    visit_counts = [r["visit_count"] for r in rows]
    vectors = [pickle.loads(r["vector"]) for r in rows]
    
    embeddings_matrix = np.array(vectors)
    
    # Perform clustering
    labels, kmeans = cluster_embeddings(embeddings_matrix)
    
    # Process each cluster
    n_clusters = kmeans.n_clusters
    cluster_data = []
    
    for i in range(n_clusters):
        cluster_indices = np.where(labels == i)[0]
        if len(cluster_indices) == 0:
            continue
            
        cluster_titles = [titles[idx] for idx in cluster_indices]
        cluster_vectors = embeddings_matrix[cluster_indices]
        cluster_center = kmeans.cluster_centers_[i]
        
        # Keywords
        keywords = extract_keywords(cluster_titles)
        
        # Sample titles
        samples = get_closest_samples(cluster_vectors, cluster_center, cluster_titles)
        
        # Interest score (sum of visit counts normalized? or just sum)
        # Let's use log sum to dampen outliers
        score = sum([visit_counts[idx] for idx in cluster_indices])
        
        cluster_data.append({
            "index": i,
            "keywords": keywords,
            "samples": samples,
            "score": score,
            "entry_ids": [ids[idx] for idx in cluster_indices]
        })
        
    # Save to DB
    result = []
    for c in cluster_data:
        cursor.execute('''
            INSERT INTO clusters (history_id, cluster_index, keywords, sample_titles, interest_score)
            VALUES (?, ?, ?, ?, ?)
        ''', (job_id, c["index"], json.dumps(c["keywords"]), json.dumps(c["samples"]), c["score"]))
        
        cluster_id = cursor.lastrowid
        
        # Map entries
        entries_to_map = [(cluster_id, eid) for eid in c["entry_ids"]]
        cursor.executemany("INSERT INTO cluster_entries (cluster_id, entry_id) VALUES (?, ?)", entries_to_map)
        
        result.append({
            "id": cluster_id,
            "cluster_index": c["index"],
            "keywords": c["keywords"],
            "sample_titles": c["samples"],
            "interest_score": c["score"]
        })
        
    conn.commit()
    conn.close()
    
    return result
