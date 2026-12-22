# Gym CLI — Agent Instructions

Use the `gym` command to work with the gym classes API. Do not call the API with `curl`/`fetch`.

## Setup

1. The API must be running (`docker compose up -d`). Default URL `http://localhost:3000`, override with `GYM_API_URL`.
2. Log in once and export the token (it is not stored anywhere):
   ```bash
   gym login --email anna@gym.test --password demo123   # copy "token" from the output
   export GYM_TOKEN=<token>
   ```

## Rules

- Run `gym schema` first when unsure which commands exist.
- Output is always JSON. Errors are JSON on `stderr` with exit code 1 (`401` = missing/expired token, log in again).
- Never guess ids: get them from `gym classes list`, `gym members list` or `gym bookings list`.
- Booking and cancelling act as the token owner; ask the user before booking or cancelling on their behalf.
