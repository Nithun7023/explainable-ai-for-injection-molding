from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import prediction, websocket, simulation, analytics

app = FastAPI(
    title="SmartMold AI API",
    description="Explainable Real-Time Defect Prevention System for Injection Molding",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(prediction.router, prefix="/api", tags=["Prediction"])
app.include_router(websocket.router, tags=["Live Streaming"])
app.include_router(simulation.router, prefix="/api", tags=["Simulation"])
app.include_router(analytics.router, prefix="/api", tags=["Analytics"])

@app.get("/")
def read_root():
    return {"status": "SmartMold AI Backend Running", "version": "1.0.0"}

@app.get("/api/health")
def health():
    return {"status": "OK", "model": "XGBoost + CatBoost"}
