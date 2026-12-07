"""Vecteur d'une question pour la recherche documentaire de Cultisia (multilingual-e5-small, ONNX quantifié).

Même modèle et même calcul que celui qui tournait dans le serveur Next.js (moyenne des jetons puis normalisation) :
le corpus déjà vectorisé reste valable. Les fichiers du modèle sont placés dans l'image par le Dockerfile.
"""
from __future__ import annotations

import os
import threading
from pathlib import Path

import numpy as np

DIMENSION = 384
JETONS_MAX = 512
DOSSIER = Path(os.environ.get("EMBEDDING_MODELE", "/app/modele-e5"))

_verrou = threading.Lock()
_charge = None


class ModeleAbsent(RuntimeError):
    pass


def _charger():
    global _charge
    with _verrou:
        if _charge is None:
            modele, jetons = DOSSIER / "model_quantized.onnx", DOSSIER / "tokenizer.json"
            if not modele.exists() or not jetons.exists():
                raise ModeleAbsent(f"Modèle d'embeddings absent de {DOSSIER}.")
            import onnxruntime as ort
            from tokenizers import Tokenizer

            tokenizer = Tokenizer.from_file(str(jetons))
            tokenizer.enable_truncation(JETONS_MAX)
            session = ort.InferenceSession(str(modele), providers=["CPUExecutionProvider"])
            _charge = (tokenizer, session)
    return _charge


def vecteur_question(texte: str) -> list[float]:
    tokenizer, session = _charger()
    code = tokenizer.encode(f"query: {texte}")
    ids = np.array([code.ids], dtype=np.int64)
    masque = np.array([code.attention_mask], dtype=np.int64)
    entrees = {"input_ids": ids, "attention_mask": masque, "token_type_ids": np.zeros_like(ids)}
    attendues = {e.name for e in session.get_inputs()}
    sortie = session.run(None, {k: v for k, v in entrees.items() if k in attendues})[0]
    poids = masque[..., None].astype(sortie.dtype)
    moyenne = (sortie * poids).sum(axis=1) / poids.sum(axis=1)
    return (moyenne / np.linalg.norm(moyenne, axis=1, keepdims=True))[0].astype(float).tolist()
