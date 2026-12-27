FROM python:3.13-slim
RUN pip install -q fastapi "uvicorn[standard]" gunicorn
WORKDIR /app
COPY main.py .
