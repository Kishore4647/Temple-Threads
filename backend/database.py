import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Default to local SQLite (or /tmp on Vercel if DATABASE_URL is not yet configured);
# set DATABASE_URL to postgresql://user:pass@host:5432/dbname in production.
_default_sqlite = (
    "sqlite:////tmp/temple_threads.db"
    if os.getenv("VERCEL")
    else "sqlite:///./temple_threads.db"
)
DATABASE_URL = os.getenv("DATABASE_URL", _default_sqlite)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
