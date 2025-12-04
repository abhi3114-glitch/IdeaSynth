from fastapi import APIRouter, HTTPException
import json
from database import get_db_connection
from gemini_client import generate_ideas

router = APIRouter()

@router.post("/{job_id}/{cluster_id}/generate")
async def generate_cluster_ideas(job_id: int, cluster_id: int, force_regenerate: bool = False):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check cache if not forcing regeneration
    if not force_regenerate:
        cursor.execute("SELECT content FROM ideas WHERE cluster_id = ? AND model_name = 'gemini-2.5-flash'", (cluster_id,))
        cached = cursor.fetchone()
        if cached:
            conn.close()
            return json.loads(cached["content"])
        
    # Get cluster details
    cursor.execute("SELECT * FROM clusters WHERE id = ?", (cluster_id,))
    cluster = cursor.fetchone()
    if not cluster:
        conn.close()
        raise HTTPException(status_code=404, detail="Cluster not found")
        
    keywords = json.loads(cluster["keywords"])
    sample_titles = json.loads(cluster["sample_titles"])
    cluster_title = f"Interest Group {cluster['cluster_index']}: {', '.join(keywords[:3])}"
    
    # Generate
    ideas = generate_ideas(cluster_title, keywords, sample_titles)
    
    # Save
    # Clear old cache for this cluster/model
    cursor.execute("DELETE FROM ideas WHERE cluster_id = ? AND model_name = 'gemini-2.5-flash'", (cluster_id,))
    
    cursor.execute('''
        INSERT INTO ideas (cluster_id, model_name, content)
        VALUES (?, 'gemini-2.5-flash', ?)
    ''', (cluster_id, json.dumps(ideas)))
    
    conn.commit()
    conn.close()
    
    return ideas
