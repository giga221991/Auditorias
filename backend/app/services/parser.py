"""
Parseo del pedido de auditoría y de los resultados SQL.
Por ahora lógica basada en patrones. Preparado para reemplazar
con llamada a IA cuando haya API key disponible.
"""
import re
from typing import Optional


def parse_pedido(texto: str) -> dict:
    """
    Extrae campos clave del texto del oficio recibido.
    Retorna un dict con los campos encontrados.
    """
    result = {
        "numero_expediente": None,
        "caratula": None,
        "titulo_solicitante": None,
        "solicitante": None,
        "cargo_solicitante": None,
        "organismo_solicitante": None,
    }

    # Número de expediente (ej: 3000-3389-2026 o Nº 3000-3389-2026)
    exp_match = re.search(r'(?:expediente[^\d]*|[Nn][º°]\s*)([\d]{4}-[\d]+-[\d]{4})', texto)
    if exp_match:
        result["numero_expediente"] = exp_match.group(1)

    # Caratula entre comillas tipográficas o rectas
    caratula_match = re.search(r'["""](.+?)["""]', texto, re.DOTALL)
    if caratula_match:
        result["caratula"] = caratula_match.group(1).strip().replace('\n', ' ')

    # Firmante: "Firmado por: PLOT Nicolas (12345) - PROSECRETARIO"
    firmante_match = re.search(
        r'(?:Firmado por:|firmado por:?)\s*([A-ZÁÉÍÓÚÑa-záéíóúñ\s]+?)(?:\s*\([\d]+\)\s*-\s*([A-ZÁÉÍÓÚÑ\s]+))?(?:\n|$)',
        texto
    )
    if firmante_match:
        nombre_raw = firmante_match.group(1).strip()
        result["solicitante"] = _formatear_nombre(nombre_raw)
        if firmante_match.group(2):
            cargo_raw = firmante_match.group(2).strip().title()
            result["cargo_solicitante"] = cargo_raw
            result["titulo_solicitante"] = _inferir_titulo(cargo_raw)

    # Organismo solicitante
    if re.search(r'control disciplinario', texto, re.IGNORECASE):
        result["organismo_solicitante"] = "Subsecretaría de Control Disciplinario"
    elif re.search(r'delegaci[oó]n', texto, re.IGNORECASE):
        result["organismo_solicitante"] = "Delegación"
    elif re.search(r'presidencia', texto, re.IGNORECASE):
        result["organismo_solicitante"] = "Presidencia de la Suprema Corte de Justicia"

    return result


def _formatear_nombre(nombre_raw: str) -> str:
    """Convierte 'PLOT NICOLAS' a 'Plot Nicolas'."""
    return nombre_raw.strip().title()


def _inferir_titulo(cargo: str) -> str:
    """
    Infiere el título honorífico a partir del cargo.
    Por defecto devuelve 'Dr.' — el usuario puede editarlo en la UI.
    """
    cargo_lower = cargo.lower()
    if any(p in cargo_lower for p in ['secretari', 'juez', 'jueza', 'fiscal', 'defensor', 'presidente']):
        return "Dr."
    if any(p in cargo_lower for p in ['licenciad', 'contador', 'ingenier']):
        return "Lic."
    return "Dr."  # default


def parse_sql_results(resultados_raw: str) -> list:
    """
    Parsea resultados pegados desde el grid de MySQL.
    Soporta formato tab-separated o pipe-separated.
    Retorna lista de tablas, cada una con 'headers' y 'rows'.
    """
    tablas = []
    bloques = re.split(r'\n{2,}', resultados_raw.strip())

    for bloque in bloques:
        lineas = [l for l in bloque.strip().split('\n') if l.strip()]
        if not lineas:
            continue

        primera = lineas[0]
        if '\t' in primera:
            sep = '\t'
        elif '|' in primera:
            sep = '|'
        else:
            continue

        headers = [h.strip() for h in primera.split(sep) if h.strip()]
        rows = []
        for linea in lineas[1:]:
            if re.match(r'^[\-\+\|=\s]+$', linea):
                continue
            celdas = [c.strip() for c in linea.split(sep)]
            while len(celdas) < len(headers):
                celdas.append('')
            rows.append(dict(zip(headers, celdas[:len(headers)])))

        if headers and rows:
            tablas.append({"headers": headers, "rows": rows})

    return tablas
