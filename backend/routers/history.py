from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from pydantic import BaseModel
import json
import shutil
import os
from datetime import datetime
from database import get_db_connection
from ml_engine import clean_title, generate_embeddings
import pickle
import sqlite3

router = APIRouter()

class HistoryResponse(BaseModel):
    job_id: int
    message: str
    entry_count: int

@router.post("/upload-history", response_model=HistoryResponse)
async def upload_history(file: UploadFile = File(...)):
    try:
        content = await file.read()
        data = json.loads(content)
        
        # Handle different export formats (Browser History export usually is a list of dicts)
        if isinstance(data, dict) and "Browser History" in data:
             entries = data["Browser History"]
        elif isinstance(data, list):
            entries = data
        else:
             raise HTTPException(status_code=400, detail="Invalid JSON format")

        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Create new history job
        cursor.execute("INSERT INTO histories (filename) VALUES (?)", (file.filename,))
        history_id = cursor.lastrowid
        
        valid_entries = []
        for entry in entries:
            url = entry.get("url", "")
            title = entry.get("title", "")
            
            # Basic filtering
            if not url or not title:
                continue
            if url.startswith("chrome://") or url.startswith("about:") or "localhost" in url:
                continue
            
            clean_t = clean_title(title)
            if not clean_t:
                continue
                
            # Convert timestamp (Chrome uses microseconds since 1601, but usually exports give standard unix timestamp or similar)
            # Assuming standard export format which often has 'time_usec'
            timestamp = entry.get("time_usec", 0) / 1000000 if "time_usec" in entry else 0
            dt = datetime.fromtimestamp(timestamp) if timestamp > 0 else datetime.now()
            
            visit_count = entry.get("page_transition", "LINK") # Just a placeholder if count missing, or 'visit_count'
            # Some exports have 'visit_count', others don't. We'll default to 1.
            count = entry.get("visit_count", 1)

            valid_entries.append((history_id, url, clean_t, count, dt))

        # Bulk insert
        cursor.executemany('''
            INSERT INTO entries (history_id, url, title, visit_count, last_visit_time)
            VALUES (?, ?, ?, ?, ?)
        ''', valid_entries)
        
        cursor.execute("UPDATE histories SET entry_count = ? WHERE id = ?", (len(valid_entries), history_id))
        
        conn.commit()
        conn.close()
        
        return HistoryResponse(job_id=history_id, message="History uploaded successfully", entry_count=len(valid_entries))

    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON file")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/process/{job_id}/embed")
async def process_embeddings(job_id: int, background_tasks: BackgroundTasks):
    # We'll run this in background or synchronously depending on size. 
    # For simplicity and feedback, let's run synchronously but optimized.
    # Or better, return accepted and run in background? User wants "spinner loading states".
    # Let's run synchronously for now as it's easier to manage flow in MVP.
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if already processed
    cursor.execute("SELECT count(*) FROM entries e JOIN embeddings em ON e.id = em.entry_id WHERE e.history_id = ?", (job_id,))
    if cursor.fetchone()[0] > 0:
        conn.close()
        return {"message": "Embeddings already exist"}

    cursor.execute("SELECT id, title FROM entries WHERE history_id = ?", (job_id,))
    rows = cursor.fetchall()
    
    if not rows:
        conn.close()
        raise HTTPException(status_code=404, detail="No entries found for this job")
        
    ids = [r["id"] for r in rows]
    titles = [r["title"] for r in rows]
    
    # Generate embeddings
    print(f"Generating embeddings for {len(titles)} items...")
    embeddings = generate_embeddings(titles)
    
    # Save to DB
    data_to_insert = []
    for eid, emb in zip(ids, embeddings):
        # Store as bytes
        data_to_insert.append((eid, pickle.dumps(emb)))
        
    cursor.executemany("INSERT INTO embeddings (entry_id, vector) VALUES (?, ?)", data_to_insert)
    
    conn.commit()
    conn.close()
    
    return {"message": "Embeddings generated successfully", "count": len(embeddings)}
