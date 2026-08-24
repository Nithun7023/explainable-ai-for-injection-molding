from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from app.ml.predictor import predictor
from app.ml.shap_engine import shap_engine

router = APIRouter()

CLASSES = {0: "Waste", 1: "Acceptable", 2: "Target", 3: "Inefficient"}

class SimulationRequest(BaseModel):
    # Original parameters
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
    # Modified parameters (what-if)
    new_melt_temperature: Optional[float] = None
    new_mold_temperature: Optional[float] = None
    new_time_to_fill: Optional[float] = None
    new_plasticizing_time: Optional[float] = None
    new_cycle_time: Optional[float] = None
    new_closing_force: Optional[float] = None
    new_clamping_force_peak: Optional[float] = None
    new_torque_peak: Optional[float] = None
    new_torque_mean: Optional[float] = None
    new_back_pressure_peak: Optional[float] = None
    new_injection_pressure_peak: Optional[float] = None
    new_screw_position_hold: Optional[float] = None
    new_shot_volume: Optional[float] = None


def build_raw(params, use_new=False):
    def v(orig, new):
        return (new if new is not None else orig) if use_new else orig
    return {
        "Melt temperature": v(params.melt_temperature, params.new_melt_temperature),
        "Mold temperature": v(params.mold_temperature, params.new_mold_temperature),
        "time_to_fill": v(params.time_to_fill, params.new_time_to_fill),
        "ZDx - Plasticizing time": v(params.plasticizing_time, params.new_plasticizing_time),
        "ZUx - Cycle time": v(params.cycle_time, params.new_cycle_time),
        "SKx - Closing force": v(params.closing_force, params.new_closing_force),
        "SKs - Clamping force peak value": v(params.clamping_force_peak, params.new_clamping_force_peak),
        "Ms - Torque peak value current cycle": v(params.torque_peak, params.new_torque_peak),
        "Mm - Torque mean value current cycle": v(params.torque_mean, params.new_torque_mean),
        "APSs - Specific back pressure peak value": v(params.back_pressure_peak, params.new_back_pressure_peak),
        "APVs - Specific injection pressure peak value": v(params.injection_pressure_peak, params.new_injection_pressure_peak),
        "CPn - Screw position at the end of hold pressure": v(params.screw_position_hold, params.new_screw_position_hold),
        "SVo - Shot volume": v(params.shot_volume, params.new_shot_volume),
    }


def run_prediction(raw_data):
    df = predictor.preprocess(raw_data)
    pred_class, probs, X_scaled = predictor.predict(df)
    waste_prob = float(probs[0])
    risk = "CRITICAL" if waste_prob > 0.6 else "HIGH" if waste_prob > 0.35 else "MEDIUM" if waste_prob > 0.15 else "LOW"
    explanation = shap_engine.explain(X_scaled)
    return {
        "class": CLASSES.get(pred_class, "Unknown"),
        "confidence": round(float(probs[pred_class]) * 100, 1),
        "waste_probability": round(waste_prob * 100, 1),
        "risk": risk,
        "explanation": explanation,
    }


@router.post("/simulate")
async def simulate(params: SimulationRequest):
    if predictor.xgb_model is None:
        return {"error": "Model not loaded."}

    before_raw = build_raw(params, use_new=False)
    after_raw = build_raw(params, use_new=True)

    before = run_prediction(before_raw)
    after = run_prediction(after_raw)

    waste_delta = after["waste_probability"] - before["waste_probability"]
    improvement = waste_delta < 0

    return {
        "before": before,
        "after": after,
        "waste_probability_delta": round(waste_delta, 1),
        "improvement": improvement,
        "summary": f"Waste risk {'decreased' if improvement else 'increased'} by {abs(waste_delta):.1f}%",
    }
