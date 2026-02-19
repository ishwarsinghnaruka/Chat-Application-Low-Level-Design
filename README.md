# Chat Application — Low Level Design

This is a TypeScript implementation of a multi-user chat system, built to practice and demonstrate low level design (LLD) skills. It is **not** a fully functional server — there is no real HTTP server, no database, and no WebSocket layer. The goal here is clean architecture, proper OOP, and well-thought-out authorization logic.

---

## Why I built this

I wanted a realistic system to practice:

- Designing entities with encapsulated behavior (not just data bags)
- Separating authentication from authorization
- Centralizing permission logic instead of scattering checks everywhere
- Applying SOLID principles in a domain that actually benefits from them
- Structuring a layered architecture that could realistically scale to a real backend

---

## Architecture

```
Controller  →  Service  →  Repository  →  In-Memory Store
```

- **Controller** — handles request/response mapping and authentication
- **Service** — where all business logic and authorization lives
- **Repository** — data access behind interfaces (swappable with a real DB)
- **Entities** — encapsulate their own state and simple behavioral checks

---

## Project Structure

```
src/
├── enums.ts
├── exceptions.ts
├── entities/
│   ├── User.ts
│   ├── Channel.ts
│   ├── ChannelMembership.ts
│   └── Message.ts
├── repositories/
│   ├── interfaces.ts
│   └── implementations.ts
├── services/
│   ├── PermissionChecker.ts
│   ├── AuthService.ts
│   └── ChatService.ts
├── controllers/
│   └── ChatController.ts
├── types/
│   └── dto.ts
└── index.ts
```

---

## Features

| Feature                                      | Status      |
| -------------------------------------------- | ----------- |
| User registration and login                  | done        |
| Token-based authentication                   | done        |
| Channel creation, update, deletion           | done        |
| Channel types (TEXT, VOICE, ANNOUNCEMENT)    | done        |
| Channel visibility (PUBLIC, PRIVATE, SECRET) | done        |
| Join, leave, invite, kick members            | done        |
| Channel roles (OWNER, ADMIN, MEMBER)         | done        |
| Role assignment and ownership transfer       | done        |
| Send, edit, delete messages                  | done        |
| Soft delete for audit safety                 | done        |
| Announcement channels (admin-post only)      | done        |
| Row-level data isolation                     | done        |
| Direct Messages                              | coming soon |

---

## SOLID Principles

**Single Responsibility** — each class has one job. `AuthService` handles tokens, `PermissionChecker` handles authorization, `ChatService` handles business logic. None of them bleed into each other.

**Open/Closed** — `PermissionChecker` can have new rules added without touching the service layer.

**Liskov Substitution** — the in-memory repositories implement interfaces. Swapping them for a PostgreSQL or MongoDB implementation requires zero changes to the service layer.

**Interface Segregation** — repository interfaces expose only what their consumers need.

**Dependency Inversion** — `ChatService` depends on `IUserRepository`, not `InMemoryUserRepository`.

---

## Authorization Design

All permission checks go through `PermissionChecker`. The service never makes ad-hoc authorization decisions inline — it always delegates to the checker. This keeps rules consistent and easy to audit.

Example — who can delete a message:

```typescript
canDeleteMessage(user, message, channel, membership): boolean {
  return (
    message.isOwnedBy(user.getUserId()) ||      // the author
    channel.isOwner(user.getUserId()) ||          // channel owner
    (membership !== null && membership.canModerate()) || // channel admin
    user.isAdmin()                                // global admin
  );
}
```

Guard clause pattern is used throughout — check permission first, then act:

```typescript
if (!this.permissionChecker.canDeleteMessage(...)) {
  throw new AuthorizationException("You don't have permission to delete this message");
}
message.markAsDeleted();
```

---

## Running it

```bash
npm install
npm run dev
```

`index.ts` runs a demo that exercises the entire feature set — channels, membership, roles, messages, visibility rules, and permission enforcement — and prints results with simulated HTTP status codes.

---

## Stack

- TypeScript (strict mode)
- Node.js
- In-memory Map-based storage
- No frameworks

---

## What's not here (intentionally)

- No Express, Fastify, or any HTTP framework
- No real database
- No WebSockets or real-time events
- No JWT (token store is a plain Map for simplicity)
- No tests (may add later)

This is purely a design exercise. The same service and entity layer could be wired into a real Express app or NestJS project without modification — that's the point of the architecture.
