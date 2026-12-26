import os
import psycopg2
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from fastapi import HTTPException
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

engine = create_engine(
    "postgresql+psycopg2://",
    pool_pre_ping=True,
    creator=lambda: psycopg2.connect(
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        connect_timeout=5,
    ),
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    with SessionLocal() as db:
        try:
            yield db
        except OperationalError as exc:
            db.rollback()
            raise HTTPException(503, "База данных временно недоступна") from exc
        except Exception:
            db.rollback()
            raise
