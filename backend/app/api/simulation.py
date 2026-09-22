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


# ── Auto-Optimize endpoint ─────────────────────────────────────────────────────
# Parameter safe ranges (min, max, step) for nudging
PARAM_RANGES = {
    "Melt temperature":                                  (180, 260, 2.0),
    "Mold temperature":                                  (40,  120, 2.0),
    "time_to_fill":                                      (2.0, 12.0, 0.5),
    "ZDx - Plasticizing time":                           (1.0, 8.0,  0.3),
    "ZUx - Cycle time":                                  (30,  120,  2.0),
    "SKx - Closing force":                               (400, 1800, 50.0),
    "SKs - Clamping force peak value":                   (400, 1800, 50.0),
    "Ms - Torque peak value current cycle":              (10,  120,  2.0),
    "Mm - Torque mean value current cycle":              (10,  100,  2.0),
    "APSs - Specific back pressure peak value":          (2,   30,   1.0),
    "APVs - Specific injection pressure peak value":     (600, 1800, 25.0),
    "CPn - Screw position at the end of hold pressure":  (1,   20,   0.5),
    "SVo - Shot volume":                                 (10,  30,   0.5),
}

# Map SimulationRequest field names → raw dict keys
FIELD_TO_RAW = {
    "melt_temperature":      "Melt temperature",
    "mold_temperature":      "Mold temperature",
    "time_to_fill":          "time_to_fill",
    "plasticizing_time":     "ZDx - Plasticizing time",
    "cycle_time":            "ZUx - Cycle time",
    "closing_force":         "SKx - Closing force",
    "clamping_force_peak":   "SKs - Clamping force peak value",
    "torque_peak":           "Ms - Torque peak value current cycle",
    "torque_mean":           "Mm - Torque mean value current cycle",
    "back_pressure_peak":    "APSs - Specific back pressure peak value",
    "injection_pressure_peak": "APVs - Specific injection pressure peak value",
    "screw_position_hold":   "CPn - Screw position at the end of hold pressure",
    "shot_volume":           "SVo - Shot volume",
}


class OptimizeRequest(BaseModel):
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
    max_iterations: int = 40


@router.post("/auto-optimize")
async def auto_optimize(params: OptimizeRequest):
    """
    Iteratively nudges the top-SHAP-impact parameters in the direction
    that reduces waste probability, returning suggested 'new' values.
    """
    if predictor.xgb_model is None:
        return {"error": "Model not loaded."}

    # Build initial raw data dict
    raw = {
        "Melt temperature":                                  params.melt_temperature,
        "Mold temperature":                                  params.mold_temperature,
        "time_to_fill":                                      params.time_to_fill,
        "ZDx - Plasticizing time":                           params.plasticizing_time,
        "ZUx - Cycle time":                                  params.cycle_time,
        "SKx - Closing force":                               params.closing_force,
        "SKs - Clamping force peak value":                   params.clamping_force_peak,
        "Ms - Torque peak value current cycle":              params.torque_peak,
        "Mm - Torque mean value current cycle":              params.torque_mean,
        "APSs - Specific back pressure peak value":          params.back_pressure_peak,
        "APVs - Specific injection pressure peak value":     params.injection_pressure_peak,
        "CPn - Screw position at the end of hold pressure":  params.screw_position_hold,
        "SVo - Shot volume":                                 params.shot_volume,
    }

    import copy as _copy

    def get_waste_prob(r):
        df = predictor.preprocess(r)
        _, probs, _ = predictor.predict(df)
        return float(probs[0])

    baseline_prob = get_waste_prob(raw)

    best_raw = _copy.deepcopy(raw)
    best_prob = baseline_prob

    # Greedy coordinate-descent: for each parameter, try both directions
    for _ in range(params.max_iterations):
        improved = False
        # Get SHAP for current best
        try:
            df_cur = predictor.preprocess(best_raw)
            _, _, X_sc = predictor.predict(df_cur)
            from app.ml.shap_engine import shap_engine
            exp = shap_engine.explain(X_sc)
            ordered_feats = [f["name"] for f in exp.get("top_features", [])]
        except Exception:
            ordered_feats = list(PARAM_RANGES.keys())

        # Extend with all params to ensure we cover everything
        for raw_key in ordered_feats + [k for k in PARAM_RANGES if k not in ordered_feats]:
            if raw_key not in PARAM_RANGES or raw_key not in best_raw:
                continue
            lo, hi, step = PARAM_RANGES[raw_key]
            cur_val = best_raw[raw_key]

            for delta in [-step, +step]:
                new_val = round(cur_val + delta, 4)
                if not (lo <= new_val <= hi):
                    continue
                candidate = _copy.deepcopy(best_raw)
                candidate[raw_key] = new_val
                prob = get_waste_prob(candidate)
                if prob < best_prob - 0.001:
                    best_prob = prob
                    best_raw = candidate
                    improved = True
                    break
            if best_prob < 0.05:   # good enough — stop early
                break

        if not improved:
            break

    # Build suggested_params response (field_name → suggested_value)
    suggested = {}
    changes = {}
    for field, raw_key in FIELD_TO_RAW.items():
        orig = raw[raw_key]
        new_v = best_raw[raw_key]
        suggested[field] = round(new_v, 4)
        if abs(new_v - orig) > 1e-6:
            changes[raw_key] = {
                "original": round(orig, 4),
                "suggested": round(new_v, 4),
                "delta": round(new_v - orig, 4),
            }

    waste_delta = round((best_prob - baseline_prob) * 100, 1)

    return {
        "original_waste_probability": round(baseline_prob * 100, 1),
        "optimized_waste_probability": round(best_prob * 100, 1),
        "waste_probability_delta": waste_delta,
        "improvement": waste_delta < 0,
        "suggested_params": suggested,
        "parameter_changes": changes,
        "summary": (
            f"Waste risk reduced by {abs(waste_delta):.1f}% "
            f"({len(changes)} parameter{'s' if len(changes) != 1 else ''} adjusted)"
            if waste_delta < 0
            else "No improvement found — parameters already near optimum"
        ),
    }

class ApplyParametersRequest(BaseModel):
    melt_temperature: Optional[float] = None
    mold_temperature: Optional[float] = None
    injection_pressure_peak: Optional[float] = None
    cycle_time: Optional[float] = None
    back_pressure_peak: Optional[float] = None
    shot_volume: Optional[float] = None
    closing_force: Optional[float] = None
    screw_position_hold: Optional[float] = None

@router.post("/apply-parameters")
def apply_parameters(req: ApplyParametersRequest):
    import app.api.websocket as ws
    updates = req.dict(exclude_none=True)
    ws.OVERRIDE_PARAMS.update(updates)
    return {"status": "success", "overrides": ws.OVERRIDE_PARAMS}
