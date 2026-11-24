import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./cloud_attack_mapper.db")

Base = declarative_base()

def init_engine():
    global DATABASE_URL
    target_url = DATABASE_URL
    if target_url and not target_url.startswith("sqlite"):
        try:
            pg_engine = create_engine(target_url, pool_pre_ping=True)
            with pg_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            print("[INFO] Connected successfully to PostgreSQL database.")
            return pg_engine
        except Exception as err:
            print(f"[WARNING] PostgreSQL connection failed: {err}")
            print("[INFO] Falling back to SQLite database (cloud_attack_mapper.db)...")
    
    # Fallback SQLite engine
    DATABASE_URL = "sqlite:///./cloud_attack_mapper.db"
    return create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )

engine = init_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
