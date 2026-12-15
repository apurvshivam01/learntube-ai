import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import apiRoutes from './routes/api.js';
import { db, initDB } from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// CORS setup
const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:5174',
  'http://localhost:5173',
  'http://localhost:3000',
  ...envOrigins,
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      if (
        process.env.ALLOW_VERCEL_PREVIEWS === 'true' &&
        /^https:\/\/learntube-ai[a-z0-9-]*\.vercel\.app$/i.test(normalizedOrigin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Blocked by CORS policy: origin ${origin} not allowed`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Root service info & health alias
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'LearnTube AI API Server',
    health: '/api/health',
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'LearnTube AI API Server',
    version: '1.0.0',
    storage: db.getStorageInfo(),
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api', apiRoutes);

// Fallback error handler
app.use((err, req, res, next) => {
  console.error('[LearnTube Server Error]', err.stack || err.message);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const startServer = async () => {
  await initDB();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`  🎓 LearnTube AI API Server Started`);
    console.log(`  🌐 Port: ${PORT}`);
    console.log(`  💾 Storage: ${db.getStorageInfo()}`);
    console.log(`  🔗 Endpoint: http://localhost:${PORT}/api/health`);
    console.log(`====================================================`);
  });
};

startServer();
