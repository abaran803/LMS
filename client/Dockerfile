# syntax=docker/dockerfile:1
#
# Production image for the LMS web app. Build from this folder: `docker build -t lms-client .`
#
# Stages:
#   build   - installs the dependencies and runs `vite build` into dist/.
#   runtime - nginx (unprivileged, port 8080) serving dist/ and proxying /api/ to the API.
#
# VITE_* variables are baked into the bundle at build time, so they are build args here, not
# runtime env. API_UPSTREAM (where nginx forwards /api/) is read when the container starts.

ARG NODE_VERSION=24
ARG NGINX_TAG=stable-alpine

# ---------------------------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /app

# Only the manifests first, so this layer is cached until the dependencies change.
COPY package.json package-lock.json ./
RUN npm ci && npm cache clean --force

COPY . .

# Same-origin path by default: nginx serves the API on /api/, so the browser needs no CORS.
# src/config validates it in the browser at startup, like in dev.
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

# ---------------------------------------------------------------------------------------------
FROM nginxinc/nginx-unprivileged:${NGINX_TAG} AS runtime

# The upstream /api/ goes to; the compose service name by default. The image's entrypoint
# fills it into the template below (envsubst) when the container starts.
ENV API_UPSTREAM=http://api:3000

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

# busybox wget ships with alpine. /healthz is answered by nginx itself (no API call).
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
