from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Auditoria, QueryResult, Informe
from app.schemas import (
    AuditoriaCreate, AuditoriaUpdate, AuditoriaRead, AuditoriaList,
    QueryResultCreate, QueryResultRead,
    InformeRead, InformeUpdate,
)
from app.services.parser import parse_pedido
from app.services.report_generator import generar_informe

router = APIRouter(prefix="/auditorias", tags=["auditorias"])


# --- Crear auditoría ---
@router.post("/", response_model=AuditoriaRead, status_code=status.HTTP_201_CREATED)
def crear_auditoria(payload: AuditoriaCreate, db: Session = Depends(get_db)):
    datos = parse_pedido(payload.pedido_raw)
    auditoria = Auditoria(
        pedido_raw=payload.pedido_raw,
        numero_expediente=payload.numero_expediente or datos["numero_expediente"],
        caratula=payload.caratula or datos["caratula"],
        titulo_solicitante=payload.titulo_solicitante or datos["titulo_solicitante"],
        solicitante=payload.solicitante or datos["solicitante"],
        cargo_solicitante=payload.cargo_solicitante or datos["cargo_solicitante"],
        organismo_solicitante=payload.organismo_solicitante or datos["organismo_solicitante"],
    )
    db.add(auditoria)
    db.commit()
    db.refresh(auditoria)
    return auditoria


# --- Listar auditorías ---
@router.get("/", response_model=List[AuditoriaList])
def listar_auditorias(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    return db.query(Auditoria).order_by(Auditoria.created_at.desc()).offset(skip).limit(limit).all()


# --- Obtener auditoría ---
@router.get("/{auditoria_id}", response_model=AuditoriaRead)
def obtener_auditoria(auditoria_id: int, db: Session = Depends(get_db)):
    a = db.query(Auditoria).filter(Auditoria.id == auditoria_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    return a


# --- Editar datos de la auditoría ---
@router.patch("/{auditoria_id}", response_model=AuditoriaRead)
def editar_auditoria(auditoria_id: int, payload: AuditoriaUpdate, db: Session = Depends(get_db)):
    a = db.query(Auditoria).filter(Auditoria.id == auditoria_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(a, field, value)
    db.commit()
    db.refresh(a)
    return a


# --- Cargar SQL + resultados ---
@router.post("/{auditoria_id}/query", response_model=QueryResultRead, status_code=status.HTTP_201_CREATED)
def cargar_query(auditoria_id: int, payload: QueryResultCreate, db: Session = Depends(get_db)):
    a = db.query(Auditoria).filter(Auditoria.id == auditoria_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    qr = QueryResult(
        auditoria_id=auditoria_id,
        sql_code=payload.sql_code,
        resultados_raw=payload.resultados_raw,
    )
    db.add(qr)
    db.commit()
    db.refresh(qr)
    return qr


# --- Generar informe ---
@router.post("/{auditoria_id}/generar", response_model=InformeRead)
def generar(auditoria_id: int, db: Session = Depends(get_db)):
    a = db.query(Auditoria).filter(Auditoria.id == auditoria_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")

    qr = db.query(QueryResult).filter(QueryResult.auditoria_id == auditoria_id).order_by(QueryResult.created_at.desc()).first()
    if not qr:
        raise HTTPException(status_code=400, detail="Primero cargá el SQL y los resultados")

    resultado = generar_informe(
        pedido_raw=a.pedido_raw,
        sql_code=qr.sql_code,
        resultados_raw=qr.resultados_raw,
        numero_expediente=a.numero_expediente,
        caratula=a.caratula,
        titulo_solicitante=a.titulo_solicitante,
        solicitante=a.solicitante,
        cargo_solicitante=a.cargo_solicitante,
        organismo_solicitante=a.organismo_solicitante,
    )

    informe = db.query(Informe).filter(Informe.auditoria_id == auditoria_id).first()
    if informe:
        informe.cuerpo_texto = resultado["cuerpo_texto"]
        informe.anexo_data = resultado["anexo_data"]
    else:
        informe = Informe(
            auditoria_id=auditoria_id,
            cuerpo_texto=resultado["cuerpo_texto"],
            anexo_data=resultado["anexo_data"],
        )
        db.add(informe)

    a.estado = "finalizada"
    db.commit()
    db.refresh(informe)
    return informe


# --- Obtener informe ---
@router.get("/{auditoria_id}/informe", response_model=InformeRead)
def obtener_informe(auditoria_id: int, db: Session = Depends(get_db)):
    informe = db.query(Informe).filter(Informe.auditoria_id == auditoria_id).first()
    if not informe:
        raise HTTPException(status_code=404, detail="Informe no generado aún")
    return informe


# --- Editar informe manualmente ---
@router.patch("/{auditoria_id}/informe", response_model=InformeRead)
def editar_informe(auditoria_id: int, payload: InformeUpdate, db: Session = Depends(get_db)):
    informe = db.query(Informe).filter(Informe.auditoria_id == auditoria_id).first()
    if not informe:
        raise HTTPException(status_code=404, detail="Informe no generado aún")
    if payload.cuerpo_texto is not None:
        informe.cuerpo_texto = payload.cuerpo_texto
    if payload.anexo_data is not None:
        informe.anexo_data = payload.anexo_data
    db.commit()
    db.refresh(informe)
    return informe
