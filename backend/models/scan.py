from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, JSON
from datetime import datetime
from app.database import Base

class ScanHistory(Base):
    __tablename__ = "scan_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    scan_status = Column(String, default="In Progress")
    total_resources = Column(Integer, default=0)
    findings_summary = Column(JSON, nullable=True)
    started_at = Column(DateTime, default=datetime.now)
    completed_at = Column(DateTime, default=datetime.now, nullable=True)