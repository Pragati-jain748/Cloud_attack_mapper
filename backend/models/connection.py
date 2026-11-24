from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from datetime import datetime
from app.database import Base

class AWSConnection(Base):
    __tablename__ = "aws_connections"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    role_arn = Column(String, nullable=False)
    account_id = Column(String, nullable=True)
    status = Column(String, default="Connected")
    created_at = Column(DateTime, default=datetime.utcnow)