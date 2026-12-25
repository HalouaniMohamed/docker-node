FROM node:26-alpine AS base
WORKDIR /code
COPY package.json package-lock.json ./

FROM base AS dev
RUN npm ci
COPY . .
CMD ["npm", "run", "dev"]

FROM base AS prod-deps
RUN npm ci --omit=dev

# This image has Node.js but no shell, no npm and no package manager.
# An attacker finds no tools in it, and `nonroot` is a normal user, not root.
FROM gcr.io/distroless/nodejs26-debian13:nonroot AS prod
ENV NODE_ENV=production
WORKDIR /code
COPY --from=prod-deps /code/node_modules ./node_modules
COPY package.json ./
COPY src ./src
EXPOSE 8000
# The image already starts `node`, so this is only the file to run.
CMD ["src/server.js"]
