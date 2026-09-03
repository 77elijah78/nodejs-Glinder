# nodejs-Glinder

IoT device-control backend with SMS-based auth, JWT sessions, MongoDB persistence, and a WebSocket bridge for ESP/edge devices.

## Stack

- Node.js 18+, Express 5
- MongoDB (Mongoose)
- JWT auth + express-session (Mongo store)
- `ws` for the WebSocket bridge
- `helmet`, `compression`, `express-rate-limit`
- `dotenv` for environment loading

## Quick start

```bash
npm install
cp .env.example .env
# edit .env: set SECRET_KEY, DB_URL, SMS_API_KEY
npm run dev
```

The server listens on `http://localhost:3000` by default (configurable via `PORT`).

### Docker

```bash
docker compose up --build
```

This starts MongoDB on `27017` and the app on `3000`.

## API

All routes are prefixed with `/api`. Authenticated routes expect `Authorization: Bearer <jwt>` (or the `x-auth-token` header set on login).

### Health

| Method | Path | Auth | Description |
| - | - | - | - |
| GET | `/api/health` | no | DB state, uptime, timestamp |
| GET | `/api/version` | no | service version and node version |

### Auth

| Method | Path | Auth | Description |
| - | - | - | - |
| POST | `/api/signup` | no | Send verification code via SMS |
| POST | `/api/resend` | no | Resend the verification code (rate-limited) |
| POST | `/api/verification` | no | Confirm code, create user |
| POST | `/api/login` | no | Returns JWT via `x-auth-token` header |
| POST | `/api/refresh` | no | Issue a new JWT from an old one |
| POST | `/api/logout` | optional | Destroys session, clears token |
| GET  | `/api/verify` | yes | Validate the current token |

### Account

| Method | Path | Auth | Description |
| - | - | - | - |
| GET  | `/api/auth/me` | yes | Current user profile |
| POST | `/api/auth/change-password` | yes | Change password |
| PATCH| `/api/auth/update-profile` | yes | Update first/last name |

### Users

| Method | Path | Auth | Description |
| - | - | - | - |
| GET | `/api/users/search?phoneNumber=...` or `?clientId=...` | yes | Look up a user |

### Devices

| Method | Path | Auth | Description |
| - | - | - | - |
| GET    | `/api/db/devices` | yes | List owner's devices |
| POST   | `/api/db/devices` | yes | Create device |
| POST   | `/api/db/devices/bulk` | yes | Bulk upsert |
| PATCH  | `/api/db/devices/:buttonId` | yes | Update device |
| DELETE | `/api/db/devices/:buttonId` | yes | Remove device |
| POST   | `/api/db/syncDB` | no | Legacy: returns the `stats` array for a `clientId` |
| POST   | `/api/getcondevices` | no | Legacy: returns online ESP/app socket counts |

### Groups

| Method | Path | Auth | Description |
| - | - | - | - |
| GET/POST/PATCH/DELETE | `/api/db/groups[/:id]` | yes | CRUD device groups (rooms) |

### Scenes

| Method | Path | Auth | Description |
| - | - | - | - |
| GET/POST/PATCH/DELETE | `/api/db/scenes[/:id]` | yes | CRUD scenes |
| POST | `/api/db/scenes/:id/run` | yes | Apply a scene to devices |

### Activity & notifications

| Method | Path | Auth | Description |
| - | - | - | - |
| GET/POST | `/api/activity` | yes | Read/append activity log |
| GET/POST | `/api/notifications` | yes | List/create notifications |
| PATCH | `/api/notifications/:id/read` | yes | Mark a notification as read |
| POST | `/api/notifications/read-all` | yes | Mark all as read |
| DELETE | `/api/notifications/:id` | yes | Delete a notification |

### Admin (requires `role: 'admin'`)

| Method | Path | Description |
| - | - | - |
| GET | `/api/auth/admin/users` | Paginated user list (search by `q`) |
| PATCH | `/api/auth/admin/users/:clientId/role` | Promote/demote a user |
| GET | `/api/auth/admin/stats` | Aggregate counts and online sockets |

### WebSocket

Connect with a JWT:

```
ws://host:3000?token=<jwt>
# or with header
Authorization: Bearer <jwt>
```

Send messages like:

```json
{ "targetId": "<otherClientId>", "payload": "..." }
{ "targetId": "<otherClientId>", "payload1": "FL=1&A=2#..." }
{ "targetId": "<otherClientId>", "addDevice": "1" }
{ "targetId": "<otherClientId>", "removeDevice": "1" }
```

Server helpers (in `Server/services/wsBroadcast.js`):

- `broadcastTo(clientId, payload)`
- `broadcastAll(payload)`
- `onlineCount()`

## Project layout

```
Server/
  config/      # env + db connection
  middleware/  # auth, rate limit, error, request logger, admin
  models/      # mongoose models (User, Device, Group, Scene, Notification, ActivityLog)
  routes/      # express routers
  services/    # auth, phone verification, websocket, devices, etc.
  sessions/    # express-session config
  utils/       # ApiError, asyncHandler, validate
```

## License

ISC (or your preferred license).
