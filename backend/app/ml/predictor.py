import xgboost as xgb
from catboost import CatBoostClassifier
import pickle
import pandas as pd
import numpy as np
import os

MODELS_DIR = "c:/exp_injection_mould/backend/models"


class Predictor:
    def __init__(self):
        self.xgb_model = None
        self.cat_model = None
        self.scaler = None
        self.feature_names = None
        self.load_models()

    def load_models(self):
        xgb_path = os.path.join(MODELS_DIR, "xgboost_model.json")
        cat_path = os.path.join(MODELS_DIR, "catboost_model.cbm")
        scaler_path = os.path.join(MODELS_DIR, "scaler.pkl")
        features_path = os.path.join(MODELS_DIR, "feature_names.pkl")

        if os.path.exists(xgb_path):
            self.xgb_model = xgb.XGBClassifier()
            self.xgb_model.load_model(xgb_path)
            with open(scaler_path, "rb") as f:
                self.scaler = pickle.load(f)
            with open(features_path, "rb") as f:
                self.feature_names = pickle.load(f)
        else:
            print(f"[WARNING] Model files not found at {MODELS_DIR}. Run training script first.")

        if os.path.exists(cat_path):
            self.cat_model = CatBoostClassifier()
            self.cat_model.load_model(cat_path)

    def preprocess(self, raw_data: dict) -> pd.DataFrame:
        df = pd.DataFrame([raw_data])
        df["Thermal Stability Index"] = df["Melt temperature"] - df["Mold temperature"]
        df["Cooling Efficiency"] = df["ZDx - Plasticizing time"] / (df["ZUx - Cycle time"] + 1e-6)
        df["Pressure Balance"] = df["APVs - Specific injection pressure peak value"] / (df["SKs - Clamping force peak value"] + 1e-6)
        df["Process Deviation Score"] = abs(df["Melt temperature"] - 220)
        df = df[self.feature_names]
        return df

    def predict(self, df: pd.DataFrame, model: str = "xgboost"):
        X_scaled = self.scaler.transform(df)
        if model == "catboost" and self.cat_model:
            m = self.cat_model
        else:
            m = self.xgb_model
        probs = m.predict_proba(X_scaled)[0]
        pred_class = int(np.argmax(probs))
        return pred_class, probs, X_scaled


predictor = Predictor()
