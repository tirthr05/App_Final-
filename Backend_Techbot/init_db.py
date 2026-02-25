from app.db import engine, Base
from app import models  # noqa: F401

Base.metadata.create_all(bind=engine)
print("DB initialized.")