const sql = require('mssql');

const cfg = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '',
  server: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 1433),
  database: process.env.DB_NAME || 'master',
  options: {
    encrypt: (process.env.DB_ENCRYPT === 'true'),
    trustServerCertificate: true,
    enableArithAbort: true
  },
  pool: { max: 1, min: 0 },
  connectionTimeout: 15000,
  requestTimeout: 15000
};

(async () => {
  try {
    console.log('Attempting connection with config:', {
      server: cfg.server,
      port: cfg.port,
      database: cfg.database,
      user: cfg.user,
      encrypt: cfg.options.encrypt
    });
    const pool = await sql.connect(cfg);
    const res = await pool.request().query('SELECT @@SERVERNAME AS server, DB_NAME() AS db, 1 AS ok');
    console.log('Success:', res.recordset);
    await pool.close();
    process.exit(0);
  } catch (err) {
    console.error('Connection failed. err.message:', err.message || err);
    if (err.code) console.error('err.code:', err.code);
    if (err.originalError) console.error('err.originalError:', err.originalError);
    if (err.stack) console.error(err.stack);
    process.exit(1);
  }
})();