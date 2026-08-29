# syntax=docker/dockerfile:1

# --- deps: instala dependências com cache do lockfile ---
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- builder: build de produção do Next.js (output: "standalone") ---
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variáveis do Supabase/admin são lidas em runtime (rotas de servidor), não
# durante o build — por isso não há ARG/ENV de segredo nesta etapa.
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# --- runner: imagem final mínima, só com o output "standalone" ---
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
