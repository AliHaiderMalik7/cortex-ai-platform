import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.auth import hash_password
from app.database import SessionLocal, init_db
from app.db_models import TicketDB, UserDB
from app.routers import ask, auth, conversations, documents, tickets

init_db()

# Seed the two demo tickets on first run only (empty table)
with SessionLocal() as db:
    if db.query(TicketDB).count() == 0:
        db.add_all([
            TicketDB(title="Login page broken", priority="high", topic="bug", status="open"),
            TicketDB(title="Typo on homepage", priority="low", topic="bug", status="open"),
        ])
        db.commit()

# Seed one test account per role on first run - there's no self-service way
# to become an agent or admin (see UserSignup), so without this nobody could
# ever reach an agent/admin-only route. See DEV_ACCOUNTS.md for these creds.
with SessionLocal() as db:
    seed_accounts = [
        ("user@cortex.local", "user123", "user"),
        ("agent@cortex.local", "agent123", "agent"),
        ("admin@cortex.local", "admin123", "admin"),
    ]
    for email, password, role in seed_accounts:
        if not db.query(UserDB).filter(UserDB.email == email).first():
            db.add(UserDB(email=email, hashed_password=hash_password(password), role=role))
    db.commit()

app = FastAPI(title="Cortex Backend - Learning Demo")

# Comma-separated list of frontend origins allowed to call the API. Defaults
# to the local Next.js dev server; set FRONTEND_ORIGINS in .env (or the host's
# env) for a deployed frontend, e.g. "https://cortex.example.com".
# (.env is already loaded by app.config, imported via the routers above.)
frontend_origins = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "Cortex backend is running"}


app.include_router(auth.router)
app.include_router(tickets.router)
app.include_router(ask.router)
app.include_router(documents.router)
app.include_router(conversations.router)
