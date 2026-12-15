import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { rateLimiter } from './middleware/rateLimiter.js';

import stockRoutes from './routes/stocks.js';
import quoteRoutes from './routes/quotes.js';
import indexRoutes from './routes/indexes.js';
import newsRoutes from './routes/news.js';
import analysisRoutes from './routes/analysis.js';
import growthRoutes from './routes/growth.js';
import watchlistRoutes from './routes/watchlist.js';
import searchRoutes from './routes/search.js';
import syncRoutes from './routes/sync.js';
import healthRoutes from './routes/health.js';

import { initScheduler } from './jobs/scheduler.js';
import { prisma } from './config/db.js';
export { prisma };

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST'],
  },
});

// Make io accessible globally
app.set('io', io);

// Middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(morgan('combined', { stream: { write: (msg) => logger.http(msg.trim()) } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
// Serialize BigInt fields (Prisma/SQLite) safely in all JSON responses
app.use((_req, res, next) => {
  const origJson = res.json.bind(res);
  res.json = (body: any) => origJson(JSON.parse(JSON.stringify(body, (_k: string, v: any) => (typeof v === 'bigint' ? v.toString() : v))));
  next();
});
app.use(requestLogger);
app.use(rateLimiter);

// Health check
app.use('/api/health', healthRoutes);

// API Routes
app.use('/api/stocks', stockRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/indexes', indexRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/growth', growthRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/sync', syncRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', path: req.path });
});

// Error handler
app.use(errorHandler);

// Socket.io connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);
  
  socket.on('subscribe:stock', (symbol: string) => {
    socket.join(`stock:${symbol}`);
    logger.debug(`Client ${socket.id} subscribed to stock:${symbol}`);
  });
  
  socket.on('unsubscribe:stock', (symbol: string) => {
    socket.leave(`stock:${symbol}`);
  });
  
  socket.on('subscribe:watchlist', (watchlistId: string) => {
    socket.join(`watchlist:${watchlistId}`);
  });
  
  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Graceful shutdown
const shutdown = async () => {
  logger.info('Shutting down gracefully...');
  await prisma.$disconnect();
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('unhandledRejection', (reason) => { logger.error(`Unhandled rejection: ${reason instanceof Error ? reason.message : String(reason)}`); });
process.on('uncaughtException', (err) => { logger.error(`Uncaught exception: ${err.message}`); });

// Start server
httpServer.listen(config.port, () => {
  logger.info(`🚀 StockAI Backend running on port ${config.port}`);
  logger.info(`Environment: ${config.nodeEnv}`);
  
  // Initialize scheduler
  initScheduler();
});

export { app, io };