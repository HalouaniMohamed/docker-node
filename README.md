# Node.js notes API with Docker and CI

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

A small notes API with Node.js, Express and MongoDB. It shows how to build a Docker image once, test and scan that image, and then publish exactly the same one.

```mermaid
flowchart LR
  push[Push to master] --> code[Lint and unit tests]
  push --> build[Build the prod image]
  build --> test[Test it with a real MongoDB]
  test --> scan[Scan it with Trivy]
  code --> publish[Publish the same image to Docker Hub]
  scan --> publish
```

## Run it

```bash
docker compose -f docker-compose.dev.yml up --build
```

The API answers on http://localhost:8000. A change in `src/` restarts it.

```bash
curl -X POST localhost:8000/notes -H 'Content-Type: application/json' -d '{"text": "hello"}'
curl localhost:8000/notes
```

| Request | Answer |
|---|---|
| `GET /notes?limit=20&skip=0` | 200, the newest notes first |
| `POST /notes` with `{"text": "..."}` | 201, or 400 if the text is not valid |
| `GET`, `PUT` or `DELETE /notes/:id` | 200 (204 for `DELETE`), or 404 if the note does not exist |
| `GET /health/live` | 200 if the process answers |
| `GET /health/ready` | 200 if MongoDB answers too, if not 503 |

## Test it

```bash
npm ci
npm run lint
npm test                    # unit tests, no database needed

docker compose -f docker-compose.dev.yml down
docker compose -f docker-compose.prod.yml up -d --build
npm run test:integration    # calls the prod image with a real MongoDB
docker compose -f docker-compose.prod.yml down
```

## How it works

- **Code in layers.** `notes/routes.js` knows HTTP, `notes/repository.js` knows MongoDB, and `server.js` connects them. So the unit tests can replace the database with a fake.
- **The API can start before MongoDB.** It tries again until the database answers. The pipeline tests this start order.
- **Clean stop.** On `docker stop`, the API finishes the open requests and closes the database connection.
- **Small attack surface.** The prod image has no shell and no npm, and it does not run as root. `docker-compose.prod.yml` also makes its files read-only.
- **Build once.** The image that passes the tests is the image that goes to Docker Hub.
- **Passwords in one job.** Only the `publish` job reads the Docker Hub password. The scanner and the tests never see it.
- **Fixed actions.** Each GitHub action is fixed to a commit, because a tag can be moved to other code. Dependabot proposes the updates.

## Limits

- No login: anybody who can reach the API can read and change the notes.
- MongoDB has no password. The Compose files do not open its port outside Docker.
- If MongoDB freezes without closing its connections, a request can wait about 10 seconds before it gets its 503.
- The project stops at Docker Hub. It does not deploy the image to a server.

## Credits

Reworked in December 2026 with the help of Claude. The commits show it.
