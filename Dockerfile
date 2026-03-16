# ===============================
# Etapa 1: Build (con Turbo + PNPM)
# ===============================
FROM node:20-alpine AS builder

# Habilita Corepack para usar pnpm
RUN corepack enable

# Establece el directorio de trabajo
WORKDIR /app

# Copia archivos esenciales del monorepo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json turbo.json ./

# Copia los directorios relevantes
COPY apps ./apps
COPY packages ./packages

# Instala dependencias completas (para compilar)
RUN pnpm install --frozen-lockfile

# Evita errores de memoria durante build
ENV NODE_OPTIONS="--max_old_space_size=4096"

# Compila la app "isomorphic" (Next.js)
RUN pnpm run iso:build


# ===============================
# Etapa 2: Runtime (solo producción)
# ===============================
FROM node:20-alpine AS runner

ENV NODE_ENV=production
EXPOSE 3001

# Habilita Corepack (para usar pnpm)
RUN corepack enable

WORKDIR /app

# Copia archivos esenciales desde el builder
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/isomorphic/.next ./apps/isomorphic/.next
COPY --from=builder /app/apps/isomorphic/public ./apps/isomorphic/public
COPY --from=builder /app/apps/isomorphic/package.json ./apps/isomorphic/package.json

# Instala solo las dependencias de producción de la app "iso"
RUN pnpm install --filter iso --prod --frozen-lockfile

# Comando de inicio
CMD ["pnpm", "--filter", "iso", "start"]