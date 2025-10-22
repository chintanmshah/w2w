# Docker & Raspberry Pi deployment

This repo contains two services: `backend` (Express + TypeScript) and `frontend` (React + Vite). The provided Dockerfiles use multi-stage builds and an `nginx` static server for the frontend.

Quick notes for Raspberry Pi (OMV):

- Your NAS likely runs an ARM CPU — choose the correct platform when building images. Common values:
  - linux/arm64 (ARMv8 64-bit)
  - linux/arm/v7 (ARMv7 32-bit)

- Recommended approach: build multi-arch images locally or in CI using Docker Buildx and push to a registry (Docker Hub, GitHub Packages). Then pull from your Pi/OMV.

Local development (x86 host):

1. Build images locally (for the host arch):

   ```bash
   docker compose build
   docker compose up
   ```

Cross-build for Raspberry Pi (example for linux/arm64):

1. Ensure buildx is enabled:

   ```bash
   docker buildx create --use
   docker buildx inspect --bootstrap
   ```

2. Build and push multi-arch images (replace <user>/<repo>):

   ```bash
   docker buildx build --platform linux/arm64,linux/amd64 -t <user>/w2w-backend:latest -f backend/Dockerfile --push backend
   docker buildx build --platform linux/arm64,linux/amd64 -t <user>/w2w-frontend:latest -f frontend/Dockerfile --push frontend
   ```

3. On the Raspberry Pi / OMV host, pull or deploy images using docker-compose.yml by updating the compose to point to your pushed images, or run:

   ```bash
   docker pull <user>/w2w-backend:latest
   docker pull <user>/w2w-frontend:latest
   docker run -d --name backend -p 3001:3001 <user>/w2w-backend:latest
   docker run -d --name frontend -p 80:80 --link backend <user>/w2w-frontend:latest
   ```

Notes & troubleshooting:

- If you need armv7 (32-bit), change --platform to linux/arm/v7.
- If nginx cannot reach `backend` when using images directly, switch `proxy_pass` in `frontend/nginx.conf` to the backend container IP or use a docker network and service name mapping in a compose file on the Pi.
- OMV's Docker UI may require images to be present in a registry rather than building on-device.
