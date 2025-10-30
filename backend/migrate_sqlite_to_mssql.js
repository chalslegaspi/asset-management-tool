/**
 * Idempotent migration script:
 * - Reads table list from SQLite (backend/assets_test.db)
 * - For each table, maps SQLite column types to simple T-SQL types
 * - Creates table in target MSSQL database (IF NOT EXISTS)
 * - Copies rows in batches
 *
 * Usage:
 *   1) ensure backend/.env is configured (copy .env.example)
 *   2) cd backend && npm install mssql sqlite3 dotenv
 *   3) node migrate_sqlite_to_mssql.js
 */
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const sqlite3 = require('sqlite3').verbose();
const { sql, getPool } = require('./db/mssql');

const SQLITE_PATH = process.env.SQLITE_DB_PATH || path.join(__dirname, 'assets_test.db');
if (!fs.existsSync(SQLITE_PATH)) {
  console.error('SQLite DB not found at', SQLITE_PATH);
  process.exit(2);
}

function mapSqliteTypeToMssql(declaredType, colName, isPK) {
  if (!declaredType) declaredType = '';
  declaredType = declaredType.toUpperCase();
  if (isPK && declaredType.includes('INT')) {
    // we'll create identity for primary integer id
    return 'INT';
  }
  if (declaredType.includes('INT')) return 'INT';
  if (declaredType.includes('CHAR') || declaredType.includes('CLOB') || declaredType.includes('TEXT')) return 'NVARCHAR(MAX)';
  if (declaredType.includes('BLOB')) return 'VARBINARY(MAX)';
  if (declaredType.includes('REAL') || declaredType.includes('FLOA') || declaredType.includes('DOUB')) return 'FLOAT';
  if (declaredType.includes('DATE') || declaredType.includes('TIME')) return 'DATETIME2';
  // fallback
  return 'NVARCHAR(MAX)';
}

function toIdentifier(name) {
  // simple quoting for identifiers
  return `[${name.replace(']', ']]')}]`;
}

async function createTargetTable(pool, tableName, columns) {
  // Determine if there is an integer PK column (autoincrement in sqlite)
  let pkCol = columns.find(c => c.pk);
  let colDefs = columns.map(c => {
    const mtype = mapSqliteTypeToMssql(c.type, c.name, c.pk);
    if (c.pk && mtype === 'INT') {
      // create identity primary key
      return `${toIdentifier(c.name)} INT IDENTITY(1,1) PRIMARY KEY`;
    }
    const nullable = c.notnull ? 'NOT NULL' : 'NULL';
    return `${toIdentifier(c.name)} ${mtype} ${nullable}`;
  }).join(',\n  ');

  const createStmt = `IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'${tableName}') AND type in (N'U'))\nBEGIN\n  CREATE TABLE ${toIdentifier(tableName)} (\n  ${colDefs}\n  );\nEND`;

  await pool.request().query(createStmt);
}

async function copyTableData(pool, sqliteDb, tableName, columns) {
  return new Promise((resolve, reject) => {
    const colNames = columns.map(c => c.name);
    // If target has an IDENTITY PK we should skip inserting that column
    const pkCol = columns.find(c => c.pk && c.type && c.type.toUpperCase().includes('INT'));
    const insertCols = pkCol ? colNames.filter(n => n !== pkCol.name) : colNames;

    const placeholders = insertCols.map((_, i) => `@p${i}`).join(', ');
    const insertSql = `INSERT INTO ${toIdentifier(tableName)} (${insertCols.map(toIdentifier).join(', ')}) VALUES (${placeholders})`;

    const batchSize = 200;
    let offset = 0;
    let total = 0;
    sqliteDb.serialize(async () => {
      sqliteDb.all(`SELECT COUNT(1) AS cnt FROM ${tableName}`, async (err, row) => {
        if (err) return reject(err);
        const count = row[0].cnt || 0;
        if (count === 0) return resolve({ transferred: 0 });
        // stream rows in batches using LIMIT/OFFSET
        while (offset < count) {
          // eslint-disable-next-line no-await-in-loop
          const rows = await new Promise((res, rej) => {
            sqliteDb.all(`SELECT * FROM ${tableName} LIMIT ${batchSize} OFFSET ${offset}`, (e, r) => {
              if (e) return rej(e);
              res(r || []);
            });
          });
          if (!rows.length) break;
          const tx = pool.transaction();
          try {
            // eslint-disable-next-line no-await-in-loop
            await tx.begin();
            const req = tx.request();
            for (const row of rows) {
              // prepare request for this row
              const r = tx.request();
              insertCols.forEach((c, i) => {
                r.input(`p${i}`, row[c]);
              });
              // eslint-disable-next-line no-await-in-loop
              await r.query(insertSql);
            }
            // eslint-disable-next-line no-await-in-loop
            await tx.commit();
            total += rows.length;
            offset += rows.length;
            console.log(`Copied ${total}/${count} rows for table ${tableName}`);
          } catch (ex) {
            try { await tx.rollback(); } catch (_) {}
            return reject(ex);
          }
        }
        resolve({ transferred: total });
      });
    });
  });
}

(async function main() {
  console.log('Opening SQLite DB:', SQLITE_PATH);
  const sqliteDb = new sqlite3.Database(SQLITE_PATH, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
      console.error('Failed to open sqlite:', err);
      process.exit(3);
    }
  });

  try {
    const pool = await getPool();

    // Get user tables from sqlite
    const tables = await new Promise((res, rej) => {
      sqliteDb.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'", (err, rows) => {
        if (err) return rej(err);
        res(rows.map(r => r.name));
      });
    });

    console.log('Found sqlite tables:', tables);

    for (const t of tables) {
      // read schema
      const cols = await new Promise((res, rej) => {
        sqliteDb.all(`PRAGMA table_info(${t})`, (err, rows) => {
          if (err) return rej(err);
          // rows: cid, name, type, notnull, dflt_value, pk
          res(rows.map(r => ({ cid: r.cid, name: r.name, type: r.type || '', notnull: r.notnull, dflt_value: r.dflt_value, pk: r.pk })));
        });
      });

      console.log(`Preparing table ${t} with ${cols.length} columns`);
      await createTargetTable(pool, t, cols);

      // copy data
      const result = await copyTableData(pool, sqliteDb, t, cols);
      console.log(`Finished copying table ${t}: transferred ${result.transferred}`);
    }

    console.log('Migration complete.');
    await pool.close();
    sqliteDb.close();
  } catch (err) {
    console.error('Migration error', err);
    process.exit(4);
  }
})();