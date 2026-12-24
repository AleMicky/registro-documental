# =============================================================================
# ENDE Registro Documental — Nginx (Web React/Vite + proxy a la API)
# =============================================================================
FROM oven/bun:1-alpine AS builder

WORKDIR /app

COPY package.json bun.lock ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN bun install --frozen-lockfile

COPY apps/web ./apps/web

# Por defecto apunta a /api/v1 para operar detrás del reverse proxy Nginx
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=${VITE_API_URL}

RUN bun run --cwd apps/web build

# -----------------------------------------------------------------------------
# Etapa final: único Nginx (estáticos SPA + proxy /api)
# -----------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runner

COPY infrastructure/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY infrastructure/nginx/snippets /etc/nginx/snippets
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80 443

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/nginx-health || exit 1

CMD ["nginx", "-g", "daemon off;"]
