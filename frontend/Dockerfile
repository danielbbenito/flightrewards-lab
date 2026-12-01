# Recipe for the web image: Node + this project's packages + the Vite dev server.
FROM node:26-alpine
WORKDIR /app

# Install packages first, so this slow layer is reused until package*.json changes.
COPY package.json package-lock.json ./
RUN npm ci

# Then the rest of the source (src/ is also bind-mounted at runtime by Compose).
COPY . .

CMD ["npm", "run", "dev"]
