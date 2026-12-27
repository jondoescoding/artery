FROM python:3.14-slim
RUN pip install -q "fastapi==0.169.1" "uvicorn[standard]==0.58.0"
WORKDIR /app
COPY main.py .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log", "--log-level", "warning"]
