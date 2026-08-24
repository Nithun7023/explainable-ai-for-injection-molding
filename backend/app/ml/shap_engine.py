import shap
import pickle
import numpy as np
import os

MODELS_DIR = "c:/exp_injection_mould/backend/models"

FEATURE_LABELS = {
    "Melt temperature": "Melt Temperature",
    "Mold temperature": "Mold Temperature",
    "time_to_fill": "Fill Time",
    "ZDx - Plasticizing time": "Plasticizing Time",
    "ZUx - Cycle time": "Cycle Time",
    "SKx - Closing force": "Closing Force",
    "SKs - Clamping force peak value": "Clamping Force Peak",
    "Ms - Torque peak value current cycle": "Torque Peak",
    "Mm - Torque mean value current cycle": "Torque Mean",
    "APSs - Specific back pressure peak value": "Back Pressure Peak",
    "APVs - Specific injection pressure peak value": "Injection Pressure Peak",
    "CPn - Screw position at the end of hold pressure": "Screw Position",
    "SVo - Shot volume": "Shot Volume",
    "Thermal Stability Index": "Thermal Stability",
    "Cooling Efficiency": "Cooling Efficiency",
    "Pressure Balance": "Pressure Balance",
    "Process Deviation Score": "Process Deviation",
}

RECOMMENDATIONS = {
    "ZUx - Cycle time": "Optimize cycle time — high cycle time indicates process inefficiency.",
    "Mold temperature": "Mold temperature deviating from optimal range — check cooling circuit.",
    "APVs - Specific injection pressure peak value": "Injection pressure too high or too low — adjust injection speed.",
    "ZDx - Plasticizing time": "Plasticizing time anomaly — check screw/barrel condition.",
    "Cooling Efficiency": "Cooling efficiency low — increase cooling time or improve coolant flow.",
    "Thermal Stability Index": "Thermal imbalance — check barrel heaters and mold temperature control.",
    "Pressure Balance": "Pressure balance off — verify clamping and injection pressure ratio.",
}


class SHAPEngine:
    def __init__(self):
        self.explainer = None
        self.feature_names = None
        self.load_explainer()

    def load_explainer(self):
        explainer_path = os.path.join(MODELS_DIR, "shap_explainer.pkl")
        features_path = os.path.join(MODELS_DIR, "feature_names.pkl")
        if os.path.exists(explainer_path):
            with open(explainer_path, "rb") as f:
                self.explainer = pickle.load(f)
            with open(features_path, "rb") as f:
                self.feature_names = pickle.load(f)
        else:
            print(f"[WARNING] SHAP explainer not found at {MODELS_DIR}.")

    def explain(self, X_scaled) -> dict:
        if self.explainer is None or self.feature_names is None:
            return {"top_features": [], "recommendations": []}

        shap_values = self.explainer.shap_values(X_scaled)

        # Multi-class: shap_values shape is (n_classes, n_samples, n_features)
        if isinstance(shap_values, list):
            # For waste class (index 0)
            waste_shap = np.array(shap_values[0][0])
        elif len(shap_values.shape) == 3:
            waste_shap = shap_values[0, :, 0]
        else:
            waste_shap = shap_values[0]

        impacts = []
        for i, feature in enumerate(self.feature_names):
            if i >= len(waste_shap):
                break
            val = float(waste_shap[i])
            label = FEATURE_LABELS.get(feature, feature)
            impacts.append({
                "name": label,
                "raw_name": feature,
                "impact": round(val, 4),
                "direction": "increases_risk" if val > 0 else "decreases_risk",
                "impact_pct": f"{'+' if val > 0 else ''}{val * 100:.1f}%",
            })

        impacts.sort(key=lambda x: abs(x["impact"]), reverse=True)
        top = impacts[:6]

        recommendations = []
        for item in top[:3]:
            rec = RECOMMENDATIONS.get(item["raw_name"])
            if rec:
                recommendations.append(rec)

        if not recommendations:
            recommendations.append("Monitor all parameters and compare with baseline production settings.")

        return {
            "top_features": top,
            "recommendations": recommendations,
            "base_risk": float(self.explainer.expected_value[0]) if isinstance(self.explainer.expected_value, (list, np.ndarray)) else 0.0
        }


shap_engine = SHAPEngine()
