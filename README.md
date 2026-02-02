# Group Service

A full-stack, private, invite-only group collaboration platform with real-time messaging, file sharing, and comprehensive moderation capabilities. Built with modern web technologies and microservices architecture.

## 🌟 Features

### Core Functionality
- 🔐 **Secure Authentication**: JWT-based auth with refresh tokens and automatic token rotation
- 👥 **Private Groups**: Create and manage invite-only groups with role-based access
- 💬 **Real-time Messaging**: WebSocket-powered instant messaging with typing indicators
- 🔗 **Invite System**: Generate time-limited invite links with automatic expiration
- 📎 **File Sharing**: Upload images and documents with automatic thumbnail generation
- 👮 **Advanced Moderation**: Ban management, role control (Owner/Admin/Member)
- 📝 **Complete Audit Trail**: Track all actions with detailed logging
- ⚡ **Message Reactions**: React to messages with emojis
- 📌 **Pinned Messages**: Pin important messages per group
- ✏️ **Message Management**: Edit and delete your own messages
- 🎨 **Modern UI**: Beautiful gradient-based dark theme with glass morphism

## 🛠 Tech Stack

### Frontend (Next.js 14)
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS with custom animations
- **State Management**: Zustand with persistence
- **Data Fetching**: TanStack Query (React Query)
- **Real-time**: Socket.IO Client
- **HTTP Client**: Axios with interceptors
- **Date Handling**: date-fns
- **Icons**: Lucide React

### Backend (Node.js)
- **Runtime**: Node.js 20+ with TypeScript
- **Framework**: Express.js
- **Real-time**: Socket.IO Server
- **Validation**: Zod schemas
- **Authentication**: JWT (jsonwebtoken)
- **File Upload**: Multer

### Databases & Storage
- **PostgreSQL**: Core relational data (users, groups, members, invites, bans)
  - ORM: Prisma
  - Features: Relations, transactions, migrations
- **MongoDB**: Message streams and chat history
  - ODM: Mongoose
  - Features: Fast writes, flexible schema
- **Redis**: Caching layer for permissions and sessions
  - Features: TTL-based cache, pub/sub ready
- **MinIO**: S3-compatible object storage for files
  - Features: Image thumbnails, document storage

### Infrastructure
- **Container Orchestration**: Docker Compose
- **Development Tools**: Nodemon, tsx

## 🏗 Architecture & Flow

### Authentication Flow
```
1. User registers → JWT tokens generated → Stored in localStorage
2. Access token (15min) used for API requests
3. Refresh token (7d) used to get new access tokens
4. Axios interceptor auto-refreshes expired tokens
5. WebSocket authenticated via token in handshake
```

### Message Flow
```
1. User types message → Client validates input
2. Message sent via WebSocket (send-message event)
3. Server validates permissions (must be member)
4. Message saved to MongoDB with metadata
5. Server broadcasts to group room (group:${groupId})
6. All connected clients receive via new-message event
7. UI updates with optimistic rendering
```

### Invite System Flow
```
1. Admin clicks invite button → API creates unique token
2. Token stored in PostgreSQL with expiration (24h default)
3. Invite link copied to clipboard
4. Recipient opens link → /invite/[token] page
5. System validates: not expired, not used, user not banned
6. User added as MEMBER → Invite marked as used
7. Auto-redirect to group chat
```

### File Upload Flow
```
1. User selects file → Client validates size/type
2. File sent to /api/groups/:id/files via multipart/form-data
3. Server processes with Multer middleware
4. File uploaded to MinIO bucket
5. Thumbnail generated for images (Sharp)
6. Metadata saved to MongoDB message
7. Download/thumbnail URLs generated on-demand
```

## 📋 Prerequisites

