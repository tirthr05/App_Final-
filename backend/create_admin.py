"""
Run this script ONCE to create your first admin account.
Usage:
    python create_admin.py

Run from inside your backend folder with .venv activated.
"""
import sys
import os

# Make sure app modules are importable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.db import SessionLocal, engine
from app.models import Base, User
from app.security import hash_password

# Create tables if they don't exist yet
Base.metadata.create_all(bind=engine)

EMAIL    = "tirthraval483@gmail.com"   # ← your email
PASSWORD = "Admin@1234"                # ← change to what you want
ROLE     = "ADMIN"

db = SessionLocal()
try:
    existing = db.query(User).filter(User.email == EMAIL).first()
    if existing:
        print(f"✅ User '{EMAIL}' already exists with role: {existing.role}")
    else:
        user = User(
            email=EMAIL,
            password_hash=hash_password(PASSWORD),
            role=ROLE,
        )
        db.add(user)
        db.commit()
        print(f"✅ Admin account created!")
        print(f"   Email:    {EMAIL}")
        print(f"   Password: {PASSWORD}")
        print(f"   Role:     {ROLE}")
        print()
        print("You can now log in at http://localhost:5173")
finally:
    db.close()