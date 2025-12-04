import os
import json
import google.generativeai as genai
from typing import List, Dict, Any

# Configure API key
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

MODEL_NAME = "gemini-2.5-flash"

DEMO_IDEAS = [
    {
        "title": "Demo Idea 1",
        "problem": "This is a demo problem description because no API key was provided.",
        "solution": "This is a demo solution.",
        "tech_stack": "Python, React",
        "monetization": ["Subscription", "Ads"],
        "market": "Global market"
    },
    {
        "title": "Demo Idea 2",
        "problem": "Another demo problem.",
        "solution": "Another demo solution.",
        "tech_stack": "Node.js, Vue",
        "monetization": ["Freemium"],
        "market": "Niche market"
    },
    {
        "title": "Demo Idea 3",
        "problem": "Yet another demo problem.",
        "solution": "Yet another demo solution.",
        "tech_stack": "Go, Svelte",
        "monetization": ["Enterprise"],
        "market": "B2B"
    },
    {
        "title": "Demo Idea 4",
        "problem": "Fourth demo problem.",
        "solution": "Fourth demo solution.",
        "tech_stack": "Rust, Yew",
        "monetization": ["Open Source"],
        "market": "Developers"
    },
    {
        "title": "Demo Idea 5",
        "problem": "Fifth demo problem.",
        "solution": "Fifth demo solution.",
        "tech_stack": "Java, Angular",
        "monetization": ["Consulting"],
        "market": "Legacy"
    }
]

def generate_ideas(cluster_title: str, keywords: List[str], sample_titles: List[str]) -> List[Dict[str, Any]]:
    if not GEMINI_API_KEY:
        print("DEBUG: No GEMINI_API_KEY found in environment variables. Returning demo ideas.")
        return DEMO_IDEAS
    
    print(f"DEBUG: Generating ideas with model {MODEL_NAME}...")

    try:
        model = genai.GenerativeModel(MODEL_NAME)
        
        prompt = f"""
You are a professional startup strategist.
Generate EXACTLY 5 startup ideas based on this cluster:

cluster_title: "{cluster_title}"
keywords: {json.dumps(keywords)}
sample_titles: {json.dumps(sample_titles)}

For each idea produce a JSON object with keys:
"title","problem","solution","tech_stack","monetization","market"

Rules:

Keep explanations concise (1–4 sentences).

Monetization must be bullet points.

Return ONLY a valid JSON array (no text outside JSON).
"""
        
        response = model.generate_content(prompt)
        
        # Extract JSON from response
        text = response.text
        # Clean up potential markdown code blocks
        if text.startswith("```json"):
            text = text[7:]
        if text.endswith("```"):
            text = text[:-3]
        
        ideas = json.loads(text.strip())
        
        # Validate count
        if len(ideas) != 5:
            print(f"Warning: Expected 5 ideas, got {len(ideas)}")
            
        return ideas

    except Exception as e:
        print(f"Error generating ideas: {e}")
        return DEMO_IDEAS
