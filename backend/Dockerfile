# Recipe for the api image. Each instruction adds a layer; Docker reuses unchanged layers.

# Base image: Linux (Alpine) with Node.js 26 already installed.
FROM node:26-alpine

# All following paths are relative to /app inside the image.
WORKDIR /app

# Copy only the dependency list first, then install. As long as package*.json
# doesn't change, Docker reuses this cached layer and skips the slow npm install.
COPY package.json package-lock.json ./
RUN npm ci

# Then copy our source code.
COPY src ./src
COPY migrations ./migrations

# On start: apply any new migrations, seed only if the database is empty, then run the API.
CMD ["npm", "run", "start:docker"]
