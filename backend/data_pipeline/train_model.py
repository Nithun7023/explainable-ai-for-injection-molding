import pandas as pd
import numpy as np
import xgboost as xgb
from catboost import CatBoostClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, accuracy_score
import shap
import pickle
import os

MODELS_DIR = "c:/exp_injection_mould/backend/models"
os.makedirs(MODELS_DIR, exist_ok=True)

print("Loading dataset...")
df = pd.read_csv("c:/exp_injection_mould/data/injection_molding.csv", sep=";")

print("Performing feature engineering...")
df["Thermal Stability Index"] = df["Melt temperature"] - df["Mold temperature"]
df["Cooling Efficiency"] = df["ZDx - Plasticizing time"] / (df["ZUx - Cycle time"] + 1e-6)
df["Pressure Balance"] = df["APVs - Specific injection pressure peak value"] / (df["SKs - Clamping force peak value"] + 1e-6)
df["Process Deviation Score"] = abs(df["Melt temperature"] - df["Melt temperature"].median())

X = df.drop("quality", axis=1)
y = df["quality"] - 1

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("Scaling features...")
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

with open(f"{MODELS_DIR}/scaler.pkl", "wb") as f:
    pickle.dump(scaler, f)
with open(f"{MODELS_DIR}/feature_names.pkl", "wb") as f:
    pickle.dump(X.columns.tolist(), f)

print("Training XGBoost...")
xgb_model = xgb.XGBClassifier(tree_method="hist", n_estimators=200, max_depth=6,
                                learning_rate=0.05, subsample=0.8, colsample_bytree=0.8,
                                gamma=0.1, reg_alpha=0.1, reg_lambda=1.0, random_state=42)
xgb_model.fit(X_train_scaled, y_train)

y_pred_xgb = xgb_model.predict(X_test_scaled)
print("\nXGBoost Results:")
print("Accuracy:", accuracy_score(y_test, y_pred_xgb))
print(classification_report(y_test, y_pred_xgb))

xgb_model.save_model(f"{MODELS_DIR}/xgboost_model.json")

print("Training CatBoost...")
cat_model = CatBoostClassifier(iterations=200, depth=6, learning_rate=0.05,
                                loss_function='MultiClass', l2_leaf_reg=3,
                                verbose=0, random_seed=42)
cat_model.fit(X_train_scaled, y_train)

y_pred_cat = cat_model.predict(X_test_scaled)
print("\nCatBoost Results:")
print("Accuracy:", accuracy_score(y_test, y_pred_cat))
print(classification_report(y_test, y_pred_cat))

cat_model.save_model(f"{MODELS_DIR}/catboost_model.cbm")

print("Generating SHAP explainer for XGBoost...")
explainer = shap.TreeExplainer(xgb_model)
with open(f"{MODELS_DIR}/shap_explainer.pkl", "wb") as f:
    pickle.dump(explainer, f)

print(f"\nAll model artifacts saved to: {MODELS_DIR}")
print("Training pipeline completed successfully.")
