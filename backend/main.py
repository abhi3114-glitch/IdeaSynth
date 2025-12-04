from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers import history, clusters, ideas, demo
import os

app = FastAPI(title="IdeaSynth Backend")

# CORS
origins = [
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize DB
@app.on_event("startup")
def on_startup():
    init_db()

# Include routers
app.include_router(history.router, prefix="/api", tags=["History"])
app.include_router(clusters.router, prefix="/api/clusters", tags=["Clusters"])
app.include_router(ideas.router, prefix="/api/clusters", tags=["Ideas"]) # Note: ideas router uses /api/clusters prefix in its path
app.include_router(demo.router, prefix="/api/demo", tags=["Demo"])

@app.get("/")
def read_root():
    return {"message": "IdeaSynth Backend Running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
