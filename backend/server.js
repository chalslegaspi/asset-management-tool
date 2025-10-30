require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db/mssql');
const authRouter = require('./routes/auth');

const app = express();
const FRONTEND_ORIGIN = 'http://localhost:4200';
const PORT = process.env.PORT || 5000;

const originalUse = app.use.bind(app);
app.use = (...args) => {
  console.log('→ app.use called with:', args[0]);
  return originalUse(...args);
};

app.use(express.json());
app.use(cors({
  origin: FRONTEND_ORIGIN,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.options(/.*/, cors({ origin: FRONTEND_ORIGIN, credentials: true }));

app.use((req, res, next) => {
  console.log('[REQ]', new Date().toISOString(), req.method, req.path, 'Origin:', req.headers.origin);
  next();
});

app.use('/api', authRouter);

async function start() {
  try {
    await db.connect();
    console.log('Database pool connected.');
    const server = app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT} (env: ${process.env.NODE_ENV || 'development'})`);
    });

    const shutdown = async (exitCode = 0) => {
      console.log('Shutting down server...');
      try {
        server.close(() => console.log('HTTP server closed.'));
        await db.close();
        console.log('Database pool closed.');
      } catch (err) {
        console.error('Error during shutdown:', err);
      } finally {
        process.exit(exitCode);
      }
    };

    process.on('SIGINT', () => shutdown(0));
    process.on('SIGTERM', () => shutdown(0));
    process.on('uncaughtException', (err) => {
      console.error('uncaughtException:', err);
      shutdown(1);
    });
    process.on('unhandledRejection', (reason) => {
      console.error('unhandledRejection:', reason);
      shutdown(1);
    });
  } catch (err) {
    console.error('Failed to start app — DB connection error:', err);
    try { await db.close(); } catch (e) {}
    process.exit(1);
  }
}

start();
