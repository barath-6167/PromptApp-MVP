FROM node:22-slim

WORKDIR /app

# Build tools required for better-sqlite3 native bindings
RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 make g++ && \
    rm -rf /var/lib/apt/lists/*

# Install dependencies first (cached unless package files change)
# Drop the prepare script so npm ci never tries to run husky (a devDependency
# that isn't installed when --omit=dev is used).
ENV HUSKY=0
COPY package.json package-lock.json ./
RUN npm pkg delete scripts.prepare && npm ci --omit=dev

# Copy application source (excludes everything in .dockerignore)
COPY . .

# Auto-stamp cache-busting version with build timestamp on every deploy
RUN BUILD_TIME=$(date +%s) && \
    sed -i "s/?v=[0-9]*/?v=${BUILD_TIME}/g" public/index.html public-web/index.html && \
    sed -i "s/promptpilot-v[0-9]*/promptpilot-v${BUILD_TIME}/g" public/sw.js

EXPOSE 5173

CMD ["node", "server.js"]
