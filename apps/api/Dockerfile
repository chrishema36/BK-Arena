FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @bk-arena/shared build
RUN pnpm --filter @bk-arena/database db:generate && pnpm --filter @bk-arena/database build
RUN pnpm --filter @bk-arena/api build

EXPOSE 4000
CMD ["node", "apps/api/dist/main.js"]
