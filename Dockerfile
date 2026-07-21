# ─────────────────────────────────────────────────────────────
# LM Confections — production Docker image
# ─────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim

# SQLite runs via a pure-WASM module, so NO native build tools are needed.
WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
RUN npm install --omit=dev

# Copy the rest of the app
COPY . .

# Data and uploads are persisted via volumes (see docker-compose.yml)
RUN mkdir -p data public/uploads

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# Run as the built-in non-root "node" user for safety
RUN chown -R node:node /app
USER node

CMD ["node", "src/server.js"]
