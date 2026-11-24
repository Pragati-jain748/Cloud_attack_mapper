from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
import models.user
import models.connection
import models.scan
from api.auth import router as auth_router
from api.aws import router as aws_router
from api.scan import router as scan_router
from api.findings import router as findings_router

# Ensure database tables are created and verified
try:
    Base.metadata.create_all(bind=engine)
    print("[INFO] Database tables verified/created successfully.")
except Exception as e:
    print(f"[WARNING] Table creation warning: {e}")

app = FastAPI(
    title="Cloud Attack Mapper API",
    version="1.0",
    description="Backend API for AI-Powered Cloud Security Analysis"
)

# Enable CORS for frontend client
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Attach API routers
app.include_router(auth_router)
app.include_router(aws_router)
app.include_router(scan_router)
app.include_router(findings_router)

@app.get("/")
def home():
    return {"message": "Cloud Attack Mapper Backend is running and DB connected!"}