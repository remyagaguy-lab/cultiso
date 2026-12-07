"""Classe de texture du sol (triangle USDA) à partir des parts de sable et d'argile."""
from __future__ import annotations

# Nom AquaCrop -> libellé simple.
LIBELLES = {
    "Sand": "sableux", "LoamySand": "sablo-limoneux léger", "SandyLoam": "limono-sableux", "Loam": "limoneux équilibré",
    "SiltLoam": "limoneux fin", "Silt": "très limoneux", "SandyClayLoam": "argilo-sableux léger", "ClayLoam": "argilo-limoneux",
    "SiltClayLoam": "limono-argileux fin", "SandyClay": "argilo-sableux", "SiltClay": "argileux fin", "Clay": "argileux",
}


def classe_texture(sable_pct: float, argile_pct: float) -> str:
    """Nom de classe compris par AquaCrop (Sand, Loam, ClayLoam, ...)."""
    sable = max(0.0, min(100.0, sable_pct))
    argile = max(0.0, min(100.0 - sable, argile_pct))
    limon = 100.0 - sable - argile
    if limon + 1.5 * argile < 15:
        return "Sand"
    if limon + 2 * argile < 30:
        return "LoamySand"
    if argile >= 40:
        if limon >= 40:
            return "SiltClay"
        if sable <= 45:
            return "Clay"
        return "SandyClay"
    if argile >= 35 and sable > 45:
        return "SandyClay"
    if argile >= 27:
        if sable <= 20:
            return "SiltClayLoam"
        if sable <= 45:
            return "ClayLoam"
        return "SandyClayLoam"
    if argile >= 20 and limon < 28 and sable > 45:
        return "SandyClayLoam"
    if limon >= 80 and argile < 12:
        return "Silt"
    if limon >= 50:
        return "SiltLoam"
    if argile >= 7 and limon >= 28 and sable <= 52:
        return "Loam"
    return "SandyLoam"
