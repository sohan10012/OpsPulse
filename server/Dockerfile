FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm ci --workspace=server --omit=dev

COPY server ./server

WORKDIR /app/server

EXPOSE 5000

CMD ["node", "src/server.js"]
