# Cloud Attack Mapper

**AI-Powered Cloud Security Analysis & Attack Path Visualization**

Cloud Attack Mapper is an automated cloud security platform that models AWS infrastructure as a directed graph, detects multi-hop lateral movement attack vectors using Graph Neural Networks (GNN), identifies configuration drift with Isolation Forest & SHAP values, and provides one-click blast-radius fix simulations.

---

## 🚀 Key Features

- **Automated AWS Resource Discovery**: Scans IAM, EC2, S3, RDS, and Security Groups via non-intrusive read-only STS AssumeRole.
- **In-Memory Attack Graph Traversal**: Models multi-hop privilege escalation and lateral movement attack chains.
- **Unsupervised Anomaly Detection**: Isolation Forest identifies outliers and explains drift root causes via SHAP feature attributions.
- **What-If Remediation Simulation**: In-memory fix simulator predicts risk reduction and blast radius without touching live AWS resources.
- **Live Telemetry & Alerts**: Real-time evaluation of infrastructure anomalies and CIS benchmark violations.
- **Interactive Visualizations**: Interactive graph explorer, attack path trees, and executive dashboards.

---

## 🛠️ Architecture

- **Backend**: FastAPI, SQLAlchemy, NetworkX, Scikit-learn (Isolation Forest), SHAP, Boto3 (AWS SDK).
- **Frontend**: React (Vite), Tailwind CSS, Lucide Icons, Recharts, Vis Network.
- **Target AWS Scope**: IAM, S3, EC2, VPC / Security Groups, RDS.

---

## 📋 Getting Started

### 1. Prerequisites
- Python 3.10+
- Node.js 18+ & npm
- AWS IAM Role configured with `SecurityAudit` or read-only permissions for Cloud Attack Mapper.

---

### 2. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your database URL, SMTP, and AWS read-only credentials

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```

Backend will be live at `http://127.0.0.1:8000` with Swagger docs at `http://127.0.0.1:8000/docs`.

---

### 3. Frontend Setup

```bash
cd frontend/vite-project

# Install npm packages
npm install

# Start Vite dev server
npm run dev
```

Frontend will be accessible at `http://localhost:5173`.

---

## 🔒 Security & Privacy

- Cloud Attack Mapper uses **strictly read-only** AWS credentials via temporary STS AssumeRole tokens.
- All "What-If" fix simulations run entirely in memory on graph models with **zero modification** to live cloud infrastructure.
- Local configuration (`.env`) is excluded from source control.
