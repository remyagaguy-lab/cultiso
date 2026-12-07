# Service de perception de Cultiso. Image Python officielle ; GDAL vient des roues de rasterio.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PERCEPTION_CACHE=/data/cache
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY perception ./perception
RUN useradd --create-home perception && mkdir -p /data/cache && chown -R perception /data
USER perception
EXPOSE 8787
# PERCEPTION_CLE est obligatoire hors développement (variable d'environnement de l'hébergeur, jamais dans l'image).
CMD ["uvicorn", "perception.app:app", "--host", "0.0.0.0", "--port", "8787", "--workers", "2"]
