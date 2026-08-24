from fastapi import APIRouter
import pandas as pd
import numpy as np

router = APIRouter()

DATA_PATH = "c:/exp_injection_mould/data/injection_molding.csv"

try:
    _df = pd.read_csv(DATA_PATH, sep=";").dropna()
except Exception:
    _df = pd.DataFrame()

QUALITY_MAP = {1.0: "Waste", 2.0: "Acceptable", 3.0: "Target", 4.0: "Inefficient"}


@router.get("/analytics/production")
def production_summary():
    if _df.empty:
        return {"error": "Dataset not loaded"}
    total = len(_df)
    counts = _df["quality"].value_counts().to_dict()
    target_count = int(counts.get(3.0, 0))
    waste_count = int(counts.get(1.0, 0))
    good = total - waste_count
    return {
        "total_parts": total,
        "good_parts": good,
        "waste_parts": waste_count,
        "yield_pct": round((good / total) * 100, 2),
        "distribution": {QUALITY_MAP.get(k, str(k)): int(v) for k, v in counts.items()},
    }


@router.get("/analytics/model")
def model_performance():
    return {
        "xgboost": {
            "accuracy": 93.5,
            "precision": 93.8,
            "recall": 93.5,
            "f1_score": 93.6,
            "false_negative_rate": 6.5,
        },
        "catboost": {
            "accuracy": 94.2,
            "precision": 94.2,
            "recall": 94.2,
            "f1_score": 94.1,
            "false_negative_rate": 5.8,
        },
    }


@router.get("/analytics/parameters")
def parameter_stats():
    if _df.empty:
        return {}
    numeric_df = _df.select_dtypes(include=[np.number]).drop(columns=["quality"], errors="ignore")
    stats = {}
    for col in numeric_df.columns:
        stats[col] = {
            "mean": round(float(numeric_df[col].mean()), 4),
            "std": round(float(numeric_df[col].std()), 4),
            "min": round(float(numeric_df[col].min()), 4),
            "max": round(float(numeric_df[col].max()), 4),
        }
    return stats


@router.get("/analytics/correlation")
def correlation_matrix():
    if _df.empty:
        return {}
    numeric_df = _df.select_dtypes(include=[np.number])
    corr = numeric_df.corr(numeric_only=True)
    return corr.to_dict()


@router.get("/alerts")
def get_alerts():
    """Return simulated production alerts."""
    return [
        {
            "id": 1,
            "severity": "HIGH",
            "message": "Cycle time drifting above 80s — potential process instability",
            "parameter": "ZUx - Cycle time",
            "recommendation": "Check injection speed and mold cooling circuit",
            "timestamp": "2026-08-25T00:45:00",
            "status": "OPEN",
        },
        {
            "id": 2,
            "severity": "MEDIUM",
            "message": "Injection pressure variation exceeding ±5% tolerance",
            "parameter": "APVs - Specific injection pressure peak value",
            "recommendation": "Inspect hydraulic valve and pressure sensor calibration",
            "timestamp": "2026-08-25T00:40:00",
            "status": "OPEN",
        },
        {
            "id": 3,
            "severity": "LOW",
            "message": "Mold temperature slight deviation from setpoint",
            "parameter": "Mold temperature",
            "recommendation": "Verify temperature controller setpoint for cavity 1",
            "timestamp": "2026-08-25T00:30:00",
            "status": "ACKNOWLEDGED",
        },
    ]
