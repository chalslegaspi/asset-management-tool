// test.js
// Minimal, robust test for mssql (tedious) that supports named instance or host:port.
// Reads configuration from .env via dotenv.
//
// Expected .env variables:
// DB_SERVER (e.g. 127.0.0.1)
// DB_INSTANCE (optional, e.g. SQLEXPRESS) OR
// DB_PORT (optional, e.g. 1433)
// DB_USER
// DB_PASSWORD
// DB_DATABASE
// DB_ENCRYPT (true|false)
require('dotenv').config();
const sql = require('mssql');

const server = process.env.DB_SERVER || '127.0.0.1';
const instance = process.env.DB_INSTANCE;
const port = process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : undefined;
const user = process.env.DB_USER;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_DATABASE || 'mydb';
const encrypt = (process.env.DB_ENCRYPT || 'false').toLowerCase() === 'true';

const config = {
  server,
  authentication: {
    type: 'default',
    options: {
      userName: user,
      password: password
    }
  },
  options: {
    database,
    encrypt,
    // trustServerCertificate true is convenient for local/dev when not using proper TLS certs
    trustServerCertificate: true
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  },
  // overall connection timeout (ms)
  connectionTimeout: 30000,
  requestTimeout: 30000
};

// prefer instanceName if provided (named instance resolution uses SQL Browser)
if (instance) {
  config.options.instanceName = instance;
} else if (port) {
  // port is a top-level property in the mssql config
  config.port = port;
}

(async () => {
  console.log('Connecting with config:', {
    server: config.server,
    instanceName: config.options.instanceName,
    port: config.port,
    database: config.options.database,
    encrypt: config.options.encrypt,
    user: user ? '***' : undefined
  });

  let pool;
  try {
    pool = await sql.connect(config);
    const result = await pool.request().query('SELECT 1 AS ok');
    console.log('Connected, result:', result.recordset);
    await pool.close();
    process.exit(0);
  } catch (err) {
    // Provide helpful diagnostics
    console.error('Connection failed:', err && err.message ? err.message : err);
    if (err && err.originalError) {
      console.error('Original error:', err.originalError);
    }
    if (err && err.code) {
      console.error('Error code:', err.code);
    }
    if (pool && pool.close) {
      try { await pool.close(); } catch (_) {}
    }
    process.exit(1);
  }
})();