- **Node.js**: 18+ (recommended: 20+)
- **npm**: 9+ or **yarn**: 1.22+
- **Docker**: 20+ with Docker Compose
- **Git**: For version control

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd groups
```

### 2. Start Database Services
```bash
docker-compose up -d
```

This starts:
- PostgreSQL on port 5432
- MongoDB on port 27017
- MinIO on ports 9000 (API) and 9001 (Console)

### 3. Install Backend Dependencies
```bash
npm install
```

### 4. Set Up Backend Environment
```bash
cp .env.example .env
```

**Important**: Update these values in `.env`:
```env
JWT_SECRET=your-secure-random-secret-here
REFRESH_TOKEN_SECRET=another-secure-random-secret-here
```

### 5. Run Database Migrations
```bash
npm run prisma:generate
npm run prisma:migrate
```

### 6. Install Frontend Dependencies
```bash
cd client
npm install
```

### 7. Set Up Frontend Environment
```bash
# In client directory
echo "NEXT_PUBLIC_WS_URL=http://localhost:3001" > .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:3001/api" >> .env.local
```

### 8. Start Development Servers

**Terminal 1 - Backend:**
```bash
npm run dev
```
Server runs on http://localhost:3001

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```
Client runs on http://localhost:3000

### 9. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api
- **MinIO Console**: http://localhost:9001 (minioadmin / minioadmin)
- **Prisma Studio**: `npm run prisma:studio`

## 📚 API Endpoints

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | ❌ |
| POST | `/api/auth/login` | Login | ❌ |
| POST | `/api/auth/refresh` | Refresh access token | ❌ |
| POST | `/api/auth/logout` | Logout | ✅ |
| GET | `/api/auth/me` | Get current user | ✅ |

### Groups
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| POST | `/api/groups` | Create group | ✅ | - |
| GET | `/api/groups` | Get user's groups | ✅ | - |
| GET | `/api/groups/:groupId` | Get group details | ✅ | Member |
| PATCH | `/api/groups/:groupId` | Update group | ✅ | Admin |
| DELETE | `/api/groups/:groupId` | Delete group | ✅ | Owner |

### Members & Invites
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| POST | `/api/members/groups/:groupId/invites` | Create invite | ✅ | Admin |
| POST | `/api/members/invites/accept` | Accept invite | ✅ | - |
| GET | `/api/members/groups/:groupId/members` | List members | ✅ | Member |
| PATCH | `/api/members/groups/:groupId/members/:userId/role` | Update role | ✅ | Admin |
| DELETE | `/api/members/groups/:groupId/members/:userId` | Remove member | ✅ | Admin |

### Messages
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| GET | `/api/messages/groups/:groupId/messages` | Get history | ✅ | Member |
| PATCH | `/api/messages/:messageId` | Edit message | ✅ | Author |
| DELETE | `/api/messages/:messageId` | Delete message | ✅ | Author/Admin |
| POST | `/api/messages/:messageId/reactions` | Add reaction | ✅ | Member |
| DELETE | `/api/messages/:messageId/reactions/:emoji` | Remove reaction | ✅ | Member |
| POST | `/api/messages/groups/:groupId/pin/:messageId` | Pin message | ✅ | Admin |
| DELETE | `/api/messages/groups/:groupId/pin` | Unpin message | ✅ | Admin |

### Files
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| POST | `/api/files/groups/:groupId/files` | Upload file | ✅ | Member |
| GET | `/api/files/:messageId/download` | Get download URL | ✅ | Member |
| GET | `/api/files/:messageId/thumbnail` | Get thumbnail | ✅ | Member |
| DELETE | `/api/files/:messageId` | Delete file | ✅ | Author/Admin |

### Moderation
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| POST | `/api/moderation/groups/:groupId/bans/:userId` | Ban user | ✅ | Admin |
| DELETE | `/api/moderation/groups/:groupId/bans/:userId` | Unban user | ✅ | Admin |
| GET | `/api/moderation/groups/:groupId/bans` | List bans | ✅ | Admin |

