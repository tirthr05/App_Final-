"""
Run once to initialise the database schema:
    python -m app.init_db

NOTE: create_all() only adds missing tables — it will NOT apply column
changes to existing tables. For schema migrations use Alembic:
    pip install alembic
    alembic init alembic
    alembic revision --autogenerate -m "description"
    alembic upgrade head
"""
from app.db import engine, Base
from app import models  # noqa: F401 — registers all models with Base

Base.metadata.create_all(bind=engine)
print("✅ Database initialised.")
