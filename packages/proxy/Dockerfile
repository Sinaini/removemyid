# Build from the repository root (the proxy bundles @removemyid/core):
#   docker build -f packages/proxy/Dockerfile -t removemyid-proxy .
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/ packages/
RUN npm ci -w @removemyid/core -w @removemyid/proxy --no-audit --no-fund
RUN npm run build -w @removemyid/proxy

# The runtime image holds one bundled file and nothing else.
FROM node:24-alpine
LABEL org.opencontainers.image.source="https://github.com/Sinaini/removemyid" \
      org.opencontainers.image.description="Self-hosted LLM proxy that pseudonymises personal data before it leaves your network" \
      org.opencontainers.image.licenses="MIT"
WORKDIR /app
COPY --from=build /app/packages/proxy/dist/server.js ./server.js
ENV PORT=8787 NODE_ENV=production
EXPOSE 8787
# Starts as root only to read Home Assistant's root-only /data/options.json;
# server.js switches to the `node` user before it accepts connections.
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8787/healthz >/dev/null || exit 1
CMD ["node", "server.js"]
