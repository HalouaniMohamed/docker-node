# Node.js API with Docker and CI

A small notes API with Node.js and MongoDB. The project shows how to test an API in containers before publishing its image.

## Run it

```bash
docker compose -f docker-compose.dev.yml up --build
```

The API answers on http://localhost:8000/notes.

```bash
curl -X POST localhost:8000/notes -H 'Content-Type: application/json' -d '{"text": "hello"}'
curl localhost:8000/notes
```

## Test it

With the containers running:

```bash
docker compose -f docker-compose.dev.yml exec notes npm test
```

The test saves a note in the real database and reads it back.

## How it works

- **Dockerfile**: a `dev` image with nodemon and mocha, and a smaller `prod` image that runs as a normal user, not as root.
- **Pipeline**: GitHub Actions starts the API and MongoDB, runs the test, and then publishes the `prod` image to Docker Hub.

The routes come from the `ronin` libraries, which create simple CRUD endpoints. The subject here is Docker and CI, not the API code.
