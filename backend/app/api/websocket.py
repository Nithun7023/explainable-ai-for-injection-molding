from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import asyncio
import json
import pandas as pd
import numpy as np
from app.ml.predictor import predictor
from app.ml.shap_engine import shap_engine

router = APIRouter()

DATA_PATH = "c:/exp_injection_mould/data/injection_molding.csv"

CLASS_MAP = {0: "Waste", 1: "Acceptable", 2: "Target", 3: "Inefficient"}
def _waste_risk(waste_prob, confidence):
    """
    Calibrated risk for Waste classification.
    waste_prob  : raw probability 0-1 from model
    confidence  : final confidence % (0-100) of the predicted class
    """
    if waste_prob > 0.92 and confidence >= 98:
        return "CRITICAL"
    elif waste_prob > 0.75:
        return "HIGH"
    elif waste_prob > 0.45:
        return "MEDIUM"
    else:
        return "LOW"

RISK_MAP = {
    "Waste":       None,   # handled by _waste_risk() below
    "Acceptable":  lambda p, c: "LOW",
    "Target":      lambda p, c: "LOW",
    "Inefficient": lambda p, c: "MEDIUM" if p > 0.5 else "LOW",
}

# Corrective action advice per top SHAP feature
CORRECTIVE = {
    "Melt Temperature":     {"icon": "🌡️", "action": "Reduce barrel set temperature by 3–5 °C", "param": "Barrel heater setpoint"},
    "Mold Temperature":     {"icon": "❄️", "action": "Check cooling circuit — increase coolant flow rate", "param": "Coolant temp / flow"},
    "Cycle Time":           {"icon": "⏱️", "action": "Shorten hold phase or reduce cooling time", "param": "Hold/cool time"},
    "Fill Time":            {"icon": "💉", "action": "Adjust injection speed to achieve target fill time", "param": "Injection velocity"},
    "Plasticizing Time":    {"icon": "🔩", "action": "Check screw wear — back pressure or screw RPM", "param": "Screw RPM / back pressure"},
    "Injection Pressure Peak": {"icon": "📊", "action": "Reduce injection speed or lower hold pressure", "param": "Injection speed / hold pressure"},
    "Back Pressure Peak":   {"icon": "🔄", "action": "Lower back pressure setpoint by 10–15%", "param": "Back pressure"},
    "Clamping Force Peak":  {"icon": "🗜️", "action": "Check mold alignment — clamping force out of spec", "param": "Clamping force"},
    "Closing Force":        {"icon": "🗜️", "action": "Verify mold closing sequence and tonnage", "param": "Close force"},
    "Torque Peak":          {"icon": "⚙️", "action": "Check screw condition — torque spike indicates wear", "param": "Screw condition"},
    "Torque Mean":          {"icon": "⚙️", "action": "Monitor material viscosity — torque deviation detected", "param": "Material / screw"},
    "Screw Position":       {"icon": "📏", "action": "Adjust cushion position — shot consistency at risk", "param": "Cushion / shot size"},
    "Shot Volume":          {"icon": "💧", "action": "Verify hopper feed — shot volume inconsistent", "param": "Shot volume / hopper"},
    "Thermal Stability":    {"icon": "🌡️", "action": "Balance melt/mold temperatures — thermal gradient too high", "param": "Barrel + mold temps"},
    "Cooling Efficiency":   {"icon": "❄️", "action": "Improve cooling — low efficiency extends cycle & causes warpage", "param": "Cooling time / flow"},
    "Pressure Balance":     {"icon": "⚖️", "action": "Re-calibrate pressure ratio — injection vs clamping", "param": "Pressure settings"},
    "Process Deviation":    {"icon": "📉", "action": "Melt temp drifting from baseline — stabilize barrel heating", "param": "Barrel temperature"},
}

