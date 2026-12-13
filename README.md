# OpenMusic API

![CI](https://github.com/CanLikez/open-music-api/actions/workflows/ci.yml/badge.svg)

REST API for a music app: albums, songs, users, playlists with collaborators, playlist activity history, album cover uploads, album likes with Redis caching, and playlist export through a RabbitMQ queue.

Built for the Dicoding back-end submission in the IDCamp scholarship program (reviewed 4/5 stars by the Dicoding team). The export queue is consumed by a separate service: [open-music-consumer](https://github.com/CanLikez/open-music-consumer).

## Stack

- Node.js + [Hapi](https://hapi.dev/)
- PostgreSQL (`pg`, migrations with `node-pg-migrate`)
- JWT auth with access and refresh tokens (`@hapi/jwt`)
- Redis for caching album like counts
- RabbitMQ for asynchronous playlist exports
- Joi for request validation
- Jest for unit tests, ESLint (Airbnb) for linting, GitHub Actions for CI

## Project structure

```
src/
  createServer.js builds the Hapi server (services can be injected)
  server.js     loads .env and starts the server
  api/          Hapi plugins: one folder per resource (routes + handler)
  services/
    postgres/   database access, one class per table group
    redis/      cache client
    rabbitmq/   queue producer
    storage/    local file storage for album covers
  validator/    Joi schemas + validators per resource
  exceptions/   ClientError and its 400/401/403/404 subclasses
  tokenize/     JWT helpers
migrations/     node-pg-migrate migrations
tests/          Jest unit tests
```

Handlers stay thin: they validate the payload, call services, and shape the response. Services throw typed errors (`NotFoundError`, `AuthorizationError`, ...), and one `onPreResponse` hook in `server.js` turns them into `fail` responses with the right status code.

## Running locally

Requirements: Node.js 18+ and either Docker or local installs of PostgreSQL, Redis and RabbitMQ.

```bash
npm install
cp .env.example .env
docker compose up -d     # PostgreSQL, Redis and RabbitMQ
npm run migrate up
npm run start-dev
```

The values in `.env.example` already match `docker-compose.yml`. RabbitMQ's management UI is at http://localhost:15672 (guest/guest).

## Tests

```bash
npm test          # unit tests (no database needed)
npm run lint
```

Two kinds of tests, none of which need PostgreSQL, Redis or RabbitMQ:

- `tests/api`: route tests. `createServer()` accepts the services as an argument, so the tests build the real Hapi server (routing, Joi validation, JWT auth, error handling) with fake services and call it with `server.inject()`.
- `tests/services`, `tests/validator`: unit tests with `pg` and the cache mocked.

CI runs lint and tests on Node 18, 20 and 22.

## Endpoints

Routes marked 🔒 need `Authorization: Bearer <accessToken>`.

| Method | Path | Description |
| --- | --- | --- |
| POST | `/users` | Register |
| GET | `/users/{id}` | Get a user |
| GET | `/users?username=` | Search users |
| POST | `/authentications` | Log in, returns access + refresh token |
| PUT | `/authentications` | Get a new access token |
| DELETE | `/authentications` | Log out (revoke refresh token) |
| POST | `/albums` | Add an album |
| GET | `/albums/{id}` | Album with its songs |
| PUT | `/albums/{id}` | Update an album |
| DELETE | `/albums/{id}` | Delete an album |
| POST | `/albums/{id}/covers` | Upload a cover image (multipart, max 512 KB) |
| POST | `/albums/{id}/likes` 🔒 | Like an album |
| DELETE | `/albums/{id}/likes` 🔒 | Remove a like |
| GET | `/albums/{id}/likes` | Like count (`X-Data-Source: cache` when served from Redis) |
| POST | `/songs` | Add a song |
| GET | `/songs?title=&performer=` | List or search songs |
| GET | `/songs/{id}` | Get a song |
| PUT | `/songs/{id}` | Update a song |
| DELETE | `/songs/{id}` | Delete a song |
| POST | `/playlists` 🔒 | Create a playlist |
| GET | `/playlists` 🔒 | Playlists you own or collaborate on |
| DELETE | `/playlists/{id}` 🔒 | Delete a playlist (owner only) |
| POST | `/playlists/{id}/songs` 🔒 | Add a song to a playlist |
| GET | `/playlists/{id}/songs` 🔒 | Playlist with its songs |
| DELETE | `/playlists/{id}/songs` 🔒 | Remove a song from a playlist |
| GET | `/playlists/{id}/activities` 🔒 | Add/remove history of a playlist |
| POST | `/collaborations` 🔒 | Add a collaborator (owner only) |
| DELETE | `/collaborations` 🔒 | Remove a collaborator (owner only) |
| POST | `/export/playlists/{playlistId}` 🔒 | Queue a playlist export to an email address |

### Response format

```json
{ "status": "success", "data": { "albumId": "album-Qbax5Oy7L8WKf74l" } }
```

Client errors return `{ "status": "fail", "message": "..." }` with a 400, 401, 403 or 404 code. Unexpected errors return `{ "status": "error" }` with 500.
