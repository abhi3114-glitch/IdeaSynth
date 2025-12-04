from fastapi import APIRouter, HTTPException
import json
import os
from database import get_db_connection
from datetime import datetime
from ml_engine import clean_title

router = APIRouter()

@router.post("/start")
async def start_demo_job():
    # Path to sample file (assuming it's in project root or backend dir)
    # Based on file list, sample_history.json is in c:\PROJECTS\IdeaSynth\sample_history.json
    # Backend is in c:\PROJECTS\IdeaSynth\backend
    
    sample_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "sample_history.json")
    
    if not os.path.exists(sample_path):
        # Fallback to looking in current dir or parent
        sample_path = "../sample_history.json"
        
    if not os.path.exists(sample_path):
         raise HTTPException(status_code=404, detail="Sample history file not found")
         
    try:
        with open(sample_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            
        # Logic similar to upload_history
        entries = data # sample_history.json is a list
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Create new history job
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        filename = f"demo_history_{timestamp}.json"
        cursor.execute("INSERT INTO histories (filename) VALUES (?)", (filename,))
        history_id = cursor.lastrowid
        
        valid_entries = []
        for entry in entries:
            url = entry.get("url", "")
            title = entry.get("title", "")
            
            if not url or not title: continue
            
            clean_t = clean_title(title)
            if not clean_t: continue
            
            # Sample file has time_usec
            ts = entry.get("time_usec", 0) / 1000000
            dt = datetime.fromtimestamp(ts) if ts > 0 else datetime.now()
            count = entry.get("visit_count", 1)
            
            valid_entries.append((history_id, url, clean_t, count, dt))
            
        cursor.executemany('''
            INSERT INTO entries (history_id, url, title, visit_count, last_visit_time)
            VALUES (?, ?, ?, ?, ?)
        ''', valid_entries)
        
        cursor.execute("UPDATE histories SET entry_count = ? WHERE id = ?", (len(valid_entries), history_id))
        
        conn.commit()
        conn.close()
        
        return {"job_id": history_id, "message": "Demo job created", "entry_count": len(valid_entries)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
