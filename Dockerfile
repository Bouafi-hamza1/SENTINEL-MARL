FROM node:24-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
# Use the CPU build for the local x86-64 research container.
RUN pip install --no-cache-dir -r requirements.txt \
    "https://download-r2.pytorch.org/whl/cpu/torch-2.16.0%2Bcpu-cp312-cp312-manylinux_2_28_x86_64.whl#sha256=3fbb45061f100b1ecc181ae0f4cae84f485569b51b59d069dff1127e2afb199e"
COPY backend backend
COPY research research
COPY docs docs
COPY configs configs
COPY --from=ui /ui/dist frontend/dist
CMD ["python","-m","uvicorn","backend.app.main:app","--host","0.0.0.0","--port","8000"]
