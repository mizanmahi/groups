import { createServer } from 'http';
import app from './app';
import connectMongoDB from './infra/db/mongodb';
import redis from './infra/redis/client';
import { initializeStorage } from './infra/storage/s3';
import { initializeWebSocket } from './ws/socketServer';

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectMongoDB();

    // Initialize storage
    await initializeStorage();

    // Create HTTP server
    const httpServer = createServer(app);

    // Initialize WebSocket
    initializeWebSocket(httpServer);

    // Start server
    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 WebSocket server ready`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      console.log('\n🛑 Shutting down gracefully...');
      
      httpServer.close(() => {
        console.log('✅ HTTP server closed');
      });

      await redis.quit();
      console.log('✅ Redis connection closed');

      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
