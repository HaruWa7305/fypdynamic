FROM node:22-bookworm-slim

# Build dependencies for native modules like better-sqlite3 (if wheel unavailable)
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install backend dependencies
COPY backend/package*.json ./backend/
RUN npm --prefix backend ci --omit=dev

# Install frontend dependencies and build production bundle
COPY frontend/package*.json ./frontend/
RUN npm --prefix frontend ci
COPY frontend ./frontend/
RUN npm --prefix frontend run build

# Copy backend source and sample CSVs
COPY backend ./backend/
COPY sample_csv ./sample_csv/
COPY package.json ./

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

CMD ["node", "backend/server.js"]
