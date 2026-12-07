# Service de perception de Cultiso. Image Python officielle ; GDAL vient des roues de rasterio.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PERCEPTION_CACHE=/data/cache
WORKDIR /app
# Bibliothèque système dont GDAL (rasterio) a besoin et que l'image « slim » n'a pas.
RUN apt-get update && apt-get install -y --no-install-recommends libexpat1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Modèle d'embeddings de Cultisia, placé dans l'image pour ne rien télécharger au démarrage.
RUN python -c "import urllib.request, pathlib; d = pathlib.Path('/app/modele-e5'); d.mkdir(); b = 'https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/'; urllib.request.urlretrieve(b + 'tokenizer.json', d / 'tokenizer.json'); urllib.request.urlretrieve(b + 'onnx/model_quantized.onnx', d / 'model_quantized.onnx')"

COPY perception ./perception
RUN useradd --create-home perception && mkdir -p /data/cache && chown -R perception /data
USER perception
EXPOSE 8787
# PERCEPTION_CLE est obligatoire hors développement (variable d'environnement de l'hébergeur, jamais dans l'image).
CMD ["uvicorn", "perception.app:app", "--host", "0.0.0.0", "--port", "8787", "--workers", "2"]
