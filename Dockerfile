# Aether Strike multiplayer server (+ serves built frontend)
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev
COPY server ./server
COPY dist ./dist
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server/index.js"]
