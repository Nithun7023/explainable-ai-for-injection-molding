<div align="center">
  <h1>🏭 SmartMold AI</h1>
  <p><b>Explainable Real-Time Defect Prevention & Autonomous Control System for Injection Molding</b></p>
  <p><i>A full project report detailing the shift from reactive factory monitoring to proactive, self-healing machine learning control.</i></p>
</div>

---

## 📖 Table of Contents
1. [Problem Statement](#1-problem-statement)
2. [The Story of Development](#2-the-story-of-development)
3. [System Architecture](#3-system-architecture)
4. [Dataset & Feature Engineering](#4-dataset--feature-engineering)
5. [Machine Learning Models](#5-machine-learning-models)
6. [Model Evaluation Metrics](#6-model-evaluation-metrics)
7. [Core Workflows](#7-core-workflows)
8. [Running the Project](#8-running-the-project)

---

## 1. 🎯 Problem Statement
Injection molding is a highly complex, non-linear manufacturing process. A fraction of a degree change in melt temperature, or a slight drop in hold pressure, can immediately result in defective parts (short shots, flash, warpage)—which are collectively categorized as **Waste**. 

Traditional SCADA (Supervisory Control and Data Acquisition) systems are *reactive*. They trigger alarms only *after* a parameter exceeds hardcoded tolerance bands, meaning the machine has already produced scrap material and wasted cycle time. 

**SmartMold AI** was built to shift this paradigm from reactive to *proactive and autonomous*. The goal was to build a closed-loop system that:
1. Streams live machine telemetry (mimicking a PLC).
2. Predicts part defects *before* they occur using Machine Learning.
3. Explains exactly *why* it predicts a defect using SHAP.
4. Autonomously adjusts machine parameters in real-time to prevent the defect from materializing.

---

## 2. 🚀 The Story of Development

### Phase 1: Foundation & Telemetry
Development began with establishing a robust data pipeline. We sourced a comprehensive industrial dataset containing thousands of cycles of high-fidelity SCADA telemetry. 
We built a **FastAPI backend** equipped with a Python generator to stream this historical data over a `WebSocket` at 1Hz, perfectly simulating a live factory floor PLC stream. 
For the UI, we built a **React (Vite) frontend** using Material-UI, Redux, and Recharts, heavily styled with a dark, glassmorphic industrial theme to emulate next-generation factory HMI screens.

### Phase 2: Predictive Intelligence & Explainability
Just displaying data wasn't enough. We trained an **XGBoost Classifier** (with a CatBoost fallback) to categorize every incoming cycle into one of four states: `Target`, `Acceptable`, `Inefficient`, or `Waste`.
However, operators don't trust black-box AI. To solve this, we integrated **SHAP (SHapley Additive exPlanations)**. Every time the AI predicts a defect, SHAP analyzes the specific cycle and outputs an "impact percentage" for the top offending features. We mapped these SHAP values to a dictionary of plain-English mechanical corrective actions (e.g., *"Reduce barrel set temperature by 3–5 °C"*).

### Phase 3: The "Forever Critical" Anomaly
During initial live testing, a major UX issue emerged: **The system was constantly screaming "CRITICAL: WASTE"**. 
Upon investigating the data pipeline, two flaws were discovered:
1. **The Sequential Bias:** The simulation CSV was sorted by class. The first 370 rows were all `Waste` defects. Because the simulator streamed sequentially at 1 row per 2 seconds, the dashboard was doomed to show 12 minutes of pure failure upon boot. 
   * **The Fix:** We implemented a random state shuffler in the `websocket.py` data loader so the stream represents a stochastic, realistic factory distribution.
2. **The Hyper-Sensitive Risk Model:** The UI was tagging anything with a >70% waste probability as "CRITICAL". Because XGBoost is highly confident, it almost always outputs >90% probability for its predicted class.
   * **The Fix:** We recalibrated the risk matrix. `CRITICAL` now strictly requires a `Waste` probability > 92% *AND* an overall prediction confidence > 98%.

### Phase 4: Closing the Loop (Autonomous Control)
The user provided a brilliant piece of feedback: *"Always keep auto-optimizing and reducing wastes by calibrating the input."*
It wasn't enough to just tell the operator what was wrong; the machine needed to fix itself.
1. **The Optimizer:** We built a `POST /api/auto-optimize` endpoint. When invoked, it uses SHAP values to prioritize which parameters are causing the defect. It then performs a greedy coordinate-descent optimization, nudging parameters (like Melt Temp, Back Pressure, etc.) within strict, safe engineering boundaries until the model's Waste probability collapses.
2. **The Override Engine:** We made the backend simulator stateful. We created a `POST /api/apply-parameters` endpoint that updates an `OVERRIDE_PARAMS` registry in the websocket loop. 
3. **The Autopilot:** We built a "What-If Simulation" panel in the React frontend with an **AUTOPILOT** toggle. When enabled, if the socket streams a `WASTE` prediction, the frontend intercepts it, secretly calls the AI optimizer, and fires the optimized parameters back to the simulator override engine. 
**The Result:** The system is now a fully closed-loop, self-healing factory cell.

---

## 3. 🏗️ System Architecture

```mermaid
graph TD
    subgraph "React Frontend (Vite)"
        UI[Industrial Dashboard UI]
        Redux[Redux Store]
        SocketClient[WebSocket Client]
        SimPanel[What-If Simulation & Autopilot]
        
        SocketClient -->|Dispatches Live Data| Redux
        Redux --> UI
        SimPanel -->|1. Requests Optimization| API_Opt[FastAPI: /auto-optimize]
        SimPanel -->|2. Pushes Parameters| API_Apply[FastAPI: /apply-parameters]
    end

    subgraph "FastAPI Backend"
        SocketServer[WebSocket Server: /machine-stream]
        State[Simulation State & Override Registry]
        
        State -->|Yields Calibrated Row| SocketServer
        API_Apply -->|Updates Overrides| State
    end

    subgraph "Machine Learning Engine"
        Data[CSV Dataset]
        XGB[XGBoost Classifier]
        SHAP[SHAP TreeExplainer]
        Optimizer[Coordinate Descent Optimizer]
        
        Data -->|Raw Rows| State
        State --> XGB
        XGB -->|Preds & Probs| SocketServer
        State --> SHAP
        SHAP -->|Feature Importance| SocketServer
        API_Opt --> Optimizer
        Optimizer <--> XGB
        Optimizer <--> SHAP
    end
```

---

## 4. 🗄️ Dataset & Feature Engineering

### The Dataset
The system utilizes a 1400+ row, 14-feature industrial dataset containing core injection molding telemetry mapped to a 4-class quality label. Key sensor readings include:
* **Thermal:** `Melt temperature`, `Mold temperature`
* **Pressure:** `Specific injection pressure peak`, `Clamping force peak`, `Back pressure peak`
* **Temporal:** `Cycle time`, `Plasticizing time`, `Injection time`
* **Mechanical:** `Screw position at end of hold`, `Maximum torque`

### Physics-Informed Feature Engineering
To give the ML models a physical understanding of the machine, raw data is preprocessed into domain-specific derived features before inference. These help separate the non-linear relationships:
1. `Thermal Stability Index` = `Melt Temp - Mold Temp`
2. `Cooling Efficiency` = `Plasticizing Time / Cycle Time`
3. `Pressure Balance` = `Injection Pressure / Clamping Force`
4. `Process Deviation Score` = `abs(Melt Temp - Median Melt Temp)`

---

## 5. 🧠 Machine Learning Models

* **XGBoost Classifier:** The primary classification engine, chosen for its supreme performance on tabular data, implicit handling of non-linear interactions, and extreme inference speed (crucial for 1Hz real-time processing). Configured with `tree_method="hist"` for rapid execution.
* **CatBoost Classifier:** Loaded as a highly robust fallback model, running with MultiClass loss.
* **SHAP (TreeExplainer):** Integrated directly into the inference pipeline. SHAP calculates the exact marginal contribution of every single parameter to the final prediction, allowing us to generate human-readable corrective actions and guide the coordinate-descent optimizer.

---

## 6. 📊 Model Evaluation Metrics

The models were evaluated using an 80/20 Train-Test split. Both models demonstrated exceptional performance in separating the 4 manufacturing states.

### XGBoost Performance
**Overall Accuracy: 94.16%**

| Class | Precision | Recall | F1-Score | Support | Description |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **0.0 (Target)** | 1.00 | 0.92 | 0.96 | 74 | Perfect part, fully within spec |
| **1.0 (Acceptable)** | 0.93 | 0.99 | 0.96 | 82 | Usable part, minor deviation |
| **2.0 (Inefficient)** | 0.93 | 0.89 | 0.91 | 62 | Good part, but cycle time/energy wasted |
| **3.0 (Waste)** | 0.91 | 0.96 | 0.93 | 73 | Defective part (scrap) |

### CatBoost Performance (Fallback)
**Overall Accuracy: 93.81%**

| Class | Precision | Recall | F1-Score | Support |
| :--- | :---: | :---: | :---: | :---: |
| **0.0 (Target)** | 0.99 | 0.92 | 0.95 | 74 |
| **1.0 (Acceptable)** | 0.93 | 0.98 | 0.95 | 82 |
| **2.0 (Inefficient)** | 0.93 | 0.89 | 0.91 | 62 |
| **3.0 (Waste)** | 0.91 | 0.96 | 0.93 | 73 |

*Note: The model prioritizes High Recall on Class 3.0 (Waste) at 0.96. In manufacturing, a False Positive (flagging a good part as Waste) is infinitely cheaper than a False Negative (sending a defective part to a customer).*

---

## 7. 🔄 Core Workflows

### The Real-Time Telemetry Loop
1. `websocket.py` pulls a random row from the dataset (acting as the PLC).
2. It merges any active `OVERRIDE_PARAMS` (if Autopilot has modified the machine).
3. Derived features are calculated.
4. XGBoost predicts the quality.
5. If the prediction is `Waste`, SHAP calculates the top 5 offending features.
6. A JSON payload with all telemetry, predictions, and SHAP actions is emitted via WebSocket to the frontend.

### The Autonomous Control Loop (Autopilot)
1. Frontend receives a `Waste` payload.
2. If `AUTOPILOT` is ON, the frontend sends the current parameters to `/api/auto-optimize`.
3. The backend iterates through the top SHAP features, nudging them up or down by step sizes (e.g., `Melt Temp ±1°C`) and querying XGBoost until it finds a combination where `Waste Probability < 50%`.
4. The backend returns the `suggested_params`.
5. The frontend automatically calls `/api/apply-parameters` with these suggestions.
6. The backend updates its `OVERRIDE_PARAMS` registry. The next WebSocket tick generates data based on the newly healed parameters, closing the loop.

---

## 8. ⚙️ Running the Project

The system is fully containerized by local scripts and requires zero manual port management.

**To Start the System:**
```powershell
./start.ps1
```
*This will automatically kill any stale processes on ports 5173/8000, boot the FastAPI backend, boot the Vite frontend, and launch your browser.*

**To Stop the System:**
```powershell
./stop.ps1
```
*This safely locates and terminates the Node and Python processes tied to the application.*

**Access Points:**
* **Frontend UI Dashboard:** `http://localhost:5173`
* **Backend API Docs (Swagger):** `http://localhost:8000/docs`
