from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from app.ml.predictor import predictor
from app.ml.shap_engine import shap_engine
import numpy as np

router = APIRouter()

CLASSES = {0: "Waste", 1: "Acceptable", 2: "Target", 3: "Inefficient"}

class MachineParameters(BaseModel):
    melt_temperature: float = 220.0
    mold_temperature: float = 80.0
    time_to_fill: float = 6.5
    plasticizing_time: float = 3.5
    cycle_time: float = 75.0
    closing_force: float = 900.0
    clamping_force_peak: float = 900.0
    torque_peak: float = 50.0
    torque_mean: float = 40.0
    back_pressure_peak: float = 10.0
    injection_pressure_peak: float = 1200.0
    screw_position_hold: float = 5.0
    shot_volume: float = 18.0
    model: Optional[str] = "xgboost"


def params_to_raw(params: MachineParameters) -> dict:
    return {
        "Melt temperature": params.melt_temperature,
        "Mold temperature": params.mold_temperature,
        "time_to_fill": params.time_to_fill,
        "ZDx - Plasticizing time": params.plasticizing_time,
        "ZUx - Cycle time": params.cycle_time,
        "SKx - Closing force": params.closing_force,
        "SKs - Clamping force peak value": params.clamping_force_peak,
        "Ms - Torque peak value current cycle": params.torque_peak,
        "Mm - Torque mean value current cycle": params.torque_mean,
        "APSs - Specific back pressure peak value": params.back_pressure_peak,
        "APVs - Specific injection pressure peak value": params.injection_pressure_peak,
        "CPn - Screw position at the end of hold pressure": params.screw_position_hold,
        "SVo - Shot volume": params.shot_volume,
    }


@router.post("/predict")
async def predict_quality(params: MachineParameters):
    if predictor.xgb_model is None:
        return {"error": "Model not loaded. Run training script first."}

    raw_data = params_to_raw(params)
    df = predictor.preprocess(raw_data)
    pred_class, probs, X_scaled = predictor.predict(df, model=params.model or "xgboost")

    explanation = shap_engine.explain(X_scaled)

    waste_prob = float(probs[0])
    risk = "CRITICAL" if waste_prob > 0.6 else "HIGH" if waste_prob > 0.35 else "MEDIUM" if waste_prob > 0.15 else "LOW"

    return {
        "class": CLASSES.get(pred_class, "Unknown"),
        "class_id": pred_class,
        "confidence": round(float(probs[pred_class]) * 100, 1),
        "probabilities": {CLASSES[i]: round(float(p) * 100, 1) for i, p in enumerate(probs)},
        "waste_probability": round(waste_prob * 100, 1),
        "risk": risk,
        "explanation": explanation,
    }


@router.get("/predict/defaults")
async def get_defaults():
    """Return default parameter values (dataset medians) for the prediction form."""
    return {
        "melt_temperature": 220.0,
        "mold_temperature": 80.0,
        "time_to_fill": 6.5,
        "plasticizing_time": 3.5,
        "cycle_time": 75.0,
        "closing_force": 900.0,
        "clamping_force_peak": 900.0,
        "torque_peak": 50.0,
        "torque_mean": 40.0,
        "back_pressure_peak": 10.0,
        "injection_pressure_peak": 1200.0,
        "screw_position_hold": 5.0,
        "shot_volume": 18.0,
    }