## 🔌 WebSocket Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join-group` | `groupId: string` | Join a group room |
| `leave-group` | `groupId: string` | Leave a group room |
| `send-message` | `{ groupId, content }` | Send a message |
| `add-reaction` | `{ messageId, groupId, emoji }` | Add reaction |
| `remove-reaction` | `{ messageId, groupId, emoji }` | Remove reaction |
| `typing` | `{ groupId, isTyping }` | Typing indicator |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `new-message` | `Message` | New message received |
| `reaction-added` | `{ messageId, emoji, userId, reactions }` | Reaction added |
| `reaction-removed` | `{ messageId, emoji, userId, reactions }` | Reaction removed |
| `user-typing` | `{ userId, isTyping }` | User typing |
| `error` | `{ message }` | Error occurred |

## 📁 Project Structure

```
groups/
├── client/                    # Next.js frontend
│   ├── app/                   # App router pages
│   │   ├── groups/           # Group listing & chat
│   │   ├── invite/           # Invite acceptance
│   │   ├── login/            # Login page
│   │   ├── register/         # Registration
│   │   └── layout.tsx        # Root layout
│   ├── lib/                   # Utilities
│   │   ├── api/              # API clients
│   │   └── socket.ts         # WebSocket client
│   └── store/                 # Zustand stores
│
├── src/                       # Backend source
│   ├── infra/                # Infrastructure
│   │   ├── db/               # Database clients
│   │   ├── redis/            # Redis client
│   │   └── storage/          # MinIO/S3 client
│   ├── middlewares/          # Express middlewares
│   │   ├── auth.ts           # JWT verification
│   │   └── errorHandler.ts  # Global error handler
│   ├── modules/              # Feature modules
│   │   ├── auth/             # Authentication
│   │   ├── groups/           # Group management
│   │   ├── members/          # Member & invite management
│   │   ├── messages/         # Messaging
│   │   ├── files/            # File upload/download
│   │   ├── moderation/       # Bans & moderation
│   │   └── audit/            # Audit logging
│   ├── utils/                # Utilities
│   │   └── permissions.ts    # Permission helpers
│   ├── ws/                   # WebSocket
│   │   └── socketServer.ts   # Socket.IO setup
│   ├── app.ts                # Express app
│   └── server.ts             # Entry point
│
├── prisma/                    # Prisma schema & migrations
├── docker-compose.yml         # Docker services
└── package.json              # Dependencies
```

## 🔧 Development

### Run Backend
```bash
npm run dev          # Development with hot reload
npm run build        # Build for production
npm start            # Start production server
```

### Run Frontend
```bash
cd client
npm run dev          # Development server
npm run build        # Build for production
npm start            # Start production server
```

### Database Tools
```bash
npm run prisma:studio       # Open Prisma Studio GUI
npm run prisma:migrate      # Run migrations
npm run prisma:generate     # Generate Prisma Client
```

## 🔒 Security Features

- ✅ JWT-based authentication with refresh tokens
- ✅ Password hashing with bcrypt
- ✅ CORS protection
- ✅ Request validation with Zod
- ✅ Role-based access control (RBAC)
- ✅ Permission checks on all operations
- ✅ WebSocket authentication
- ✅ Secure file upload validation
- ✅ SQL injection protection (Prisma)
- ✅ XSS protection (input sanitization)

## 🎯 Key Design Decisions

1. **Multi-Database Approach**: PostgreSQL for relational data, MongoDB for messages (optimized for writes)
2. **Redis Caching**: Reduces database load for permission checks
3. **Socket.IO Rooms**: Efficient message broadcasting per group
4. **JWT Refresh Pattern**: Balance security and UX
5. **Prisma Transactions**: Ensure data consistency
6. **MinIO Storage**: Self-hosted, S3-compatible object storage
7. **Zustand State**: Lightweight, persistent client state
8. **Server-Side Validation**: Never trust client input

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! Please read the contributing guidelines first.

## 📧 Support

For issues or questions, please open a GitHub issue.
