import numpy as np
import json
import pickle
from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import TfidfVectorizer
from collections import Counter
import re

# Global model instance to avoid reloading
_model = None

def get_model():
    global _model
    if _model is None:
        print("Loading SentenceTransformer model...")
        _model = SentenceTransformer('all-MiniLM-L6-v2')
    return _model

def clean_title(title: str) -> str:
    if not title:
        return ""
    # Remove common noise
    title = re.sub(r'\s*-\s*Google Search', '', title)
    title = re.sub(r'\s*-\s*YouTube', '', title)
    title = re.sub(r'^\(\d+\)\s*', '', title) # Notification counts like (1)
    return title.strip()

def generate_embeddings(texts: list[str], batch_size=64):
    model = get_model()
    embeddings = model.encode(texts, batch_size=batch_size, show_progress_bar=True)
    return embeddings

def cluster_embeddings(embeddings: np.ndarray, n_clusters=7):
    # Fallback if too few data points
    if len(embeddings) < n_clusters:
        n_clusters = max(1, len(embeddings))
    
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = kmeans.fit_predict(embeddings)
    return labels, kmeans

def extract_keywords(texts: list[str], top_n=8) -> list[str]:
    if not texts:
        return []
    
    try:
        tfidf = TfidfVectorizer(stop_words='english', max_features=top_n)
        tfidf.fit(texts)
        return list(tfidf.get_feature_names_out())
    except ValueError:
        # Fallback for very short/empty texts
        return []

def get_closest_samples(embeddings: np.ndarray, cluster_center: np.ndarray, texts: list[str], n=3):
    # Calculate distances to center
    distances = np.linalg.norm(embeddings - cluster_center, axis=1)
    # Get indices of closest points
    closest_indices = np.argsort(distances)[:n]
    return [texts[i] for i in closest_indices]
