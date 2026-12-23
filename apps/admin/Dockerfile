FROM oven/bun:1.3-slim AS pruner
WORKDIR /app
COPY . .
RUN bunx turbo prune @vibe-kit/admin --docker

FROM oven/bun:1.3-slim AS builder
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache \
  bun install --frozen-lockfile --ignore-scripts

ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}
COPY --from=pruner /app/out/full/ .
COPY --from=pruner /app/tsconfig.base.json ./tsconfig.base.json
RUN bun run --cwd apps/admin build

FROM nginx:alpine AS runner
COPY apps/admin/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/admin/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
