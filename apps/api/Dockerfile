FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.11.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/database/package.json packages/database/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile || pnpm install

FROM deps AS builder
COPY packages/shared packages/shared
COPY packages/database packages/database
COPY apps/api apps/api
RUN pnpm --filter @gknit/shared build \
 && pnpm --filter @gknit/database build \
 && pnpm --filter @gknit/api build

FROM node:22-alpine AS runner
RUN corepack enable && corepack prepare pnpm@10.11.0 --activate
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared ./packages/shared
COPY --from=builder /app/packages/database ./packages/database
COPY --from=builder /app/apps/api ./apps/api

RUN mkdir -p /app/apps/api/uploads
WORKDIR /app/apps/api
EXPOSE 4000

CMD ["sh", "-c", "pnpm --filter @gknit/database db:migrate:deploy && node dist/server.js"]
