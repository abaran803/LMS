# syntax=docker/dockerfile:1
#
# Production image for the LMS API. Build from this folder: `docker build -t lms-server .`
#
# Stages:
#   build   - full install (dev deps included) so `prisma generate` can run. Also used by the
#             `migrate` compose service, because the Prisma CLI is a dev dependency.
#   runtime - production deps only, the generated Prisma client copied from `build`, non-root.

ARG NODE_VERSION=24

# ---------------------------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /app

# `postinstall` runs `prisma generate`, which loads prisma.config.js -> src/config, and config
# exits without its required vars. Placeholders are enough: generate never connects and nothing
# is signed. Real values set at run time (e.g. by compose) override them. These ENV lines exist
# only in this stage; the runtime stage starts clean and gets its secrets from the environment.
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build \
    JWT_ACCESS_SECRET=build-placeholder-access-secret-not-used-00 \
    JWT_REFRESH_SECRET=build-placeholder-refresh-secret-not-used-0

# Only what `npm ci` + `prisma generate` need, so this layer is cached until deps or schema change.
# src/config imports from src/common/constants (e.g. the MAIL_PROVIDER values), so that comes too.
COPY package.json package-lock.json prisma.config.js ./
COPY prisma ./prisma
COPY src/config ./src/config
COPY src/common/constants ./src/common/constants

RUN npm ci && npm cache clean --force

# ---------------------------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS runtime

# tini as PID 1: forwards SIGTERM/SIGINT to node (so the graceful shutdown runs) and reaps zombies.
RUN apk add --no-cache tini

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000

# --ignore-scripts: `postinstall` (prisma generate) needs the dev-only Prisma CLI and `prepare`
# needs husky. The client is generated in the build stage and copied below instead.
# --omit=optional: `prisma` is an optional peer of @prisma/client, so the lockfile marks the
# whole CLI tree `devOptional` and --omit=dev alone keeps it (~180MB). The only other optional
# runtime package is pg-cloudflare (Cloudflare Workers only).
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional --ignore-scripts && npm cache clean --force

COPY src ./src
COPY --from=build /app/src/generated ./src/generated

# Files stay owned by root (read-only for the app); the process runs as the unprivileged user.
USER node

EXPOSE 3000

# Liveness only (no DB check), matching GET /health. busybox wget ships with alpine.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/health" || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "src/server.js"]
