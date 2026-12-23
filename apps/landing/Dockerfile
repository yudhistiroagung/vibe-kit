FROM oven/bun:1.3-slim AS pruner
WORKDIR /app
COPY . .
RUN bunx turbo prune @vibe-kit/landing --docker

FROM oven/bun:1.3-slim AS builder
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache \
  bun install --frozen-lockfile --ignore-scripts

ARG PUBLIC_WEB_APP_URL="http://localhost:5173"
ENV PUBLIC_WEB_APP_URL=${PUBLIC_WEB_APP_URL}
COPY --from=pruner /app/out/full/ .
COPY --from=pruner /app/tsconfig.base.json ./tsconfig.base.json
RUN bun run --cwd apps/landing build

FROM nginx:alpine AS runner
COPY apps/landing/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/landing/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
