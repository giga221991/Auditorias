"""
Generador del cuerpo del informe formal y del ANEXO.
Template basado en el formato real de los informes de auditoría.
Preparado para conectar API de IA en el futuro.
"""
import re
from datetime import datetime
from typing import Optional
from .parser import parse_pedido, parse_sql_results

MESES = [
    "", "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
]


def _fecha_larga(dt: Optional[datetime] = None) -> str:
    dt = dt or datetime.now()
    return f"La Plata, {dt.day} de {MESES[dt.month]} de {dt.year}"


def generar_informe(
    pedido_raw: str,
    sql_code: str,
    resultados_raw: str,
    numero_expediente: Optional[str] = None,
    caratula: Optional[str] = None,
    titulo_solicitante: Optional[str] = None,
    solicitante: Optional[str] = None,
    cargo_solicitante: Optional[str] = None,
    organismo_solicitante: Optional[str] = None,
) -> dict:
    """
    Genera el cuerpo del informe y el ANEXO.
    Retorna dict con 'cuerpo_texto' y 'anexo_data'.
    """
    # Completar con parseo del pedido si faltan campos
    datos = parse_pedido(pedido_raw)
    expediente = numero_expediente or datos["numero_expediente"] or "[N/D]"
    car = caratula or datos["caratula"] or "[N/D]"
    titulo = titulo_solicitante or datos["titulo_solicitante"] or "Dr."
    sol = solicitante or datos["solicitante"] or "[N/D]"
    cargo = cargo_solicitante or datos["cargo_solicitante"] or ""
    org = organismo_solicitante or datos["organismo_solicitante"] or "la Subsecretaría de Control Disciplinario"

    # Construir referencia al solicitante: "el Dr. Plot Nicolas, Prosecretario de la Subsecretaría..."
    ref_solicitante = _ref_solicitante(titulo, sol, cargo, org)

    # Extracto del pedido para citar en el informe
    cita_pedido = _extraer_cita(pedido_raw)

    # Parsear resultados SQL para el ANEXO
    tablas = parse_sql_results(resultados_raw)

    # Determinar descripción de lo adjunto según cantidad de tablas
    if len(tablas) == 1:
        desc_anexo = "el historial del trámite solicitado con los respectivos usuarios de red que intervinieron en cada movimiento"
    else:
        desc_anexo = f"el historial de los {len(tablas)} trámites solicitados con los respectivos usuarios de red que intervinieron en cada movimiento"

    fecha = _fecha_larga()

    cuerpo = (
        f"{fecha}\n\n"
        f"Al Sr. Secretario de Tecnología Informática\n"
        f"de la Suprema Corte de Justicia\n"
        f"de la Provincia de Buenos Aires\n"
        f"Lic. Carlos Gustavo Perez Villar\n"
        f"S         /         D\n"
        f"\n"
        f"\n"
        f"\t\tTengo el agrado de dirigirme a Usted, a los efectos de brindar respuesta "
        f"al Oficio remitido por {ref_solicitante}, en el marco del expediente "
        f'administrativo "Nº {expediente}", en el que se solicita: '
        f'"...{cita_pedido}...".\n'
        f"\n"
        f"\t\tEn éste sentido, el Área de Auditoria y Seguridad, ha encomendado al "
        f"integrante de la misma, Oficial IV, Manuel Almada Marín, la generación del "
        f"script pertinente, a los fines de obtener la información solicitada, "
        f"consultando la base de datos correspondiente.\n"
        f"\n"
        f"\t\tA tal efecto, informo que se adjunta ANEXO con {desc_anexo}.\n"
        f"\n"
        f"\n"
        f"\t\tSin otro particular lo saludo atentamente.\n"
    )

    anexo_data = _construir_anexo(tablas, car, sql_code)

    return {
        "cuerpo_texto": cuerpo,
        "anexo_data": anexo_data,
    }


def _ref_solicitante(titulo: str, nombre: str, cargo: str, organismo: str) -> str:
    """Construye la referencia formal al solicitante."""
    # Artículo según título
    art = "la" if titulo in ("Dra.", "Lic.", "Sra.") else "el"
    partes = [f"{art} {titulo} {nombre}"]
    if cargo:
        partes.append(f", {cargo} de {organismo}")
    else:
        partes.append(f", de {organismo}")
    return "".join(partes)


def _extraer_cita(texto: str) -> str:
    """Extrae la frase sustancial del pedido para citar en el informe."""
    # Busca desde "informar" hasta el punto o fin de línea
    match = re.search(r'(informar.{20,400}?)(?:\.\s|\n\n|$)', texto, re.IGNORECASE | re.DOTALL)
    if match:
        return match.group(1).strip().replace('\n', ' ')
    return texto[:250].replace('\n', ' ').strip()


def _construir_anexo(tablas: list, caratula: str, sql_code: str) -> dict:
    """Construye la estructura del ANEXO para renderizar en la UI."""
    secciones = []
    for i, tabla in enumerate(tablas, 1):
        # Intentar inferir título desde la primera fila si tiene datos de tramite/fecha
        titulo = _titulo_tabla(tabla, i, caratula)
        secciones.append({
            "titulo": titulo,
            "headers": tabla["headers"],
            "rows": tabla["rows"],
        })

    return {
        "caratula": caratula,
        "sql_ejecutado": sql_code,
        "tablas": secciones,
    }


def _titulo_tabla(tabla: dict, num: int, caratula: str) -> str:
    """
    Genera el título descriptivo de cada tabla del ANEXO.
    Intenta extraer tipo de trámite, fecha y usuario de la primera fila.
    """
    if not tabla["rows"]:
        return f"Resultado {num} — {caratula}"

    primera = tabla["rows"][0]
    headers = [h.lower() for h in tabla["headers"]]

    # Buscar usuario NT
    usuario = None
    for key in primera:
        if "usuario" in key.lower() and "nt" in key.lower():
            usuario = primera[key]
            break
        if key.lower() in ("usuarionnt", "usuario_nt", "idusuarioconectado"):
            usuario = primera[key]
            break

    # Buscar fecha alta
    fecha = None
    for key in primera:
        if "fechaalta" in key.lower() or "fecha_alta" in key.lower():
            fecha = primera[key][:10] if primera[key] else None
            break

    if usuario and fecha:
        return (
            f'Historial del Trámite dado de alta el {fecha} '
            f'por el usuario de red {usuario} en el expediente caratulado "{caratula}"'
        )
    return f"Resultado {num} — {caratula}"
