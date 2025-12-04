import sqlite3
import json
from datetime import datetime
from typing import List, Optional, Dict, Any

DB_PATH = "ideasynth.db"

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Histories table (tracks uploads)
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS histories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL,
        upload_timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        entry_count INTEGER DEFAULT 0
    )
    ''')

    # Entries table (raw history items)
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        history_id INTEGER,
        url TEXT,
        title TEXT,
        visit_count INTEGER,
        last_visit_time DATETIME,
        FOREIGN KEY (history_id) REFERENCES histories (id)
    )
    ''')

    # Embeddings table (stores vector data)
    # We store embeddings as JSON string or BLOB. JSON is easier for simple portability without numpy extensions in SQL.
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS embeddings (
        entry_id INTEGER PRIMARY KEY,
        vector BLOB,
        FOREIGN KEY (entry_id) REFERENCES entries (id)
    )
    ''')

    # Clusters table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS clusters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        history_id INTEGER,
        cluster_index INTEGER,
        keywords TEXT, -- JSON list
        sample_titles TEXT, -- JSON list
        interest_score REAL,
        FOREIGN KEY (history_id) REFERENCES histories (id)
    )
    ''')

    # Cluster Entries mapping (which entry belongs to which cluster)
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS cluster_entries (
        cluster_id INTEGER,
        entry_id INTEGER,
        FOREIGN KEY (cluster_id) REFERENCES clusters (id),
        FOREIGN KEY (entry_id) REFERENCES entries (id)
    )
    ''')

    # Ideas table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS ideas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cluster_id INTEGER,
        model_name TEXT,
        content JSON, -- The full JSON object of the idea
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cluster_id) REFERENCES clusters (id)
    )
    ''')

    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database initialized.")
