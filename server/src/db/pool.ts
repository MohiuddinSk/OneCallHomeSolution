import { createPool, type Pool as MySqlPool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { env } from '../config/env.js';

export type DbDialect = 'postgres' | 'mysql';
export type SqlStatement = string | { postgres: string; mysql: string };
export type DatabaseRow = QueryResultRow | RowDataPacket;
export type MySqlOperation = string;

export function sql(postgres: string, mysql: string): SqlStatement {
  // String-like so existing narrow test doubles can inspect SQL; drivers select
  // the explicit dialect form below rather than translating SQL text.
  return Object.assign(new globalThis.String(postgres), { postgres, mysql }) as unknown as SqlStatement;
}

function resolve(statement: SqlStatement, dialect: DbDialect) {
  return typeof statement === 'string' ? statement : statement[dialect];
}

function commandType(text: string) {
  return text.trim().split(/\s+/, 1)[0]?.toUpperCase() || 'UNKNOWN';
}

function reportUnsupportedPreparedStatement(operation: MySqlOperation | undefined, protocol: 'query' | 'execute', text: string, error: unknown) {
  if (!operation || !(error instanceof Error) || !('code' in error) || error.code !== 'ER_UNSUPPORTED_PS') return;
  console.error('MySQL operation failed', { operation, protocol, command: commandType(text), code: 'ER_UNSUPPORTED_PS' });
}

export interface DatabaseClient {
  readonly dialect: DbDialect;
  query<Row extends DatabaseRow = DatabaseRow>(text: SqlStatement, values?: readonly unknown[], operation?: MySqlOperation): Promise<{ rows: Row[]; rowCount: number | null }>;
}

export interface TransactionClient extends DatabaseClient {
  command(text: string, operation?: MySqlOperation): Promise<void>;
  release(): void;
}

export interface Database extends DatabaseClient {
  connect(): Promise<TransactionClient>;
  end(): Promise<void>;
}

async function mysqlCommand(connection: PoolConnection, text: string, operation: MySqlOperation) {
  try { await connection.query(text); }
  catch (error) { reportUnsupportedPreparedStatement(operation, 'query', text, error); throw error; }
}

async function configureMySqlConnection(connection: PoolConnection) {
  await mysqlCommand(connection, "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci", 'seed-session-charset');
  await mysqlCommand(connection, "SET time_zone = '+00:00'", 'seed-session-timezone');
  try { await mysqlCommand(connection, "SET SESSION sql_mode = CONCAT_WS(',', @@SESSION.sql_mode, 'STRICT_TRANS_TABLES')", 'seed-session-strict-mode'); }
  catch { /* Managed MySQL may restrict sql_mode changes; the schema still supplies supported constraints. */ }
}

function postgresDatabase(): Database {
  const pool = new Pool({ connectionString: env.DATABASE_URL!, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 });
  let closing: Promise<void> | undefined;
  const wrap = (client: Pool | PoolClient): DatabaseClient => ({
    dialect: 'postgres',
    async query<Row extends DatabaseRow = DatabaseRow>(text: SqlStatement, values?: readonly unknown[]) {
      const result = await client.query(resolve(text, 'postgres'), values as unknown[] | undefined);
      return { rows: result.rows as Row[], rowCount: result.rowCount };
    }
  });
  return {
    ...wrap(pool),
    async connect() { const client = await pool.connect(); return { ...wrap(client), command: async (text) => { await client.query(text); }, release: () => client.release() }; },
    end: () => closing ??= pool.end()
  };
}

export function createMySqlDatabase(pool: MySqlPool): Database {
  let closing: Promise<void> | undefined;
  const wrap = (connection: PoolConnection): TransactionClient => ({
    dialect: 'mysql',
    async query<Row extends DatabaseRow = DatabaseRow>(text: SqlStatement, values?: readonly unknown[], operation?: MySqlOperation) {
      const statement = resolve(text, 'mysql');
      let result: Awaited<ReturnType<PoolConnection['execute']>>[0];
      try { [result] = await connection.execute(statement, values as never); }
      catch (error) { reportUnsupportedPreparedStatement(operation, 'execute', statement, error); throw error; }
      if (Array.isArray(result)) return { rows: result as Row[], rowCount: result.length };
      return { rows: [], rowCount: (result as ResultSetHeader).affectedRows };
    },
    async command(text: string, operation?: MySqlOperation) {
      try { await connection.query(text); }
      catch (error) { reportUnsupportedPreparedStatement(operation, 'query', text, error); throw error; }
    },
    release: () => connection.release()
  });
  const acquire = async () => {
    const connection = await pool.getConnection();
    await configureMySqlConnection(connection);
    return wrap(connection);
  };
  return {
    dialect: 'mysql',
    async query<Row extends DatabaseRow = DatabaseRow>(text: SqlStatement, values?: readonly unknown[]) {
      const connection = await acquire();
      try { return await connection.query<Row>(text, values); } finally { connection.release(); }
    },
    connect: acquire,
    end: () => closing ??= pool.end()
  };
}

function mysqlDatabase(): Database {
  const pool: MySqlPool = createPool({
    host: env.DB_HOST!, port: env.DB_PORT!, database: env.DB_NAME!, user: env.DB_USER!, password: env.DB_PASSWORD!,
    waitForConnections: true, connectionLimit: 10, charset: 'utf8mb4', timezone: 'Z', enableKeepAlive: true
  });
  return createMySqlDatabase(pool);
}

export const database: Database = env.DB_DIALECT === 'mysql' ? mysqlDatabase() : postgresDatabase();

type TransactionDiagnostics = { begin?: MySqlOperation; commit?: MySqlOperation; rollback?: MySqlOperation };

async function transactionCommand(client: TransactionClient, text: string, operation?: MySqlOperation) {
  if (typeof client.command === 'function') await client.command(text, operation);
  else await client.query(text, undefined, operation);
}

export async function withTransaction<T>(db: Database, operation: (client: TransactionClient) => Promise<T>, diagnostics?: TransactionDiagnostics): Promise<T> {
  const client = await db.connect();
  try {
    await transactionCommand(client, db.dialect === 'mysql' ? 'START TRANSACTION' : 'BEGIN', diagnostics?.begin);
    const result = await operation(client);
    await transactionCommand(client, 'COMMIT', diagnostics?.commit);
    return result;
  } catch (error) {
    try { await transactionCommand(client, 'ROLLBACK', diagnostics?.rollback); } catch { /* Preserve the original failure. */ }
    throw error;
  } finally {
    client.release();
  }
}
