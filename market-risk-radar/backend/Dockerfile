FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for build, PostgreSQL, and image processing
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    libpq-dev \
    curl \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY . .

# Set environment variables for Render production
ENV RENDER=true \
    PYTHONUNBUFFERED=1

# Expose default port
EXPOSE 8000

# Run uvicorn dynamically binding to $PORT provided by Render, defaulting to 8000
CMD ["sh", "-c", "python -m uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
