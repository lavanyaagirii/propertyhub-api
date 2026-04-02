FROM node:20-alpine

WORKDIR /app

# Copy dependency manifests first — Docker caches this layer
# so re-builds skip npm install if deps haven't changed
COPY package*.json ./
RUN npm ci --only=production

# Copy rest of source
COPY . .

EXPOSE 5000

CMD ["node", "server.js"]