class ConnectionManager:
    def __init__(self):
        self.active: list[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self.active:
            self.active.remove(ws)

manager = ConnectionManager()

try:
    _df = pd.read_csv(DATA_PATH, sep=";").dropna().sample(frac=1, random_state=42).reset_index(drop=True)
    _rows = _df.to_dict(orient="records")
except Exception:
    _rows = []

_row_idx = 0


OVERRIDE_PARAMS = {}

def build_raw(row):
    return {
        "Melt temperature":                                row.get("Melt temperature", 220),
        "Mold temperature":                                row.get("Mold temperature", 80),
        "time_to_fill":                                    row.get("time_to_fill", 6.5),
        "ZDx - Plasticizing time":                         row.get("ZDx - Plasticizing time", 3.5),
        "ZUx - Cycle time":                                row.get("ZUx - Cycle time", 75),
        "SKx - Closing force":                             row.get("SKx - Closing force", 900),
        "SKs - Clamping force peak value":                 row.get("SKs - Clamping force peak value", 900),
        "Ms - Torque peak value current cycle":            row.get("Ms - Torque peak value current cycle", 50),
        "Mm - Torque mean value current cycle":            row.get("Mm - Torque mean value current cycle", 40),
        "APSs - Specific back pressure peak value":        row.get("APSs - Specific back pressure peak value", 10),
        "APVs - Specific injection pressure peak value":   row.get("APVs - Specific injection pressure peak value", 1200),
        "CPn - Screw position at the end of hold pressure": row.get("CPn - Screw position at the end of hold pressure", 5),
        "SVo - Shot volume":                               row.get("SVo - Shot volume", 18),
    }


@router.websocket("/machine-stream")
async def machine_stream(websocket: WebSocket):
    global _row_idx
    await manager.connect(websocket)
    try:
        while True:
            if not _rows:
                await websocket.send_text(json.dumps({"error": "No dataset loaded"}))
                await asyncio.sleep(2)
                continue

            row = _rows[_row_idx % len(_rows)]
            _row_idx += 1
            raw_data = build_raw(row)
            
            # Map API keys to raw_data keys
            key_map = {
                "melt_temperature": "Melt temperature",
                "mold_temperature": "Mold temperature",
                "injection_pressure_peak": "APVs - Specific injection pressure peak value",
                "cycle_time": "ZUx - Cycle time",
                "back_pressure_peak": "APSs - Specific back pressure peak value",
                "shot_volume": "SVo - Shot volume",
                "closing_force": "SKx - Closing force",
                "screw_position_hold": "CPn - Screw position at the end of hold pressure",
            }
            for k, v in OVERRIDE_PARAMS.items():
                raw_k = key_map.get(k)
                if raw_k:
                    raw_data[raw_k] = v

            # ── ML prediction ─────────────────────────────────────────
            pred_class, probs, X_scaled = 2, [0.05, 0.15, 0.75, 0.05], None
            quality_cls = "Target"
            waste_prob = 0.05

            if predictor.xgb_model:
                try:
                    df_feat = predictor.preprocess(raw_data)
                    pred_class, probs, X_scaled = predictor.predict(df_feat)
                    quality_cls = CLASS_MAP.get(pred_class, "Unknown")
                    waste_prob = float(probs[0])
                except Exception as e:
                    quality_cls = "Unknown"

            confidence = round(float(probs[pred_class]) * 100, 1)
            if quality_cls == "Waste":
                risk = _waste_risk(waste_prob, confidence)
            else:
                risk_fn = RISK_MAP.get(quality_cls, lambda p, c: "LOW")
                risk = risk_fn(waste_prob, confidence)

            prob_dict = {
                "Waste":       round(float(probs[0]) * 100, 1),
                "Acceptable":  round(float(probs[1]) * 100, 1),
                "Target":      round(float(probs[2]) * 100, 1),
                "Inefficient": round(float(probs[3]) * 100, 1),
            }

            # ── SHAP explanation ───────────────────────────────────────
            explanation = {"top_features": [], "recommendations": [], "corrective_actions": []}
            if X_scaled is not None and shap_engine.explainer:
                try:
                    explanation = shap_engine.explain(X_scaled)
                    # Attach corrective action details to each top feature
                    corrective_actions = []
                    for feat in explanation["top_features"][:5]:
                        feat_name = feat["name"]
                        advice = CORRECTIVE.get(feat_name, {
                            "icon": "🔧",
                            "action": f"Inspect {feat_name} — significant impact on quality",
                            "param": feat_name,
                        })
                        corrective_actions.append({
                            "feature": feat_name,
                            "icon": advice["icon"],
                            "impact": feat["impact_pct"],
                            "direction": feat["direction"],
                            "action": advice["action"],
                            "param": advice["param"],
                        })
                    explanation["corrective_actions"] = corrective_actions
                except Exception:
                    pass

            # ── Build final payload ────────────────────────────────────
            data = {
                # Machine sensors
                "machine_id":        "ENGEL-001",
                "part_id":           f"PART-{10000 + (_row_idx % 10000)}",
                "melt_temperature":  round(raw_data["Melt temperature"], 2),
                "mold_temperature":  round(raw_data["Mold temperature"], 2),
                "cycle_time":        round(raw_data["ZUx - Cycle time"], 2),
                "injection_pressure": round(raw_data["APVs - Specific injection pressure peak value"], 1),
                "plasticizing_time": round(raw_data["ZDx - Plasticizing time"], 2),
                "shot_volume":       round(raw_data["SVo - Shot volume"], 2),
                "closing_force":     round(raw_data["SKx - Closing force"], 1),
                "back_pressure":     round(raw_data["APSs - Specific back pressure peak value"], 2),
                "screw_position":    round(raw_data["CPn - Screw position at the end of hold pressure"], 2),
                "torque_peak":       round(raw_data["Ms - Torque peak value current cycle"], 2),
                # AI Prediction
                "quality":           quality_cls,
                "risk":              risk,
                "confidence":        confidence,
                "waste_probability": round(waste_prob * 100, 1),
                "probabilities":     prob_dict,
                # Explanation
                "explanation":       explanation,
            }

            await websocket.send_text(json.dumps(data))
            await asyncio.sleep(2)

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)
