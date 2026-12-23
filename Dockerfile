# syntax=docker/dockerfile:1

# Buduje pliki strony i oddaje je na dysk hosta, skąd serwuje je wspólne Caddy. Kontener nie działa stale:
#   docker build --output ../www/venicevote .
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && node scripts/precompress.mjs

FROM scratch
COPY --from=build /app/dist/venicevote-frontend/browser /
