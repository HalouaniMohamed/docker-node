FROM node:22-alpine AS base
WORKDIR /code
COPY package.json package-lock.json ./

FROM base AS dev
RUN npm ci
COPY . .
CMD ["npm", "run", "dev"]

FROM base AS prod
RUN npm ci --omit=dev
COPY server.js .
USER node
EXPOSE 8000
CMD ["node", "server.js"]
