const sql = require('mssql');

let pool;

function getConfigFromEnv() {
  return {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 1433),
    database: process.env.DB_NAME,
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: true,
      enableArithAbort: true
    },
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
    connectionTimeout: 15000,
    requestTimeout: 15000
  };
}

function translatePlaceholders(sqlText, params = []) {
  let idx = 0;
  const text = sqlText.replace(/\?/g, () => `@p${idx++}`);
  return { text, params };
}

async function connect() {
  if (pool && pool.connected) return pool;
  try {
    pool = new sql.ConnectionPool(getConfigFromEnv());
    await pool.connect();
    console.log('✅ MSSQL connected successfully');
    return pool;
  } catch (err) {
    console.error('❌ MSSQL connection error:', err);
    throw err;
  }
}

async function close() {
  if (pool) {
    try { await pool.close(); } catch (e) {}
    pool = null;
  }
}

async function _requestForParams(params = []) {
  if (!pool || !pool.connected) await connect();
  const p = pool.request();
  params.forEach((val, i) => p.input(`p${i}`, val));
  return p;
}

async function all(sqlText, params = []) {
  const { text } = translatePlaceholders(sqlText, params);
  const req = await _requestForParams(params);
  const result = await req.query(text);
  return result.recordset || [];
}

async function get(sqlText, params = []) {
  const rows = await all(sqlText, params);
  return rows[0] || null;
}

async function run(sqlText, params = []) {
  const trimmed = sqlText.trim();
  const isInsert = /^INSERT\s+/i.test(trimmed);

  if (isInsert) {
    const wrapped = `${sqlText}; SELECT SCOPE_IDENTITY() AS lastID;`;
    const { text } = translatePlaceholders(wrapped, params);
    const req = await _requestForParams(params);
    const result = await req.query(text);
    const lastSet = result.recordsets && result.recordsets[result.recordsets.length - 1];
    const lastID = lastSet && lastSet[0] ? lastSet[0].lastID : undefined;
    return { rowsAffected: result.rowsAffected, lastID };
  } else {
    const { text } = translatePlaceholders(sqlText, params);
    const req = await _requestForParams(params);
    const result = await req.query(text);
    return { rowsAffected: result.rowsAffected, recordset: result.recordset };
  }
}

module.exports = { connect, close, all, get, run, sql };