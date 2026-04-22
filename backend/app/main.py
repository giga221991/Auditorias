from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import auditorias

# Crear tablas al arrancar
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Sistema de Auditorías",
    description="Generador de informes de auditoría judicial — Área de Auditoria y Seguridad, SCJ",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auditorias.router)


@app.get("/")
def health():
    return {"status": "ok", "sistema": "Auditorías v0.1"}
