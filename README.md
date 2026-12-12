# Secure Connect and Communication Platform — Lab 4

**Course:** Web Dev III · **Unit:** 4 · **Runtime:** Node.js + Express

This project implements the requirements shown in the Lab 4 PDF: signup/login, bcrypt password hashing, JWT authentication, protected routes, role-based access control (RBAC), personal Notes CRUD, Socket.IO real-time chat, Node.js `EventEmitter`, dotenv configuration, and MongoDB persistence.

## 1. Requirements

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB Atlas connection string
- npm

No authentication starter kit or pre-built chat framework is used. Authentication middleware and chat event handling are written in this project. Socket.IO is used as specified in the assignment.

## 2. Install and run

1. Extract the ZIP and open this folder in VS Code.
2. Open a terminal in this folder and install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and edit the values:

   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017
   DB_NAME=secure_connect_lab
   JWT_SECRET=put_a_random_secret_here_with_at_least_32_characters
   JWT_EXPIRES_IN=1d
   ADMIN_USERNAME=admin
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=Use_A_Strong_Admin_Password_123!
   ```

   For MongoDB Atlas, replace `MONGODB_URI` with your Atlas connection string. Keep `.env` private and never upload it to GitHub.

4. Make sure MongoDB is running.
5. Start the API:

   ```bash
   npm start
   ```

   Server: `http://localhost:5000`

6. (Optional) Create/promote an admin account in another terminal:

   ```bash
   npm run create-admin
   ```

   The admin credentials come from the three `ADMIN_*` values in `.env`. Change the example password before running this command.

## 3. REST API endpoints

All request and response bodies use JSON.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/` | No | API information |
| GET | `/health` | No | Health check |
| POST | `/api/auth/signup` | No | Register a user |
| POST | `/api/auth/login` | No | Login and receive JWT |
| GET | `/api/auth/me` | Bearer JWT | Current user profile |
| POST | `/api/notes` | Bearer JWT | Create a personal note |
| GET | `/api/notes` | Bearer JWT | List only your notes |
| GET | `/api/notes/:id` | Bearer JWT | Read one of your notes |
| PUT | `/api/notes/:id` | Bearer JWT | Update one of your notes |
| DELETE | `/api/notes/:id` | Bearer JWT | Delete one of your notes |
| GET | `/api/admin/users` | Admin JWT | List users (password hashes excluded) |

### Signup

`POST http://localhost:5000/api/auth/signup`

```json
{
  "username": "victor",
  "email": "victor@example.com",
  "password": "StrongPass123"
}
```

Expected: `201 Created`. The response includes the new user's ID, username, email, and role. The password is never returned. Public signup always assigns the `user` role; a client cannot make itself an admin by sending `role: "admin"`.

### Login

`POST http://localhost:5000/api/auth/login`

```json
{
  "email": "victor@example.com",
  "password": "StrongPass123"
}
```

Expected: `200 OK` with a signed JWT in `token`. Copy this token for protected API calls.

### Protected Notes API

Set this header in Postman for every notes request:

```text
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

Without a token, the API responds with `401` and `{"message":"No token provided"}`. A valid token is required for all note operations.

Create note — `POST /api/notes`:

```json
{
  "title": "My First Note",
  "content": "This is my first note for Web Dev III."
}
```

List notes — `GET /api/notes`

Read one — `GET /api/notes/NOTE_ID`

Update — `PUT /api/notes/NOTE_ID`:

```json
{
  "title": "Updated Note Title",
  "content": "Updated note content."
}
```

Delete — `DELETE /api/notes/NOTE_ID`

**Ownership security:** users can only read, update, or delete notes whose `ownerId` matches their authenticated account. Guessing another user's note ID does not grant access.

## 4. Real-time chat (Socket.IO)

The Socket.IO server runs on the same port as Express. A client must authenticate with the JWT received from `/api/auth/login`.

Example browser/client code (install `socket.io-client` in a separate client project if needed):

```javascript
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  auth: { token: "YOUR_JWT_TOKEN" }
});

socket.on("connect", () => console.log("Connected:", socket.id));
socket.on("chat:system", (data) => console.log(data.message));
socket.on("chat:message", (data) => console.log(data.username, data.message));

// The connection automatically joins the general room.
socket.emit("chat:message", {
  room: "general",
  message: "Hello everyone!"
}, (result) => console.log("Send result:", result));

// Join a named room, then send messages to it.
socket.emit("chat:join", "web-dev", (result) => console.log(result));
socket.emit("chat:message", {
  room: "web-dev",
  message: "Testing the Web Dev room"
});
```

Events implemented:

- Client → server: `chat:join`, `chat:message`
- Server → client: `chat:system`, `chat:message`
- Socket handshake authentication: JWT in `auth.token`
- Messages are stored in MongoDB `messages` collection and broadcast to the selected room.

## 5. EventEmitter

`utils/appEvents.js` creates a Node.js `EventEmitter`. It logs these application events:

- `user:registered`
- `note:created`
- `note:updated`
- `note:deleted`
- `chat:message`

After signup, note operations, or a chat message, check the server terminal for `[EVENT]` log entries. This demonstrates event-driven application features independently of Socket.IO.

## 6. RBAC

Every normal signup creates a `user`. Run `npm run create-admin` to create/promote the admin account configured in `.env`. The route `GET /api/admin/users` requires a valid JWT and the `admin` role:

- Missing/invalid token → `401 Unauthorized`
- Valid user token → `403 Forbidden`
- Valid admin token → `200 OK`

## 7. Suggested Postman practical sequence

1. `POST /api/auth/signup` — create Victor.
2. `POST /api/auth/login` — login as Victor and copy the token.
3. `GET /api/notes` without Authorization — confirm `401`.
4. `POST /api/notes` with Victor's token — create a note.
5. `GET /api/notes` with Victor's token — confirm the note appears.
6. `PUT /api/notes/:id` — update the note.
7. `DELETE /api/notes/:id` — delete the note.
8. Create the admin using `npm run create-admin`, login as admin, and call `GET /api/admin/users`.
9. Connect two Socket.IO clients with valid JWTs and exchange messages in `general`.
10. Observe `[EVENT]` and `[SOCKET]` logs in the server terminal.

A sample Postman collection is included in `postman/Lab4.postman_collection.json`.

## 8. Project structure

```text
secure-connect-platform/
├── config/db.js
├── controllers/
│   ├── adminController.js
│   ├── authController.js
│   └── notesController.js
├── middleware/auth.js
├── postman/Lab4.postman_collection.json
├── routes/
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   └── noteRoutes.js
├── scripts/createAdmin.js
├── sockets/chatSocket.js
├── utils/
│   ├── appEvents.js
│   └── asyncHandler.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## 9. Security notes

- Passwords are hashed with bcrypt (12 salt rounds); plaintext passwords are not stored.
- JWT secret and database connection string are read from environment variables.
- JWTs are verified on protected REST routes and during Socket.IO handshakes.
- Public signup cannot assign privileged roles.
- Notes are scoped to the logged-in owner.
- User listing omits password hashes.
- Request body size is limited to 20 KB and inputs are validated.

For a classroom demonstration, this is a complete backend lab implementation. In a production deployment, also add HTTPS, rate limiting, refresh-token/revocation strategy, stricter CORS allowlists, monitoring, and automated tests.
