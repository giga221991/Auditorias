from pydantic import BaseModel
from typing import Optional, Any
from datetime import datetime


# --- Auditoria ---

class AuditoriaCreate(BaseModel):
    pedido_raw: str
    numero_expediente: Optional[str] = None
    caratula: Optional[str] = None
    titulo_solicitante: Optional[str] = None
    solicitante: Optional[str] = None
    cargo_solicitante: Optional[str] = None
    organismo_solicitante: Optional[str] = None


class AuditoriaUpdate(BaseModel):
    numero_expediente: Optional[str] = None
    caratula: Optional[str] = None
    titulo_solicitante: Optional[str] = None
    solicitante: Optional[str] = None
    cargo_solicitante: Optional[str] = None
    organismo_solicitante: Optional[str] = None
    estado: Optional[str] = None


class AuditoriaRead(BaseModel):
    id: int
    numero_expediente: Optional[str]
    caratula: Optional[str]
    titulo_solicitante: Optional[str]
    solicitante: Optional[str]
    cargo_solicitante: Optional[str]
    organismo_solicitante: Optional[str]
    pedido_raw: str
    estado: str
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class AuditoriaList(BaseModel):
    id: int
    numero_expediente: Optional[str]
    caratula: Optional[str]
    solicitante: Optional[str]
    estado: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- QueryResult ---

class QueryResultCreate(BaseModel):
    sql_code: str
    resultados_raw: str


class QueryResultRead(BaseModel):
    id: int
    auditoria_id: int
    sql_code: str
    resultados_raw: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Informe ---

class InformeRead(BaseModel):
    id: int
    auditoria_id: int
    cuerpo_texto: str
    anexo_data: Optional[Any]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class InformeUpdate(BaseModel):
    cuerpo_texto: Optional[str] = None
    anexo_data: Optional[Any] = None
