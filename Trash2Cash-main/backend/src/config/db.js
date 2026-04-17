import dotenv from 'dotenv';
import tediousSql from 'mssql';
import windowsSql from 'mssql/msnodesqlv8.js';

dotenv.config();

const isWindowsAuth = process.env.DB_AUTH === 'windows';
const odbcDriver = process.env.DB_ODBC_DRIVER || 'ODBC Driver 17 for SQL Server';
const sql = isWindowsAuth ? windowsSql : tediousSql;

const config = isWindowsAuth
  ? {
      connectionString:
        `Driver={${odbcDriver}};` +
        `Server=${process.env.DB_SERVER || 'localhost'};` +
        `Database=${process.env.DB_DATABASE || 'Trash2Cash'};` +
        'Trusted_Connection=Yes;' +
        'TrustServerCertificate=Yes;',
      options: {
        trustedConnection: true
      },
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
      }
    }
  : {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      server: process.env.DB_SERVER || 'localhost',
      database: process.env.DB_DATABASE || 'Trash2Cash',
      port: Number(process.env.DB_PORT || 1433),
      options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false'
      },
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
      }
    };

let pool;

export async function getPool() {
  if (!pool || pool.connected === false) {
    pool = await sql.connect(config);
  }
  return pool;
}

export { sql };
