from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Auditoria(Base):
    __tablename__ = "auditorias"

    id = Column(Integer, primary_key=True, index=True)
    numero_expediente = Column(String(100), nullable=True)
    caratula = Column(Text, nullable=True)
    titulo_solicitante = Column(String(20), nullable=True)   # Dr. / Dra. / Lic. / Sr. / Sra.
    solicitante = Column(String(255), nullable=True)         # nombre completo
    cargo_solicitante = Column(String(255), nullable=True)   # Prosecretario, Delegado, etc.
    organismo_solicitante = Column(String(255), nullable=True)
    pedido_raw = Column(Text, nullable=False)       # texto original del oficio
    estado = Column(String(50), default="en_proceso")  # en_proceso | finalizada
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    query_results = relationship("QueryResult", back_populates="auditoria", cascade="all, delete")
    informe = relationship("Informe", back_populates="auditoria", uselist=False, cascade="all, delete")


class QueryResult(Base):
    __tablename__ = "query_results"

    id = Column(Integer, primary_key=True, index=True)
    auditoria_id = Column(Integer, ForeignKey("auditorias.id"), nullable=False)
    sql_code = Column(Text, nullable=False)         # SQL sin comentarios
    resultados_raw = Column(Text, nullable=False)   # pegado del grid de MySQL
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    auditoria = relationship("Auditoria", back_populates="query_results")


class Informe(Base):
    __tablename__ = "informes"

    id = Column(Integer, primary_key=True, index=True)
    auditoria_id = Column(Integer, ForeignKey("auditorias.id"), nullable=False, unique=True)
    cuerpo_texto = Column(Text, nullable=False)     # texto del cuerpo de la nota
    anexo_data = Column(JSON, nullable=True)        # tablas del ANEXO en JSON
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    auditoria = relationship("Auditoria", back_populates="informe")
