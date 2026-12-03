FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --upgrade pip && pip install -r requirements.txt

# Run as a non-root user for a safer production container.
RUN useradd --create-home --shell /bin/bash appuser && chown -R appuser:appuser /app
COPY --chown=appuser:appuser app ./app

USER appuser
EXPOSE 8000

# Render / Fly / Railway pass the port in $PORT. Fall back to 8000 locally.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
