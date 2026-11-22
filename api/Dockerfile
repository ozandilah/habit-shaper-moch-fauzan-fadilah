# Single-stage image: keeps dev dependencies and tests so `docker compose run --rm api npm test`
# works without a local Node toolchain.
FROM node:22-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

# Apply pending migrations, then start the server.
CMD ["npm", "run", "start:container"]
