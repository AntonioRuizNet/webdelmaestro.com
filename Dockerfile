FROM node:22.23.5-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates poppler-utils && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22.23.5-bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates poppler-utils && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
# Temas de "Fichas para imprimir" (/fichas/{tema}): se leen del disco en ejecución.
COPY --from=build /app/data ./data
COPY --from=build /app/prisma ./prisma
EXPOSE 3000
COPY --from=build /app/container-ready.cjs ./container-ready.cjs
COPY --from=build /app/report-capabilities.cjs ./report-capabilities.cjs
CMD ["npm", "start"]

