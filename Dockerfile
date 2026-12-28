FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --prefer-offline || npm install
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3013
ENV DATA_DIR=/app/data
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --prefer-offline || npm install --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
RUN mkdir -p /app/data
EXPOSE 3013
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1:3013/api/healthz || exit 1
CMD ["node", "--experimental-sqlite", "--experimental-strip-types", "server/index.ts"]
