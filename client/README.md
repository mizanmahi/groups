# Group Service Client

Modern, real-time group chat application built with Next.js 14 and Socket.io.

## Features

- 🔐 **Authentication**: Secure login and registration
- 💬 **Real-time Messaging**: Instant message delivery via WebSocket
- 👥 **Group Management**: Create and join private groups
- ⚡ **Reactions**: React to messages with emojis
- 🎨 **Beautiful UI**: Glassmorphism design with dark mode
- 📱 **Responsive**: Works on all devices

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **State Management**: Zustand
- **Data Fetching**: React Query
- **Real-time**: Socket.io Client
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+
- Backend server running on `http://localhost:3001`

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_WS_URL=http://localhost:3001
```

## Project Structure

```
app/
├── groups/          # Groups pages
│   ├── page.tsx     # Groups list
│   └── [groupId]/   # Chat interface
├── login/           # Login page
├── register/        # Registration page
├── layout.tsx       # Root layout
└── globals.css      # Global styles

lib/
├── api/             # API client methods
└── socket.ts        # WebSocket client

store/
├── authStore.ts     # Authentication state
└── chatStore.ts     # Chat state
```

## Features in Detail

### Authentication
- JWT-based authentication
- Automatic token refresh
- Persistent login state

### Real-time Chat
- WebSocket connection with auto-reconnect
- Optimistic UI updates
- Typing indicators
- Message reactions

### UI/UX
- Glassmorphism design
- Smooth animations
- Gradient accents
- Dark mode by default

## Build for Production

```bash
npm run build
npm start
```

## License

MIT
