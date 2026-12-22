# 🏋️ agentic-cli — Gym demo

A small demo of an **agent-first CLI**: an AI tool (Claude Code, Cursor, …) operates an API through shell commands instead of hand-written `fetch` calls.

The API is a toy **gym classes** service: members register, log in and book classes. The star of the project is the CLI (`gym`) on top of it.

**AI agent** runs shell commands → **`gym` CLI** calls the API over HTTP with a JWT → **Gym API** (Express in Docker) stores data in `data.json`.

## What makes the CLI "agentic"

- **JSON only** — success on `stdout`, errors as `{ "error", "status" }` on `stderr` with exit code 1.
- **Self-describing** — `gym schema` lists every command with its arguments and options.
- **No state on disk** — the login token lives in the `GYM_TOKEN` env var.
- **`CLAUDE.md` / `AGENTS.md`** — ready-made instructions for coding agents.

## Quick start

```bash
npm install
npm install -g ./cli          # installs the `gym` command (or: npm link -w cli)
docker compose up --build -d  # API on http://localhost:3000, demo data is seeded on first start

gym schema                                           # list all commands (JSON)
gym register --name Dan --email dan@gym.test --password pw   # optional: create a new account
gym login --email anna@gym.test --password demo123   # → { token, member }
export GYM_TOKEN=<token from above>

gym members list
gym members get m1
gym classes list
gym classes book c2
gym bookings list
gym bookings cancel <bookingId>
```

Demo users (password `demo123`): `anna@gym.test`, `bob@gym.test`, `carla@gym.test`.
Reset the data: `npm run seed` (or `docker compose down -v`).

## Commands

| Command | API call |
|---|---|
| `gym register --name --email --password` | `POST /auth/register` |
| `gym login --email --password` | `POST /auth/login` |
| `gym members list` | `GET /members` |
| `gym members get <memberId>` | `GET /members/:id` |
| `gym classes list` | `GET /classes` |
| `gym classes book <classId>` | `POST /classes/:id/book` |
| `gym bookings list [--member <id>]` | `GET /members/:id/bookings` (defaults to the token owner) |
| `gym bookings cancel <bookingId>` | `DELETE /bookings/:id` |
| `gym schema` | — lists all of the above as JSON |

Everything except `register` and `login` needs `GYM_TOKEN`. `GYM_API_URL` overrides the default `http://localhost:3000`.

## Authentication

`register` creates a member (password is hashed with bcrypt). `login` returns a JWT (8 h) signed with `JWT_SECRET`. The CLI sends it as `Authorization: Bearer <token>`; the API reads the member id from the token, so booking and cancelling always act as the logged-in member.

## Project layout

```
api/   Express API (app.js), JSON-file storage (db.js), fixtures (seed.json), Dockerfile
cli/   the `gym` CLI (commander + native fetch)
```

## Tests

```bash
npm test   # API tests + a CLI end-to-end test (no Docker needed)
```
