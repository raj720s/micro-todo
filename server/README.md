# Clearlist server — microservices + events

Independent services. Separate databases (native SQLite files). Talk over HTTP for commands, and through a custom event broker for side effects. No Docker required.

```
Browser (host MFE)
        │
        ▼
  api-gateway :3000          ← only public entry
   ├─ /api/todos  → todo-service :3001   SQLite prisma/dev.db
   ├─ /api/users  → user-service :3002   SQLite prisma/dev.db
   └─ /api/auth   → user-service :3002

todo-service ──publish/subscribe──► message-broker :3003
user-service ──publish/subscribe──► message-broker :3003
```

Same engine (SQLite), **two files** = two databases. That still is database-per-service.

## Principles

| Principle | How this repo shows it |
|-----------|------------------------|
| Service independence | Own process, own port, own `package.json`, own DB file |
| Database per service | Todos DB ≠ Users DB. No shared tables |
| API gateway | Clients never call :3001/:3002 directly |
| Event-driven | Services do not call each other for stats/welcome todos |
| Eventual consistency | User `todoCount` updates *after* a todo event arrives |

## Event flow

1. Register user → `user.registered` → todo-service creates a welcome todo
2. Create/complete/delete todo → `todo.*` → user-service updates counts
3. Watch live events: open http://localhost:3003/stream

## Run (all native)

```bash
# todo-service
cd server/todo-service
npx prisma migrate dev
npm run dev

# user-service
cd server/user-service
npx prisma migrate dev
npm run dev

# broker
cd server/message-broker
npm run dev

# gateway
cd server/api-gateway
npm run dev
```

Frontend `VITE_API_URL` defaults to `http://localhost:3000`.

| Service | Port | DB |
|---------|------|----|
| api-gateway | 3000 | — |
| todo-service | 3001 | SQLite `todo-service/prisma/dev.db` |
| user-service | 3002 | SQLite `user-service/prisma/dev.db` |
| message-broker | 3003 | in-memory event log |

Same `JWT_SECRET` in todo + user `.env` so both can verify tokens independently.

## Manual smoke test

```bash
# health
curl http://localhost:3000/health

# register + login
curl -s -X POST http://localhost:3000/api/users/register -H "Content-Type: application/json" -d "{\"name\":\"Ada\",\"email\":\"ada@example.com\",\"password\":\"secret12\"}"
curl -s -X POST http://localhost:3000/api/users/login -H "Content-Type: application/json" -d "{\"email\":\"ada@example.com\",\"password\":\"secret12\"}"

# use the token:
# curl http://localhost:3000/api/todos -H "Authorization: Bearer TOKEN"
# curl http://localhost:3000/api/users/profile -H "Authorization: Bearer TOKEN"
# curl http://localhost:3003/events
```
