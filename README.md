# Group Service

A private, invite-only group collaboration microservice with real-time messaging, file sharing, and moderation capabilities.

## Features

- 🔐 **Authentication**: Built-in user registration and JWT-based authentication
- 👥 **Groups**: Create and manage private groups
- 💬 **Real-time Messaging**: WebSocket-powered instant messaging
- 📎 **File Sharing**: Upload images and documents with automatic thumbnail generation
- 👮 **Moderation**: Ban users, manage roles (Owner/Admin/Member)
- 📝 **Audit Logging**: Complete audit trail of all actions
- ⚡ **Reactions**: React to messages with emojis
- 📌 **Pin Messages**: Pin important messages in groups
- ✏️ **Message Editing**: Edit and delete your own messages

## Tech Stack

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Real-time**: Socket.io
- **Databases**: 
  - PostgreSQL (via Prisma) - Core relational data
  - MongoDB (via Mongoose) - Message streams
  - Redis - Caching layer
- **Storage**: MinIO (S3-compatible)
- **Authentication**: JWT with refresh tokens

## Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose (for databases)

## Quick Start

### 1. Start Database Services

```bash
docker-compose up -d
```

This starts PostgreSQL, MongoDB, Redis, and MinIO.

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment

```bash
cp .env.example .env
```

Edit `.env` and update the JWT secrets.

### 4. Run Database Migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. Start Development Server

```bash
npm run dev
```

The server will start on `http://localhost:3001`.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Groups
- `POST /api/groups` - Create group
- `GET /api/groups` - Get user's groups
- `GET /api/groups/:groupId` - Get group details
- `PATCH /api/groups/:groupId` - Update group (admin)
- `DELETE /api/groups/:groupId` - Delete group (owner)

### Members
- `POST /api/groups/:groupId/invites` - Create invite (admin)
- `POST /api/invites/accept` - Accept invite
- `GET /api/groups/:groupId/members` - List members
- `PATCH /api/groups/:groupId/members/:userId/role` - Update role (admin)
- `DELETE /api/groups/:groupId/members/:userId` - Remove member (admin)

### Messages
- `GET /api/groups/:groupId/messages` - Get message history
- `PATCH /api/messages/:messageId` - Edit message
- `DELETE /api/messages/:messageId` - Delete message
- `POST /api/messages/:messageId/reactions` - Add reaction
- `DELETE /api/messages/:messageId/reactions/:emoji` - Remove reaction
- `POST /api/groups/:groupId/pin/:messageId` - Pin message (admin)
- `DELETE /api/groups/:groupId/pin` - Unpin message (admin)

### Files
- `POST /api/groups/:groupId/files` - Upload file
- `GET /api/files/:messageId/download` - Get download URL
- `GET /api/files/:messageId/thumbnail` - Get thumbnail URL
- `DELETE /api/files/:messageId` - Delete file

### Moderation
- `POST /api/groups/:groupId/bans/:userId` - Ban user (admin)
- `DELETE /api/groups/:groupId/bans/:userId` - Unban user (admin)
- `GET /api/groups/:groupId/bans` - List banned users (admin)

## WebSocket Events

### Client → Server
- `join-group` - Join a group room
- `leave-group` - Leave a group room
- `send-message` - Send a message
- `add-reaction` - Add reaction to message
- `remove-reaction` - Remove reaction
- `typing` - Send typing indicator

### Server → Client
- `new-message` - New message received
- `reaction-added` - Reaction added to message
- `reaction-removed` - Reaction removed
- `user-typing` - User typing indicator
- `error` - Error occurred

## Project Structure

```
src/
├── infra/           # Infrastructure (DB, Redis, Storage)
├── middlewares/     # Express middlewares
├── modules/         # Feature modules
│   ├── auth/
│   ├── groups/
│   ├── members/
│   ├── messages/
│   ├── files/
│   ├── moderation/
│   └── audit/
├── utils/           # Utilities (permissions)
├── ws/              # WebSocket server
├── app.ts           # Express app
└── server.ts        # Server entry point
```

## Development

```bash
# Run in development mode with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Open Prisma Studio (database GUI)
npm run prisma:studio
```

## License

MIT
